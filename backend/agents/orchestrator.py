"""
Orchestrator Agent — coordinates wave-based document generation with approval gates.
One instance per session. Never shared between sessions.
"""
from __future__ import annotations
import asyncio
import logging
from dataclasses import dataclass, field
from typing import AsyncIterator

from agents.base_agent import GenerationContext
from agents.context_registry import ContextRegistry
from agents.air_gap import AirGapWrapper
from services.checkpoint_store import CheckpointStore

logger = logging.getLogger(__name__)

# Import all DO-178C agents
from agents.stage1.psac_agent  import PSACAgent
from agents.stage1.sdp_agent   import SDPAgent
from agents.stage1.svp_agent   import SVPAgent
from agents.stage1.scmp_agent  import SCMPAgent
from agents.stage1.sqap_agent  import SQAPAgent
from agents.stage1.srs_agent   import SRSAgent
from agents.stage1.scs_agent   import SCSAgent
from agents.stage1.sds_agent   import SDSAgent
from agents.stage4.seci_agent  import SECIAgent
from agents.stage4.sci_agent   import SCIAgent
from agents.stage4.ivvr_agent  import IVVRAgent
from agents.stage4.sas_agent   import SASAgent

# Import all DO-254 agents
from agents.do254.phac_agent   import PHACAgent
from agents.do254.hrs_agent    import HRSAgent
from agents.do254.hdp_agent    import HDPAgent
from agents.do254.hvp_agent    import HVPAgent
from agents.do254.hcmp_agent   import HCMPAgent
from agents.do254.hqap_agent   import HQAPAgent
from agents.do254.hics_agent   import HICSAgent
from agents.do254.hds_agent    import HDSAgent
from agents.do254.htr_agent    import HTRAgent
from agents.do254.hhci_agent   import HHCIAgent
from agents.do254.hwci_agent   import HWCIAgent
from agents.do254.has_agent    import HASAgent

ALL_AGENTS = [
    # DO-178C Stage 1
    PSACAgent(), SDPAgent(), SVPAgent(), SCMPAgent(), SQAPAgent(),
    SRSAgent(), SCSAgent(), SDSAgent(),
    # DO-178C Stage 4
    SECIAgent(), SCIAgent(), IVVRAgent(), SASAgent(),
    # DO-254 Stage 1
    PHACAgent(), HRSAgent(), HDPAgent(), HVPAgent(),
    HCMPAgent(), HQAPAgent(), HICSAgent(), HDSAgent(),
    # DO-254 Stage 4
    HTRAgent(), HHCIAgent(), HWCIAgent(), HASAgent(),
]

AGENT_MAP = {a.doc_id: a for a in ALL_AGENTS}


@dataclass
class OrchestratorEvent:
    type: str                         # doc_start | chunk | doc_done | approval_required | doc_approved | doc_rejected | doc_failed | wave_start | session_complete | session_resumed | doc_invalidated | clarification_needed
    doc_id: str = ""
    text: str = ""
    wave: int = 0
    docs: list[str] = field(default_factory=list)
    attempt: int = 1
    max_attempts: int = 3
    next_blocked: list[str] = field(default_factory=list)
    error: str = ""
    has_partial: bool = False
    already_approved: list[str] = field(default_factory=list)
    version: int = 0
    invalidated: list[str] = field(default_factory=list)
    reason: str = ""
    # Mid-generation clarification fields
    missing: list[str] = field(default_factory=list)
    questions: list[dict] = field(default_factory=list)


