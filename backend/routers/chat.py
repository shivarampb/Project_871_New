"""
Chat routes:
  POST /chat                         - conversational clarification (SSE)
  POST /ai-assistant/chat            - general DO-178C/DO-254 Q&A (SSE)
  POST /session/{id}/questions       - missing-field questions for selected docs
  POST /session/{id}/update-document - regenerate doc section via SSE
"""
from __future__ import annotations
import json, re, asyncio
from fastapi import APIRouter, Request, HTTPException
from sse_starlette.sse import EventSourceResponse
from config.settings import settings

router = APIRouter(tags=["chat"])

DOC_TITLES = {
    "PSAC":"Plan for Software Aspects of Certification","SDP":"Software Development Plan",
    "SVP":"Software Verification Plan","SRS":"Software Requirements Specification",
    "SDS":"Software Design Specification","SCS":"Software Code Standards",
    "SQAP":"Software Quality Assurance Plan","SCMP":"Software Configuration Management Plan",
    "SECI":"Software End-Item Configuration Index","SCI":"Software Configuration Index",
    "SAS":"Software Accomplishment Summary","IVVR":"Integration, Verification and Validation Report",
    "PHAC":"Plan for Hardware Aspects of Certification","HDP":"Hardware Development Plan",
    "HVVP":"Hardware Verification and Validation Plan","HCMP":"Hardware Configuration Management Plan",
    "HQAP":"Hardware Quality Assurance Plan","HRS":"Hardware Requirements Specification",
    "HDS":"Hardware Design Specification","HArS":"Hardware Architecture Specification",
    "HAS":"Hardware Accomplishment Summary","HECI":"Hardware End-Item Configuration Index",
    "HCI":"Hardware Configuration Index",
}

def _get_sessions(request: Request) -> dict:
    return request.app.state.sessions


# ---------------------------------------------------------------------------
# Helpers
# ---------------------------------------------------------------------------

def _extract_section(content: str, section_name: str) -> tuple[str, int, int]:
    """Return (section_text, start_line, end_line) or ('', -1, -1)."""
    if not section_name or section_name.lower() in ("entire document", "full document", ""):
        return "", -1, -1
    lines = content.splitlines()
    # Build keyword set from section name
    keywords = [w.lower() for w in re.split(r"[\s,./\-]+", section_name) if len(w) > 2]
    start = -1
    level = 0
    for i, line in enumerate(lines):
        if line.startswith("#"):
            heading = line.lstrip("#").strip().lower()
            if any(kw in heading for kw in keywords):
                start = i
                level = len(line) - len(line.lstrip("#"))
                break
    if start == -1:
        return "", -1, -1
    end = len(lines)
    for i in range(start + 1, len(lines)):
        if lines[i].startswith("#"):
            l2 = len(lines[i]) - len(lines[i].lstrip("#"))
            if l2 <= level:
                end = i
                break
    return "\n".join(lines[start:end]), start, end


# ---------------------------------------------------------------------------
# Conversational chat (document-scoped clarification)
# ---------------------------------------------------------------------------

@router.post("/chat")
async def chat(request: Request):
    body          = await request.json()
    doc_id        = body.get("doc_id", "")
    project_info  = body.get("project_info", {})
    chat_history  = body.get("chat_history", [])
    user_message  = body.get("message", "")

    history_text = ""
    for msg in chat_history[-8:]:
        role = "User" if msg.get("role") == "user" else "Assistant"
        history_text += f"\n{role}: {msg.get('content','')[:400]}"

    system = (
        f"You are a DO-178C/DO-254 documentation engineer at Data Patterns (India) Limited. "
        f"Helping clarify info for {doc_id} ({DOC_TITLES.get(doc_id,doc_id)}). "
        f"Project: {project_info.get('project_name','?')} DAL-{project_info.get('dal_level','?')}. "
        "Be concise and professional."
    )
    user_full = f"History:{history_text}\n\nUser: {user_message}" if history_text else user_message

    cfg = settings.load_full_config()
    from services.llm_service import LLMService
    llm = LLMService(cfg)

    async def gen():
        try:
            async for chunk in llm.stream(system, user_full):
                yield {"data": json.dumps({"type": "chunk", "text": chunk})}
            yield {"data": json.dumps({"type": "done"})}
        except asyncio.CancelledError:
            pass
        except Exception as e:
            yield {"data": json.dumps({"type": "error", "error": str(e)})}
    return EventSourceResponse(gen())


