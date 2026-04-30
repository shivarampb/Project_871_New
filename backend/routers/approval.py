"""
Approval gate routes: approve, reject, reopen, manual-entry, skip.
Now also hooks into ReviewTracker for full audit trail.
"""
from __future__ import annotations
from fastapi import APIRouter, Request, HTTPException
from models.document import ApproveRequest, RejectRequest, ManualEntryRequest

router = APIRouter(tags=["approval"])


def _get_orch(request: Request, session_id: str):
    sessions = request.app.state.sessions
    if session_id not in sessions:
        raise HTTPException(status_code=404, detail="Session not found")
    orch = sessions[session_id].get("orchestrator")
    if orch is None:
        raise HTTPException(status_code=400, detail="No active orchestrator for this session")
    return orch


def _get_tracker(request: Request, session_id: str):
    """Return ReviewTracker for the session, or None if not yet initialised."""
    sessions = request.app.state.sessions
    return sessions.get(session_id, {}).get("review_tracker")


def _doc_meta(doc_id: str) -> tuple[str, str]:
    """Return (doc_title, standard) for a doc_id."""
    from agents.orchestrator import AGENT_MAP
    from routers.review_router import DOC_STANDARDS
    agent = AGENT_MAP.get(doc_id)
    title    = agent.doc_title if agent else doc_id
    standard = DOC_STANDARDS.get(doc_id, "DO-178C")
    return title, standard


@router.post("/session/{session_id}/approve/{doc_id}")
async def approve(session_id: str, doc_id: str, body: ApproveRequest, request: Request):
    """Approve a document. Optional: supply edited content in body."""
    orch   = _get_orch(request, session_id)
    edited = body.content is not None
    result = await orch.approve(doc_id, content=body.content)

    tracker = _get_tracker(request, session_id)
    if tracker:
        title, std = _doc_meta(doc_id)
        if edited:
            tracker.record_event(
                doc_id=doc_id, action="edited", reviewer="User",
                comment="Content edited by user before approval",
                version=result.get("version", 0),
                doc_title=title, standard=std,
            )
        tracker.record_event(
            doc_id=doc_id, action="approved", reviewer="User",
            comment=f"Approved at version {result.get('version', '?')}",
            version=result.get("version", 0),
            doc_title=title, standard=std,
        )

    return result


@router.post("/session/{session_id}/reject/{doc_id}")
async def reject(session_id: str, doc_id: str, body: RejectRequest, request: Request):
    """Reject a document with feedback. Re-queues agent for regeneration."""
    orch   = _get_orch(request, session_id)
    result = await orch.reject(doc_id, feedback=body.feedback)

    tracker = _get_tracker(request, session_id)
    if tracker:
        title, std = _doc_meta(doc_id)
        tracker.record_event(
            doc_id=doc_id, action="rejected", reviewer="User",
            comment=body.feedback or "No feedback provided",
            version=0, doc_title=title, standard=std,
        )

    return result


@router.post("/session/{session_id}/reopen/{doc_id}")
async def reopen(session_id: str, doc_id: str, request: Request):
    """Re-open an already-approved document. Triggers cascading BFS invalidation."""
    orch   = _get_orch(request, session_id)
    result = await orch.reopen(doc_id)

    tracker = _get_tracker(request, session_id)
    if tracker:
        title, std = _doc_meta(doc_id)
        tracker.record_event(
            doc_id=doc_id, action="reopened", reviewer="User",
            comment=f"Reopened; invalidated: {result.get('invalidated', [])}",
            doc_title=title, standard=std,
        )

    return result


@router.post("/session/{session_id}/manual-entry/{doc_id}")
async def manual_entry(session_id: str, doc_id: str, body: ManualEntryRequest, request: Request):
    """Submit manually-written content after 3 rejections."""
    orch = _get_orch(request, session_id)
    if body.force_accept:
        from services.llm_service import LLMService
        from config.settings import settings
        from agents.orchestrator import AGENT_MAP
        agent = AGENT_MAP.get(doc_id)
        llm = LLMService(settings.load_full_config())
        summary = ""
        if agent:
            try:
                summary = await agent.generate_summary(body.content, llm)
            except Exception:
                summary = body.content[:300]
        version = orch.registry.set(doc_id, body.content, summary)
        orch.checkpoint.save(doc_id, body.content, summary, version)
        orch._approval_events.setdefault(doc_id, __import__("asyncio").Event()).set()

        tracker = _get_tracker(request, session_id)
        if tracker:
            title, std = _doc_meta(doc_id)
            tracker.record_event(
                doc_id=doc_id, action="manual_entry", reviewer="User",
                comment="Force-accepted manual entry (bypassed validation)",
                version=version, doc_title=title, standard=std,
            )

        return {"valid": True, "version": version, "force_accepted": True}

    result = await orch.approve_manual(doc_id, body.content)

    tracker = _get_tracker(request, session_id)
    if tracker and result.get("valid"):
        title, std = _doc_meta(doc_id)
        tracker.record_event(
            doc_id=doc_id, action="manual_entry", reviewer="User",
            comment="Manual entry accepted after validation",
            version=result.get("version", 0),
            doc_title=title, standard=std,
        )

    return result


@router.post("/session/{session_id}/skip/{doc_id}")
async def skip(session_id: str, doc_id: str, request: Request):
    """Skip a document without writing to registry."""
    orch   = _get_orch(request, session_id)
    result = await orch.skip(doc_id)

    tracker = _get_tracker(request, session_id)
    if tracker:
        title, std = _doc_meta(doc_id)
        tracker.record_event(
            doc_id=doc_id, action="skipped", reviewer="User",
            comment="Document skipped by user",
            doc_title=title, standard=std,
        )

    return result


@router.get("/session/{session_id}/doc/{doc_id}/versions")
async def get_versions(session_id: str, doc_id: str, request: Request):
    """Return all versions of a document (for history panel + diff view)."""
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


@router.get("/session/{session_id}/doc/{doc_id}/buffered")
async def get_buffered(session_id: str, doc_id: str, request: Request):
    """Return the buffered (not yet approved) generated content for a doc."""
    orch = _get_orch(request, session_id)
    content = orch.get_buffered_content(doc_id)
    return {"doc_id": doc_id, "content": content}
