"""
PSAC — Plan for Software Aspects of Certification
DO-178C Stage 1 document. No upstream dependencies.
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
    ctx = getattr(project_info, "additional_context", "") or ""
    ctx_block = (
        f"\n\nADDITIONAL PROJECT CONTEXT (provided by user — use this to fill in all project-specific details):\n{ctx}"
        if ctx.strip() else ""
    )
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
        "- Extract ACTUAL values from provided context — do NOT use [Project Specific \u2013 To Be Completed] for known data.\n"
        "- Only flag truly absent information as [Project Specific \u2013 To Be Completed].\n"
        "- Cite DO-178C sections (e.g., DO-178C \u00a74.2) where applicable.\n"
        "- Be thorough and professional. This is a real aerospace certification document.\n"
        + ctx_block
        + extra
    )
SECTION_TEMPLATE = """Generate a complete PSAC — Plan for Software Aspects of Certification:
# 1. Purpose
# 2. Scope
# 3. Reference Documents (table: Document Title | Document Number | Revision)
# 4. Acronyms (table: Acronym | Definition)
# 5. Software Overview
## 5.1 System Description
## 5.2 Software Function
## 5.3 Software Partitioning
# 6. Certification Considerations
## 6.1 Certification Basis
## 6.2 DAL Determination
## 6.3 Previously Developed Software
## 6.4 Tool Qualification (table: Tool | Version | TQL | Rationale)
# 7. Software Life Cycle
## 7.1 Lifecycle Model Overview
## 7.2 Transition Criteria (table: Phase | Entry Criteria | Exit Criteria)
# 8. Software Life Cycle Environment
## 8.1 Development Tools (table: Tool | Version | Purpose | DO-330 TCL)
## 8.2 Target Hardware (table: Item | Part Number | Description)
## 8.3 RTOS and Runtime Environment
# 9. Means of Compliance (table: DO-178C Objective | Plan Reference | Evidence)
# 10. Software Development Process (reference SDP)
# 11. Verification Process (reference SVP)
# 12. Configuration Management (reference SCMP)
# 13. Quality Assurance (reference SQAP)
# 14. Supplier Oversight
# 15. Certification Authority Coordination
## 15.1 SOI Audits (table: Audit | Description | Expected Stage)
## 15.2 Deliverables (table: Deliverable | Document Number | Revision)
# 16. Alternative Methods of Compliance
# 17. Document Revision History (table: Revision | Date | Author | Changes)"""


class PSACAgent(BaseDocumentAgent):
    doc_id = "PSAC"
    doc_title = "Plan for Software Aspects of Certification"
    stage = 1
    dep_specs: list[DepSpec] = []
    dal_requirements = ["A", "B", "C", "D"]

    async def build_prompt(self, context: GenerationContext) -> tuple[str, str]:
        pi = context.project_info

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
            f"Generate the complete PSAC — Plan for Software Aspects of Certification — "
            f"for project '{pi.project_name}' following Data Patterns DO-178C template.\n"
            f"Programming Language: {pi.programming_language or '[Project Specific – To Be Completed]'}\n"
            f"Processor: {pi.processor or '[Project Specific – To Be Completed]'}\n"
            f"Compiler: {pi.compiler or '[Project Specific – To Be Completed]'}\n"
            f"RTOS: {pi.rtos or '[Project Specific – To Be Completed]'}\n"
            f"Hardware: {pi.hardware_ref or '[Project Specific – To Be Completed]'}\n"
            f"{input_snippets}{feedback}{additional}\n\n{SECTION_TEMPLATE}"
        )
        return system, user

    async def generate(self, context: GenerationContext) -> AsyncIterator[str]:
        system, user = await self.build_prompt(context)
        async for chunk in context.llm_service.stream(system, user):
            yield chunk
