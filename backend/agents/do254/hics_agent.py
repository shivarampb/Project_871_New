"""
HICS — Hardware Implementation / Code Standards
DO-254 Stage 1 document. Depends on HDP.
"""
from __future__ import annotations
from typing import AsyncIterator
from agents.base_agent import BaseDocumentAgent, DepSpec, GenerationContext
from agents.do254._base_do254 import build_system_prompt

SECTION_TEMPLATE = """Generate a complete HICS with these numbered sections:
# 1. Purpose
# 2. Scope
# 3. Reference Documents (table: Document Title | Document Number | Revision)
# 4. Acronyms and Definitions (table)
# 5. Design Language Standards
## 5.1 HDL Coding Standards (VHDL / Verilog / SystemVerilog)
## 5.2 Schematic Capture Standards
## 5.3 PCB Layout Standards (if applicable)
# 6. Design Rules
## 6.1 Naming Conventions (table: Entity Type | Convention | Example)
## 6.2 File and Module Structure
## 6.3 Port and Signal Naming
## 6.4 Clock Domain Rules
## 6.5 Reset Architecture
# 7. HDL Coding Guidelines
## 7.1 Sequential Logic Style
## 7.2 Combinational Logic Style
## 7.3 Prohibited Constructs (table: Construct | Reason | Alternative)
## 7.4 State Machine Guidelines
## 7.5 Arithmetic and Overflow Handling
# 8. Documentation Standards
## 8.1 File Header Template
## 8.2 Inline Comment Requirements
## 8.3 Block Diagram Requirements
# 9. Synthesis and Implementation Constraints
## 9.1 Timing Constraints Format
## 9.2 Area/Resource Constraints
# 10. Design Verification Standards
## 10.1 Testbench Structure
## 10.2 Assertion Standards
## 10.3 Coverage Goals
# 11. Compliance Verification
## 11.1 Lint Check Requirements
## 11.2 Peer Review Checklist
# 12. Approvals (table: Role / Title | Name | Signature | Date)"""


class HICSAgent(BaseDocumentAgent):
    doc_id = "HICS"
    doc_title = "Hardware Implementation/Code Standards"
    stage = 1
    dep_specs: list[DepSpec] = [DepSpec("HDP", context_mode="summary")]
    dal_requirements = ["A", "B", "C", "D"]

    async def build_prompt(self, context: GenerationContext) -> tuple[str, str]:
        pi = context.project_info

        hdp_ctx = context.registry.get_context("HDP", "summary") if context.registry else ""
        upstream = f"\n=== HDP Summary ===\n{hdp_ctx}\n" if hdp_ctx else ""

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
            f"Generate the complete HICS — Hardware Implementation/Code Standards — "
            f"for project '{pi.project_name}' following DO-254 Section 5.2.3 requirements.\n"
            f"Hardware Device: {getattr(pi, 'hardware_ref', None) or '[Project Specific – To Be Completed]'}\n"
            f"Processor/FPGA: {getattr(pi, 'processor', None) or '[Project Specific – To Be Completed]'}\n"
            f"{upstream}{input_snippets}{feedback}{additional}\n\n{SECTION_TEMPLATE}"
        )
        return system, user

    async def generate(self, context: GenerationContext) -> AsyncIterator[str]:
        system, user = await self.build_prompt(context)
        async for chunk in context.llm_service.stream(system, user):
            yield chunk
