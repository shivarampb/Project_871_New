"""
Export Router — PDF and DOCX export via pandoc/reportlab.
PDF:  reportlab (primary, pure Python) → pandoc+LaTeX (if installed).
DOCX: pandoc (primary) → python-docx → styled HTML fallback.
"""
from __future__ import annotations
import io
import shutil
import subprocess
import tempfile
from pathlib import Path

from fastapi import APIRouter, Request, HTTPException
from fastapi.responses import Response

router = APIRouter(tags=["export"])

PDF_ENGINES = ["pdflatex", "xelatex", "lualatex", "wkhtmltopdf"]


def _pandoc_available() -> bool:
    return shutil.which("pandoc") is not None


def _get_orch(request: Request, session_id: str):
    sessions = request.app.state.sessions
    if session_id not in sessions:
        raise HTTPException(status_code=404, detail="Session not found")
    orch = sessions[session_id].get("orchestrator")
    if orch is None:
        raise HTTPException(status_code=400, detail="No orchestrator for session")
    return orch


# ──────────────────────────── PDF via reportlab ───────────────────────────────

def _pdf_via_reportlab(md_content: str) -> bytes | None:
    """Pure-Python PDF via reportlab — works on all platforms with no extra tools."""
    try:
        from reportlab.lib.pagesizes import A4
        from reportlab.lib.styles import getSampleStyleSheet, ParagraphStyle
        from reportlab.lib.units import cm
        from reportlab.lib import colors
        from reportlab.platypus import SimpleDocTemplate, Paragraph, Spacer, Table, TableStyle, HRFlowable

        buf = io.BytesIO()
        doc = SimpleDocTemplate(
            buf, pagesize=A4,
            leftMargin=2.5*cm, rightMargin=2.5*cm,
            topMargin=2.5*cm, bottomMargin=2.5*cm,
            title="Document",
        )
        styles = getSampleStyleSheet()
        NAVY   = colors.HexColor("#1F3964")
        BLUE   = colors.HexColor("#2563EB")
        LGREY  = colors.HexColor("#EEF2FA")

        h1_style  = ParagraphStyle("H1",  parent=styles["Normal"],
                                   fontName="Helvetica-Bold",   fontSize=15,
                                   textColor=NAVY, spaceBefore=18, spaceAfter=8, leading=20)
        h2_style  = ParagraphStyle("H2",  parent=styles["Normal"],
                                   fontName="Helvetica-Bold",   fontSize=12,
                                   textColor=NAVY, spaceBefore=12, spaceAfter=4, leading=16)
        h3_style  = ParagraphStyle("H3",  parent=styles["Normal"],
                                   fontName="Helvetica-BoldOblique", fontSize=10,
                                   textColor=NAVY, spaceBefore=8,  spaceAfter=3, leading=14)
        body_style = ParagraphStyle("Body", parent=styles["Normal"],
                                    fontName="Helvetica", fontSize=9.5,
                                    spaceAfter=4, leading=14, textColor=colors.HexColor("#1a1a1a"))
        bullet_style = ParagraphStyle("Bullet", parent=body_style,
                                      leftIndent=14, bulletIndent=4, spaceBefore=1)

        story: list = []
        in_table: list[list[str]] = []

        def flush_table():
            if not in_table:
                return
            ncols = max(len(r) for r in in_table)
            padded = [row + [""] * (ncols - len(row)) for row in in_table]
            ts = TableStyle([
                ("BACKGROUND",    (0, 0), (-1, 0), NAVY),
                ("TEXTCOLOR",     (0, 0), (-1, 0), colors.white),
                ("FONTNAME",      (0, 0), (-1, 0), "Helvetica-Bold"),
                ("FONTSIZE",      (0, 0), (-1, -1), 8),
                ("ROWBACKGROUNDS",(0, 1), (-1, -1), [colors.white, LGREY]),
                ("GRID",          (0, 0), (-1, -1), 0.4, colors.HexColor("#cccccc")),
                ("VALIGN",        (0, 0), (-1, -1), "TOP"),
                ("LEFTPADDING",   (0, 0), (-1, -1), 5),
                ("RIGHTPADDING",  (0, 0), (-1, -1), 5),
                ("TOPPADDING",    (0, 0), (-1, -1), 3),
                ("BOTTOMPADDING", (0, 0), (-1, -1), 3),
            ])
            tbl = Table(padded, repeatRows=1, hAlign="LEFT")
            tbl.setStyle(ts)
            story.append(tbl)
            story.append(Spacer(1, 8))
            in_table.clear()

        def safe_html(t: str) -> str:
            return (t.replace("&", "&amp;")
                     .replace("<", "&lt;")
                     .replace(">", "&gt;")
                     .replace("**", "<b>", 1).replace("**", "</b>", 1)
                     .replace("*",  "<i>", 1).replace("*",  "</i>", 1))

        for line in (md_content or "").split("\n"):
            t = line.rstrip()
            if not t:
                flush_table()
                story.append(Spacer(1, 3))
                continue
            if t.startswith("|"):
                # Markdown table row
                sep = set(t.replace("|","").replace("-","").replace(":","").replace(" ",""))
                if not sep:
                    continue  # separator row
                cells = [c.strip() for c in t.split("|") if c.strip()]
                in_table.append(cells)
                continue
            flush_table()
            if t.startswith("# "):
                story.append(Paragraph(safe_html(t[2:]), h1_style))
                story.append(HRFlowable(width="100%", thickness=1.5, color=BLUE, spaceAfter=6))
            elif t.startswith("## "):
                story.append(Paragraph(safe_html(t[3:]), h2_style))
            elif t.startswith("### "):
                story.append(Paragraph(safe_html(t[4:]), h3_style))
            elif t.startswith("- ") or t.startswith("* "):
                story.append(Paragraph(
                    "<bullet>&bull;</bullet> " + safe_html(t[2:]),
                    bullet_style,
                ))
            elif t.startswith("---"):
                story.append(HRFlowable(width="100%", thickness=0.5, color=colors.HexColor("#cccccc"), spaceAfter=4))
            else:
                story.append(Paragraph(safe_html(t), body_style))

        flush_table()
        doc.build(story)
        return buf.getvalue()
    except Exception as exc:
        import traceback
        traceback.print_exc()
        return None