class OrchestratorAgent:
    """One instance per session. Thread-safe within a single asyncio event loop."""

    def __init__(self, session_id: str, project_info, input_doc_texts: dict,
                 llm_config: dict, project_name: str = ""):
        self.session_id = session_id
        self.project_info = project_info
        self.input_doc_texts = input_doc_texts
        self.llm_config = llm_config
        self.registry = ContextRegistry()
        self.checkpoint = CheckpointStore(session_id, project_name or project_info.project_name)
        self._approval_events: dict[str, asyncio.Event] = {}
        self._approval_results: dict[str, dict] = {}   # doc_id -> {content, approved}
        self._rejection_queues: dict[str, asyncio.Queue] = {}
        self._event_queue: asyncio.Queue[OrchestratorEvent | None] = asyncio.Queue()
        self._air_gap = AirGapWrapper()
        self._attempt_counts: dict[str, int] = {}
        # Mid-generation clarification
        self._clarification_events: dict[str, asyncio.Event] = {}
        self._clarification_answers: dict[str, dict] = {}

    # ──────────────────────────────── Planning ────────────────────────────────

    def plan_generation(self, selected_docs: list[str]) -> "ExecutionPlan":
        """Build wave-based execution plan filtered by DAL level and selected docs."""
        from models.session import ExecutionPlan, ExecutionWave
        dal = self.project_info.dal_level

        # Filter to eligible agents
        eligible = [
            a for a in ALL_AGENTS
            if a.doc_id in selected_docs and dal in a.dal_requirements
        ]

        # Topological sort by max dependency chain depth
        def depth(agent) -> int:
            if not agent.dependencies:
                return 0
            dep_agents = [AGENT_MAP[d] for d in agent.dependencies if d in AGENT_MAP]
            if not dep_agents:
                return 0
            return 1 + max(depth(d) for d in dep_agents)

        depths = {a.doc_id: depth(a) for a in eligible}
        max_depth = max(depths.values()) if depths else 0

        waves = []
        for d in range(max_depth + 1):
            wave_docs = [a.doc_id for a in eligible if depths[a.doc_id] == d]
            if wave_docs:
                waves.append(ExecutionWave(wave_index=d, doc_ids=wave_docs))

        return ExecutionPlan(
            waves=waves,
            dal_level=dal,
            selected_docs=selected_docs,
        )

    # ──────────────────────────── Main run loop ───────────────────────────────

    async def run(self, plan: "ExecutionPlan") -> AsyncIterator[OrchestratorEvent]:
        """Stream orchestrator events — SEQUENTIAL: one document at a time."""
        # Restore checkpoint
        restored = self.checkpoint.restore()
        if restored:
            self.registry.restore_from_checkpoint(restored)
            approved_ids = list(restored.keys())
            yield OrchestratorEvent(type="session_resumed", already_approved=approved_ids)
            plan = plan.skip(set(approved_ids))

        for wave in plan.waves:
            # Initialise approval events for all wave docs up-front
            for doc_id in wave.doc_ids:
                self._approval_events[doc_id] = asyncio.Event()
                self._attempt_counts[doc_id] = 0

            yield OrchestratorEvent(type="wave_start", wave=wave.wave_index, docs=wave.doc_ids)

            # ── SEQUENTIAL: process one document at a time ──────────────────
            for doc_id in wave.doc_ids:
                asyncio.create_task(self._run_doc(doc_id))

                # Drain the event queue until THIS specific doc is approved / failed / skipped
                while not self._approval_events[doc_id].is_set():
                    try:
                        event = await asyncio.wait_for(self._event_queue.get(), timeout=1.0)
                        yield event
                    except asyncio.TimeoutError:
                        pass  # re-check on next iteration
            # ────────────────────────────────────────────────────────────────

        yield OrchestratorEvent(type="session_complete")

    async def _run_doc(self, doc_id: str, feedback: str | None = None, attempt: int = 1) -> None:
        from services.llm_service import LLMService
        llm = LLMService(self.llm_config)

        context = GenerationContext(
            project_info=self.project_info,
            input_doc_texts=self.input_doc_texts,
            registry=self.registry,
            llm_service=llm,
            attempt_number=attempt,
            rejection_feedback=feedback,
        )

        agent = AGENT_MAP.get(doc_id)
        if not agent:
            await self._event_queue.put(OrchestratorEvent(
                type="doc_failed", doc_id=doc_id, error=f"Unknown agent: {doc_id}"
            ))
            self._approval_events[doc_id].set()
            return

        # ── Per-document clarification check ────────────────────────────────
        from services.input_collector import InputCollector, DOC_REQUIRED_FIELDS, _is_empty
        doc_specific = DOC_REQUIRED_FIELDS.get(doc_id, [])
        if doc_specific:
            try:
                pi_dict = self.project_info.model_dump()
            except Exception:
                pi_dict = {}
            missing_now = [f for f in doc_specific if _is_empty(pi_dict.get(f))]
            if missing_now:
                collector = InputCollector([doc_id])
                questions = collector.ask_user_inputs(missing_now)
                self._clarification_events[doc_id] = asyncio.Event()
                await self._event_queue.put(OrchestratorEvent(
                    type="clarification_needed",
                    doc_id=doc_id,
                    missing=missing_now,
                    questions=questions,
                ))
                try:
                    await asyncio.wait_for(
                        self._clarification_events[doc_id].wait(), timeout=300
                    )
                except asyncio.TimeoutError:
                    pass  # proceed with whatever we have

                # Rebuild context with updated project_info
                context = GenerationContext(
                    project_info=self.project_info,
                    input_doc_texts=self.input_doc_texts,
                    registry=self.registry,
                    llm_service=context.llm_service,
                    attempt_number=attempt,
                    rejection_feedback=feedback,
                )
        # ────────────────────────────────────────────────────────────────────

        await self._event_queue.put(OrchestratorEvent(type="doc_start", doc_id=doc_id, attempt=attempt))

        async def stream_cb(chunk: str):
            await self._event_queue.put(OrchestratorEvent(type="chunk", doc_id=doc_id, text=chunk))

        result = await self._air_gap.execute(agent, context, stream_cb)

        if result.success:
            # Determine which docs are blocked waiting on this one
            next_blocked = [
                a.doc_id for a in ALL_AGENTS
                if doc_id in a.dependencies
            ]
            await self._event_queue.put(OrchestratorEvent(type="doc_done", doc_id=doc_id))
            await self._event_queue.put(OrchestratorEvent(
                type="approval_required",
                doc_id=doc_id,
                next_blocked=next_blocked,
                attempt=attempt,
            ))
            # Store buffered content for approval
            self._approval_results[doc_id] = {
                "content": result.content,
                "summary": result.summary,
            }
        else:
            self.checkpoint.save_failed(doc_id, result.error, result.partial_content)
            await self._event_queue.put(OrchestratorEvent(
                type="doc_failed",
                doc_id=doc_id,
                error=result.error,
                has_partial=bool(result.partial_content),
            ))
            self._approval_events[doc_id].set()  # unblock so wave can continue

    # ─────────────────────────── Approval gate ───────────────────────────────

    async def approve(self, doc_id: str, content: str | None = None) -> dict:
        """User approves a document. Writes to registry + checkpoint."""
        from services.llm_service import LLMService
        buffered = self._approval_results.get(doc_id, {})
        final_content = content if content is not None else buffered.get("content", "")
        summary = buffered.get("summary", "")

        # If user edited content, regenerate summary
        if content is not None and content != buffered.get("content", ""):
            llm = LLMService(self.llm_config)
            agent = AGENT_MAP.get(doc_id)
            if agent:
                try:
                    summary = await agent.generate_summary(final_content, llm)
                except Exception:
                    summary = final_content[:300]

        version = self.registry.set(doc_id, final_content, summary)
        self.checkpoint.save(doc_id, final_content, summary, version)
        self._approval_events[doc_id].set()

        next_wave = [
            a.doc_id for a in ALL_AGENTS
            if doc_id in a.dependencies
            and self.registry.all_present(
                [d for d in a.dependencies if d != doc_id]
            )
        ]
        await self._event_queue.put(OrchestratorEvent(
            type="doc_approved", doc_id=doc_id, version=version
        ))
        return {"version": version, "next_wave": next_wave}

    async def reject(self, doc_id: str, feedback: str = "") -> dict:
        """User rejects a document. Re-queues for regeneration."""
        current = self._attempt_counts.get(doc_id, 0)
        if current >= 3:
            return {"exhausted": True, "attempt": current}
        new_attempt = current + 1
        self._attempt_counts[doc_id] = new_attempt
        self._approval_events[doc_id] = asyncio.Event()  # fresh gate for re-run
        asyncio.create_task(self._run_doc(doc_id, feedback=feedback, attempt=new_attempt))
        await self._event_queue.put(OrchestratorEvent(
            type="doc_rejected", doc_id=doc_id, attempt=new_attempt, max_attempts=3
        ))
        return {"exhausted": False, "attempt": new_attempt}

    async def approve_manual(self, doc_id: str, content: str) -> dict:
        """Accept manually-entered content after validation."""
        agent = AGENT_MAP.get(doc_id)
        issues = []
        if agent:
            val = await agent.validate_output(content)
            if not val.passed:
                return {"valid": False, "issues": val.issues}
        from services.llm_service import LLMService
        llm = LLMService(self.llm_config)
        summary = ""
        if agent:
            try:
                summary = await agent.generate_summary(content, llm)
            except Exception:
                summary = content[:300]
        version = self.registry.set(doc_id, content, summary)
        self.checkpoint.save(doc_id, content, summary, version)
        self._approval_events[doc_id].set()
        await self._event_queue.put(OrchestratorEvent(
            type="doc_approved", doc_id=doc_id, version=version
        ))
        return {"valid": True, "version": version}

    def cascade_invalidate(self, doc_id: str) -> list[str]:
        """BFS over reversed dependency graph. Returns all invalidated doc_ids."""
        to_invalidate: list[str] = []
        queue = [doc_id]
        while queue:
            current = queue.pop(0)
            if current not in to_invalidate:
                to_invalidate.append(current)
                dependents = [a.doc_id for a in ALL_AGENTS if current in a.dependencies]
                queue.extend([d for d in dependents if d not in to_invalidate])

        for d in to_invalidate:
            self.registry.remove(d)
            self.checkpoint.mark_invalidated(d)
            if d in self._approval_events:
                self._approval_events[d] = asyncio.Event()  # reset gate
            self._attempt_counts[d] = 0

        return to_invalidate

    async def reopen(self, doc_id: str) -> dict:
        """Re-open approved doc. Triggers cascading invalidation and restarts generation."""
        invalidated = self.cascade_invalidate(doc_id)
        asyncio.create_task(self._run_doc(doc_id, attempt=1))
        for d in invalidated:
            await self._event_queue.put(OrchestratorEvent(
                type="doc_invalidated", doc_id=d, reason=f"{doc_id} was re-opened"
            ))
        return {"invalidated": invalidated}

    async def skip(self, doc_id: str) -> dict:
        """Skip a document without writing to registry."""
        self._approval_events.setdefault(doc_id, asyncio.Event()).set()
        await self._event_queue.put(OrchestratorEvent(type="doc_approved", doc_id=doc_id, version=0))
        return {"skipped": doc_id}

    async def provide_clarification(self, doc_id: str, answers: dict) -> None:
        """Called by the API when the user provides mid-generation clarification answers."""
        from models.project import ProjectInfo
        try:
            pi_dict = self.project_info.model_dump()
        except Exception:
            pi_dict = {}
        for field, value in answers.items():
            if value and str(value).strip():
                v = str(value).strip()
                if field == "dal_level":
                    v = v.upper()
                pi_dict[field] = v
        try:
            self.project_info = ProjectInfo(
                **{k: v for k, v in pi_dict.items() if k in ProjectInfo.model_fields}
            )
        except Exception:
            pass
        self._clarification_answers[doc_id] = answers
        if doc_id in self._clarification_events:
            self._clarification_events[doc_id].set()

    def get_buffered_content(self, doc_id: str) -> str:
        """Return the buffered generated content (before approval)."""
        return self._approval_results.get(doc_id, {}).get("content", "")

    def get_status(self) -> dict:
        """Return current status of all docs."""
        status = {}
        for agent in ALL_AGENTS:
            doc_id = agent.doc_id
            if doc_id in self.registry.list_approved():
                status[doc_id] = "approved"
            elif doc_id in self._approval_results:
                status[doc_id] = "awaiting_approval"
            elif self._approval_events.get(doc_id) and not self._approval_events[doc_id].is_set():
                status[doc_id] = "generating"
            else:
                status[doc_id] = "pending"
        return status