# ---------------------------------------------------------------------------
# AI Assistant - general DO-178C / DO-254 knowledge Q&A
# ---------------------------------------------------------------------------

AI_ASSISTANT_SYSTEM = (
    "You are an expert avionics certification engineer with deep knowledge of:\n"
    "DO-178C (software), DO-254 (hardware), AS9100, ARP4754A.\n\n"
    "DO-178C: 71 objectives (DAL A-E), planning docs (PSAC/SDP/SVP/SQAP/SCMP), "
    "development (SRS/SDS/SCS), verification (reviews/analyses/tests), "
    "structural coverage (statement/decision/MC/DC), stage-4 docs (SAS/SECI/SCI/IVVR), "
    "tool qualification DO-330 TQL1-5, bi-directional traceability, DER/EASA/FAA/CEMILAC.\n\n"
    "DO-254: PHAC/HDP/HVVP/HCMP/HQAP (planning), HRS/HDS/HArS (dev), HAS/HECI/HCI (stage-4), "
    "FPGA/ASIC/CPLD assurance, FMEA/FTA.\n\n"
    "Regulations: FAR Part 25/CS-25, AC 20-115D, AC 20-152A, AMC 20-115D, ARP4754A, "
    "CEMILAC/DGCA, SOI audits 1-4.\n\n"
    "Be precise: cite section numbers and objective references. "
    "Give actionable answers. Use markdown formatting for complex answers."
)

@router.post("/ai-assistant/chat")
async def ai_assistant_chat(request: Request):
    body         = await request.json()
    user_message = body.get("message", "")
    chat_history = body.get("chat_history", [])

    history_text = ""
    for msg in chat_history[-10:]:
        role = "User" if msg.get("role") == "user" else "Assistant"
        history_text += f"\n{role}: {msg.get('content','')[:600]}"

    user_full = f"History:{history_text}\n\nUser: {user_message}" if history_text else user_message

    cfg = settings.load_full_config()
    from services.llm_service import LLMService
    llm = LLMService(cfg)

    async def gen():
        try:
            async for chunk in llm.stream(AI_ASSISTANT_SYSTEM, user_full):
                yield {"data": json.dumps({"type": "chunk", "text": chunk})}
            yield {"data": json.dumps({"type": "done"})}
        except asyncio.CancelledError:
            pass
        except Exception as e:
            yield {"data": json.dumps({"type": "error", "error": str(e)})}
    return EventSourceResponse(gen())


# ---------------------------------------------------------------------------
# Section questions
# ---------------------------------------------------------------------------

@router.post("/session/{session_id}/questions")
async def get_questions(session_id: str, request: Request):
    body          = await request.json()
    doc_ids: list = body.get("doc_ids", [])
    body_pi: dict = body.get("project_info", {})
    sessions      = _get_sessions(request)
    session_pi    = sessions.get(session_id, {}).get("project_info") or {}
    merged_pi     = {**session_pi, **{k: v for k, v in body_pi.items() if v}}
    from services.section_questions import get_missing_questions
    questions = get_missing_questions(doc_ids, merged_pi)
    return {"questions": questions, "total": len(questions)}


# ---------------------------------------------------------------------------
# Update document  — FAST path: section-only context
# ---------------------------------------------------------------------------

