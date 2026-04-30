"""
doc_builder.py — Generate professional Word (.docx) documents in the
Data Patterns DO-178C template style using python-docx.
"""
from __future__ import annotations
import io
import re
import shutil
from datetime import date, datetime
from pathlib import Path

from docx import Document
from docx.shared import Pt, Cm, RGBColor
from docx.enum.text import WD_ALIGN_PARAGRAPH
from docx.oxml.ns import qn
from docx.oxml import OxmlElement

NAVY       = RGBColor(0x1F, 0x39, 0x64)
LIGHT_BLUE = RGBColor(0xD9, 0xE2, 0xF3)
WHITE      = RGBColor(0xFF, 0xFF, 0xFF)
BLACK      = RGBColor(0x00, 0x00, 0x00)
ORANGE     = RGBColor(0xC0, 0x50, 0x00)

DOC_NUMBERS = {
    "PSAC": "DP-PSAC-001", "SDP": "DP-SDP-001", "SVP": "DP-SVP-001",
    "SRS":  "DP-SRS-001",  "SDS": "DP-SDS-001", "SCS": "DP-SCS-001",
    "SQAP": "DP-SQAP-001", "SCMP": "DP-SCMP-001",
    "SECI": "DP-SECI-001", "SCI": "DP-SCI-001",
    "SAS":  "DP-SAS-001",  "IVVR": "DP-IVVR-001",
}

DOC_TITLES = {
    "PSAC": "Plan for Software Aspects of Certification",
    "SDP":  "Software Development Plan",
    "SVP":  "Software Verification Plan",
    "SRS":  "Software Requirements Specification",
    "SDS":  "Software Design Specification",
    "SCS":  "Software Code Standards",
    "SQAP": "Software Quality Assurance Plan",
    "SCMP": "Software Configuration Management Plan",
    "SECI": "Software Environment Configuration Index",
    "SCI":  "Software Configuration Index",
    "SAS":  "Software Accomplishment Summary",
    "IVVR": "Integration, Verification and Validation Report",
}

OUTPUT_DIR = Path(__file__).parent.parent.parent / "New" / "output"
OUTPUT_DIR.mkdir(parents=True, exist_ok=True)


def _sanitize_xml(text: str) -> str:
    """Remove XML-illegal control characters that make lxml crash.

    XML 1.0 allows: #x9 | #xA | #xD | [#x20-#xD7FF] | [#xE000-#xFFFD]
    Everything else (null, 0x01-0x08, 0x0B-0x0C, 0x0E-0x1F, 0x7F, surrogates) is illegal.
    """
    import re
    return re.sub(
        r'[\x00-\x08\x0b\x0c\x0e-\x1f\x7f\ud800-\udfff]',
        '',
        text or '',
    )


def _normalize_project_info(answers: dict) -> dict:
    """Normalize project_info dict to support both snake_case and camelCase keys."""
    mapping = {
        'project_name':         'projectName',
        'aircraft_type':        'aircraftType',
        'dal_level':            'dalLevel',
        'dev_org':              'devOrg',
        'cert_authority':       'certAuthority',
        'spm_name':             'spmName',
        'sqa_name':             'sqaName',
        'der_name':             'derName',
        'programming_language': 'programmingLanguage',
        'hardware_ref':         'hardwareRef',
    }
    normalized = dict(answers)
    for snake, camel in mapping.items():
        if snake in answers and camel not in answers:
            normalized[camel] = answers[snake]
        elif camel in answers and snake not in answers:
            normalized[snake] = answers[camel]
    return normalized



def _set_cell_bg(cell, hex_color: str):
    tc   = cell._tc
    tcPr = tc.get_or_add_tcPr()
    shd  = OxmlElement("w:shd")
    shd.set(qn("w:val"), "clear")
    shd.set(qn("w:color"), "auto")
    shd.set(qn("w:fill"), hex_color)
    tcPr.append(shd)


def _set_font(run, size_pt: int, bold: bool = False, color: RGBColor | None = None, italic: bool = False):
    run.font.name   = "Arial"
    run.font.size   = Pt(size_pt)
    run.font.bold   = bold
    run.font.italic = italic
    if color:
        run.font.color.rgb = color