# ──────────────────────────── PDF via pandoc+LaTeX ────────────────────────────

def _pdf_via_pandoc(md_path: Path, pdf_path: Path) -> bool:
    """pandoc + installed LaTeX engine → PDF. Optional enhancement."""
    for engine in PDF_ENGINES:
        if shutil.which(engine) is None:
            continue
        try:
            r = subprocess.run(
                ["pandoc", str(md_path), "-o", str(pdf_path),
                 "--pdf-engine=" + engine,
                 "-V", "geometry:margin=2.5cm",
                 "-V", "fontsize=11pt",
                 "--highlight-style=tango",
                 "--standalone"],
                capture_output=True, timeout=90,
            )
            if r.returncode == 0 and pdf_path.exists() and pdf_path.stat().st_size > 0:
                return True
        except Exception:
            pass
    return False


# ──────────────────────────── DOCX helpers ───────────────────────────────────

def _docx_via_pandoc(md_path: Path, docx_path: Path) -> bool:
    try:
        r = subprocess.run(
            ["pandoc", str(md_path), "-o", str(docx_path), "--standalone"],
            capture_output=True, timeout=60,
        )
        return r.returncode == 0 and docx_path.exists() and docx_path.stat().st_size > 0
    except Exception:
        return False


def _docx_via_python_docx(md_content: str) -> bytes | None:
    try:
        from docx import Document as DocxDocument
        from docx.shared import Pt, RGBColor
        d = DocxDocument()
        d.styles["Normal"].font.name = "Arial"
        d.styles["Normal"].font.size = Pt(11)
        NAVY = RGBColor(0x1F, 0x39, 0x64)
        for line in (md_content or "").split("\n"):
            t = line.rstrip()
            if not t:
                d.add_paragraph("")
                continue
            if t.startswith("### "):
                h = d.add_heading(t[4:], level=3)
                if h.runs: h.runs[0].font.color.rgb = NAVY
            elif t.startswith("## "):
                h = d.add_heading(t[3:], level=2)
                if h.runs: h.runs[0].font.color.rgb = NAVY
            elif t.startswith("# "):
                h = d.add_heading(t[2:], level=1)
                if h.runs: h.runs[0].font.color.rgb = NAVY
            elif t.startswith("- ") or t.startswith("* "):
                d.add_paragraph(t[2:], style="List Bullet")
            else:
                d.add_paragraph(t)
        buf = io.BytesIO()
        d.save(buf)
        return buf.getvalue()
    except Exception:
        return None


def _docx_html_fallback(md_content: str) -> bytes:
    try:
        import markdown as md_lib
        body = md_lib.markdown(md_content or "", extensions=["tables", "fenced_code"])
    except ImportError:
        body = "<pre>" + (md_content or "").replace("&", "&amp;").replace("<", "&lt;") + "</pre>"
    html = (
        "<!DOCTYPE html>"
        "<html xmlns:o=\'urn:schemas-microsoft-com:office:office\'"
        " xmlns:w=\'urn:schemas-microsoft-com:office:word\'"
        " xmlns=\'http://www.w3.org/TR/REC-html40\'>"
        "<head><meta charset=\'UTF-8\'><style>"
        "body{font-family:Arial,sans-serif;font-size:11pt;margin:2.5cm;line-height:1.5}"
        "h1{color:#1F3964;font-size:16pt;border-bottom:2px solid #1F3964;padding-bottom:4px}"
        "h2{color:#1F3964;font-size:13pt}h3{color:#1F3964;font-size:11pt}"
        "table{border-collapse:collapse;width:100%;font-size:9pt}"
        "th{background:#1F3964;color:#fff;padding:4px 8px;border:1px solid #ccc}"
        "td{border:1px solid #ccc;padding:4px 8px}"
        "ul,ol{padding-left:22px}li{margin:2px 0}p{margin:6px 0}"
        "</style></head><body>" + body + "</body></html>"
    )
    return html.encode("utf-8")


