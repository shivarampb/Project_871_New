"""
HVP — Hardware Verification Plan
DO-254 Stage 1 document. Depends on PHAC.
"""
from __future__ import annotations
from typing import AsyncIterator
from agents.base_agent import BaseDocumentAgent, DepSpec, GenerationContext
from agents.do254._base_do254 import build_system_prompt

SECTION_TEMPLATE = """Generate a complete HVP with these numbered sections:
# 1. Purpose
# 2. Scope
# 3. Reference Documents (table: Document Title | Document Number | Revision)
# 4. Acronyms and Definitions (table)
# 5. Verification Overview
## 5.1 Verification Strategy
## 5.2 Verification Independence
## 5.3 Verification Environment
# 6. Verification Methods
## 6.1 Requirements Review (table: Review Type | Coverage | Responsible Party)
## 6.2 Simulation-Based Verification
## 6.3 Hardware Bench Testing
## 6.4 Formal Methods (if applicable)
# 7. Verification Coverage
## 7.1 Requirements Traceability Matrix approach
## 7.2 Structural Coverage Goals (table: DAL | Coverage Type | Target %)
## 7.3 Robustness Testing
# 8. Test Case Development
## 8.1 Test Case Structure
## 8.2 Test Naming Convention
## 8.3 Pass/Fail Criteria
# 9. Verification Tools
## 9.1 Simulation Tools (table: Tool | Version | Purpose | TQL)
## 9.2 Test Bench Infrastructure
# 10. Reviews and Audits
## 10.1 Verification Review Schedule (table: Review | Inputs | Exit Criteria)
# 11. Problem Reporting
## 11.1 Problem Report Process
## 11.2 Closure Criteria
# 12. Schedules and Milestones (table: Milestone | Description | Target Date)
# 13. Approvals (table: Role / Title | Name | Signature | Date)"""


class HVPAgent(BaseDocumentAgent):
    doc_id = "HVP"
    doc_title = "Hardware Verification Plan"
    stage = 1
    dep_specs: list[DepSpec] = [DepSpec("PHAC", context_mode="summary")]
    dal_requirements = ["A", "B", "C", "D"]

    async def build_prompt(self, context: GenerationContext) -> tuple[str, str]:
        pi = context.project_info

        phac_ctx = context.registry.get_context("PHAC", "summary") if context.registry else ""
        upstream = f"\n=== PHAC Summary ===\n{phac_ctx}\n" if phac_ctx else ""

        input_snippets = ""
        for key in ["SyRS", "SRD"]:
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
            f"Generate the complete HVP — Hardware Verification Plan — "
            f"for project '{pi.project_name}' following DO-254 Section 6 requirements.\n"
            f"Hardware Device: {getattr(pi, 'hardware_ref', None) or '[Project Specific – To Be Completed]'}\n"
            f"Processor/FPGA: {getattr(pi, 'processor', None) or '[Project Specific – To Be Completed]'}\n"
            f"{upstream}{input_snippets}{feedback}{additional}\n\n{SECTION_TEMPLATE}"
        )
        return system, user

    async def generate(self, context: GenerationContext) -> AsyncIterator[str]:
        system, user = await self.build_prompt(context)
        async for chunk in context.llm_service.stream(system, user):
            yield chunk
