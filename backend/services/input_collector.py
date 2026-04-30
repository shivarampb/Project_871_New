"""
InputCollector — Missing Input Engine for DO-178C / DO-254 document generation.

Responsibilities:
  1. Detect which required fields are missing from project_info.
  2. Build structured question objects for the missing fields.
  3. Validate submitted answers (DAL level, non-empty checks, etc.).
  4. Merge validated answers back into project_info and return the updated dict.

Usage (in generate endpoint):
    collector = InputCollector(selected_docs)
    missing   = collector.get_missing_fields(project_info)
    if missing:
        questions = collector.ask_user_inputs(missing)
        return questions   # send to frontend as "missing_inputs" SSE event
    errors = collector.validate_inputs(project_info)
    if errors:
        ...
    updated = collector.merge_answers(project_info, user_answers)
"""
from __future__ import annotations
from typing import Any

# ──────────────────────────────────────────────────────────────────────────────
# Field metadata: label, question text, validation rules, and which docs need it
# ──────────────────────────────────────────────────────────────────────────────

FIELD_META: dict[str, dict] = {
    "project_name": {
        "label":    "Project Name",
        "question": "What is the full project / software item name?",
        "required": True,
        "hint":     "e.g. Navigation Management System",
    },
    "aircraft_type": {
        "label":    "Aircraft / Platform",
        "question": "What aircraft or platform is this software designed for?",
        "required": True,
        "hint":     "e.g. Tejas MkII, Boeing 737 MAX, UAV-X1",
    },
    "dal_level": {
        "label":    "Design Assurance Level (DAL)",
        "question": (
            "What is the Design Assurance Level?\n"
            "  A = Catastrophic  B = Hazardous  C = Major  D = Minor  E = No Safety Effect"
        ),
        "required": True,
        "hint":     "Enter A, B, C, D, or E",
        "choices":  ["A", "B", "C", "D", "E"],
    },
    "dev_org": {
        "label":    "Developing Organisation",
        "question": "What is the full name of the developing organisation?",
        "required": True,
        "hint":     "e.g. Data Patterns (India) Limited",
    },
    "cert_authority": {
        "label":    "Certification Authority",
        "question": "Who is the certifying / regulatory authority?",
        "required": True,
        "hint":     "e.g. CEMILAC, FAA, EASA, DGCA",
    },
    "description": {
        "label":    "Software / Hardware Description",
        "question": "Briefly describe what this software/hardware does and its safety role.",
        "required": False,
        "hint":     "e.g. Fly-by-wire flight control system managing primary control surfaces",
    },
    "programming_language": {
        "label":    "Programming Language",
        "question": "What programming language(s) are used? (enter 'N/A' for hardware-only items)",
        "required": False,
        "hint":     "e.g. Ada 2012, C (MISRA-C:2012), C++",
    },
    "compiler": {
        "label":    "Compiler & Version",
        "question": "What compiler and version is used to build the software?",
        "required": False,
        "hint":     "e.g. Green Hills MULTI 7.1, GCC 9.3, IAR EWARM 9.x",
    },
    "processor": {
        "label":    "Target Processor / Hardware",
        "question": "What is the target processor or hardware item?\nThis appears in the document header and environment description.",
        "required": True,
        "hint":     "e.g. ARM Cortex-A53, PowerPC MPC5566, Xilinx Virtex-7",
    },
    "rtos": {
        "label":    "RTOS",
        "question": "What Real-Time Operating System is used? (enter 'None' for bare-metal)",
        "required": False,
        "hint":     "e.g. INTEGRITY 11.7, VxWorks 7, LynxOS-178, None",
    },
    "hardware_ref": {
        "label":    "Hardware Reference / Board Part Number",
        "question": "What is the target hardware reference or board part number?\nThis is embedded in every document's environment section.",
        "required": True,
        "hint":     "e.g. Custom VME SBC Rev-C, PN-HW-4400-B",
    },
    "spm_name": {
        "label":    "Software / Hardware Project Manager",
        "question": "Who is the Project Manager for this item?",
        "required": False,
        "hint":     "Full name, e.g. Rajesh Kumar",
    },
    "sqa_name": {
        "label":    "SQA / HQA Lead",
        "question": "Who leads Software / Hardware Quality Assurance?",
        "required": False,
        "hint":     "Full name",
    },
    "der_name": {
        "label":    "DER Name & Designation",
        "question": "Who is the Designated Engineering Representative (DER)?",
        "required": False,
        "hint":     "Full name and DER designation number",
    },
    "version": {
        "label":    "Document Version",
        "question": "What initial version number should the documents carry?",
        "required": False,
        "hint":     "e.g. 1.0",
    },
}

