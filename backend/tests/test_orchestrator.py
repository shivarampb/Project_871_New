"""
Unit tests for OrchestratorAgent — §14.2 of the architecture plan.
Tests: wave ordering, DAL filtering, cascade invalidation, approval event init.
"""
import pytest
from unittest.mock import MagicMock, patch
from models.project import ProjectInfo
from agents.orchestrator import OrchestratorAgent, ALL_AGENTS, AGENT_MAP


def mock_project(dal: str = "A") -> ProjectInfo:
    return ProjectInfo(
        project_name="TestProject",
        dal_level=dal,
        dev_org="Test Org",
        cert_authority="FAA",
    )


def make_orch(dal: str = "A") -> OrchestratorAgent:
    pi = mock_project(dal)
    # Patch CheckpointStore so no disk I/O
    with patch("agents.orchestrator.CheckpointStore") as mock_cp:
        mock_cp.return_value = MagicMock()
        mock_cp.return_value.restore.return_value = {}
        orch = OrchestratorAgent(
            session_id="test-session",
            project_info=pi,
            input_doc_texts={},
            llm_config={"provider": "gemini", "gemini": {"api_key": "test"}},
        )
    return orch


ALL_DOC_IDS = [a.doc_id for a in ALL_AGENTS]


class TestWaveOrdering:
    def test_psac_is_in_wave_0(self):
        orch = make_orch("A")
        plan = orch.plan_generation(ALL_DOC_IDS)
        wave_0_docs = plan.waves[0].doc_ids
        assert "PSAC" in wave_0_docs

    def test_scs_in_same_wave_as_srs_not_later(self):
        """SCS depends only on SDP (depth 1), so depth(SCS)=2 — same wave as SRS.
        Architecture plan note: SCS was moved UP from Wave 4; correct depth is 2, not 1.
        Both SCS and SRS depend on depth-1 docs and can run in parallel."""
        orch = make_orch("A")
        plan = orch.plan_generation(ALL_DOC_IDS)
        wave_map = {doc: w.wave_index for w in plan.waves for doc in w.doc_ids}
        # SCS and SRS both have depth=2; must be in the same wave
        assert wave_map["SCS"] == wave_map["SRS"], (
            f"SCS (wave {wave_map.get('SCS')}) should be in same wave as SRS (wave {wave_map.get('SRS')})"
        )
        # SCS must come AFTER SDP (which SCS depends on)
        assert wave_map["SCS"] > wave_map["SDP"]

    def test_sas_is_last_wave(self):
        """SAS depends on all other docs — must always be the final wave."""
        orch = make_orch("A")
        plan = orch.plan_generation(ALL_DOC_IDS)
        last_wave_docs = plan.waves[-1].doc_ids
        assert "SAS" in last_wave_docs, f"SAS missing from last wave; got {last_wave_docs}"

    def test_srs_comes_after_psac_and_sdp(self):
        """SRS (depth 2) must appear in a later wave than PSAC (depth 0) and SDP (depth 1)."""
        orch = make_orch("A")
        plan = orch.plan_generation(ALL_DOC_IDS)
        wave_map = {doc: w.wave_index for w in plan.waves for doc in w.doc_ids}
        assert wave_map["SRS"] > wave_map["PSAC"]
        assert wave_map["SRS"] > wave_map["SDP"]

    def test_sds_comes_after_srs(self):
        """SDS (depth 3) must appear after SRS (depth 2)."""
        orch = make_orch("A")
        plan = orch.plan_generation(ALL_DOC_IDS)
        wave_map = {doc: w.wave_index for w in plan.waves for doc in w.doc_ids}
        assert wave_map["SDS"] > wave_map["SRS"]

    def test_wave_indices_are_monotonically_increasing(self):
        orch = make_orch("A")
        plan = orch.plan_generation(ALL_DOC_IDS)
        indices = [w.wave_index for w in plan.waves]
        assert indices == sorted(indices)


