"""
Extract plain text from uploaded documents (DOCX, PDF, TXT, MD).
"""
from __future__ import annotations
import io
from pathlib import Path


def extract_text(filename: str, data: bytes) -> str:
    """Return plain text from file bytes. filename used to detect type."""
    ext = Path(filename).suffix.lower()
    if ext in (".txt", ".md"):
        return data.decode("utf-8", errors="replace")
    elif ext == ".docx":
        return _from_docx(data)
    elif ext == ".pdf":
        return _from_pdf(data)
    else:
        try:
            return data.decode("utf-8", errors="replace")
        except Exception:
            return ""


def _from_docx(data: bytes) -> str:
    try:
        from docx import Document
        doc = Document(io.BytesIO(data))
        return "\n".join(p.text for p in doc.paragraphs if p.text.strip())
    except Exception as e:
        return f"[DOCX extraction error: {e}]"


def _from_pdf(data: bytes) -> str:
    try:
        import pdfminer.high_level as pdfm
        return pdfm.extract_text(io.BytesIO(data)) or ""
    except ImportError:
        pass
    try:
        import pypdf
        reader = pypdf.PdfReader(io.BytesIO(data))
        return "\n".join(page.extract_text() or "" for page in reader.pages)
    except ImportError:
        pass
    return "[PDF extraction requires pdfminer.six or pypdf]"
