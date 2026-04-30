from __future__ import annotations
from datetime import datetime
from pydantic import BaseModel
from .document import DocState
from .project import ProjectInfo

class ExecutionWave(BaseModel):
    wave_index: int
    doc_ids: list[str]

class ExecutionPlan(BaseModel):
    waves: list[ExecutionWave]
    dal_level: str
    selected_docs: list[str]

    def skip(self, approved: set[str]) -> "ExecutionPlan":
        """Return a new plan with already-approved docs removed from waves."""
        new_waves = []
        for wave in self.waves:
            remaining = [d for d in wave.doc_ids if d not in approved]
            if remaining:
                new_waves.append(ExecutionWave(wave_index=wave.wave_index, doc_ids=remaining))
        return ExecutionPlan(waves=new_waves, dal_level=self.dal_level, selected_docs=self.selected_docs)

class SessionState(BaseModel):
    session_id: str
    project_info: ProjectInfo = ProjectInfo()
    input_doc_texts: dict[str, str] = {}
    documents: dict[str, DocState] = {}
    created_at: datetime = datetime.utcnow()
    updated_at: datetime = datetime.utcnow()
    current_wave: int = 0
