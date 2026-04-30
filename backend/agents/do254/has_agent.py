"""
HAS — Hardware Accomplishment Summary
DO-254 Stage 4 document. Depends on all lifecycle documents (summary mode).
"""
from __future__ import annotations
from typing import AsyncIterator
from agents.base_agent import BaseDocumentAgent, DepSpec, GenerationContext
from agents.do254._base_do254 import build_system_prompt

SECTION_TEMPLATE = """Generate a complete HAS with these numbered sections:
# 1. Purpose
# 2. Scope
# 3. Reference Documents (table: Document Title | Document Number | Revision)
# 4. Acronyms and Definitions (table)
# 5. System and Hardware Overview
## 5.1 System Description
## 5.2 Hardware Item Description
## 5.3 Hardware Functions
# 6. Certification Overview
## 6.1 Applicable Regulations
## 6.2 Design Assurance Level (table: Hardware Item | DAL | Justification)
## 6.3 Certification Basis
# 7. Lifecycle Processes Summary
## 7.1 Requirements Process (HRS compliance summary)
## 7.2 Design Process (HDS compliance summary)
## 7.3 Validation and Verification Process (HVP/HTR compliance summary)
## 7.4 Configuration Management Process (HCMP/HWCI/HHCI compliance summary)
## 7.5 Quality Assurance Process (HQAP compliance summary)
# 8. DO-254 Objectives Compliance (table: DO-254 Table A | Objective | Evidence Document | Status)
# 9. Design Assurance Findings
## 9.1 Summary of Reviews and Audits
## 9.2 Problem Reports Summary (table: Category | Total | Open | Closed)
## 9.3 Deviations and Alternative Methods
# 10. Verification Results Summary
## 10.1 Requirements Verification Coverage (%)
## 10.2 Structural Coverage Results
## 10.3 Environmental Qualification Status
# 11. Configuration Status
## 11.1 Approved Baseline Summary
## 11.2 Open Change Requests
# 12. Additional Considerations
## 12.1 COTS Hardware Assessment
## 12.2 Previously Developed Hardware
## 12.3 Tool Qualification Summary (table: Tool | TQL | Qualification Status)
# 13. Statement of Compliance
# 14. Approvals (table: Role / Title | Name | Signature | Date)"""


class HASAgent(BaseDocumentAgent):
    doc_id = "HAS"
    doc_title = "Hardware Accomplishment Summary"
    stage = 4
    dep_specs: list[DepSpec] = [
        DepSpec("PHAC", context_mode="summary"),
        DepSpec("HDP", context_mode="summary"),
        DepSpec("HVP", context_mode="summary"),
        DepSpec("HCMP", context_mode="summary"),
        DepSpec("HQAP", context_mode="summary"),
        DepSpec("HRS", context_mode="summary"),
        DepSpec("HICS", context_mode="summary"),
        DepSpec("HDS", context_mode="summary"),
        DepSpec("HTR", context_mode="summary"),
        DepSpec("HWCI", context_mode="summary"),
        DepSpec("HHCI", context_mode="summary"),
    ]
    dal_requirements = ["A", "B", "C", "D"]

    async def build_prompt(self, context: GenerationContext) -> tuple[str, str]:
        pi = context.project_info

        upstream = ""
        for doc_id in ["PHAC", "HDP", "HVP", "HCMP", "HQAP", "HRS", "HICS", "HDS", "HTR", "HWCI", "HHCI"]:
            ctx = context.registry.get_context(doc_id, "summary") if context.registry else ""
            if ctx:
                upstream += f"\n=== {doc_id} Summary ===\n{ctx}\n"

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

        system = build_system_prompt(
            pi,
            extra="\nIMPORTANT: The HAS is submitted to the certification authority. "
                  "It must comprehensively demonstrate compliance with all applicable DO-254 objectives. "
                  "Every claim must be traceable to lifecycle data. Use professional, definitive language.\n",
        )
        user = (
            f"Generate the complete HAS — Hardware Accomplishment Summary — "
            f"for project '{pi.project_name}' following DO-254 Section 10 requirements.\n"
            f"Hardware Device: {getattr(pi, 'hardware_ref', None) or '[Project Specific – To Be Completed]'}\n"
            f"Processor/FPGA: {getattr(pi, 'processor', None) or '[Project Specific – To Be Completed]'}\n"
            f"Aircraft: {pi.aircraft_type}\n"
            f"Certification Authority: {pi.cert_authority}\n"
            f"{upstream}{input_snippets}{feedback}{additional}\n\n{SECTION_TEMPLATE}"
        )
        return system, user

    async def generate(self, context: GenerationContext) -> AsyncIterator[str]:
        system, user = await self.build_prompt(context)
        async for chunk in context.llm_service.stream(system, user):
            yield chunk
