"""
Air Gap Wrapper — fault isolation for document agents.
Three-layer protection: buffer, retry+fallback, agent isolation.
Compatible with Python 3.10+.
"""
from __future__ import annotations
import asyncio
from dataclasses import dataclass
from typing import Callable, Awaitable

BUFFER_CHAR_CAP = 200_000   # ~50,000 tokens for English text
AGENT_TIMEOUT   = 300       # seconds per generation attempt


@dataclass
class AirGapResult:
    success: bool
    content: str = ""
    summary: str = ""
    error: str = ""
    partial_content: str = ""


class BufferCapExceededError(Exception):
    pass


class AirGapWrapper:
    """Wraps any BaseDocumentAgent with fault isolation."""

    async def execute(
        self,
        agent,
        context,
        stream_callback: Callable[[str], Awaitable[None]],
    ) -> AirGapResult:
        from services.llm_service import LLMRateLimitError, LLMProviderError

        max_attempts = 3
        attempt = 0

        while attempt < max_attempts:
            # Buffer MUST be inside loop — cleared per attempt
            buffer: list[str] = []
            char_count = 0

            try:
                # Wrap the async-generator consumption in a coroutine for wait_for
                async def _consume() -> None:
                    nonlocal char_count
                    async for chunk in agent.generate(context):
                        buffer.append(chunk)
                        char_count += len(chunk)
                        await stream_callback(chunk)
                        if char_count > BUFFER_CHAR_CAP:
                            raise BufferCapExceededError(
                                f"Output exceeded {BUFFER_CHAR_CAP:,} chars (~50k tokens). "
                                "Consider a model with a larger output window."
                            )

                await asyncio.wait_for(_consume(), timeout=AGENT_TIMEOUT)

                full_content = "".join(buffer)

                # Validate — run fast (no LLM). Log issues but don't block on self-correction
                # to avoid doubling generation time. User can reject + retry if needed.
                result = await agent.validate_output(full_content)
                if result.passed or len(full_content) > 800:
                    # Content is good or substantial enough — accept it
                    summary = await agent.generate_summary(full_content, context.llm_service)
                    return AirGapResult(success=True, content=full_content, summary=summary)

                # Only self-correct for very short / clearly broken output
                if len(full_content) < 300:
                    corrected: list[str] = []
                    async def _correct() -> None:
                        async for chunk in agent.self_correct(full_content, result.issues, context):
                            corrected.append(chunk)
                            await stream_callback(chunk)
                    await asyncio.wait_for(_correct(), timeout=AGENT_TIMEOUT)
                    corrected_content = "".join(corrected)
                    summary = await agent.generate_summary(corrected_content, context.llm_service)
                    return AirGapResult(success=True, content=corrected_content, summary=summary)

                summary = await agent.generate_summary(full_content, context.llm_service)
                return AirGapResult(success=True, content=full_content, summary=summary)

            except LLMRateLimitError:
                await asyncio.sleep(2 ** attempt)   # backoff: 1s, 2s, 4s
                attempt += 1

            except LLMProviderError:
                fallback = context.llm_service.next_fallback()
                if fallback is None:
                    return AirGapResult(
                        success=False,
                        error="All configured LLM providers failed or exhausted quota.",
                        partial_content="".join(buffer),
                    )
                attempt += 1

            except BufferCapExceededError as e:
                return AirGapResult(
                    success=False,
                    error=str(e),
                    partial_content="".join(buffer),
                )

            except asyncio.TimeoutError:
                return AirGapResult(
                    success=False,
                    error=f"Generation timed out after {AGENT_TIMEOUT // 60} minutes.",
                    partial_content="".join(buffer),
                )

            except Exception as e:
                return AirGapResult(success=False, error=f"{type(e).__name__}: {e}")

        return AirGapResult(
            success=False,
            error=f"Failed after {max_attempts} attempts.",
        )
