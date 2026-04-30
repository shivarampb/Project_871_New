"""
ReviewTracker — records every review event per document and exports
a standard DO-178C / DO-254 Excel Review Report (3-sheet workbook).

Sheet 1 : Review Summary   — one row per document + KPI tiles
Sheet 2 : Review Actions   — chronological audit log
Sheet 3 : AI Pre-Review    — structured compliance findings
"""
from __future__ import annotations

import io
from dataclasses import dataclass, field
from datetime import datetime
from typing import Literal

ReviewAction = Literal[
    "generated", "ai_reviewed", "edited", "approved",
    "rejected", "skipped", "reopened", "manual_entry", "comment_added"
]

SEV_ORDER = {"critical": 0, "major": 1, "minor": 2, "info": 3}


# ─── Data classes ─────────────────────────────────────────────────────────────

@dataclass
class ReviewEvent:
    timestamp: str
    doc_id: str
    doc_title: str
    action: ReviewAction
    reviewer: str            # "AI" | "User"
    comment: str = ""
    version: int = 0
    standard: str = ""


@dataclass
class AIFinding:
    severity: str            # critical | major | minor | info
    section: str
    issue: str
    suggestion: str


@dataclass
class DocReviewRecord:
    doc_id: str
    doc_title: str
    standard: str
    events: list[ReviewEvent] = field(default_factory=list)
    ai_findings: list[AIFinding] = field(default_factory=list)
    final_status: str = "Pending Review"


# ─── Tracker ──────────────────────────────────────────────────────────────────

