"""
HWCI — Hardware/Software Configuration Index
DO-254 Stage 4 document. Depends on HDS and HCMP.
"""
from __future__ import annotations
from typing import AsyncIterator
from agents.base_agent import BaseDocumentAgent, DepSpec, GenerationContext
from agents.do254._base_do254 import build_system_prompt

SECTION_TEMPLATE = """Generate a complete HWCI with these numbered sections:
# 1. Purpose
# 2. Scope
# 3. Reference Documents (table: Document Title | Document Number | Revision)
# 4. Acronyms and Definitions (table)
# 5. System Configuration Baseline
## 5.1 System Description
## 5.2 Hardware/Software Interface Overview
## 5.3 Baseline Identification
# 6. Hardware Configuration Items
## 6.1 Hardware Items (table: Item | Part Number | Version | DAL | Description)
## 6.2 FPGA / ASIC Items (table: Device | Part Number | Bitstream Version | Checksum)
## 6.3 PCB Assemblies (table: Assembly | Part Number | Rev | Supplier)
## 6.4 Electronic Components (table: Component | MPN | Qty | Manufacturer | Status)
# 7. Software Configuration Items (interfacing with hardware)
## 7.1 Firmware/Embedded Software (table: Component | Version | DO-178C DAL | Language)
## 7.2 RTOS / BSP
## 7.3 Software-Hardware Interface Mapping (table: SW Function | HW Interface | Protocol)
# 8. System Integration Data
## 8.1 Integration Test Configuration
## 8.2 Target Hardware Platform
## 8.3 Lab Environment
# 9. Lifecycle Data Cross-Reference
## 9.1 Hardware Lifecycle Data (table: Document | Doc Number | Revision | DO-254 Table A Ref)
## 9.2 Software Lifecycle Data (table: Document | Doc Number | Revision | DO-178C Table Ref)
# 10. Configuration Audit Status
## 10.1 FCA Status
## 10.2 PCA Status
# 11. Open Problem Reports (table: PR ID | Title | Severity | Impact on Baseline)
# 12. Approvals (table: Role / Title | Name | Signature | Date)"""


class HWCIAgent(BaseDocumentAgent):
    doc_id = "HWCI"
    doc_title = "Hardware/Software Configuration Index"
    stage = 4
    dep_specs: list[DepSpec] = [
        DepSpec("HDS", context_mode="summary"),
        DepSpec("HCMP", context_mode="summary"),
    ]
    dal_requirements = ["A", "B", "C", "D"]

    async def build_prompt(self, context: GenerationContext) -> tuple[str, str]:
        pi = context.project_info

        upstream = ""
        for doc_id in ["HDS", "HCMP"]:
            ctx = context.registry.get_context(doc_id, "summary") if context.registry else ""
            if ctx:
                upstream += f"\n=== {doc_id} Summary ===\n{ctx}\n"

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
            f"Generate the complete HWCI — Hardware/Software Configuration Index — "
            f"for project '{pi.project_name}' following DO-254 Section 7.3 requirements.\n"
            f"Hardware Device: {getattr(pi, 'hardware_ref', None) or '[Project Specific – To Be Completed]'}\n"
            f"Processor/FPGA: {getattr(pi, 'processor', None) or '[Project Specific – To Be Completed]'}\n"
            f"RTOS: {getattr(pi, 'rtos', None) or '[Project Specific – To Be Completed]'}\n"
            f"{upstream}{input_snippets}{feedback}{additional}\n\n{SECTION_TEMPLATE}"
        )
        return system, user

    async def generate(self, context: GenerationContext) -> AsyncIterator[str]:
        system, user = await self.build_prompt(context)
        async for chunk in context.llm_service.stream(system, user):
            yield chunk
