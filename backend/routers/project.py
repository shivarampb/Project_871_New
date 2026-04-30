"""
Project routes: upload input documents, extract metadata, create/manage sessions.
"""
from __future__ import annotations
import asyncio
import uuid
from fastapi import APIRouter, Request, UploadFile, File, Form, HTTPException
from fastapi.responses import JSONResponse
from typing import Optional

router = APIRouter(tags=["project"])


def _get_sessions(request: Request) -> dict:
    return request.app.state.sessions


@router.post("/session/create")
async def create_session(request: Request):
    """Create a new generation session. Returns session_id."""
    session_id = str(uuid.uuid4())
    _get_sessions(request)[session_id] = {
        "status": "created",
        "project_info": None,
        "input_doc_texts": {},
        "orchestrator": None,
    }
    return {"session_id": session_id}


@router.get("/session/{session_id}/status")
async def session_status(session_id: str, request: Request):
    """Return full session state for reconnect/sync."""
    sessions = _get_sessions(request)
    if session_id not in sessions:
        raise HTTPException(status_code=404, detail="Session not found")
    session = sessions[session_id]
    orch = session.get("orchestrator")
    doc_statuses = orch.get_status() if orch else {}
    versions = {}
    if orch:
        for doc_id in doc_statuses:
            all_vers = orch.registry.get_all_versions(doc_id)
            versions[doc_id] = [
                {
                    "version": v.version,
                    "approved_at": v.approved_at.isoformat() if v.approved_at else None,
                }
                for v in all_vers
            ]
    return {
        "session_id": session_id,
        "status": session.get("status"),
        "project_info": session.get("project_info"),
        "doc_statuses": doc_statuses,
        "doc_versions": versions,
    }


@router.post("/upload-docs")
async def upload_docs(
    request: Request,
    session_id: Optional[str] = Form(None),
    syrs: Optional[UploadFile] = File(None),
    srd:  Optional[UploadFile] = File(None),
    sdd:  Optional[UploadFile] = File(None),
    ssa:  Optional[UploadFile] = File(None),
):
    """Upload SyRS/SRD/SDD/SSA files, extract text, auto-extract project metadata."""
    from services.doc_extractor import extract_text
    from services.metadata_extractor import extract_project_info
    from config.settings import settings

    input_doc_texts: dict[str, str] = {}
    file_map = {"SyRS": syrs, "SRD": srd, "SDD": sdd, "SSA": ssa}

    for key, upload in file_map.items():
        if upload and upload.filename:
            data = await upload.read()
            input_doc_texts[key] = extract_text(upload.filename, data)

    # Auto-extract project metadata using LLM (60 s hard timeout — never blocks upload)
    cfg = settings.load_full_config()
    from services.llm_service import LLMService
    llm = LLMService(cfg)
    extracted: dict = {}
    if input_doc_texts:
        try:
            extracted = await asyncio.wait_for(
                extract_project_info(input_doc_texts, llm),
                timeout=60.0,
            )
        except (asyncio.TimeoutError, Exception):
            extracted = {}  # Best-effort — the generate step will re-analyse

    # Store in session if session_id provided
    sessions = _get_sessions(request)
    if session_id and session_id in sessions:
        sessions[session_id]["input_doc_texts"] = input_doc_texts
        if extracted:
            sessions[session_id]["project_info"] = extracted

    return {
        "uploaded": list(input_doc_texts.keys()),
        "extracted": extracted,
        "char_counts": {k: len(v) for k, v in input_doc_texts.items()},
    }


@router.post("/session/{session_id}/set-project-info")
async def set_project_info(session_id: str, request: Request):
    """Store/update project info for a session (merges with existing data)."""
    sessions = _get_sessions(request)
    if session_id not in sessions:
        raise HTTPException(status_code=404, detail="Session not found")
    body = await request.json()
    existing = sessions[session_id].get("project_info") or {}
    # Merge: never overwrite existing non-empty values with empties
    merged = {**existing, **{k: v for k, v in body.items() if v is not None and str(v).strip() != ""}}
    sessions[session_id]["project_info"] = merged
    return {"ok": True, "project_info": merged}
