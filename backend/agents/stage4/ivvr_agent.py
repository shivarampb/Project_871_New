"""
IVVR — Integration Verification and Validation Report
DO-178C Stage 4 document. Depends on SVP, SRS, and SDS.
"""
from __future__ import annotations
from typing import AsyncIterator
from agents.base_agent import BaseDocumentAgent, DepSpec, GenerationContext

ACRONYM_TABLE = """| Acronym | Definition |
|---------|-----------|
| DAL  | Design Assurance Level |
| DER  | Designated Engineering Representative |
| MC/DC | Modified Condition / Decision Coverage |
| PSAC | Plan for Software Aspects of Certification |
| SCMP | Software Configuration Management Plan |
| SCS  | Software Code Standards |
| SDP  | Software Development Plan |
| SDS  | Software Design Specification |
| SQA  | Software Quality Assurance |
| SQAP | Software Quality Assurance Plan |
| SRS  | Software Requirements Specification |
| SVP  | Software Verification Plan |
| SAS  | Software Accomplishment Summary |
| SCI  | Software Configuration Index |
| SECI | Software Environment Configuration Index |
| IVVR | Integration Verification and Validation Report |"""

DAL_INFO = {
    "A": "Catastrophic — Statement + Decision + MC/DC + Data/Control Coupling",
    "B": "Hazardous — Statement + Decision + Data/Control Coupling",
    "C": "Major — Statement Coverage + Data/Control Coupling",
    "D": "Minor — No structural coverage required",
    "E": "No Effect — DO-178C objectives not required",
}


def build_system_prompt(project_info, extra: str = "") -> str:
    dal = project_info.dal_level
    return (
        f"You are an expert DO-178C documentation engineer for {project_info.dev_org}, "
        f"Avionics Software Certification Division.\n"
        f"PROJECT: {project_info.project_name} | Aircraft: {project_info.aircraft_type} | "
        f"DAL: {dal} ({DAL_INFO.get(dal, '')})\n"
        f"Cert Authority: {project_info.cert_authority} | Developer: {project_info.dev_org}\n\n"
        f"ACRONYMS:\n{ACRONYM_TABLE}\n\n"
        "FORMATTING RULES:\n"
        "- Use # for headings, ## for subsections, ### for sub-subsections.\n"
        "- Use markdown tables (| col | col |) for structured data.\n"
        "- Extract ACTUAL values from provided context — do NOT use [Project Specific – To Be Completed] for known data.\n"
        "- Only flag truly absent information as [Project Specific – To Be Completed].\n"
        "- Cite DO-178C sections (e.g., DO-178C §4.2) where applicable.\n"
        "- Be thorough and professional. This is a real aerospace certification document.\n"
        + extra
    )


SECTION_TEMPLATE = """Generate a complete IVVR — Integration Verification and Validation Report:
# 1. Purpose
# 2. Scope
# 3. Reference Documents (table: Document Title | Document Number | Revision)
# 4. Acronyms (table: Acronym | Definition)
# 5. Verification Overview
## 5.1 Verification Objectives
## 5.2 Verification Environment
## 5.3 Independence Requirements Met
# 6. Reviews and Inspections Summary
## 6.1 Plans Review Results (table: Document | Review Date | Reviewers | Issues Found | Status)
## 6.2 Requirements Review Results
## 6.3 Design Review Results
## 6.4 Source Code Review Results
# 7. Test Execution Summary
## 7.1 Test Environment (table: Item | Configuration | Version)
## 7.2 Unit Test Results (table: Test Suite | Cases | Pass | Fail | Blocked | Coverage)
## 7.3 Integration Test Results (table: Test Suite | Cases | Pass | Fail | Coverage)
## 7.4 System Test Results (table: Test Suite | Cases | Pass | Fail | Coverage)
## 7.5 HW/SW Integration Test Results
# 8. Structural Coverage Analysis (table: Coverage Type | Required DAL | Achieved % | Tool | Gaps)
# 9. Requirements Traceability Verification (table: HLR ID | LLR IDs | Test Case IDs | Coverage Status)
# 10. Problem Reports Summary (table: PR No. | Title | Severity | Status | Verification Evidence)
# 11. Deviations and Waivers (table: Item | Deviation | Justification | Approval)
# 12. Verification Conclusion and Recommendation
# 13. Approvals (table: Role | Name | Signature | Date)"""


class IVVRAgent(BaseDocumentAgent):
    doc_id = "IVVR"
    doc_title = "Integration Verification and Validation Report"
    stage = 4
    dep_specs: list[DepSpec] = [
        DepSpec("SVP"),
        DepSpec("SRS"),
        DepSpec("SDS"),
    ]
    dal_requirements = ["A", "B", "C"]

    async def build_prompt(self, context: GenerationContext) -> tuple[str, str]:
        pi = context.project_info

        dep_context = ""
        if self.dep_specs:
            dep_context = context.registry.get_dependency_context(self.dep_specs)
            if dep_context:
                dep_context = f"\n\n## APPROVED DEPENDENCY DOCUMENTS\n{dep_context}\n"

        input_snippets = ""
        for key in ["SyRS", "SRD", "SDD", "SSA"]:
            txt = context.input_doc_texts.get(key, "")
            if txt:
                input_snippets += f"\n=== {key} ===\n{txt[:2000]}\n"

        feedback = ""
        if context.rejection_feedback:
            feedback = (
                f"\n\n## REVISION INSTRUCTIONS (attempt {context.attempt_number})\n"
                f"{context.rejection_feedback}\n"
            )

        additional = ""
        if context.additional_instructions:
            additional = f"\n\n## ADDITIONAL INSTRUCTIONS\n{context.additional_instructions}\n"

        system = build_system_prompt(pi)
        user = (
            f"Generate the complete IVVR — Integration Verification and Validation Report — "
            f"for project '{pi.project_name}' per DO-178C §6 and §11.13.\n"
            f"DAL Level: {pi.dal_level} — {DAL_INFO.get(pi.dal_level, '')}\n"
            f"This report must demonstrate that all verification objectives for DAL {pi.dal_level} "
            f"have been satisfied. Include actual or representative test counts, coverage percentages, "
            f"and traceability consistent with the approved SVP and SRS.\n"
            f"Programming Language: {pi.programming_language or '[Project Specific – To Be Completed]'}\n"
            f"Processor: {pi.processor or '[Project Specific – To Be Completed]'}\n"
            f"Hardware: {pi.hardware_ref or '[Project Specific – To Be Completed]'}\n"
            f"{dep_context}{input_snippets}{feedback}{additional}\n\n{SECTION_TEMPLATE}"
        )
        return system, user

    async def generate(self, context: GenerationContext) -> AsyncIterator[str]:
        system, user = await self.build_prompt(context)
        async for chunk in context.llm_service.stream(system, user):
            yield chunk