# The five fields that MUST be present before generation can start
ALWAYS_REQUIRED: list[str] = [
    "project_name",
    "aircraft_type",
    "dal_level",
    "dev_org",
    "cert_authority",
]

# Additional fields required for specific doc categories
DOC_REQUIRED_FIELDS: dict[str, list[str]] = {
    # DO-178C plans need programming/toolchain info
    "PSAC":  ["programming_language", "compiler", "processor", "hardware_ref"],
    "SDP":   ["programming_language", "compiler", "processor"],
    "SVP":   ["dal_level"],
    "SCS":   ["programming_language", "processor"],
    "SRS":   ["processor"],
    "SDS":   ["processor", "hardware_ref"],
    "SCMP":  ["hardware_ref"],
    # Stage 4
    "SECI":  ["programming_language", "compiler", "processor"],
    "SAS":   ["der_name"],
    "IVVR":  ["dal_level"],
    # DO-254 plans — all hardware docs need hardware_ref + processor
    "PHAC":  ["processor", "hardware_ref"],
    "HDP":   ["processor", "hardware_ref"],
    "HDS":   ["processor", "hardware_ref"],
    "HAS":   ["processor", "hardware_ref"],
    "HCMP":  ["processor", "hardware_ref"],
    "HHCI":  ["processor", "hardware_ref"],
    "HICS":  ["processor", "hardware_ref"],
    "HQAP":  ["processor", "hardware_ref"],
    "HRS":   ["processor", "hardware_ref"],
    "HTR":   ["processor", "hardware_ref"],
    "HVP":   ["processor", "hardware_ref"],
    "HWCI":  ["processor", "hardware_ref"],
    "HVVP":  ["dal_level"],
}

# Values that count as "empty" / placeholder
_EMPTY_SENTINEL = {
    "",
    "[project specific – to be completed]",   # en-dash variant
    "[project specific - to be completed]",   # hyphen variant
    "[project specific]",
    "[to be completed]",
    "[tbd]",
    "[requirements]",
    "[insert]",
    "tbd",
    "n/a",
    "na",
    "none",
    "unknown",
}


def _is_empty(value: Any) -> bool:
    if value is None:
        return True
    return str(value).strip().lower() in _EMPTY_SENTINEL


# ──────────────────────────────────────────────────────────────────────────────

