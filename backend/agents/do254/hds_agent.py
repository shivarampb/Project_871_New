"""
HDS — Hardware Design Specification
DO-254 Stage 1 document. Depends on HRS and HDP.
"""
from __future__ import annotations
from typing import AsyncIterator
from agents.base_agent import BaseDocumentAgent, DepSpec, GenerationContext
from agents.do254._base_do254 import build_system_prompt

SECTION_TEMPLATE = """Generate a complete HDS with these numbered sections:
# 1. Purpose
# 2. Scope
# 3. Reference Documents (table: Document Title | Document Number | Revision)
# 4. Acronyms and Definitions (table)
# 5. Hardware Architecture
## 5.1 Top-Level Architecture Description
## 5.2 Block Diagram Description
## 5.3 Hardware Partitioning
## 5.4 Design Rationale
# 6. Functional Description
## 6.1 Functional Blocks (table: Block | Function | Interface | Requirements Traced)
## 6.2 Data Flow
## 6.3 Control Flow
## 6.4 State Machine Descriptions
# 7. Interface Definitions
## 7.1 External Interfaces (table: Interface | Signal | Direction | Type | Description)
## 7.2 Internal Interfaces
## 7.3 Bus Protocols
# 8. Detailed Design
## 8.1 Register Map (table: Register | Address | Width | Access | Description)
## 8.2 Memory Map
## 8.3 Clock Architecture
## 8.4 Reset Architecture
## 8.5 Power Domain Architecture
# 9. Timing Analysis
## 9.1 Critical Timing Paths
## 9.2 Setup and Hold Margins
## 9.3 Clock Domain Crossings
# 10. Resource Utilization
## 10.1 FPGA/ASIC Resource Budget (table: Resource | Used | Available | Utilization %)
# 11. Requirements Traceability (table: HDS Section | HRS Requirement ID | Verification Method)
# 12. Safety Analysis Reference
## 12.1 Failure Mode Impact Summary
## 12.2 Hardware Safety Mechanisms
# 13. Approvals (table: Role / Title | Name | Signature | Date)"""


class HDSAgent(BaseDocumentAgent):
    doc_id = "HDS"
    doc_title = "Hardware Design Specification"
    stage = 1
    dep_specs: list[DepSpec] = [
        DepSpec("HRS", context_mode="full"),
        DepSpec("HDP", context_mode="summary"),
    ]
    dal_requirements = ["A", "B", "C", "D"]

    async def build_prompt(self, context: GenerationContext) -> tuple[str, str]:
        pi = context.project_info

        hrs_ctx = context.registry.get_context("HRS", "full") if context.registry else ""
        hdp_ctx = context.registry.get_context("HDP", "summary") if context.registry else ""
        upstream = ""
        if hrs_ctx:
            upstream += f"\n=== HRS (Hardware Requirements) ===\n{hrs_ctx[:4000]}\n"
        if hdp_ctx:
            upstream += f"\n=== HDP Summary ===\n{hdp_ctx}\n"

        input_snippets = ""
        for key in ["SyRS", "SRD", "ICD"]:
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
            f"Generate the complete HDS — Hardware Design Specification — "
            f"for project '{pi.project_name}' following DO-254 Section 5.2.2 requirements.\n"
            f"Hardware Device: {getattr(pi, 'hardware_ref', None) or '[Project Specific – To Be Completed]'}\n"
            f"Processor/FPGA: {getattr(pi, 'processor', None) or '[Project Specific – To Be Completed]'}\n"
            f"{upstream}{input_snippets}{feedback}{additional}\n\n{SECTION_TEMPLATE}"
        )
        return system, user

    async def generate(self, context: GenerationContext) -> AsyncIterator[str]:
        system, user = await self.build_prompt(context)
        async for chunk in context.llm_service.stream(system, user):
            yield chunk
