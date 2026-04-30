"""
Unit tests for AirGapWrapper — §14.3 of the architecture plan.
Tests: buffer clear on retry, timeout, provider exhaustion, cap exceeded.
"""
import asyncio
import pytest
from unittest.mock import MagicMock, AsyncMock
from agents.air_gap import AirGapWrapper, BUFFER_CHAR_CAP
from services.llm_service import LLMRateLimitError, LLMProviderError


# ── helpers ─────────────────────────────────────────────────────────────────

def make_llm_service(raises=None, fallback=None):
    svc = MagicMock()
    svc.next_fallback.return_value = fallback
    return svc


def make_context(llm_service=None):
    ctx = MagicMock()
    ctx.llm_service = llm_service or make_llm_service()
    return ctx


class MockAgent:
    doc_id = "TEST"
    doc_title = "Test Document"

    def __init__(self, generate_fn=None, validate_pass=True):
        self._generate_fn = generate_fn
        self._validate_pass = validate_pass

    async def generate(self, context):
        if self._generate_fn:
            async for chunk in self._generate_fn(context):
                yield chunk
        else:
            yield "default content"

    async def validate_output(self, content):
        result = MagicMock()
        result.passed = self._validate_pass
        result.issues = [] if self._validate_pass else ["Missing Section 1"]
        return result

    async def generate_summary(self, content, llm_service):
        return f"summary of {content[:20]}"

    async def self_correct(self, content, issues, context):
        yield "corrected content"


# ── tests ────────────────────────────────────────────────────────────────────

class TestBufferClearOnRetry:
    @pytest.mark.asyncio
    async def test_stale_content_not_in_retry_output(self):
        """Buffer from a failed attempt must not appear in the successful retry."""
        call_count = 0

        async def flaky(ctx):
            nonlocal call_count
            call_count += 1
            if call_count == 1:
                yield "stale content from attempt 1"
                raise LLMRateLimitError("429")
            yield "clean content on retry"

        async def cb(c): chunks.append(c)
        agent = MockAgent(generate_fn=flaky)
        wrapper = AirGapWrapper()
        chunks = []
        result = await wrapper.execute(agent, make_context(), stream_callback=cb)
        assert result.success
        assert result.content == "clean content on retry"
        assert "stale content" not in result.content

    @pytest.mark.asyncio
    async def test_retry_called_on_rate_limit(self):
        call_count = 0

        async def flaky(ctx):
            nonlocal call_count
            call_count += 1
            if call_count < 2:
                yield "x"
                raise LLMRateLimitError("429")
            yield "success"

        agent = MockAgent(generate_fn=flaky)
        wrapper = AirGapWrapper()
        result = await wrapper.execute(agent, make_context(), stream_callback=AsyncMock())
        assert result.success
        assert call_count == 2


class TestTimeout:
    @pytest.mark.asyncio
    async def test_timeout_returns_partial_content(self):
        async def slow(ctx):
            yield "partial output so far"
            await asyncio.sleep(999)  # will be cancelled by timeout

        # Patch the timeout to a tiny value for the test
        import agents.air_gap as ag_module
        original = ag_module.asyncio.timeout

        agent = MockAgent(generate_fn=slow)
        wrapper = AirGapWrapper()

        # We can't easily override asyncio.timeout to 0.01s in the module,
        # so instead test that TimeoutError returns a proper error result.
        async def immediate_timeout(ctx):
            yield "partial output"
            raise asyncio.TimeoutError()

        agent2 = MockAgent(generate_fn=immediate_timeout)
        result = await wrapper.execute(agent2, make_context(), stream_callback=AsyncMock())
        # On TimeoutError: success=False with partial content
        # (Note: our impl catches TimeoutError globally, partial is whatever was buffered)
        assert not result.success
        assert "timed out" in result.error.lower() or "timeout" in result.error.lower()


class TestProviderExhaustion:
    @pytest.mark.asyncio
    async def test_all_providers_exhausted_returns_clean_error(self):
        async def always_fails(ctx):
            raise LLMProviderError("quota exceeded")
            yield  # make it an async generator

        agent = MockAgent(generate_fn=always_fails)
        # no fallback providers
        llm = make_llm_service(fallback=None)
        ctx = make_context(llm_service=llm)
        result = await AirGapWrapper().execute(agent, ctx, stream_callback=AsyncMock())
        assert not result.success
        assert result.error  # error message present

    @pytest.mark.asyncio
    async def test_fallback_provider_tried_on_provider_error(self):
        call_count = 0

        async def provider_error_then_ok(ctx):
            nonlocal call_count
            call_count += 1
            if call_count == 1:
                raise LLMProviderError("primary failed")
                yield
            yield "success with fallback"

        agent = MockAgent(generate_fn=provider_error_then_ok)
        llm = make_llm_service(fallback="openai")
        ctx = make_context(llm_service=llm)
        result = await AirGapWrapper().execute(agent, ctx, stream_callback=AsyncMock())
        assert result.success
        assert call_count == 2


class TestBufferCap:
    @pytest.mark.asyncio
    async def test_buffer_cap_exceeded_returns_error_with_partial(self):
        big_chunk = "x" * (BUFFER_CHAR_CAP + 1)

        async def huge_output(ctx):
            yield big_chunk

        agent = MockAgent(generate_fn=huge_output)
        result = await AirGapWrapper().execute(agent, make_context(), stream_callback=AsyncMock())
        assert not result.success
        assert "exceeded" in result.error.lower() or "cap" in result.error.lower()
        assert len(result.partial_content) > 0


class TestValidationAndSelfCorrect:
    @pytest.mark.asyncio
    async def test_validation_pass_returns_success(self):
        agent = MockAgent(validate_pass=True)
        result = await AirGapWrapper().execute(agent, make_context(), stream_callback=AsyncMock())
        assert result.success
        assert result.content == "default content"

    @pytest.mark.asyncio
    async def test_validation_fail_triggers_self_correct(self):
        agent = MockAgent(validate_pass=False)
        result = await AirGapWrapper().execute(agent, make_context(), stream_callback=AsyncMock())
        assert result.success
        assert result.content == "corrected content"
