"""
SCI — Software Configuration Index
DO-178C Stage 4 document. Depends on all Stage 1 plans (summary mode).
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


SECTION_TEMPLATE = """Generate a complete SCI — Software Configuration Index:
# 1. Purpose and Scope
# 2. Reference Documents (table: Document Title | Document Number | Revision)
# 3. Acronyms and Definitions (table: Acronym | Definition)
# 4. Software Identification
## 4.1 Software Part Number and Version
## 4.2 Software Product Summary (table: Component | Part No. | Version | Checksum | DAL)
# 5. Software Lifecycle Data Index
## 5.1 Plans (table: Document | Doc No. | Revision | Location)
## 5.2 Standards (table: Document | Doc No. | Revision | Location)
## 5.3 Source Code (table: Module | File Name | Version | Checksum | Language)
## 5.4 Object Code (table: Module | File Name | Version | Checksum | Target)
## 5.5 Executable Object Code (table: File | Version | Checksum | Load Address)
## 5.6 Test Cases and Procedures (table: Test Suite | File | Version | Coverage)
## 5.7 Test Results (table: Test Suite | Result File | Date | Pass/Fail)
## 5.8 Problem Reports (table: PR Number | Title | Status | Resolution)
## 5.9 Configuration Management Records (table: Item | Location | Retention)
# 6. Build Instructions and Archive Location
# 7. Change History (table: Version | Date | Description | Author)
# 8. Approvals (table: Role | Name | Signature | Date)"""


class SCIAgent(BaseDocumentAgent):
    doc_id = "SCI"
    doc_title = "Software Configuration Index"
    stage = 4
    dep_specs: list[DepSpec] = [
        DepSpec("PSAC", context_mode="summary"),
        DepSpec("SDP", context_mode="summary"),
        DepSpec("SVP", context_mode="summary"),
        DepSpec("SCMP", context_mode="summary"),
        DepSpec("SQAP", context_mode="summary"),
        DepSpec("SRS", context_mode="summary"),
        DepSpec("SCS", context_mode="summary"),
        DepSpec("SDS", context_mode="summary"),
    ]
    dal_requirements = ["A", "B", "C", "D"]

    async def build_prompt(self, context: GenerationContext) -> tuple[str, str]:
        pi = context.project_info

        dep_context = ""
        if self.dep_specs:
            dep_context = context.registry.get_dependency_context(self.dep_specs)
            if dep_context:
                dep_context = f"\n\n## APPROVED LIFECYCLE DOCUMENT SUMMARIES\n{dep_context}\n"

        input_snippets = ""
        for key in ["SyRS", "SRD", "SDD", "SSA"]:
            txt = context.input_doc_texts.get(key, "")
            if txt:
                input_snippets += f"\n=== {key} ===\n{txt[:1000]}\n"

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
            f"Generate the complete SCI — Software Configuration Index — "
            f"for project '{pi.project_name}' per DO-178C §11.16.\n"
            f"DAL Level: {pi.dal_level}\n"
            f"Programming Language: {pi.programming_language or '[Project Specific – To Be Completed]'}\n"
            f"Processor: {pi.processor or '[Project Specific – To Be Completed]'}\n"
            f"Hardware: {pi.hardware_ref or '[Project Specific – To Be Completed]'}\n"
            f"The SCI must cross-reference all lifecycle data items produced for this project.\n"
            f"{dep_context}{input_snippets}{feedback}{additional}\n\n{SECTION_TEMPLATE}"
        )
        return system, user

    async def generate(self, context: GenerationContext) -> AsyncIterator[str]:
        system, user = await self.build_prompt(context)
        async for chunk in context.llm_service.stream(system, user):
            yield chunk