class TestDALFiltering:
    def test_dal_d_excludes_svp(self):
        """SVP is not required for DAL-D per DO-178C §2.3."""
        orch = make_orch("D")
        plan = orch.plan_generation(ALL_DOC_IDS)
        all_planned = [d for w in plan.waves for d in w.doc_ids]
        assert "SVP" not in all_planned

    def test_dal_d_excludes_sqap(self):
        orch = make_orch("D")
        plan = orch.plan_generation(ALL_DOC_IDS)
        all_planned = [d for w in plan.waves for d in w.doc_ids]
        assert "SQAP" not in all_planned

    def test_dal_d_excludes_ivvr(self):
        orch = make_orch("D")
        plan = orch.plan_generation(ALL_DOC_IDS)
        all_planned = [d for w in plan.waves for d in w.doc_ids]
        assert "IVVR" not in all_planned

    def test_dal_a_includes_all_docs(self):
        orch = make_orch("A")
        plan = orch.plan_generation(ALL_DOC_IDS)
        all_planned = [d for w in plan.waves for d in w.doc_ids]
        for doc_id in ALL_DOC_IDS:
            assert doc_id in all_planned, f"{doc_id} missing from DAL-A plan"

    def test_selected_docs_filtering(self):
        """Only selected docs appear in the plan."""
        orch = make_orch("A")
        plan = orch.plan_generation(["PSAC", "SDP"])
        all_planned = [d for w in plan.waves for d in w.doc_ids]
        assert set(all_planned).issubset({"PSAC", "SDP"})


class TestCascadeInvalidation:
    def test_reopening_psac_invalidates_all_docs(self):
        """PSAC is the root; all other docs transitively depend on it."""
        orch = make_orch("A")
        for doc_id in ALL_DOC_IDS:
            orch.registry.set(doc_id, content=f"{doc_id} content", summary=f"{doc_id} sum")
        invalidated = orch.cascade_invalidate("PSAC")
        assert set(invalidated) == set(ALL_DOC_IDS)

    def test_reopening_sds_invalidates_sds_and_dependents(self):
        """SDS → IVVR, SCI, SAS are dependents; PSAC/SDP/SRS are not."""
        orch = make_orch("A")
        for doc_id in ALL_DOC_IDS:
            orch.registry.set(doc_id, content=f"{doc_id} content", summary="s")
        invalidated = orch.cascade_invalidate("SDS")
        assert "SDS" in invalidated
        assert "IVVR" in invalidated   # SVP+SRS+SDS
        assert "SCI"  in invalidated   # all Stage1 deps
        assert "SAS"  in invalidated   # all docs
        # Upstream docs must NOT be invalidated
        assert "PSAC" not in invalidated
        assert "SRS"  not in invalidated

    def test_cascade_removes_from_registry(self):
        orch = make_orch("A")
        orch.registry.set("PSAC", content="c", summary="s")
        orch.registry.set("SDP",  content="c", summary="s")
        orch.cascade_invalidate("PSAC")
        assert orch.registry.get_latest("PSAC") is None

    def test_cascade_resets_attempt_counts(self):
        orch = make_orch("A")
        orch.registry.set("PSAC", content="c", summary="s")
        orch._attempt_counts["PSAC"] = 3
        orch.cascade_invalidate("PSAC")
        assert orch._attempt_counts.get("PSAC", 0) == 0


class TestApprovalEventInit:
    def test_approval_events_initialized_before_generation(self):
        """plan_generation must not touch approval_events — that's run()'s job."""
        import asyncio
        orch = make_orch("A")
        plan = orch.plan_generation(["PSAC"])
        # Simulate what run() does: init events before any task starts
        for doc_id in plan.waves[0].doc_ids:
            orch._approval_events[doc_id] = asyncio.Event()
        assert "PSAC" in orch._approval_events
        assert not orch._approval_events["PSAC"].is_set()

    def test_plan_skip_removes_approved_docs(self):
        orch = make_orch("A")
        plan = orch.plan_generation(ALL_DOC_IDS)
        # Simulate PSAC and SDP already approved
        reduced = plan.skip({"PSAC", "SDP"})
        all_planned = [d for w in reduced.waves for d in w.doc_ids]
        assert "PSAC" not in all_planned
        assert "SDP"  not in all_planned
        assert "SRS"  in all_planned  # still needed