# ──────────────────────────── Shared generators ──────────────────────────────

def _generate_pdf(md_content: str) -> bytes | None:
    # Strategy 1: reportlab (pure Python — always available if installed)
    pdf = _pdf_via_reportlab(md_content)
    if pdf:
        return pdf
    # Strategy 2: pandoc + LaTeX (optional, higher quality)
    if _pandoc_available():
        with tempfile.TemporaryDirectory() as d:
            tmp = Path(d)
            md_path  = tmp / "doc.md"
            pdf_path = tmp / "doc.pdf"
            md_path.write_text(md_content, encoding="utf-8")
            if _pdf_via_pandoc(md_path, pdf_path):
                return pdf_path.read_bytes()
    return None


def _generate_docx(md_content: str) -> bytes | None:
    # Strategy 1: pandoc
    if _pandoc_available():
        with tempfile.TemporaryDirectory() as d:
            tmp = Path(d)
            md_path   = tmp / "doc.md"
            docx_path = tmp / "doc.docx"
            md_path.write_text(md_content, encoding="utf-8")
            if _docx_via_pandoc(md_path, docx_path):
                return docx_path.read_bytes()
    # Strategy 2: python-docx
    result = _docx_via_python_docx(md_content)
    if result:
        return result
    # Strategy 3: HTML-as-Word
    return _docx_html_fallback(md_content)


# ──────────────────────────── Routes ─────────────────────────────────────────

@router.get("/export/pandoc-available")
async def pandoc_available():
    return {"available": _pandoc_available(), "pdf_engines": [e for e in PDF_ENGINES if shutil.which(e)]}


@router.post("/session/{session_id}/export/{doc_id}/pdf")
async def export_pdf_session(session_id: str, doc_id: str, request: Request):
    orch = _get_orch(request, session_id)
    ver  = orch.registry.get_latest(doc_id)
    if not ver:
        raise HTTPException(status_code=404, detail="No content for " + doc_id)
    sessions = request.app.state.sessions
    pi   = sessions[session_id].get("project_info") or {}
    proj = (pi.get("project_name") or pi.get("projectName") or "project").replace(" ", "_")
    dal  = pi.get("dal_level") or pi.get("dalLevel", "X")
    pdf  = _generate_pdf(ver.content or "")
    if not pdf:
        raise HTTPException(status_code=500, detail="PDF generation failed. Install reportlab: pip install reportlab")
    filename = doc_id + "_" + proj + "_DAL" + dal + ".pdf"
    return Response(content=pdf, media_type="application/pdf",
                    headers={"Content-Disposition": 'attachment; filename="' + filename + '"'})


@router.post("/session/{session_id}/export/{doc_id}/docx-pandoc")
async def export_docx_session(session_id: str, doc_id: str, request: Request):
    orch = _get_orch(request, session_id)
    ver  = orch.registry.get_latest(doc_id)
    if not ver:
        raise HTTPException(status_code=404, detail="No content for " + doc_id)
    sessions = request.app.state.sessions
    pi   = sessions[session_id].get("project_info") or {}
    proj = (pi.get("project_name") or pi.get("projectName") or "project").replace(" ", "_")
    dal  = pi.get("dal_level") or pi.get("dalLevel", "X")
    docx = _generate_docx(ver.content or "")
    if not docx:
        raise HTTPException(status_code=500, detail="DOCX generation failed.")
    filename = doc_id + "_" + proj + "_DAL" + dal + ".docx"
    media = "application/vnd.openxmlformats-officedocument.wordprocessingml.document"
    return Response(content=docx, media_type=media,
                    headers={"Content-Disposition": 'attachment; filename="' + filename + '"'})


@router.post("/export/from-markdown/pdf")
async def export_markdown_to_pdf(request: Request):
    body      = await request.json()
    md        = body.get("content", "")
    filename  = body.get("filename", "document.pdf")
    pdf = _generate_pdf(md)
    if not pdf:
        raise HTTPException(status_code=500, detail="PDF generation failed. Run: pip install reportlab")
    return Response(content=pdf, media_type="application/pdf",
                    headers={"Content-Disposition": 'attachment; filename="' + filename + '"'})


@router.post("/export/from-markdown/docx")
async def export_markdown_to_docx(request: Request):
    body      = await request.json()
    md        = body.get("content", "")
    filename  = body.get("filename", "document.docx")
    docx = _generate_docx(md)
    if not docx:
        raise HTTPException(status_code=500, detail="DOCX generation failed.")
    media = "application/vnd.openxmlformats-officedocument.wordprocessingml.document"
    return Response(content=docx, media_type=media,
                    headers={"Content-Disposition": 'attachment; filename="' + filename + '"'})
