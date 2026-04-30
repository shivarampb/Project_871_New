"""
PHAC — Plan for Hardware Aspects of Certification
DO-254 Stage 1 document. No upstream dependencies.
"""
from __future__ import annotations
from typing import AsyncIterator
from agents.base_agent import BaseDocumentAgent, DepSpec, GenerationContext
from agents.do254._base_do254 import build_system_prompt

SECTION_TEMPLATE = """Generate a complete PHAC with these numbered sections:
# 1. Purpose
# 2. Scope
# 3. Reference Documents (table: Document Title | Document Number | Revision)
# 4. Acronyms and Definitions (table)
# 5. System Overview
## 5.1 System Description
## 5.2 Hardware Overview
## 5.3 Hardware/Software Interface
# 6. Certification Basis
## 6.1 Applicable Regulations (14 CFR Part 25, etc.)
## 6.2 Design Assurance Level (table: Hardware Item | DAL | Rationale)
## 6.3 Means of Compliance
# 7. Hardware Development Lifecycle
## 7.1 Lifecycle Model
## 7.2 Lifecycle Phases (table: Phase | Process | Key Outputs | DO-254 Reference)
## 7.3 Transition Criteria
# 8. Hardware Development Environment
## 8.1 Development Tools (table: Tool | Version | Purpose | TQL)
## 8.2 Target Hardware Environment
# 9. DO-254 Objectives Compliance Matrix (table: DO-254 Table A | Objective | Lifecycle Data | Status)
# 10. Design Assurance Considerations
## 10.1 Complexity Assessment
## 10.2 COTS Components
## 10.3 Previously Developed Hardware
## 10.4 Tool Qualification (TQL assessment)
# 11. Scheduling and Milestones (table: Milestone | Description | Target Date)
# 12. Certification Liaison Plan
## 12.1 DER Coordination
## 12.2 Stage of Involvement
# 13. Approvals (table: Role / Title | Name | Signature | Date)"""


class PHACAgent(BaseDocumentAgent):
    doc_id = "PHAC"
    doc_title = "Plan for Hardware Aspects of Certification"
    stage = 1
    dep_specs: list[DepSpec] = []
    dal_requirements = ["A", "B", "C", "D"]

    async def build_prompt(self, context: GenerationContext) -> tuple[str, str]:
        pi = context.project_info

        input_snippets = ""
        for key in ["SyRS", "SRD", "ICD", "PSSA"]:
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
            f"Generate the complete PHAC — Plan for Hardware Aspects of Certification — "
            f"for project '{pi.project_name}' following DO-254 certification requirements.\n"
            f"Hardware Device: {getattr(pi, 'hardware_ref', None) or '[Project Specific – To Be Completed]'}\n"
            f"Processor/FPGA: {getattr(pi, 'processor', None) or '[Project Specific – To Be Completed]'}\n"
            f"Certification Authority: {pi.cert_authority}\n"
            f"{input_snippets}{feedback}{additional}\n\n{SECTION_TEMPLATE}"
        )
        return system, user

    async def generate(self, context: GenerationContext) -> AsyncIterator[str]:
        system, user = await self.build_prompt(context)
        async for chunk in context.llm_service.stream(system, user):
            yield chunk
