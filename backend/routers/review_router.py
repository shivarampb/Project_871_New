"""
Review Router — AI pre-review, review event logging, and Excel report download.

Endpoints:
  POST /session/{id}/doc/{doc_id}/ai-review       — trigger AI pre-review of a doc
  POST /session/{id}/review-event                 — log a manual review event (e.g. edit)
  GET  /session/{id}/review-report                — get review summary as JSON
  GET  /session/{id}/review-report/download       — download Excel review report
"""
from __future__ import annotations

import json
import logging
from fastapi import APIRouter, Request, HTTPException
from fastapi.responses import Response

from services.review_tracker import ReviewTracker

logger = logging.getLogger(__name__)

router = APIRouter(tags=["review"])

# ─── Standard → document title map (kept lightweight here) ────────────────────
from typing import TYPE_CHECKING

DOC_STANDARDS: dict[str, str] = {
    # DO-178C
    "PSAC": "DO-178C", "SDP": "DO-178C", "SVP": "DO-178C", "SCMP": "DO-178C",
    "SQAP": "DO-178C", "SRS": "DO-178C", "SCS": "DO-178C", "SDS": "DO-178C",
    "SAS":  "DO-178C", "SECI": "DO-178C", "SCI": "DO-178C", "IVVR": "DO-178C",
    # DO-254
    "PHAC": "DO-254", "HDP": "DO-254", "HVVP": "DO-254", "HCMP": "DO-254",
    "HQAP": "DO-254", "HRS": "DO-254",  "HDS": "DO-254",  "HArS": "DO-254",
    "HAS":  "DO-254", "HECI": "DO-254", "HCI": "DO-254",
}


# ─── Helpers ──────────────────────────────────────────────────────────────────

def _get_tracker(request: Request, session_id: str) -> ReviewTracker:
    sessions = request.app.state.sessions
    if session_id not in sessions:
        raise HTTPException(404, "Session not found")
    tracker = sessions[session_id].get("review_tracker")
    if tracker is None:
        raise HTTPException(400, "No review tracker for this session")
    return tracker


def _get_orch(request: Request, session_id: str):
    sessions = request.app.state.sessions
    if session_id not in sessions:
        raise HTTPException(404, "Session not found")
    orch = sessions[session_id].get("orchestrator")
    if orch is None:
        raise HTTPException(400, "No active orchestrator")
    return orch


# ─── AI pre-review prompt ─────────────────────────────────────────────────────

_REVIEW_SYSTEM = """You are an expert DO-178C / DO-254 certification reviewer for avionics software and hardware.
Your job is to perform a structured pre-review of generated certification documents and identify compliance issues.

Return your findings as a valid JSON array (and NOTHING else — no markdown, no prose before or after):
[
  {
    "severity": "critical|major|minor|info",
    "section": "Section heading or 'General'",
    "issue": "Clear, concise description of the specific compliance issue",
    "suggestion": "Concrete, actionable fix"
  }
]

Severity definitions:
- critical : Missing a required section; incorrect DAL level; document is structurally non-compliant
- major    : Required content is incomplete; excessive un-filled placeholders (>10); key data missing
- minor    : Wording ambiguity; format inconsistency; minor missing details
- info     : Best-practice suggestion; optional improvement

Focus on:
1. Presence of all mandatory sections per the applicable standard
2. Placeholder count — flag [Project Specific…] tokens that remain un-filled
3. DAL-appropriate content depth (DAL A > DAL B > DAL C > DAL D)
4. Internal consistency (version numbers, project name, tool references)
5. Completeness of objectives table (for plans) or results (for reports)
6. Cross-references to other documents (correctness of doc IDs cited)

Return a maximum of 15 findings. If the document looks good, return an empty array: []
"""


async def _run_ai_review(content: str, doc_id: str, standard: str, llm_config: dict) -> list[dict]:
    """Call the LLM, accumulate stream, and parse JSON findings."""
    from services.llm_service import LLMService

    user_msg = (
        f"Document ID: {doc_id}\n"
        f"Standard: {standard}\n\n"
        "--- BEGIN DOCUMENT ---\n"
        f"{content[:12000]}\n"   # cap at ~12 k chars to stay within context
        "--- END DOCUMENT ---\n\n"
        "Review the document above and return your findings as a JSON array."
    )

    llm = LLMService(llm_config)
    chunks: list[str] = []
    try:
        async for chunk in llm.stream(_REVIEW_SYSTEM, user_msg):
            chunks.append(chunk)
    except Exception as exc:
        logger.warning("AI review LLM call failed: %s", exc)
        return []

    raw = "".join(chunks).strip()

    # Strip markdown code fence if present
    if raw.startswith("```"):
        lines = raw.splitlines()
        raw = "\n".join(lines[1:-1] if lines[-1].strip() == "```" else lines[1:])

    try:
        findings = json.loads(raw)
        if isinstance(findings, list):
            # Validate + sanitise each entry
            valid = []
            for f in findings:
                sev = str(f.get("severity", "info")).lower()
                if sev not in ("critical", "major", "minor", "info"):
                    sev = "info"
                valid.append({
                    "severity":   sev,
                    "section":    str(f.get("section",    "General"))[:80],
                    "issue":      str(f.get("issue",      ""))[:300],
                    "suggestion": str(f.get("suggestion", ""))[:300],
                })
            return valid[:15]
    except json.JSONDecodeError:
        logger.warning("Could not parse AI review JSON from: %s…", raw[:200])

    return []


