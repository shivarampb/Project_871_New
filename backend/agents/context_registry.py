"""
Context Registry — single source of truth for all approved documents.
Supports full and summary context modes, versioning, and cascading invalidation.
"""
from __future__ import annotations
from dataclasses import dataclass, field
from datetime import datetime


@dataclass
class DocumentVersion:
    version: int
    content: str
    summary: str = ""
    approved_at: datetime = field(default_factory=datetime.utcnow)


@dataclass
class ApprovedDocument:
    doc_id: str
    versions: list[DocumentVersion] = field(default_factory=list)
    created_at: datetime = field(default_factory=datetime.utcnow)

    @property
    def latest(self) -> DocumentVersion | None:
        if not self.versions:
            return None
        return max(self.versions, key=lambda v: v.version)


class ContextRegistry:
    def __init__(self):
        self._store: dict[str, ApprovedDocument] = {}

    def set(self, doc_id: str, content: str, summary: str = "") -> int:
        """Add a new version. Returns the assigned version number."""
        if doc_id not in self._store:
            self._store[doc_id] = ApprovedDocument(doc_id=doc_id)
        existing = self._store[doc_id]
        version_num = (existing.latest.version + 1) if existing.latest else 1
        existing.versions.append(DocumentVersion(
            version=version_num,
            content=content,
            summary=summary,
        ))
        return version_num

    def remove(self, doc_id: str) -> None:
        self._store.pop(doc_id, None)

    def get_latest(self, doc_id: str) -> DocumentVersion | None:
        doc = self._store.get(doc_id)
        return doc.latest if doc else None

    def get_version(self, doc_id: str, version: int) -> DocumentVersion | None:
        doc = self._store.get(doc_id)
        if not doc:
            return None
        return next((v for v in doc.versions if v.version == version), None)

    def get_all_versions(self, doc_id: str) -> list[DocumentVersion]:
        doc = self._store.get(doc_id)
        return doc.versions if doc else []

    def get_dependency_context(self, dep_specs: list) -> str:
        """Build dependency context string for prompt injection."""
        from agents.base_agent import DepSpec
        sections = []
        for dep in dep_specs:
            ver = self.get_latest(dep.doc_id)
            if ver:
                if dep.context_mode == "summary":
                    text = ver.summary or ver.content[:400]
                else:
                    text = ver.content[:8000]
                sections.append(
                    f"--- {dep.doc_id} (approved v{ver.version}) ---\n{text}"
                )
        return "\n\n".join(sections)

    def all_present(self, doc_ids: list[str]) -> bool:
        return all(doc_id in self._store for doc_id in doc_ids)

    def list_approved(self) -> list[str]:
        return list(self._store.keys())

    def restore_from_checkpoint(self, checkpoint_data: dict) -> None:
        """Pre-populate from checkpoint restore data."""
        for doc_id, versions in checkpoint_data.items():
            self._store[doc_id] = ApprovedDocument(doc_id=doc_id)
            for v in versions:
                self._store[doc_id].versions.append(DocumentVersion(
                    version=v["version"],
                    content=v["content"],
                    summary=v.get("summary", ""),
                ))
