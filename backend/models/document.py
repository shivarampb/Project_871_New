from __future__ import annotations
from datetime import datetime
from typing import Literal
from pydantic import BaseModel

DocStatus = Literal["pending", "generating", "awaiting_approval", "approved", "rejected", "failed", "invalidated", "skipped"]

class DocumentVersion(BaseModel):
    version: int
    content: str
    summary: str = ""
    approved_at: datetime | None = None
    rejected_at: datetime | None = None
    rejection_feedback: str | None = None

class DocState(BaseModel):
    doc_id: str
    status: DocStatus = "pending"
    versions: list[DocumentVersion] = []
    current_version: int = 0

    @property
    def latest(self) -> DocumentVersion | None:
        if not self.versions:
            return None
        return max(self.versions, key=lambda v: v.version)

class ApproveRequest(BaseModel):
    content: str | None = None   # None = use streamed content as-is

class RejectRequest(BaseModel):
    feedback: str = ""

class ManualEntryRequest(BaseModel):
    content: str
    force_accept: bool = False

class GenerateRequest(BaseModel):
    selected_docs: list[str]
    project_info: dict | None = None  # if None, use session's existing project_info
