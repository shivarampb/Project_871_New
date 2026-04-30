"""
HDP — Hardware Development Plan
DO-254 Stage 1 document. Depends on PHAC.
"""
from __future__ import annotations
from typing import AsyncIterator
from agents.base_agent import BaseDocumentAgent, DepSpec, GenerationContext
from agents.do254._base_do254 import build_system_prompt

SECTION_TEMPLATE = """Generate a complete HDP with these numbered sections:
# 1. Purpose
# 2. Scope
# 3. Reference Documents (table: Document Title | Document Number | Revision)
# 4. Acronyms and Definitions (table)
# 5. Hardware Development Overview
## 5.1 Hardware Development Approach
## 5.2 Design Methodology
## 5.3 FPGA/ASIC Development Flow (if applicable)
# 6. Hardware Development Environment
## 6.1 Design Tools (table: Tool | Version | Purpose | TQL)
## 6.2 Simulation and Synthesis Tools
## 6.3 Configuration Management Tools
# 7. Hardware Design Standards
## 7.1 Design Languages (VHDL, Verilog, schematic)
## 7.2 Naming Conventions
## 7.3 HDL Coding Standards Reference
# 8. Development Lifecycle
## 8.1 Requirements Capture
## 8.2 Conceptual Design
## 8.3 Detailed Design
## 8.4 Implementation
## 8.5 Production Transition
# 9. Reviews and Audits
## 9.1 Hardware Design Reviews (table: Review | Inputs | Entry Criteria | Exit Criteria)
## 9.2 Audit Schedule
# 10. Metrics and Reporting
## 10.1 Progress Metrics
## 10.2 Review Findings Tracking
# 11. Schedules and Milestones (table: Milestone | Description | Target Date)
# 12. Approvals (table: Role / Title | Name | Signature | Date)"""


class HDPAgent(BaseDocumentAgent):
    doc_id = "HDP"
    doc_title = "Hardware Development Plan"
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
            f"Generate the complete HDP — Hardware Development Plan — "
            f"for project '{pi.project_name}' following DO-254 Section 4.1 requirements.\n"
            f"Hardware Device: {getattr(pi, 'hardware_ref', None) or '[Project Specific – To Be Completed]'}\n"
            f"Processor/FPGA: {getattr(pi, 'processor', None) or '[Project Specific – To Be Completed]'}\n"
            f"{upstream}{input_snippets}{feedback}{additional}\n\n{SECTION_TEMPLATE}"
        )
        return system, user

    async def generate(self, context: GenerationContext) -> AsyncIterator[str]:
        system, user = await self.build_prompt(context)
        async for chunk in context.llm_service.stream(system, user):
            yield chunk
