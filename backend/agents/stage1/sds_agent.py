"""
SDS — Software Design Specification
DO-178C Stage 1 document. Depends on SRS and SDP.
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


SECTION_TEMPLATE = """Generate a complete SDS — Software Design Specification:
# 1. Purpose
# 2. Scope
# 3. Reference Documents (table: Document Title | Document Number | Revision)
# 4. Acronyms (table: Acronym | Definition)
# 5. Software Architecture
## 5.1 Architecture Overview
## 5.2 Software Partitions (table: Partition | DAL | Responsibilities)
## 5.3 Partitioning Mechanisms
# 6. Software Components (table: Component | Function | Interface | DAL)
# 7. Data Flow Design
# 8. Control Flow Design
# 9. Interface Design
## 9.1 HW/SW Interface
## 9.2 Inter-Component Interfaces (table: Source | Destination | Data | Rate)
# 10. Design Constraints
# 11. Error Handling Design
# 12. Requirements Traceability — Design (table: LLR ID | Design Component | Traceability)"""


class SDSAgent(BaseDocumentAgent):
    doc_id = "SDS"
    doc_title = "Software Design Specification"
    stage = 1
    # SDS → PSAC (generated), SDP (generated)
    dep_specs: list[DepSpec] = [DepSpec("PSAC"), DepSpec("SDP")]
    dal_requirements = ["A", "B", "C", "D"]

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
            f"Generate the complete SDS — Software Design Specification — "
            f"for project '{pi.project_name}' per DO-178C §5.2–5.4 and §11.10.\n"
            f"DAL Level: {pi.dal_level} — {DAL_INFO.get(pi.dal_level, '')}\n"
            f"Programming Language: {pi.programming_language or '[Project Specific – To Be Completed]'}\n"
            f"Processor: {pi.processor or '[Project Specific – To Be Completed]'}\n"
            f"RTOS: {pi.rtos or '[Project Specific – To Be Completed]'}\n"
            f"Hardware: {pi.hardware_ref or '[Project Specific – To Be Completed]'}\n"
            f"{dep_context}{input_snippets}{feedback}{additional}\n\n{SECTION_TEMPLATE}"
        )
        return system, user

    async def generate(self, context: GenerationContext) -> AsyncIterator[str]:
        system, user = await self.build_prompt(context)
        async for chunk in context.llm_service.stream(system, user):
            yield chunk