# ─── Routes ───────────────────────────────────────────────────────────────────

@router.post("/session/{session_id}/doc/{doc_id}/ai-review")
async def ai_review(session_id: str, doc_id: str, request: Request):
    """
    Run the AI pre-review on a document's content.
    Content is taken from the request body (sent by the frontend).
    Falls back to the orchestrator buffer if body content is absent.
    Works even if the session has been reset — content from the body is enough.
    """
    sessions = request.app.state.sessions
    body     = await request.json()
    content  = body.get("content") or ""

    # If no content in body, try the orchestrator buffer (session must exist)
    if not content:
        session = sessions.get(session_id, {})
        orch    = session.get("orchestrator")
        if orch:
            content = orch.get_buffered_content(doc_id)

    if not content:
        raise HTTPException(400, "No document content provided for review")

    standard = DOC_STANDARDS.get(doc_id, "DO-178C")

    # Pull LLM config
    from config.settings import settings
    llm_config = settings.load_full_config()

    findings = await _run_ai_review(content, doc_id, standard, llm_config)

    # Record in tracker if session + tracker exist (best-effort — never fail)
    try:
        session = sessions.get(session_id, {})

        # Create tracker on-the-fly if session exists but tracker wasn't set up
        if session and "review_tracker" not in session:
            pi = session.get("project_info") or {}
            session["review_tracker"] = ReviewTracker(
                session_id=session_id,
                project_name=pi.get("project_name") or pi.get("projectName") or "",
            )

        tracker = session.get("review_tracker")
        if tracker:
            from agents.orchestrator import AGENT_MAP
            agent     = AGENT_MAP.get(doc_id)
            doc_title = agent.doc_title if agent else doc_id
            tracker.record_ai_findings(doc_id, findings)
            tracker.record_event(
                doc_id=doc_id, action="ai_reviewed",
                reviewer="AI",
                comment=f"{len(findings)} finding(s): "
                        + ", ".join(f"{f['severity']}:{f['section']}" for f in findings[:3]),
                doc_title=doc_title,
                standard=standard,
            )
    except Exception as exc:
        logger.warning("Could not record AI review in tracker: %s", exc)

    return {
        "doc_id":    doc_id,
        "standard":  standard,
        "findings":  findings,
        "summary": {
            "critical": sum(1 for f in findings if f["severity"] == "critical"),
            "major":    sum(1 for f in findings if f["severity"] == "major"),
            "minor":    sum(1 for f in findings if f["severity"] == "minor"),
            "info":     sum(1 for f in findings if f["severity"] == "info"),
        }
    }


@router.post("/session/{session_id}/review-event")
async def record_review_event(session_id: str, request: Request):
    """
    Log a review event (e.g. user edited content, added a comment).
    Body: { doc_id, action, reviewer?, comment?, version?, doc_title?, standard? }
    """
    tracker = _get_tracker(request, session_id)
    body    = await request.json()

    doc_id    = body.get("doc_id", "")
    action    = body.get("action", "comment_added")
    reviewer  = body.get("reviewer", "User")
    comment   = body.get("comment", "")
    version   = int(body.get("version", 0))
    doc_title = body.get("doc_title", "")
    standard  = body.get("standard", DOC_STANDARDS.get(doc_id, "DO-178C"))

    tracker.record_event(
        doc_id=doc_id, action=action, reviewer=reviewer,
        comment=comment, version=version,
        doc_title=doc_title, standard=standard,
    )
    return {"ok": True}


@router.get("/session/{session_id}/review-report")
async def get_review_report(session_id: str, request: Request):
    """Return the full review report summary as JSON."""
    tracker = _get_tracker(request, session_id)
    return tracker.get_summary()


@router.get("/session/{session_id}/review-report/download")
async def download_review_report(session_id: str, request: Request):
    """Download the review report as a formatted Excel (.xlsx) file."""
    tracker = _get_tracker(request, session_id)
    try:
        xlsx_bytes = tracker.export_excel()
    except ImportError as exc:
        raise HTTPException(500, f"openpyxl not installed: {exc}")
    except Exception as exc:
        logger.exception("Excel export failed")
        raise HTTPException(500, f"Excel export failed: {exc}")

    proj     = (tracker.project_name or "project").replace(" ", "_")
    filename = f"Review_Report_{proj}_{session_id[:8]}.xlsx"
    return Response(
        content=xlsx_bytes,
        media_type="application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
        headers={"Content-Disposition": f'attachment; filename="{filename}"'},
    )