class InputCollector:
    """
    Collects and validates project inputs before document generation.

    Args:
        selected_docs: list of doc IDs chosen by the user (e.g. ["PSAC","SDP"]).
    """

    def __init__(self, selected_docs: list[str] | None = None):
        self.selected_docs: list[str] = selected_docs or []

    # ── 1. Detect missing fields ──────────────────────────────────────────────

    def get_missing_fields(
        self,
        data: dict,
        required_fields: list[str] | None = None,
    ) -> list[str]:
        """
        Return a list of field names that are missing or empty in *data*.

        If *required_fields* is supplied it is used as the authoritative list;
        otherwise the method derives requirements from ALWAYS_REQUIRED plus any
        doc-specific extras for self.selected_docs.

        Already-populated values are NEVER included in the result.
        """
        if required_fields is None:
            required_fields = self._derive_required_fields()

        missing: list[str] = []
        seen: set[str] = set()

        for field in required_fields:
            if field in seen:
                continue
            seen.add(field)
            if _is_empty(data.get(field)):
                missing.append(field)

        return missing

    # ── 2. Build question objects ─────────────────────────────────────────────

    def ask_user_inputs(self, missing_fields: list[str]) -> list[dict]:
        """
        Return a list of structured question dicts for the given missing fields.
        Each dict has: field, label, question, hint, required, choices (optional).
        """
        questions: list[dict] = []
        for field in missing_fields:
            meta = FIELD_META.get(field)
            if meta is None:
                # Generic fallback for unknown fields
                meta = {
                    "label":    field.replace("_", " ").title(),
                    "question": f"Please provide the value for '{field}'.",
                    "required": True,
                    "hint":     "",
                }
            entry: dict = {
                "field":    field,
                "label":    meta["label"],
                "question": meta["question"],
                "hint":     meta.get("hint", ""),
                "required": meta.get("required", True),
            }
            if "choices" in meta:
                entry["choices"] = meta["choices"]
            questions.append(entry)
        return questions

    # ── 3. Validate inputs ────────────────────────────────────────────────────

    def validate_inputs(self, data: dict) -> dict[str, str]:
        """
        Validate *data* against known rules.

        Returns a dict of { field_name: error_message }.
        An empty dict means all validations passed.
        """
        errors: dict[str, str] = {}

        # DAL level
        dal = str(data.get("dal_level", "")).strip().upper()
        if dal and dal not in {"A", "B", "C", "D", "E"}:
            errors["dal_level"] = (
                f"'{dal}' is not a valid DAL level. Must be A, B, C, D, or E."
            )
        elif dal:
            # Normalise to uppercase in-place
            data["dal_level"] = dal

        # project_name length sanity check
        pname = str(data.get("project_name", "")).strip()
        if pname and len(pname) > 200:
            errors["project_name"] = "Project name must be 200 characters or fewer."

        # version format (if provided)
        ver = str(data.get("version", "")).strip()
        if ver and not _looks_like_version(ver):
            errors["version"] = (
                f"'{ver}' does not look like a version number (e.g. 1.0, 2.1.3, v1.0)."
            )

        return errors

    # ── 4. Merge user answers back into project_info ─────────────────────────

    def merge_answers(self, data: dict, answers: dict) -> dict:
        """
        Merge *answers* into *data*, skipping empty answer values.
        Existing non-empty values in *data* are NEVER overwritten.
        Returns the updated dict (new copy).
        """
        updated = dict(data)
        for field, value in answers.items():
            if _is_empty(value):
                continue
            existing = updated.get(field)
            if _is_empty(existing):
                # Normalise DAL level on the way in
                if field == "dal_level":
                    value = str(value).strip().upper()
                updated[field] = value
        return updated

    # ── 5. Full preflight — combines steps 1–3 ───────────────────────────────

    def preflight(
        self,
        data: dict,
        required_fields: list[str] | None = None,
    ) -> dict:
        """
        Run the complete pre-generation check.

        Returns a dict with keys:
          - ok        (bool)  — True if generation can proceed
          - missing   (list)  — field names that are empty/missing
          - questions (list)  — question objects for the missing fields
          - errors    (dict)  — validation errors for already-supplied fields
        """
        missing   = self.get_missing_fields(data, required_fields)
        questions = self.ask_user_inputs(missing)
        errors    = self.validate_inputs(data)

        return {
            "ok":        len(missing) == 0 and len(errors) == 0,
            "missing":   missing,
            "questions": questions,
            "errors":    errors,
        }

    # ── Helpers ───────────────────────────────────────────────────────────────

    def _derive_required_fields(self) -> list[str]:
        """Combine ALWAYS_REQUIRED with doc-specific extras (deduped, ordered)."""
        seen: set[str] = set()
        fields: list[str] = []
        for f in ALWAYS_REQUIRED:
            if f not in seen:
                seen.add(f)
                fields.append(f)
        for doc_id in self.selected_docs:
            for f in DOC_REQUIRED_FIELDS.get(doc_id, []):
                if f not in seen:
                    seen.add(f)
                    fields.append(f)
        return fields


# ──────────────────────────────────────────────────────────────────────────────
# Helper utilities
# ──────────────────────────────────────────────────────────────────────────────

def _looks_like_version(v: str) -> bool:
    """True if v looks like a semantic version string (e.g. 1.0, 2.1.3, v1.0)."""
    import re
    v = v.lstrip("vV")
    return bool(re.fullmatch(r"\d+(\.\d+){0,3}", v))
