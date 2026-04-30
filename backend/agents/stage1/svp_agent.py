"""
SVP — Software Verification Plan
DO-178C Stage 1 document. Depends on PSAC.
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


SECTION_TEMPLATE = """Generate a complete SVP — Software Verification Plan:
# 1. Purpose
# 2. Scope
# 3. Reference Documents (table: Document Title | Document Number | Revision)
# 4. Acronyms (table: Acronym | Definition)
# 5. Verification Overview
# 6. Verification Methods
## 6.1 Reviews and Inspections
## 6.2 Analyses (traceability, coverage, WCET, data/control coupling)
## 6.3 Testing (unit, integration, system, HW/SW integration)
# 7. Structural Coverage Requirements (table: Coverage Type | DAL Requirement | Tool)
# 8. Test Requirements
## 8.1 Test Case Structure
## 8.2 Test Environment
# 9. Verification Independence
# 10. Regression Testing
# 11. Verification Tools (table: Tool | Version | Purpose | DO-330 Status)
# 12. Pass/Fail Criteria Summary (table: Criterion | Pass Condition)"""


class SVPAgent(BaseDocumentAgent):
    doc_id = "SVP"
    doc_title = "Software Verification Plan"
    stage = 1
    # SVP → PSAC (generated), SyRS (input)
    # SVP is generated at Wave 2, before SDP (Wave 4), so SDP is not yet available
    dep_specs: list[DepSpec] = [DepSpec("PSAC")]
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
            f"Generate the complete SVP — Software Verification Plan — "
            f"for project '{pi.project_name}' per DO-178C §6 and §11.5.\n"
            f"DAL {pi.dal_level} requires: {DAL_INFO.get(pi.dal_level, '')}\n"
            f"Programming Language: {pi.programming_language or '[Project Specific – To Be Completed]'}\n"
            f"Processor: {pi.processor or '[Project Specific – To Be Completed]'}\n"
            f"Compiler: {pi.compiler or '[Project Specific – To Be Completed]'}\n"
            f"Hardware: {pi.hardware_ref or '[Project Specific – To Be Completed]'}\n"
            f"{dep_context}{input_snippets}{feedback}{additional}\n\n{SECTION_TEMPLATE}"
        )
        return system, user

    async def generate(self, context: GenerationContext) -> AsyncIterator[str]:
        system, user = await self.build_prompt(context)
        async for chunk in context.llm_service.stream(system, user):
            yield chunk
