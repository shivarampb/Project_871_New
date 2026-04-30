"""
Unit tests for ContextRegistry — §14.1 of the architecture plan.
"""
import pytest
from agents.context_registry import ContextRegistry
from agents.base_agent import DepSpec


def make_registry() -> ContextRegistry:
    return ContextRegistry()


class TestVersioning:
    def test_first_set_returns_version_1(self):
        reg = make_registry()
        v = reg.set("PSAC", content="v1 content", summary="v1 sum")
        assert v == 1

    def test_second_set_increments_version(self):
        reg = make_registry()
        reg.set("PSAC", content="v1 content", summary="v1 sum")
        v = reg.set("PSAC", content="v2 content", summary="v2 sum")
        assert v == 2

    def test_get_latest_returns_most_recent_version(self):
        reg = make_registry()
        reg.set("PSAC", content="v1 content", summary="v1 sum")
        reg.set("PSAC", content="v2 content", summary="v2 sum")
        latest = reg.get_latest("PSAC")
        assert latest is not None
        assert latest.version == 2
        assert latest.content == "v2 content"

    def test_get_version_returns_correct_historical_version(self):
        reg = make_registry()
        reg.set("PSAC", content="v1 content", summary="v1 sum")
        reg.set("PSAC", content="v2 content", summary="v2 sum")
        v1 = reg.get_version("PSAC", 1)
        assert v1 is not None
        assert v1.content == "v1 content"

    def test_get_latest_nonexistent_returns_none(self):
        reg = make_registry()
        assert reg.get_latest("MISSING") is None

    def test_get_all_versions_returns_all(self):
        reg = make_registry()
        reg.set("PSAC", content="v1", summary="s1")
        reg.set("PSAC", content="v2", summary="s2")
        reg.set("PSAC", content="v3", summary="s3")
        versions = reg.get_all_versions("PSAC")
        assert len(versions) == 3
        assert [v.version for v in versions] == [1, 2, 3]


class TestDependencyContext:
    def test_full_mode_returns_full_content_not_summary(self):
        reg = make_registry()
        reg.set("SRS", content="full SRS content here", summary="short SRS summary")
        dep_specs = [DepSpec(doc_id="SRS", context_mode="full")]
        ctx = reg.get_dependency_context(dep_specs)
        assert "full SRS content here" in ctx
        assert "short SRS summary" not in ctx

    def test_summary_mode_returns_summary_not_full_content(self):
        reg = make_registry()
        reg.set("SRS", content="full SRS content here", summary="short SRS summary")
        dep_specs = [DepSpec(doc_id="SRS", context_mode="summary")]
        ctx = reg.get_dependency_context(dep_specs)
        assert "short SRS summary" in ctx
        assert "full SRS content here" not in ctx

    def test_missing_dep_produces_empty_context(self):
        reg = make_registry()
        dep_specs = [DepSpec(doc_id="SDP", context_mode="full")]
        ctx = reg.get_dependency_context(dep_specs)
        assert ctx == ""

    def test_multiple_deps_all_appear_in_context(self):
        reg = make_registry()
        reg.set("PSAC", content="psac content", summary="psac sum")
        reg.set("SDP",  content="sdp content",  summary="sdp sum")
        dep_specs = [
            DepSpec(doc_id="PSAC", context_mode="full"),
            DepSpec(doc_id="SDP",  context_mode="full"),
        ]
        ctx = reg.get_dependency_context(dep_specs)
        assert "psac content" in ctx
        assert "sdp content" in ctx


class TestRemoveAndInvalidation:
    def test_remove_clears_all_versions(self):
        reg = make_registry()
        reg.set("PSAC", content="v1", summary="s1")
        reg.set("PSAC", content="v2", summary="s2")
        reg.remove("PSAC")
        assert reg.get_latest("PSAC") is None
        assert reg.get_all_versions("PSAC") == []

    def test_remove_nonexistent_does_not_raise(self):
        reg = make_registry()
        reg.remove("NONEXISTENT")  # should not raise

    def test_list_approved_reflects_set_and_remove(self):
        reg = make_registry()
        reg.set("PSAC", content="c", summary="s")
        reg.set("SDP",  content="c", summary="s")
        assert set(reg.list_approved()) == {"PSAC", "SDP"}
        reg.remove("PSAC")
        assert "PSAC" not in reg.list_approved()
        assert "SDP" in reg.list_approved()

    def test_all_present_true_when_all_set(self):
        reg = make_registry()
        reg.set("PSAC", content="c", summary="s")
        reg.set("SDP",  content="c", summary="s")
        assert reg.all_present(["PSAC", "SDP"]) is True

    def test_all_present_false_when_one_missing(self):
        reg = make_registry()
        reg.set("PSAC", content="c", summary="s")
        assert reg.all_present(["PSAC", "SDP"]) is False


class TestCheckpointRestore:
    def test_restore_from_checkpoint_pre_populates(self):
        reg = make_registry()
        checkpoint_data = {
            "PSAC": [{"version": 1, "content": "psac v1", "summary": "psac sum"}],
            "SDP":  [{"version": 1, "content": "sdp v1",  "summary": "sdp sum"}],
        }
        reg.restore_from_checkpoint(checkpoint_data)
        assert reg.get_latest("PSAC") is not None
        assert reg.get_latest("PSAC").content == "psac v1"
        assert reg.get_latest("SDP") is not None
