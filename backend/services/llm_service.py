"""
Async LLM Service with configurable provider fallback chain.
"""
from __future__ import annotations
import json
import asyncio
from typing import AsyncIterator

import httpx

GEMINI_BASE = "https://generativelanguage.googleapis.com/v1beta"
GLM_BASE    = "https://open.bigmodel.cn/api/paas/v4"
GEMINI_FALLBACKS = ["gemini-2.5-flash", "gemini-2.0-flash", "gemini-2.0-flash-lite", "gemini-2.5-pro"]

class LLMProviderError(Exception): pass
class LLMRateLimitError(LLMProviderError): pass


class LLMService:
    def __init__(self, config: dict):
        self.config = config
        self._provider_index = 0
        chain = config.get("fallback_chain", ["anthropic", "openai", "gemini", "glm", "ollama"])
        primary = config.get("provider", "glm")
        # Build ordered list starting with primary
        seen = set()
        ordered = []
        for p in [primary] + chain:
            if p not in seen:
                seen.add(p)
                ordered.append(p)
        self._chain = ordered
        self._current_index = 0

    def current_provider(self) -> str:
        return self._chain[self._current_index] if self._current_index < len(self._chain) else ""

    def next_fallback(self) -> str | None:
        self._current_index += 1
        if self._current_index < len(self._chain):
            return self._chain[self._current_index]
        return None

    def reset_provider(self) -> None:
        self._current_index = 0

    async def stream(self, system: str, user: str) -> AsyncIterator[str]:
        """Stream from primary provider; auto-fall-back through the chain on any error."""
        last_error: Exception | None = None
        for i, provider in enumerate(self._chain):
            self._current_index = i
            try:
                async for chunk in self._dispatch(provider, system, user):
                    yield chunk
                return  # success — stop iterating providers
            except LLMRateLimitError as e:
                last_error = e
                continue
            except LLMProviderError as e:
                last_error = e
                continue
            except Exception as e:
                last_error = e
                continue
        raise LLMProviderError(
            f"All providers in chain {self._chain} failed. "
            f"Last error: {last_error}"
        )

    async def _dispatch(self, provider: str, system: str, user: str) -> AsyncIterator[str]:
        cfg = self.config.get(provider, {})
        if provider == "anthropic":
            async for c in self._anthropic(system, user, cfg): yield c
        elif provider == "openai":
            async for c in self._openai(system, user, cfg): yield c
        elif provider == "gemini":
            async for c in self._gemini(system, user, cfg): yield c
        elif provider == "glm":
            async for c in self._glm(system, user, cfg): yield c
        elif provider == "ollama":
            async for c in self._ollama(system, user, cfg): yield c
        elif provider == "lmstudio":
            lms = cfg
            base = lms.get("url", "http://localhost:1234").rstrip("/") + "/v1"
            async for c in self._openai_compat(system, user, lms, base_url=base): yield c
        else:
            raise LLMProviderError(f"Unknown provider: {provider}")

    async def _anthropic(self, system: str, user: str, cfg: dict) -> AsyncIterator[str]:
        headers = {
            "x-api-key": cfg.get("api_key", ""),
            "anthropic-version": "2023-06-01",
            "content-type": "application/json",
            "accept": "text/event-stream",
        }
        payload = {
            "model": cfg.get("model", "claude-sonnet-4-6"),
            "max_tokens": 16000,
            "stream": True,
            "system": system,
            "messages": [{"role": "user", "content": user}],
        }
        async with httpx.AsyncClient(timeout=180) as client:
            async with client.stream("POST", "https://api.anthropic.com/v1/messages",
                                     headers=headers, json=payload) as resp:
                if resp.status_code == 429:
                    raise LLMRateLimitError(f"Anthropic 429")
                resp.raise_for_status()
                async for line in resp.aiter_lines():
                    if line.startswith("data: "):
                        data = line[6:]
                        if data == "[DONE]":
                            return
                        try:
                            evt = json.loads(data)
                            if evt.get("type") == "content_block_delta":
                                text = evt.get("delta", {}).get("text", "")
                                if text:
                                    yield text
                        except json.JSONDecodeError:
                            pass

    async def _openai_compat(self, system: str, user: str, cfg: dict, base_url: str = "https://api.openai.com/v1") -> AsyncIterator[str]:
        headers = {
            "Authorization": f"Bearer {cfg.get('api_key', 'no-key')}",
            "Content-Type": "application/json",
        }
        payload = {
            "model": cfg.get("model", "gpt-4o"),
            "stream": True,
            "max_tokens": 16000,
            "messages": [
                {"role": "system", "content": system},
                {"role": "user", "content": user},
            ],
        }
        async with httpx.AsyncClient(timeout=180) as client:
            async with client.stream("POST", f"{base_url}/chat/completions",
                                     headers=headers, json=payload) as resp:
                if resp.status_code == 429:
                    raise LLMRateLimitError(f"OpenAI-compat 429")
                resp.raise_for_status()
                async for line in resp.aiter_lines():
                    if line.startswith("data: "):
                        data = line[6:].strip()
                        if data == "[DONE]":
                            return
                        try:
                            evt = json.loads(data)
                            delta = evt["choices"][0]["delta"]
                            if "content" in delta and delta["content"]:
                                yield delta["content"]
                        except (json.JSONDecodeError, KeyError, IndexError):
                            pass

    async def _openai(self, system: str, user: str, cfg: dict) -> AsyncIterator[str]:
        async for c in self._openai_compat(system, user, cfg): yield c

    async def _glm(self, system: str, user: str, cfg: dict) -> AsyncIterator[str]:
        glm_cfg = {"api_key": cfg.get("api_key", ""), "model": cfg.get("model", "glm-4.6")}
        async for c in self._openai_compat(system, user, glm_cfg, base_url=GLM_BASE): yield c

    async def _gemini(self, system: str, user: str, cfg: dict) -> AsyncIterator[str]:
        api_key = cfg.get("api_key", "")
        primary = cfg.get("model", "gemini-2.5-flash").replace("models/", "")
        seen: set = set()
        chain = [m for m in [primary] + GEMINI_FALLBACKS if not (m in seen or seen.add(m))]  # type: ignore
        payload = {
            "system_instruction": {"parts": [{"text": system}]},
            "contents": [{"role": "user", "parts": [{"text": user}]}],
            "generationConfig": {"maxOutputTokens": 16000},
        }
        for model in chain:
            url = f"{GEMINI_BASE}/models/{model}:streamGenerateContent?key={api_key}&alt=sse"
            try:
                async with httpx.AsyncClient(timeout=180) as client:
                    async with client.stream("POST", url, headers={"Content-Type": "application/json"},
                                              json=payload) as resp:
                        if resp.status_code == 429:
                            raise LLMRateLimitError(f"Gemini 429 on {model}")
                        resp.raise_for_status()
                        async for line in resp.aiter_lines():
                            if line.startswith("data: "):
                                data = line[6:].strip()
                                if not data or data == "[DONE]":
                                    continue
                                try:
                                    evt = json.loads(data)
                                    for candidate in evt.get("candidates", []):
                                        for part in candidate.get("content", {}).get("parts", []):
                                            text = part.get("text", "")
                                            if text:
                                                yield text
                                except json.JSONDecodeError:
                                    pass
                return  # success
            except LLMRateLimitError:
                continue  # try next model in fallback chain
            except httpx.HTTPStatusError:
                continue

        raise LLMRateLimitError("Gemini quota exhausted on all models")

    async def _ollama(self, system: str, user: str, cfg: dict) -> AsyncIterator[str]:
        base_url = cfg.get("url", "http://localhost:11434").rstrip("/")
        payload = {
            "model": cfg.get("model", "llama3"),
            "messages": [
                {"role": "system", "content": system},
                {"role": "user", "content": user},
            ],
            "stream": True,
        }
        async with httpx.AsyncClient(timeout=300) as client:
            async with client.stream("POST", f"{base_url}/api/chat", json=payload) as resp:
                resp.raise_for_status()
                async for line in resp.aiter_lines():
                    if not line:
                        continue
                    try:
                        evt = json.loads(line)
                        content = evt.get("message", {}).get("content", "")
                        if content:
                            yield content
                        if evt.get("done"):
                            return
                    except json.JSONDecodeError:
                        pass
