"""
Document generation routes: start generation (SSE stream), export DOCX/MD.

New endpoints added by Missing Input Engine:
  POST /session/{id}/preflight      -- check missing fields before generation
  POST /session/{id}/validate-inputs -- validate submitted project_info values
  POST /session/{id}/submit-inputs   -- save user answers and return updated info
"""
from __future__ import annotations
import json
import asyncio
from fastapi import APIRouter, Request, HTTPException
from fastapi.responses import Response
from sse_starlette.sse import EventSourceResponse

router = APIRouter(tags=["documents"])


def _get_sessions(request: Request) -> dict:
    return request.app.state.sessions


def _get_orch(request: Request, session_id: str):
    sessions = _get_sessions(request)
    if session_id not in sessions:
        raise HTTPException(status_code=404, detail="Session not found")
    orch = sessions[session_id].get("orchestrator")
    if orch is None:
        raise HTTPException(status_code=400, detail="Session not started.")
    return orch


# ---------------------------------------------------------------------------
#  Missing Input Engine endpoints
# ---------------------------------------------------------------------------

@router.post("/session/{session_id}/preflight")
async def preflight_check(session_id: str, request: Request):
    """Pre-generation check: detect missing required fields and return questions."""
    sessions = _get_sessions(request)
    if session_id not in sessions:
        raise HTTPException(status_code=404, detail="Session not found")

    body          = await request.json()
    selected_docs = body.get("selected_docs", [])
    body_pi       = body.get("project_info") or {}
    session_pi    = sessions[session_id].get("project_info") or {}
    merged = {**body_pi, **{k: v for k, v in session_pi.items() if v}}

    from services.input_collector import InputCollector
    collector = InputCollector(selected_docs)
    result    = collector.preflight(merged)
    return result


@router.post("/session/{session_id}/validate-inputs")
async def validate_inputs(session_id: str, request: Request):
    """Validate project_info values without starting generation."""
    sessions = _get_sessions(request)
    if session_id not in sessions:
        raise HTTPException(status_code=404, detail="Session not found")

    body = await request.json()
    data = dict(body.get("project_info") or {})

    from services.input_collector import InputCollector
    errors = InputCollector().validate_inputs(data)
    return {"valid": len(errors) == 0, "errors": errors}


@router.post("/session/{session_id}/submit-inputs")
async def submit_inputs(session_id: str, request: Request):
    """Merge user-supplied answers into the session project_info."""
    sessions = _get_sessions(request)
    if session_id not in sessions:
        raise HTTPException(status_code=404, detail="Session not found")

    body    = await request.json()
    answers = body.get("answers") or {}
    existing = sessions[session_id].get("project_info") or {}

    from services.input_collector import InputCollector
    collector = InputCollector(body.get("selected_docs", []))

    errors = collector.validate_inputs({**existing, **answers})
    if errors:
        return {"ok": False, "errors": errors, "project_info": existing}

    updated = collector.merge_answers(existing, answers)
    sessions[session_id]["project_info"] = updated
    remaining = collector.get_missing_fields(updated)
    return {
        "ok":                len(remaining) == 0,
        "project_info":      updated,
        "remaining_missing": remaining,
    }


@router.post("/session/{session_id}/provide-clarification")
async def provide_clarification(session_id: str, request: Request):
    """Receive mid-generation clarification answers and unblock the waiting agent."""
    sessions = _get_sessions(request)
    if session_id not in sessions:
        raise HTTPException(status_code=404, detail="Session not found")

    body    = await request.json()
    doc_id  = body.get("doc_id", "")
    answers = body.get("answers", {})

    # Merge into session project_info immediately
    existing = sessions[session_id].get("project_info") or {}
    from services.input_collector import InputCollector
    collector = InputCollector()
    updated = collector.merge_answers(existing, answers)
    sessions[session_id]["project_info"] = updated

    # Unblock the orchestrator coroutine waiting for this doc
    orch = sessions[session_id].get("orchestrator")
    if orch and hasattr(orch, "provide_clarification"):
        await orch.provide_clarification(doc_id, answers)

    return {"ok": True, "project_info": updated}


# ---------------------------------------------------------------------------
#  Generation
# ---------------------------------------------------------------------------