class ReviewTracker:
    def __init__(self, session_id: str, project_name: str = ""):
        self.session_id   = session_id
        self.project_name = project_name
        self._records: dict[str, DocReviewRecord] = {}

    # ── Internal helpers ──────────────────────────────────────────────────────

    def _get_or_create(self, doc_id: str, doc_title: str = "",
                       standard: str = "") -> DocReviewRecord:
        if doc_id not in self._records:
            self._records[doc_id] = DocReviewRecord(
                doc_id=doc_id,
                doc_title=doc_title or doc_id,
                standard=standard or "",
            )
        else:
            # Back-fill title / standard if not yet set
            rec = self._records[doc_id]
            if doc_title and not rec.doc_title:
                rec.doc_title = doc_title
            if standard and not rec.standard:
                rec.standard = standard
        return self._records[doc_id]

    # ── Public API ────────────────────────────────────────────────────────────

    def record_event(
        self, doc_id: str, action: ReviewAction,
        reviewer: str = "User", comment: str = "",
        version: int = 0, doc_title: str = "", standard: str = "",
    ) -> None:
        rec = self._get_or_create(doc_id, doc_title, standard)
        evt = ReviewEvent(
            timestamp=datetime.utcnow().isoformat() + "Z",
            doc_id=doc_id,
            doc_title=rec.doc_title,
            action=action,
            reviewer=reviewer,
            comment=comment,
            version=version,
            standard=rec.standard,
        )
        rec.events.append(evt)
        # Update final status
        if action == "approved":
            rec.final_status = "Approved"
        elif action == "rejected":
            rec.final_status = "Rejected – Regenerating"
        elif action == "skipped":
            rec.final_status = "Skipped"
        elif action == "reopened":
            rec.final_status = "Reopened"
        elif action == "generated" and rec.final_status == "Pending Review":
            rec.final_status = "Pending Review"

    def record_ai_findings(self, doc_id: str, findings: list[dict]) -> None:
        rec = self._records.get(doc_id)
        if not rec:
            return
        rec.ai_findings = [
            AIFinding(
                severity=f.get("severity", "info"),
                section=f.get("section", "General"),
                issue=f.get("issue", ""),
                suggestion=f.get("suggestion", ""),
            )
            for f in findings
        ]

    def get_all_events(self) -> list[ReviewEvent]:
        evts: list[ReviewEvent] = []
        for rec in self._records.values():
            evts.extend(rec.events)
        return sorted(evts, key=lambda e: e.timestamp)

    def get_summary(self) -> dict:
        """JSON-serialisable summary for the frontend Reports page."""
        docs = []
        for rec in self._records.values():
            gen_evt   = next((e for e in rec.events if e.action == "generated"), None)
            appr_evt  = next((e for e in reversed(rec.events) if e.action == "approved"), None)
            crit = sum(1 for f in rec.ai_findings if f.severity == "critical")
            major= sum(1 for f in rec.ai_findings if f.severity == "major")
            minor= sum(1 for f in rec.ai_findings if f.severity == "minor")
            user_edits = sum(1 for e in rec.events if e.action == "edited")
            rejections = sum(1 for e in rec.events if e.action == "rejected")
            docs.append({
                "doc_id":       rec.doc_id,
                "doc_title":    rec.doc_title,
                "standard":     rec.standard,
                "final_status": rec.final_status,
                "generated_at": gen_evt.timestamp  if gen_evt  else None,
                "approved_at":  appr_evt.timestamp if appr_evt else None,
                "approved_version": appr_evt.version if appr_evt else None,
                "ai_findings": {
                    "critical": crit, "major": major, "minor": minor,
                    "total": len(rec.ai_findings),
                },
                "user_edits":   user_edits,
                "rejections":   rejections,
                "events":       [
                    {"timestamp": e.timestamp, "action": e.action,
                     "reviewer": e.reviewer, "comment": e.comment, "version": e.version}
                    for e in rec.events
                ],
            })
        total     = len(docs)
        approved  = sum(1 for d in docs if d["final_status"] == "Approved")
        rejected  = sum(1 for d in docs if "Rejected" in d["final_status"])
        pending   = total - approved - rejected
        return {
            "session_id":   self.session_id,
            "project_name": self.project_name,
            "generated_at": datetime.utcnow().isoformat() + "Z",
            "stats": {"total": total, "approved": approved,
                      "rejected": rejected, "pending": pending},
            "documents": docs,
        }

    # ── Excel Export ──────────────────────────────────────────────────────────

    def export_excel(self) -> bytes:
        try:
            import openpyxl
            from openpyxl.styles import Font, PatternFill, Alignment, Border, Side
            from openpyxl.utils import get_column_letter
        except ImportError as exc:
            raise ImportError("openpyxl is required: pip install openpyxl") from exc

        wb = openpyxl.Workbook()

        # ── Palette ───────────────────────────────────────────────────────────
        C_DARK_BLUE  = "001F5B"
        C_MID_BLUE   = "1E3A8A"
        C_ACCENT     = "3B82F6"
        C_LIGHT_BLUE = "DBEAFE"
        C_WHITE      = "FFFFFF"
        C_GREEN      = "15803D"
        C_RED        = "B91C1C"
        C_YELLOW     = "D97706"
        C_ORANGE     = "EA580C"
        C_GRAY       = "64748B"
        C_TEXT       = "1E293B"

        def _font(bold=False, color=C_TEXT, size=9, italic=False):
            return Font(name="Calibri", bold=bold, color=color, size=size, italic=italic)

        def _fill(hex_color: str):
            return PatternFill("solid", fgColor=hex_color)

        def _border():
            thin = Side(style="thin", color="CBD5E1")
            return Border(left=thin, right=thin, top=thin, bottom=thin)

        def _center():
            return Alignment(horizontal="center", vertical="center", wrap_text=True)

        def _left():
            return Alignment(horizontal="left", vertical="center", wrap_text=True)

        def _set_col_widths(ws, widths: list[int]):
            for i, w in enumerate(widths, 1):
                ws.column_dimensions[get_column_letter(i)].width = w

        now_str = datetime.utcnow().strftime("%Y-%m-%d %H:%M UTC")

        # ══════════════════════════════════════════════════════════════════════
        # SHEET 1 — Review Summary
        # ══════════════════════════════════════════════════════════════════════
        ws1 = wb.active
        ws1.title = "Review Summary"
        ws1.sheet_view.showGridLines = False

        # Title
        ws1.merge_cells("A1:J1")
        ws1["A1"] = "DO-178C / DO-254  DOCUMENT REVIEW REPORT"
        ws1["A1"].font      = Font(name="Calibri", bold=True, color=C_WHITE, size=17)
        ws1["A1"].fill      = _fill(C_DARK_BLUE)
        ws1["A1"].alignment = _center()
        ws1.row_dimensions[1].height = 34

        ws1.merge_cells("A2:J2")
        ws1["A2"] = (
            f"Project: {self.project_name or '—'}   |   "
            f"Session: {self.session_id}   |   Generated: {now_str}"
        )
        ws1["A2"].font      = Font(name="Calibri", color=C_LIGHT_BLUE, size=9)
        ws1["A2"].fill      = _fill(C_MID_BLUE)
        ws1["A2"].alignment = _center()
        ws1.row_dimensions[2].height = 16

        ws1.merge_cells("A3:J3")
        ws1["A3"] = (
            "Reference Standards: RTCA DO-178C (Software Considerations in Airborne Systems and Equipment Certification) "
            "/ RTCA DO-254 (Design Assurance Guidance for Airborne Electronic Hardware)"
        )
        ws1["A3"].font      = Font(name="Calibri", italic=True, color=C_GRAY, size=8)
        ws1["A3"].alignment = _center()
        ws1.row_dimensions[3].height = 13

        ws1.row_dimensions[4].height = 10  # spacer

        # KPI tiles
        summary = self.get_summary()
        st = summary["stats"]
        kpi_data = [
            ("Total Documents", st["total"],    C_ACCENT),
            ("Approved",        st["approved"], C_GREEN),
            ("Rejected/Regen",  st["rejected"], C_RED),
            ("Pending Review",  st["pending"],  C_YELLOW),
        ]
        col = 1
        for label, val, color in kpi_data:
            ws1.merge_cells(start_row=5, start_column=col, end_row=5, end_column=col + 1)
            c = ws1.cell(5, col, label)
            c.font      = _font(bold=True, color=C_WHITE, size=9)
            c.fill      = _fill(color)
            c.alignment = _center()
            ws1.merge_cells(start_row=6, start_column=col, end_row=6, end_column=col + 1)
            v = ws1.cell(6, col, str(val))
            v.font      = Font(name="Calibri", bold=True, size=22, color=color)
            v.alignment = _center()
            col += 3
        ws1.row_dimensions[5].height = 20
        ws1.row_dimensions[6].height = 32
        ws1.row_dimensions[7].height = 10  # spacer

        # Document review table
        hdr_row = 8
        headers = [
            "DOC ID", "DOCUMENT TITLE", "STANDARD", "DAL",
            "GENERATED (UTC)", "AI REVIEW", "USER EDITS",
            "REJECTIONS", "FINAL STATUS", "APPROVED VER."
        ]
        for ci, h in enumerate(headers, 1):
            c = ws1.cell(hdr_row, ci, h)
            c.font      = _font(bold=True, color=C_WHITE, size=8)
            c.fill      = _fill(C_MID_BLUE)
            c.alignment = _center()
            c.border    = _border()
        ws1.row_dimensions[hdr_row].height = 22

        STATUS_COLORS = {
            "Approved":               C_GREEN,
            "Rejected – Regenerating": C_RED,
            "Skipped":                C_GRAY,
            "Pending Review":         C_YELLOW,
            "Reopened":               "0891B2",
        }

        row = hdr_row
        for doc in summary["documents"]:
            row += 1
            ws1.row_dimensions[row].height = 18
            gen_ts   = (doc["generated_at"] or "")[:16].replace("T", " ")
            ai_done  = doc["ai_findings"]["total"] > 0
            ai_label = f"✓ {doc['ai_findings']['total']} findings" if ai_done else "—"
            ai_color = C_GREEN if ai_done else C_GRAY
            status   = doc["final_status"]
            s_color  = STATUS_COLORS.get(status, C_GRAY)
            # Extract DAL from standard if embedded, else "—"
            dal      = "—"
            cells = [
                (doc["doc_id"],       C_ACCENT, True),
                (doc["doc_title"],    C_TEXT,   False),
                (doc["standard"],     C_GRAY,   False),
                (dal,                 C_GRAY,   False),
                (gen_ts or "—",       C_GRAY,   False),
                (ai_label,            ai_color, ai_done),
                (str(doc["user_edits"])   if doc["user_edits"]  else "0", C_TEXT, False),
                (str(doc["rejections"])   if doc["rejections"]  else "0",
                 C_RED if doc["rejections"] else C_TEXT, bool(doc["rejections"])),
                (status,              s_color,  True),
                (str(doc["approved_version"]) if doc["approved_version"] else "—", C_TEXT, False),
            ]
            for ci, (val, color, bold) in enumerate(cells, 1):
                c = ws1.cell(row, ci, val)
                c.font      = _font(bold=bold, color=color)
                c.alignment = _left()
                c.border    = _border()

        _set_col_widths(ws1, [10, 36, 12, 6, 16, 18, 10, 10, 20, 12])

        # ══════════════════════════════════════════════════════════════════════
        # SHEET 2 — Review Actions Log
        # ══════════════════════════════════════════════════════════════════════
        ws2 = wb.create_sheet("Review Actions Log")
        ws2.sheet_view.showGridLines = False

        ws2.merge_cells("A1:G1")
        ws2["A1"] = "REVIEW ACTIONS LOG — Chronological Audit Trail"
        ws2["A1"].font      = Font(name="Calibri", bold=True, color=C_WHITE, size=14)
        ws2["A1"].fill      = _fill(C_DARK_BLUE)
        ws2["A1"].alignment = _center()
        ws2.row_dimensions[1].height = 28

        ws2.merge_cells("A2:G2")
        ws2["A2"] = (
            "Complete audit trail of all document review actions including AI reviews, "
            "user edits, approvals, and rejections — per RTCA DO-178C §7 / DO-254 §9"
        )
        ws2["A2"].font      = Font(name="Calibri", italic=True, color=C_GRAY, size=8)
        ws2["A2"].alignment = _center()
        ws2.row_dimensions[2].height = 14

        hdr2 = ["TIMESTAMP (UTC)", "DOC ID", "DOCUMENT TITLE", "ACTION", "REVIEWER", "VERSION", "COMMENT / DETAILS"]
        row = 3
        for ci, h in enumerate(hdr2, 1):
            c = ws2.cell(row, ci, h)
            c.font      = _font(bold=True, color=C_WHITE, size=8)
            c.fill      = _fill(C_MID_BLUE)
            c.alignment = _center()
            c.border    = _border()
        ws2.row_dimensions[row].height = 20

        ACTION_COLORS = {
            "generated":    "3B82F6",
            "ai_reviewed":  "7C3AED",
            "edited":       C_YELLOW,
            "approved":     C_GREEN,
            "rejected":     C_RED,
            "skipped":      C_GRAY,
            "reopened":     "0891B2",
            "manual_entry": C_ORANGE,
            "comment_added": "0F766E",
        }

        for evt in self.get_all_events():
            row += 1
            ws2.row_dimensions[row].height = 16
            a_color = ACTION_COLORS.get(evt.action, C_GRAY)
            row_data = [
                (evt.timestamp[:19].replace("T", " "), C_GRAY,   False),
                (evt.doc_id,                           C_ACCENT,  True),
                (evt.doc_title,                        C_TEXT,   False),
                (evt.action.upper().replace("_", " "), a_color,  True),
                (evt.reviewer,                         C_GRAY,   False),
                (str(evt.version) if evt.version else "—", C_TEXT, False),
                (evt.comment[:200] if evt.comment else "—", C_TEXT, False),
            ]
            for ci, (val, color, bold) in enumerate(row_data, 1):
                c = ws2.cell(row, ci, val)
                c.font      = _font(bold=bold, color=color)
                c.alignment = _left()
                c.border    = _border()

        ws2.column_dimensions["A"].width = 18
        ws2.column_dimensions["B"].width = 10
        ws2.column_dimensions["C"].width = 34
        ws2.column_dimensions["D"].width = 18
        ws2.column_dimensions["E"].width = 12
        ws2.column_dimensions["F"].width = 10
        ws2.column_dimensions["G"].width = 55

        # ══════════════════════════════════════════════════════════════════════
        # SHEET 3 — AI Pre-Review Findings
        # ══════════════════════════════════════════════════════════════════════
        ws3 = wb.create_sheet("AI Pre-Review Findings")
        ws3.sheet_view.showGridLines = False

        ws3.merge_cells("A1:F1")
        ws3["A1"] = "AI PRE-REVIEW FINDINGS — Automated Compliance Analysis"
        ws3["A1"].font      = Font(name="Calibri", bold=True, color=C_WHITE, size=14)
        ws3["A1"].fill      = _fill(C_DARK_BLUE)
        ws3["A1"].alignment = _center()
        ws3.row_dimensions[1].height = 28

        ws3.merge_cells("A2:F2")
        ws3["A2"] = (
            "AI-powered pre-review performed before human review gate — "
            "checks completeness, placeholder count, required sections, and DO-178C/DO-254 compliance"
        )
        ws3["A2"].font      = Font(name="Calibri", italic=True, color=C_GRAY, size=8)
        ws3["A2"].alignment = _center()
        ws3.row_dimensions[2].height = 14

        ws3.merge_cells("A3:F3")
        ws3["A3"] = (
            "Severity: CRITICAL = non-compliant / missing required section | "
            "MAJOR = incomplete content | MINOR = wording / format | INFO = improvement suggestion"
        )
        ws3["A3"].font      = Font(name="Calibri", italic=True, color=C_GRAY, size=7)
        ws3["A3"].alignment = _center()
        ws3.row_dimensions[3].height = 12

        hdr3 = ["DOC ID", "STANDARD", "SEVERITY", "SECTION", "ISSUE FOUND", "SUGGESTED FIX"]
        row = 4
        for ci, h in enumerate(hdr3, 1):
            c = ws3.cell(row, ci, h)
            c.font      = _font(bold=True, color=C_WHITE, size=8)
            c.fill      = _fill(C_MID_BLUE)
            c.alignment = _center()
            c.border    = _border()
        ws3.row_dimensions[row].height = 20

        SEV_COLORS = {
            "critical": C_RED,
            "major":    C_ORANGE,
            "minor":    "0369A1",
            "info":     C_GRAY,
        }
        has_findings = False
        for rec in self._records.values():
            findings = sorted(rec.ai_findings, key=lambda f: SEV_ORDER.get(f.severity.lower(), 99))
            for finding in findings:
                has_findings = True
                row += 1
                ws3.row_dimensions[row].height = 18
                sev_c = SEV_COLORS.get(finding.severity.lower(), C_GRAY)
                row_data = [
                    (rec.doc_id,              C_ACCENT, True),
                    (rec.standard,            C_GRAY,   False),
                    (finding.severity.upper(), sev_c,   True),
                    (finding.section,          C_GRAY,  False),
                    (finding.issue,            C_TEXT,  False),
                    (finding.suggestion,       C_GREEN, False),
                ]
                for ci, (val, color, bold) in enumerate(row_data, 1):
                    c = ws3.cell(row, ci, val)
                    c.font      = _font(bold=bold, color=color)
                    c.alignment = _left()
                    c.border    = _border()

        if not has_findings:
            row += 1
            ws3.merge_cells(start_row=row, start_column=1, end_row=row, end_column=6)
            ws3.cell(row, 1,
                "No AI findings recorded yet. "
                "Findings are populated after documents are pre-reviewed by the AI assistant."
            ).font = _font(italic=True, color=C_GRAY)

        ws3.column_dimensions["A"].width = 10
        ws3.column_dimensions["B"].width = 12
        ws3.column_dimensions["C"].width = 10
        ws3.column_dimensions["D"].width = 22
        ws3.column_dimensions["E"].width = 46
        ws3.column_dimensions["F"].width = 46

        # ── Write to bytes ────────────────────────────────────────────────────
        buf = io.BytesIO()
        wb.save(buf)
        return buf.getvalue()
