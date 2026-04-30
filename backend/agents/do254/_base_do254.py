"""
Shared helpers for all DO-254 document agents.
DO-254 covers Design Assurance Guidance for Airborne Electronic Hardware (AEH).
"""
from __future__ import annotations

ACRONYM_TABLE = """| Acronym | Definition |
|---------|-----------|
| AEH  | Airborne Electronic Hardware |
| DAL  | Design Assurance Level |
| DER  | Designated Engineering Representative |
| FPGA | Field-Programmable Gate Array |
| HAS  | Hardware Accomplishment Summary |
| HCMP | Hardware Configuration Management Plan |
| HDP  | Hardware Development Plan |
| HDS  | Hardware Design Specification |
| HHCI | Hardware Hierarchical Configuration Index |
| HICS | Hardware Implementation/Code Standards |
| HQA  | Hardware Quality Assurance |
| HQAP | Hardware Quality Assurance Plan |
| HRS  | Hardware Requirements Specification |
| HTR  | Hardware Test Report |
| HVP  | Hardware Verification Plan |
| HWCI | Hardware/Software Configuration Index |
| PDR  | Preliminary Design Review |
| PHAC | Plan for Hardware Aspects of Certification |
| RFA  | Requirement Failure Analysis |
| TQL  | Tool Qualification Level |
| VHDL | VHSIC Hardware Description Language |"""

DAL_INFO = {
    "A": "Catastrophic — Full design assurance; all DO-254 objectives apply",
    "B": "Hazardous — Enhanced design assurance; most DO-254 objectives apply",
    "C": "Major — Basic design assurance; selected DO-254 objectives apply",
    "D": "Minor — Minimal assurance; design review and configuration management only",
    "E": "No Effect — DO-254 objectives not required",
}

FORMATTING_RULES = (
    "FORMATTING RULES:\n"
    "- Use # for top-level sections, ## for subsections, ### for sub-subsections.\n"
    "- Use markdown tables (| col | col |) for structured data.\n"
    "- Extract ACTUAL values from provided context — do NOT use [Project Specific – To Be Completed] for known data.\n"
    "- Only flag truly absent information as [Project Specific – To Be Completed].\n"
    "- Cite DO-254 sections (e.g., DO-254 §4.2) where applicable.\n"
    "- Be thorough and professional. This is a real aerospace hardware certification document.\n"
)


def build_system_prompt(project_info, extra: str = "") -> str:
    dal = project_info.dal_level
    ctx = getattr(project_info, "additional_context", "") or ""
    ctx_block = (
        f"\n\nADDITIONAL PROJECT CONTEXT (provided by user — use this to fill in all project-specific details):\n{ctx}"
        if ctx.strip() else ""
    )
    return (
        f"You are an expert DO-254 hardware certification documentation engineer for {project_info.dev_org}, "
        f"Avionics Hardware Certification Division.\n"
        f"PROJECT: {project_info.project_name} | Aircraft: {project_info.aircraft_type} | "
        f"DAL: {dal} ({DAL_INFO.get(dal, '')})\n"
        f"Cert Authority: {project_info.cert_authority} | Developer: {project_info.dev_org}\n"
        f"Standard: DO-254 (Design Assurance Guidance for Airborne Electronic Hardware)\n\n"
        f"ACRONYMS:\n{ACRONYM_TABLE}\n\n"
        + FORMATTING_RULES
        + ctx_block
        + extra
    )