def _add_heading(doc: Document, text: str, level: int):
    p = doc.add_paragraph()
    p.clear()
    if level == 1:
        p.paragraph_format.space_before = Pt(10)
        p.paragraph_format.space_after  = Pt(4)
        shading = OxmlElement("w:shd")
        shading.set(qn("w:val"), "clear")
        shading.set(qn("w:color"), "auto")
        shading.set(qn("w:fill"), "D9E2F3")
        p._p.get_or_add_pPr().append(shading)
        run = p.add_run(text)
        _set_font(run, 12, bold=True, color=NAVY)
    elif level == 2:
        p.paragraph_format.space_before = Pt(8)
        p.paragraph_format.space_after  = Pt(3)
        run = p.add_run(text)
        _set_font(run, 11, bold=True, color=NAVY)
    else:
        p.paragraph_format.space_before = Pt(5)
        p.paragraph_format.space_after  = Pt(2)
        run = p.add_run(text)
        _set_font(run, 10, bold=True, italic=True, color=NAVY)
    return p


def _add_body(doc: Document, text: str, flag: bool = False):
    p   = doc.add_paragraph()
    p.paragraph_format.space_before = Pt(2)
    p.paragraph_format.space_after  = Pt(2)
    run = p.add_run(text)
    _set_font(run, 9, color=ORANGE if flag else BLACK)
    if flag:
        run.font.bold   = True
        run.font.italic = True


def _add_table_row(table, cells: list[str], header: bool = False, alt: bool = False):
    row = table.add_row()
    for i, val in enumerate(cells):
        cell      = row.cells[i]
        cell.text = ""
        p   = cell.paragraphs[0]
        run = p.add_run(val or "")
        _set_font(run, 9, bold=header, color=WHITE if header else BLACK)
        if header:
            _set_cell_bg(cell, "1F3964")
        elif alt:
            _set_cell_bg(cell, "EEF2FA")
    return row


def _add_table_from_md(doc: Document, rows: list[list[str]]):
    if not rows:
        return
    ncols = max(len(r) for r in rows)
    table = doc.add_table(rows=0, cols=ncols)
    table.style = "Table Grid"
    for i, row in enumerate(rows):
        padded = row + [""] * (ncols - len(row))
        _add_table_row(table, padded, header=(i == 0), alt=(i > 0 and i % 2 == 0))


def _add_cover(doc: Document, doc_id: str, answers: dict):
    today = date.today().strftime("%d-%b-%Y").upper()

    banner = doc.add_table(rows=2, cols=1)
    banner.style = "Table Grid"
    r0 = banner.rows[0].cells[0]
    r0.text = ""
    run = r0.paragraphs[0].add_run("DATA PATTERNS (INDIA) LIMITED")
    _set_font(run, 14, bold=True, color=WHITE)
    _set_cell_bg(r0, "1F3964")

    r1 = banner.rows[1].cells[0]
    r1.text = ""
    run = r1.paragraphs[0].add_run("Avionics Software Certification Division")
    _set_font(run, 9, color=RGBColor(0xB0, 0xC4, 0xDE))
    _set_cell_bg(r1, "1F3964")

    doc.add_paragraph("")

    t   = doc.add_paragraph()
    t.alignment = WD_ALIGN_PARAGRAPH.CENTER
    run = t.add_run(f"{DOC_TITLES.get(doc_id, doc_id)} ({doc_id})")
    _set_font(run, 18, bold=True, color=NAVY)

    sub = doc.add_paragraph()
    sub.alignment = WD_ALIGN_PARAGRAPH.CENTER
    run = sub.add_run("In Accordance with RTCA/DO-178C")
    _set_font(run, 11, italic=True, color=NAVY)

    doc.add_paragraph("")

    meta = [
        ("Document Number",   DOC_NUMBERS.get(doc_id, "")),
        ("Version / Revision", answers.get("version", "1.0")),
        ("DAL Level",          answers.get("dalLevel", "")),
        ("Project Name",       answers.get("projectName", "")),
        ("System / Component", (answers.get("description", "") or "")[:80]),
        ("Prepared By",        answers.get("spmName", "")),
        ("Reviewed By",        answers.get("sqaName", "")),
        ("Approved By",        answers.get("derName", "")),
        ("Date",               today),
        ("Classification",     "Proprietary / Controlled"),
    ]

    tbl = doc.add_table(rows=0, cols=2)
    tbl.style = "Table Grid"
    tbl.columns[0].width = Cm(5.5)

    hrow = tbl.add_row()
    for i, h in enumerate(["Field", "Value"]):
        hrow.cells[i].text = ""
        run = hrow.cells[i].paragraphs[0].add_run(h)
        _set_font(run, 9, bold=True, color=WHITE)
        _set_cell_bg(hrow.cells[i], "1F3964")

    for j, (field, val) in enumerate(meta):
        row = tbl.add_row()
        row.cells[0].text = ""
        row.cells[1].text = ""
        run0 = row.cells[0].paragraphs[0].add_run(field)
        _set_font(run0, 9, bold=True, color=NAVY)
        _set_cell_bg(row.cells[0], "D9E2F3")
        run1 = row.cells[1].paragraphs[0].add_run(str(val))
        _set_font(run1, 9, color=BLACK)
        if j % 2 == 1:
            _set_cell_bg(row.cells[1], "EEF2FA")

    doc.add_paragraph("")
    note = doc.add_paragraph()
    run  = note.add_run(
        "This document is prepared in compliance with RTCA DO-178C Software Considerations "
        "in Airborne Systems and Equipment Certification."
    )
    _set_font(run, 7, italic=True, color=RGBColor(0x60, 0x60, 0x60))


