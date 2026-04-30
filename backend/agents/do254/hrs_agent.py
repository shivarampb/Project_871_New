"""
HRS — Hardware Requirements Specification
DO-254 Stage 1 document. No upstream dependencies.
"""
from __future__ import annotations
from typing import AsyncIterator
from agents.base_agent import BaseDocumentAgent, DepSpec, GenerationContext
from agents.do254._base_do254 import build_system_prompt

SECTION_TEMPLATE = """Generate a complete HRS with these numbered sections:
# 1. Purpose
# 2. Scope
# 3. Reference Documents (table: Document Title | Document Number | Revision)
# 4. Acronyms and Definitions (table)
# 5. Hardware Item Description
## 5.1 Hardware Item Overview
## 5.2 Interfaces (table: Interface | Direction | Protocol | Description)
## 5.3 Operating Modes
# 6. Functional Requirements
## 6.1 Functional Decomposition
## 6.2 Requirements (table: Req ID | Description | DAL | Verification Method | Source)
# 7. Performance Requirements
## 7.1 Timing and Latency
## 7.2 Throughput and Bandwidth
## 7.3 Power Requirements
# 8. Environmental Requirements
## 8.1 Temperature and Humidity
## 8.2 Vibration and Shock (DO-160 references)
## 8.3 EMI/EMC Requirements
# 9. Safety Requirements
## 9.1 Failure Modes (table: Failure Mode | Effect | Detection | Mitigation)
## 9.2 Hazard Mitigation
# 10. Derived Requirements
## 10.1 Derived Requirement List (table: Req ID | Description | Rationale)
# 11. Requirements Traceability (table: HRS Req ID | Source Req ID | Document)
# 12. Approvals (table: Role / Title | Name | Signature | Date)"""


class HRSAgent(BaseDocumentAgent):
    doc_id = "HRS"
    doc_title = "Hardware Requirements Specification"
    stage = 1
    dep_specs: list[DepSpec] = []
    dal_requirements = ["A", "B", "C", "D"]

    async def build_prompt(self, context: GenerationContext) -> tuple[str, str]:
        pi = context.project_info

        input_snippets = ""
        for key in ["SyRS", "SRD", "ICD", "SSA"]:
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
            f"Generate the complete HRS — Hardware Requirements Specification — "
            f"for project '{pi.project_name}' following DO-254 Section 5.2.1 requirements.\n"
            f"Hardware Device: {getattr(pi, 'hardware_ref', None) or '[Project Specific – To Be Completed]'}\n"
            f"Processor/FPGA: {getattr(pi, 'processor', None) or '[Project Specific – To Be Completed]'}\n"
            f"{input_snippets}{feedback}{additional}\n\n{SECTION_TEMPLATE}"
        )
        return system, user

    async def generate(self, context: GenerationContext) -> AsyncIterator[str]:
        system, user = await self.build_prompt(context)
        async for chunk in context.llm_service.stream(system, user):
            yield chunk
