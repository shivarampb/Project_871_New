"""
Checkpoint Store — persists session state to disk with atomic writes.
Stores all document versions (v1, v2, v3) — never overwrites.
"""
from __future__ import annotations
import json
from datetime import datetime
from pathlib import Path

from config.settings import OUTPUT_DIR


class CheckpointStore:
    def __init__(self, session_id: str, project_name: str):
        self.session_id = session_id
        proj = (project_name or "unknown").replace(" ", "_").replace("/", "-")
        session_dir = OUTPUT_DIR / proj
        session_dir.mkdir(parents=True, exist_ok=True)
        self.path = session_dir / f"session_{session_id}.json"
        self._backup_path = session_dir / f"session_{session_id}.bak.json"

    def _load_or_empty(self) -> dict:
        if self.path.exists():
            try:
                return json.loads(self.path.read_text(encoding="utf-8"))
            except (json.JSONDecodeError, OSError):
                if self._backup_path.exists():
                    try:
                        return json.loads(self._backup_path.read_text(encoding="utf-8"))
                    except Exception:
                        pass
        return {"session_id": self.session_id, "documents": {}, "project_info": {}}

    def _atomic_write(self, state: dict) -> None:
        tmp = self.path.with_suffix(".tmp")
        tmp.write_text(json.dumps(state, indent=2, default=str), encoding="utf-8")
        # keep backup of last good state
        if self.path.exists():
            import shutil
            shutil.copy2(self.path, self._backup_path)
        tmp.replace(self.path)

    def save_project_info(self, project_info: dict) -> None:
        state = self._load_or_empty()
        state["project_info"] = project_info
        state["updated_at"] = datetime.utcnow().isoformat()
        self._atomic_write(state)

    def save(self, doc_id: str, content: str, summary: str, version: int) -> None:
        state = self._load_or_empty()
        docs = state.setdefault("documents", {})
        if doc_id not in docs:
            docs[doc_id] = {"versions": [], "status": "approved"}
        ts = datetime.utcnow().isoformat()
        docs[doc_id]["versions"].append({
            "version": version,
            "content": content,
            "summary": summary,
            "approved_at": ts,
            "rejected_at": None,
            "rejection_feedback": None,
        })
        docs[doc_id]["status"] = "approved"
        state["updated_at"] = ts
        self._atomic_write(state)

        # ── Save versioned .md file for tracking ────────────────────────────
        try:
            from datetime import datetime as _dt
            from config.settings import OUTPUT_DIR
            proj_dir = self.path.parent
            md_path  = proj_dir / f"{doc_id}_v{version}.md"
            frontmatter = (
                f"---\n"
                f"document: {doc_id}\n"
                f"version: {version}\n"
                f"approved_at: \"{ts}\"\n"
                f"session: \"{self.session_id}\"\n"
                f"---\n\n"
            )
            md_path.write_text(frontmatter + content, encoding="utf-8")
        except Exception:
            pass  # .md saving is best-effort; never block approval

    def save_failed(self, doc_id: str, error: str, partial: str | None) -> None:
        state = self._load_or_empty()
        docs = state.setdefault("documents", {})
        docs.setdefault(doc_id, {"versions": [], "status": "failed"})
        docs[doc_id]["status"] = "failed"
        docs[doc_id]["last_error"] = error
        docs[doc_id]["partial_content"] = partial
        docs[doc_id]["failed_at"] = datetime.utcnow().isoformat()
        self._atomic_write(state)

    def mark_invalidated(self, doc_id: str) -> None:
        state = self._load_or_empty()
        docs = state.setdefault("documents", {})
        if doc_id in docs:
            docs[doc_id]["status"] = "invalidated"
        self._atomic_write(state)

    def get_attempt_count(self, doc_id: str) -> int:
        state = self._load_or_empty()
        return len(state.get("documents", {}).get(doc_id, {}).get("versions", []))

    def restore(self) -> dict:
        """Return approved doc_id -> list of version dicts."""
        state = self._load_or_empty()
        result = {}
        for doc_id, data in state.get("documents", {}).items():
            if data.get("status") == "approved":
                result[doc_id] = data.get("versions", [])
        return result

    def get_full_state(self) -> dict:
        return self._load_or_empty()