def _add_revision_history(doc: Document, answers: dict):
    doc.add_page_break()
    _add_heading(doc, "Revision History", 1)
    today = date.today().strftime("%d-%b-%Y").upper()
    tbl   = doc.add_table(rows=0, cols=4)
    tbl.style = "Table Grid"
    _add_table_row(tbl, ["Rev", "Date", "Author", "Description of Change"], header=True)
    _add_table_row(tbl, ["1.0", today, answers.get("spmName", ""), "Initial Release"])
    _add_table_row(tbl, ["", "", "", ""], alt=True)


def _add_markdown_content(doc: Document, text: str):
    lines      = (text or "").split("\n")
    table_rows: list[list[str]] = []
    in_table   = False

    def flush_table():
        nonlocal in_table
        if table_rows:
            _add_table_from_md(doc, table_rows)
            table_rows.clear()
        in_table = False

    for line in lines:
        t = line.strip()
        if not t:
            if in_table:
                flush_table()
            continue

        if t.startswith("|"):
            if set(t.replace("|", "").replace("-", "").replace(":", "").replace(" ", "")) == set():
                continue
            in_table = True
            cells = [c.strip() for c in t.split("|") if c.strip() != ""]
            table_rows.append(cells)
            continue

        if in_table:
            flush_table()

        if t.startswith("### "):
            _add_heading(doc, t[4:].replace("**", ""), 3)
        elif t.startswith("## "):
            _add_heading(doc, t[3:].replace("**", ""), 2)
        elif t.startswith("# "):
            doc.add_page_break()
            _add_heading(doc, t[2:].replace("**", ""), 1)
        elif t.startswith("- ") or t.startswith("* "):
            p   = doc.add_paragraph(style="List Bullet")
            run = p.add_run(t[2:].replace("**", ""))
            _set_font(run, 9, color=BLACK)
        elif "[Project Specific" in t:
            _add_body(doc, t.replace("**", ""), flag=True)
        else:
            _add_body(doc, t.replace("**", "").replace("*", ""))

    if in_table:
        flush_table()


def save_markdown(doc_id: str, answers: dict, content: str) -> Path:
    answers = _normalize_project_info(answers)
    proj    = (answers.get("projectName") or answers.get("project_name") or "PROJECT").replace(" ", "_").replace("/", "-")
    version = answers.get("version", "1.0").replace(".", "_")
    dal     = answers.get("dalLevel", "X")
    ts      = datetime.now().strftime("%Y%m%d_%H%M%S")

    proj_dir = OUTPUT_DIR / proj
    proj_dir.mkdir(parents=True, exist_ok=True)

    filename = f"{doc_id}_v{version}_DAL{dal}_{ts}.md"
    md_path  = proj_dir / filename

    header = (
        f"---\n"
        f"document: {doc_id}\n"
        f"title: \"{DOC_TITLES.get(doc_id, doc_id)}\"\n"
        f"project: \"{answers.get('projectName', '')}\"\n"
        f"version: \"{answers.get('version', '1.0')}\"\n"
        f"dal: \"{dal}\"\n"
        f"developer: \"{answers.get('devOrg', 'Data Patterns (India) Limited')}\"\n"
        f"generated: \"{datetime.now().isoformat()}\"\n"
        f"standard: \"RTCA/DO-178C\"\n"
        f"---\n\n"
    )

    md_path.write_text(header + content, encoding="utf-8")
    return md_path


def build_docx(doc_id: str, answers: dict, content: str) -> bytes:
    answers  = _normalize_project_info(answers)
    content  = _sanitize_xml(content or "")
    doc = Document()

    for section in doc.sections:
        section.page_height   = Cm(29.7)
        section.page_width    = Cm(21.0)
        section.top_margin    = Cm(2.5)
        section.bottom_margin = Cm(2.5)
        section.left_margin   = Cm(2.5)
        section.right_margin  = Cm(2.5)

    _add_cover(doc, doc_id, answers)
    _add_revision_history(doc, answers)
    doc.add_page_break()
    _add_markdown_content(doc, content)

    buf = io.BytesIO()
    doc.save(buf)
    return buf.getvalue()
