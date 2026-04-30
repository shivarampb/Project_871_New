"""
HQAP — Hardware Quality Assurance Plan
DO-254 Stage 1 document. Depends on PHAC.
"""
from __future__ import annotations
from typing import AsyncIterator
from agents.base_agent import BaseDocumentAgent, DepSpec, GenerationContext
from agents.do254._base_do254 import build_system_prompt

SECTION_TEMPLATE = """Generate a complete HQAP with these numbered sections:
# 1. Purpose
# 2. Scope
# 3. Reference Documents (table: Document Title | Document Number | Revision)
# 4. Acronyms and Definitions (table)
# 5. HQA Organization
## 5.1 HQA Roles and Responsibilities (table: Role | Name/Group | Responsibility)
## 5.2 HQA Independence
## 5.3 Authority and Escalation
# 6. HQA Activities
## 6.1 Plan Reviews (PHAC, HDP, HVP, HCMP review participation)
## 6.2 Process Audits (table: Audit Type | Frequency | Scope | Responsible)
## 6.3 Lifecycle Data Reviews
## 6.4 Transition Criteria Verification
# 7. Standards and Procedures Compliance
## 7.1 DO-254 Standards Compliance Monitoring
## 7.2 Non-Conformance Reporting
## 7.3 Corrective Action Process
# 8. Problem Reporting and Tracking
## 8.1 Problem Report Process
## 8.2 Root Cause Analysis
## 8.3 Metrics (table: Metric | Target | Measurement Method)
# 9. Hardware Quality Records
## 9.1 Records List (table: Record | Storage Location | Retention Period)
## 9.2 Record Integrity
# 10. Subcontractor and Supplier Oversight
## 10.1 Supplier Qualification
## 10.2 Incoming Inspection
# 11. Schedules and Milestones (table: Milestone | Description | Target Date)
# 12. Approvals (table: Role / Title | Name | Signature | Date)"""


class HQAPAgent(BaseDocumentAgent):
    doc_id = "HQAP"
    doc_title = "Hardware Quality Assurance Plan"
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
            f"Generate the complete HQAP — Hardware Quality Assurance Plan — "
            f"for project '{pi.project_name}' following DO-254 Section 8 requirements.\n"
            f"Hardware Device: {getattr(pi, 'hardware_ref', None) or '[Project Specific – To Be Completed]'}\n"
            f"Organization: {pi.dev_org}\n"
            f"{upstream}{input_snippets}{feedback}{additional}\n\n{SECTION_TEMPLATE}"
        )
        return system, user

    async def generate(self, context: GenerationContext) -> AsyncIterator[str]:
        system, user = await self.build_prompt(context)
        async for chunk in context.llm_service.stream(system, user):
            yield chunk
