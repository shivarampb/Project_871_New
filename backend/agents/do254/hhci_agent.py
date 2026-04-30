"""
HHCI — Hardware Hierarchical Configuration Index
DO-254 Stage 4 document. Depends on HDS and HCMP.
"""
from __future__ import annotations
from typing import AsyncIterator
from agents.base_agent import BaseDocumentAgent, DepSpec, GenerationContext
from agents.do254._base_do254 import build_system_prompt

SECTION_TEMPLATE = """Generate a complete HHCI with these numbered sections:
# 1. Purpose
# 2. Scope
# 3. Reference Documents (table: Document Title | Document Number | Revision)
# 4. Acronyms and Definitions (table)
# 5. Hardware Configuration Baseline
## 5.1 Requirements Baseline
## 5.2 Design Baseline
## 5.3 Production Baseline
# 6. Hardware Configuration Items
## 6.1 Top-Level Hardware Item (table: Item | Part Number | Version | Description)
## 6.2 Design Data Items (table: Item | Identifier | Version | File/Location | Checksum)
## 6.3 HDL Source Files (table: File Name | Module | Version | Checksum | Description)
## 6.4 Synthesis Netlists (table: Netlist | Version | Synthesis Tool | Checksum)
## 6.5 Bitstream / Programming Files (table: File | Version | Target Device | Checksum)
# 7. Hardware Lifecycle Data Index
## 7.1 Plans and Standards (table: Document | Doc Number | Revision | Location)
## 7.2 Design Documents (table: Document | Doc Number | Revision | Location)
## 7.3 Verification Data (table: Item | Identifier | Version | Location)
# 8. Manufacturing Data
## 8.1 Fabrication Data (table: Item | Part Number | Supplier | Version)
## 8.2 Assembly Data
## 8.3 Test Fixtures (table: Fixture | Part Number | Version)
# 9. Problem Report Status
## 9.1 Open Problem Reports (table: PR ID | Title | Severity | Baseline Impact)
## 9.2 Configuration Change Summary
# 10. Archive and Media Information
## 10.1 Archive Media (table: Media ID | Content | Date | Location)
## 10.2 Checksum Verification Method
# 11. Approvals (table: Role / Title | Name | Signature | Date)"""


class HHCIAgent(BaseDocumentAgent):
    doc_id = "HHCI"
    doc_title = "Hardware Hierarchical Configuration Index"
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
            f"Generate the complete HHCI — Hardware Hierarchical Configuration Index — "
            f"for project '{pi.project_name}' following DO-254 Section 7.3 requirements.\n"
            f"Hardware Device: {getattr(pi, 'hardware_ref', None) or '[Project Specific – To Be Completed]'}\n"
            f"Processor/FPGA: {getattr(pi, 'processor', None) or '[Project Specific – To Be Completed]'}\n"
            f"{upstream}{input_snippets}{feedback}{additional}\n\n{SECTION_TEMPLATE}"
        )
        return system, user

    async def generate(self, context: GenerationContext) -> AsyncIterator[str]:
        system, user = await self.build_prompt(context)
        async for chunk in context.llm_service.stream(system, user):
            yield chunk