@router.post("/session/{session_id}/update-document")
async def update_document(session_id: str, request: Request):
    """
    Apply one or more user-described changes to a document and stream the result.
    Sends ONLY the affected section(s) to the LLM — dramatically cuts latency.

    Body:
      doc_id, current_content,
      changes: [{section, what_to_change, extra_context}]   <- new batched format
      -- OR legacy --
      section, what_to_change, extra_context, instruction
    """
    sessions = _get_sessions(request)
    if session_id not in sessions:
        raise HTTPException(status_code=404, detail="Session not found")

    body            = await request.json()
    doc_id          = body.get("doc_id", "")
    current_content = body.get("current_content", "")
    project_info    = sessions[session_id].get("project_info") or {}

    proj_tag = (
        f"{project_info.get('project_name','?')} | "
        f"DAL-{project_info.get('dal_level','?')} | "
        f"{DOC_TITLES.get(doc_id, doc_id)}"
    )

    # ── Normalise to list of changes ─────────────────────────────────────────
    raw_changes = body.get("changes")
    if raw_changes and isinstance(raw_changes, list):
        changes = raw_changes
    else:
        section        = (body.get("section")        or "").strip()
        what_to_change = (body.get("what_to_change") or "").strip()
        extra_context  = (body.get("extra_context")  or "").strip()
        instruction    = (body.get("instruction")    or "").strip()
        if not what_to_change and not instruction:
            raise HTTPException(status_code=400, detail="what_to_change or instruction required")
        changes = [{"section": section, "what_to_change": what_to_change or instruction, "extra_context": extra_context}]

    cfg = settings.load_full_config()
    from services.llm_service import LLMService
    llm = LLMService(cfg)

    # ── Try section-targeted fast path for EACH change ────────────────────────
    # For each change, if the section is found in the doc, we update only that
    # section in-memory, then return the reassembled document.
    # If multiple sections are targeted, we apply them sequentially (each is fast).

    working_content = current_content

    async def gen():
        nonlocal working_content
        try:
            for idx, chg in enumerate(changes):
                section        = (chg.get("section")        or "").strip()
                what_to_change = (chg.get("what_to_change") or "").strip()
                extra_context  = (chg.get("extra_context")  or "").strip()

                instruction_text = what_to_change
                if extra_context:
                    instruction_text += f"\n\nAdditional context: {extra_context}"

                extracted, sec_start, sec_end = _extract_section(working_content, section)

                if extracted:
                    # FAST PATH: send only this section (~1-3 kB)
                    system = (
                        f"Expert DO-178C/DO-254 engineer. Doc: {proj_tag}.\n"
                        "Output ONLY the updated section markdown — no preamble, no explanation.\n"
                        "Preserve all headings, tables, and sub-sections structure."
                    )
                    user = (
                        f"SECTION TO UPDATE:\n{extracted[:3500]}\n\n"
                        f"CHANGE REQUIRED:\n{instruction_text}\n\n"
                        "Output the complete updated section."
                    )
                    # Collect section update
                    section_buf: list[str] = []
                    async for chunk in llm.stream(system, user):
                        section_buf.append(chunk)
                    updated_section = "".join(section_buf)

                    # Splice updated section back into document
                    doc_lines = working_content.splitlines()
                    new_lines = doc_lines[:sec_start] + updated_section.splitlines() + doc_lines[sec_end:]
                    working_content = "\n".join(new_lines)

                else:
                    # FALLBACK: full document update (section not found)
                    system = (
                        f"Expert DO-178C/DO-254 engineer. Doc: {proj_tag}.\n"
                        "Apply the requested change and output the COMPLETE updated document.\n"
                        "Preserve ALL markdown structure. No explanation — just the document."
                    )
                    user = (
                        f"DOCUMENT:\n{working_content[:7000]}\n\n"
                        f"CHANGE: {instruction_text}\n\n"
                        "Output the full updated document."
                    )
                    buf: list[str] = []
                    async for chunk in llm.stream(system, user):
                        buf.append(chunk)
                    working_content = "".join(buf)

            # Stream the final assembled document
            # Yield in chunks so the frontend renders progressively
            CHUNK = 400
            for i in range(0, len(working_content), CHUNK):
                yield {"data": json.dumps({"type": "chunk", "text": working_content[i:i+CHUNK]})}
                await asyncio.sleep(0)  # yield event loop

            yield {"data": json.dumps({"type": "done"})}

        except asyncio.CancelledError:
            pass
        except Exception as e:
            yield {"data": json.dumps({"type": "error", "error": str(e)})}

    return EventSourceResponse(gen())
