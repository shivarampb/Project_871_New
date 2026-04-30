"""
HCMP — Hardware Configuration Management Plan
DO-254 Stage 1 document. Depends on PHAC.
"""
from __future__ import annotations
from typing import AsyncIterator
from agents.base_agent import BaseDocumentAgent, DepSpec, GenerationContext
from agents.do254._base_do254 import build_system_prompt

SECTION_TEMPLATE = """Generate a complete HCMP with these numbered sections:
# 1. Purpose
# 2. Scope
# 3. Reference Documents (table: Document Title | Document Number | Revision)
# 4. Acronyms and Definitions (table)
# 5. Configuration Management Overview
## 5.1 CM Objectives
## 5.2 CM Organization and Responsibilities (table: Role | Responsibility)
## 5.3 CM Environment
# 6. Configuration Identification
## 6.1 Configuration Items (table: CI Name | Type | Identifier | Version Scheme)
## 6.2 Hardware Baselines (Requirements | Design | Product)
## 6.3 Part Numbering Scheme
# 7. Configuration Control
## 7.1 Change Control Process
## 7.2 Change Control Board (CCB)
## 7.3 Problem Report and Change Request Process
## 7.4 Change Impact Analysis
# 8. Configuration Status Accounting
## 8.1 Status Reporting
## 8.2 Traceability Records
# 9. Configuration Audits
## 9.1 Functional Configuration Audit (FCA)
## 9.2 Physical Configuration Audit (PCA)
# 10. Configuration Management Tools (table: Tool | Version | Purpose)
# 11. Data Retention and Archive
## 11.1 Archive Policy
## 11.2 Retention Period
# 12. Schedules and Milestones (table: Milestone | Description | Target Date)
# 13. Approvals (table: Role / Title | Name | Signature | Date)"""


class HCMPAgent(BaseDocumentAgent):
    doc_id = "HCMP"
    doc_title = "Hardware Configuration Management Plan"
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
            f"Generate the complete HCMP — Hardware Configuration Management Plan — "
            f"for project '{pi.project_name}' following DO-254 Section 7 requirements.\n"
            f"Hardware Device: {getattr(pi, 'hardware_ref', None) or '[Project Specific – To Be Completed]'}\n"
            f"Organization: {pi.dev_org}\n"
            f"{upstream}{input_snippets}{feedback}{additional}\n\n{SECTION_TEMPLATE}"
        )
        return system, user

    async def generate(self, context: GenerationContext) -> AsyncIterator[str]:
        system, user = await self.build_prompt(context)
        async for chunk in context.llm_service.stream(system, user):
            yield chunk
