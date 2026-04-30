"""
SAS — Software Accomplishment Summary
DO-178C Stage 4 document. Depends on all lifecycle documents (summary mode).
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


SECTION_TEMPLATE = """Generate a complete SAS — Software Accomplishment Summary:
# 1. Purpose
# 2. Scope
# 3. Reference Documents (table: Document Title | Document Number | Revision)
# 4. Acronyms (table: Acronym | Definition)
# 5. System and Software Overview
## 5.1 System Description
## 5.2 Software Description
## 5.3 Software Level (DAL)
# 6. Certification Basis
## 6.1 Applicable Regulations
## 6.2 Means of Compliance
## 6.3 Deviations / Alternate Means
# 7. Software Lifecycle Process Summary
## 7.1 Planning Process
## 7.2 Development Process
## 7.3 Verification Process
## 7.4 Configuration Management Process
## 7.5 Quality Assurance Process
# 8. DO-178C Objectives Compliance Matrix (table: Table Ref | Objective | Applicability | Evidence | Status)
# 9. Software Lifecycle Data Summary (table: Lifecycle Data Item | Doc No. | Revision | DO-178C §11.x | Status)
# 10. Open Problem Reports (table: PR No. | Title | Severity | Impact on Airworthiness | Resolution Plan)
# 11. Previously Developed Software (if applicable)
# 12. Tool Qualification Summary (table: Tool | TQL | Qualification Basis | Status)
# 13. Deviations from Plans (table: Plan | Deviation | Justification | DER Approval)
# 14. Certification Liaison Activities
# 15. Statement of Compliance
# 16. Approvals (table: Role | Name | Signature | Date)"""


class SASAgent(BaseDocumentAgent):
    doc_id = "SAS"
    doc_title = "Software Accomplishment Summary"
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
        DepSpec("SECI", context_mode="summary"),
        DepSpec("SCI", context_mode="summary"),
        DepSpec("IVVR", context_mode="summary"),
    ]
    dal_requirements = ["A", "B", "C"]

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
            f"Generate the complete SAS — Software Accomplishment Summary — "
            f"for project '{pi.project_name}' per DO-178C §11.20.\n"
            f"DAL Level: {pi.dal_level} — {DAL_INFO.get(pi.dal_level, '')}\n"
            f"The SAS is the final certification document submitted to the certification authority. "
            f"It must demonstrate that all DO-178C objectives applicable to DAL {pi.dal_level} "
            f"have been satisfied. Draw on all provided document summaries for actual values, "
            f"document numbers, and compliance evidence.\n"
            f"Programming Language: {pi.programming_language or '[Project Specific – To Be Completed]'}\n"
            f"Processor: {pi.processor or '[Project Specific – To Be Completed]'}\n"
            f"Compiler: {pi.compiler or '[Project Specific – To Be Completed]'}\n"
            f"RTOS: {pi.rtos or '[Project Specific – To Be Completed]'}\n"
            f"Hardware: {pi.hardware_ref or '[Project Specific – To Be Completed]'}\n"
            f"Certification Authority: {pi.cert_authority}\n"
            f"{dep_context}{input_snippets}{feedback}{additional}\n\n{SECTION_TEMPLATE}"
        )
        return system, user

    async def generate(self, context: GenerationContext) -> AsyncIterator[str]:
        system, user = await self.build_prompt(context)
        async for chunk in context.llm_service.stream(system, user):
            yield chunk