@router.post("/session/{session_id}/generate")
async def generate(session_id: str, request: Request):
    """Start document generation. Streams OrchestratorEvents via SSE."""
    sessions = _get_sessions(request)
    if session_id not in sessions:
        raise HTTPException(status_code=404, detail="Session not found")

    body          = await request.json()
    selected_docs: list[str] = body.get("selected_docs", [])
    session_pi: dict = sessions[session_id].get("project_info") or {}
    body_pi: dict    = body.get("project_info") or {}
    project_info_raw: dict = {**body_pi, **{k: v for k, v in session_pi.items() if v}}
    input_doc_texts: dict  = sessions[session_id].get("input_doc_texts", {})

    if not selected_docs:
        raise HTTPException(status_code=400, detail="selected_docs is required")

    # -- Missing Input Engine: preflight + deep doc re-analysis ---------------
    from services.input_collector import InputCollector
    collector = InputCollector(selected_docs)
    preflight  = collector.preflight(project_info_raw)

    if not preflight["ok"] and input_doc_texts:
        # Re-analyse uploaded docs targeting only the missing fields
        try:
            from config.settings import settings as _settings
            from services.llm_service import LLMService
            from services.metadata_extractor import re_analyse_for_missing
            _cfg = _settings.load_full_config()
            _llm = LLMService(_cfg)
            newly_found = await re_analyse_for_missing(
                input_texts=input_doc_texts,
                existing_info=project_info_raw,
                missing_fields=preflight["missing"],
                llm_service=_llm,
            )
            if newly_found:
                project_info_raw = collector.merge_answers(project_info_raw, newly_found)
                sessions[session_id]["project_info"] = project_info_raw
                preflight = collector.preflight(project_info_raw)
        except Exception:
            pass  # best-effort; carry on with original preflight

    if not preflight["ok"]:
        async def missing_generator():
            yield {
                "data": json.dumps({
                    "type":      "missing_inputs",
                    "missing":   preflight["missing"],
                    "questions": preflight["questions"],
                    "errors":    preflight["errors"],
                })
            }
        return EventSourceResponse(missing_generator())
    # -------------------------------------------------------------------------

    from models.project import ProjectInfo
    from agents.orchestrator import OrchestratorAgent
    from config.settings import settings

    try:
        pi = ProjectInfo(
            **{k: v for k, v in project_info_raw.items() if k in ProjectInfo.model_fields}
        ) if project_info_raw else ProjectInfo()
    except Exception:
        pi = ProjectInfo()

    cfg  = settings.load_full_config()
    orch = OrchestratorAgent(
        session_id=session_id,
        project_info=pi,
        input_doc_texts=input_doc_texts,
        llm_config=cfg,
        project_name=pi.project_name,
    )
    sessions[session_id]["orchestrator"]  = orch
    sessions[session_id]["project_info"]  = project_info_raw
    sessions[session_id]["status"]        = "generating"

    # ── Initialise ReviewTracker for this session ─────────────────────────────
    from services.review_tracker import ReviewTracker as _RT
    sessions[session_id]["review_tracker"] = _RT(
        session_id=session_id,
        project_name=pi.project_name or "",
    )
    # Pre-register all selected docs so the tracker knows their titles / standard
    from agents.orchestrator import AGENT_MAP as _AGENT_MAP
    from routers.review_router import DOC_STANDARDS as _DOC_STANDARDS
    _tracker = sessions[session_id]["review_tracker"]
    for _did in selected_docs:
        _agent = _AGENT_MAP.get(_did)
        _tracker.record_event(
            doc_id=_did, action="generated", reviewer="System",
            comment="Document queued for generation",
            doc_title=_agent.doc_title if _agent else _did,
            standard=_DOC_STANDARDS.get(_did, "DO-178C"),
        )

    plan = orch.plan_generation(selected_docs)

    async def event_generator():
        try:
            async for evt in orch.run(plan):
                data: dict = {
                    "type":    evt.type,
                    "doc_id":  evt.doc_id,
                    "wave":    evt.wave,
                    "attempt": evt.attempt,
                }
                if evt.type == "chunk":
                    data["text"] = evt.text
                elif evt.type == "approval_required":
                    data["next_blocked"] = evt.next_blocked
                elif evt.type == "doc_approved":
                    data["version"] = evt.version
                elif evt.type == "doc_rejected":
                    data["max_attempts"] = evt.max_attempts
                elif evt.type == "doc_failed":
                    data["error"]       = evt.error
                    data["has_partial"] = evt.has_partial
                elif evt.type == "wave_start":
                    data["docs"] = evt.docs
                elif evt.type == "session_resumed":
                    data["already_approved"] = evt.already_approved
                elif evt.type == "doc_invalidated":
                    data["reason"] = evt.reason
                elif evt.type == "clarification_needed":
                    data["missing"]    = evt.missing
                    data["questions"]  = evt.questions
                yield {"data": json.dumps(data)}
        except asyncio.CancelledError:
            pass
        except Exception as e:
            yield {"data": json.dumps({"type": "error", "error": str(e)})}

    return EventSourceResponse(event_generator())


