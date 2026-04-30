"""
Settings routes: provider config, API key management, status check, test connection.
"""
from __future__ import annotations
import json
from fastapi import APIRouter, Request
from fastapi.responses import JSONResponse

from config.settings import settings

router = APIRouter(tags=["settings"])

CLOUD_PROVIDERS = ("anthropic", "openai", "gemini", "glm")
LOCAL_PROVIDERS = ("ollama", "lmstudio")


def _mask_keys(cfg: dict) -> dict:
    import copy
    safe = copy.deepcopy(cfg)
    for p in CLOUD_PROVIDERS:
        key = safe.get(p, {}).get("api_key", "")
        if key:
            safe[p]["api_key"] = "••••" + key[-4:]
    return safe


@router.get("/config")
async def get_config():
    cfg = settings.load_full_config()
    return JSONResponse(_mask_keys(cfg))


@router.post("/config")
async def save_config(request: Request):
    data = await request.json()
    existing = settings.load_full_config()
    # Preserve existing API keys if masked (or empty) value submitted
    for p in CLOUD_PROVIDERS:
        new_key = data.get(p, {}).get("api_key", "").strip()
        if new_key.startswith("••••") or new_key == "":
            data.setdefault(p, {})["api_key"] = existing.get(p, {}).get("api_key", "")
    # Preserve existing URLs for local providers if empty
    for p in LOCAL_PROVIDERS:
        new_url = data.get(p, {}).get("url", "").strip()
        if not new_url:
            existing_url = existing.get(p, {}).get("url", "")
            if existing_url:
                data.setdefault(p, {})["url"] = existing_url
    settings.save_config(data)
    return {"ok": True}


@router.get("/status")
async def status():
    cfg = settings.load_full_config()
    provider = cfg.get("provider", "glm")
    result = {"provider": provider, "configured": False, "reachable": None, "detail": ""}
    if provider in CLOUD_PROVIDERS:
        key = cfg.get(provider, {}).get("api_key", "")
        result["configured"] = bool(key)
        result["detail"] = "API key present" if key else "API key not set"
    elif provider in ("ollama", "lmstudio"):
        url = cfg.get(provider, {}).get("url", "").rstrip("/")
        result["configured"] = bool(url)
        if url:
            try:
                import httpx
                probe = f"{url}/api/tags" if provider == "ollama" else f"{url}/v1/models"
                async with httpx.AsyncClient(timeout=3) as client:
                    r = await client.get(probe)
                    result["reachable"] = r.status_code < 500
                    result["detail"] = f"{probe} → HTTP {r.status_code}"
            except Exception as exc:
                result["reachable"] = False
                result["detail"] = f"{type(exc).__name__}: {exc}"
    return result


@router.post("/test-connection")
async def test_connection(request: Request):
    body = await request.json()
    cfg = settings.load_full_config()
    if body.get("provider"):
        cfg["provider"] = body["provider"]

    from services.llm_service import LLMService
    llm = LLMService(cfg)
    chunks = []
    error = None
    try:
        async for chunk in llm.stream(
            "You are a helpful assistant.",
            "Reply with exactly: 'Connection OK'"
        ):
            chunks.append(chunk)
            if len("".join(chunks)) > 200:
                break
    except Exception as e:
        error = str(e)

    response_text = "".join(chunks)
    return {
        "ok": error is None and bool(response_text),
        "response": response_text[:200],
        "error": error,
        "provider": llm.current_provider(),
    }


@router.get("/doc-info")
async def doc_info():
    """Return document metadata for the frontend."""
    from agents.orchestrator import ALL_AGENTS, AGENT_MAP
    docs = []
    for agent in ALL_AGENTS:
        docs.append({
            "doc_id": agent.doc_id,
            "doc_title": agent.doc_title,
            "stage": agent.stage,
            "dependencies": agent.dependencies,
            "dal_requirements": agent.dal_requirements,
        })
    return {"documents": docs}