@router.post("/session/{session_id}/resume")
async def resume(session_id: str, request: Request):
    """Resume generation from checkpoint."""
    sessions = _get_sessions(request)
    if session_id not in sessions:
        raise HTTPException(status_code=404, detail="Session not found")

    body             = await request.json()
    selected_docs    = body.get("selected_docs", [])
    project_info_raw = body.get("project_info") or sessions[session_id].get("project_info") or {}
    input_doc_texts  = sessions[session_id].get("input_doc_texts", {})

    from models.project import ProjectInfo
    from agents.orchestrator import OrchestratorAgent
    from config.settings import settings

    pi   = ProjectInfo(**project_info_raw) if project_info_raw else ProjectInfo()
    cfg  = settings.load_full_config()
    orch = OrchestratorAgent(
        session_id=session_id,
        project_info=pi,
        input_doc_texts=input_doc_texts,
        llm_config=cfg,
        project_name=pi.project_name,
    )
    sessions[session_id]["orchestrator"] = orch
    plan = orch.plan_generation(selected_docs or list(orch.checkpoint.restore().keys()))

    async def event_generator():
        async for evt in orch.run(plan):
            data = {"type": evt.type, "doc_id": evt.doc_id}
            if evt.type == "chunk":
                data["text"] = evt.text
            elif evt.type == "session_resumed":
                data["already_approved"] = evt.already_approved
            yield {"data": json.dumps(data)}

    return EventSourceResponse(event_generator())


@router.get("/generation-plan")
async def generation_plan(request: Request):
    """Preview execution waves without starting generation."""
    params   = dict(request.query_params)
    selected = params.get("docs", "").split(",")
    dal      = params.get("dal", "A")

    from models.project import ProjectInfo
    from agents.orchestrator import OrchestratorAgent
    from config.settings import settings

    pi   = ProjectInfo(dal_level=dal)
    cfg  = settings.load_full_config()
    orch = OrchestratorAgent("preview", pi, {}, cfg)
    plan = orch.plan_generation([d for d in selected if d])
    return {
        "waves":     [{"wave": w.wave_index, "docs": w.doc_ids} for w in plan.waves],
        "dal_level": dal,
    }


# ---------------------------------------------------------------------------
#  Export
# ---------------------------------------------------------------------------

@router.post("/session/{session_id}/export/{doc_id}")
async def export_docx(session_id: str, doc_id: str, request: Request):
    """Convert approved markdown content to DOCX and return as file download."""
    orch = _get_orch(request, session_id)
    ver  = orch.registry.get_latest(doc_id)
    if not ver:
        raise HTTPException(status_code=404, detail=f"No approved content for {doc_id}")

    sessions         = _get_sessions(request)
    project_info_raw = sessions[session_id].get("project_info") or {}

    from services.doc_builder import build_docx
    try:
        docx_bytes = build_docx(doc_id, project_info_raw, ver.content)
    except Exception as exc:
        import traceback; traceback.print_exc()
        raise HTTPException(status_code=500, detail=f"DOCX generation failed: {exc}")

    proj = (
        project_info_raw.get("project_name")
        or project_info_raw.get("projectName")
        or "project"
    ).replace(" ", "_")
    dal  = project_info_raw.get("dal_level", project_info_raw.get("dalLevel", "X"))
    filename = f"{doc_id}_{proj}_DAL{dal}.docx"
    return Response(
        content=docx_bytes,
        media_type="application/vnd.openxmlformats-officedocument.wordprocessingml.document",
        headers={"Content-Disposition": f'attachment; filename="{filename}"'},
    )


@router.post("/session/{session_id}/export-all")
async def export_all(session_id: str, request: Request):
    """Zip all approved DOCX files and return as download."""
    import io, zipfile
    orch             = _get_orch(request, session_id)
    sessions         = _get_sessions(request)
    project_info_raw = sessions[session_id].get("project_info") or {}

    from services.doc_builder import build_docx

    approved = orch.registry.list_approved()
    if not approved:
        raise HTTPException(status_code=404, detail="No approved documents to export")

    zip_buf = io.BytesIO()
    with zipfile.ZipFile(zip_buf, "w", zipfile.ZIP_DEFLATED) as zf:
        for doc_id in approved:
            ver = orch.registry.get_latest(doc_id)
            if ver:
                zf.writestr(f"{doc_id}.docx", build_docx(doc_id, project_info_raw, ver.content))

    zip_buf.seek(0)
    proj = (
        project_info_raw.get("project_name")
        or project_info_raw.get("projectName")
        or "project"
    ).replace(" ", "_")
    return Response(
        content=zip_buf.getvalue(),
        media_type="application/zip",
        headers={"Content-Disposition": f'attachment; filename="{proj}_DO178C_docs.zip"'},
    )



@router.get("/session/{session_id}/doc/{doc_id}/versions")
async def get_doc_versions(session_id: str, doc_id: str, request: Request):
    """List all versions of a document."""
    orch = _get_orch(request, session_id)
    versions = orch.registry.get_all_versions(doc_id)
    return {
        "doc_id": doc_id,
        "versions": [
            {
                "version": v.version,
                "content": v.content,
                "summary": v.summary,
                "approved_at": v.approved_at.isoformat() if v.approved_at else None,
            }
            for v in versions
        ],
    }
