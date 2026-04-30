"""
HTR — Hardware Test Report
DO-254 Stage 4 document. Depends on HVP, HDS, HRS.
"""
from __future__ import annotations
from typing import AsyncIterator
from agents.base_agent import BaseDocumentAgent, DepSpec, GenerationContext
from agents.do254._base_do254 import build_system_prompt

SECTION_TEMPLATE = """Generate a complete HTR with these numbered sections:
# 1. Purpose
# 2. Scope
# 3. Reference Documents (table: Document Title | Document Number | Revision)
# 4. Acronyms and Definitions (table)
# 5. Test Summary
## 5.1 Test Objectives
## 5.2 Test Environment (table: Equipment | Part Number | Cal. Date | Calibration Status)
## 5.3 Test Configuration
## 5.4 Test Personnel (table: Name | Role | Organization)
# 6. Requirements Coverage
## 6.1 Requirements Verification Matrix (table: HRS Req ID | Test Case ID | Result | Notes)
## 6.2 Coverage Analysis
## 6.3 Unverified Requirements and Justification
# 7. Test Results
## 7.1 Functional Tests (table: Test ID | Description | Expected | Actual | Pass/Fail)
## 7.2 Performance Tests (table: Test ID | Parameter | Limit | Measured | Pass/Fail)
## 7.3 Environmental Tests (table: Test ID | Condition | Standard | Result | Pass/Fail)
## 7.4 Robustness Tests
# 8. Structural Coverage Results (DAL A/B)
## 8.1 Statement Coverage Summary
## 8.2 Branch Coverage Summary
## 8.3 Condition Coverage Summary
## 8.4 Uncovered Elements and Justification
# 9. Anomalies and Problem Reports
## 9.1 Open Problem Reports (table: PR ID | Description | Severity | Status)
## 9.2 Closed Problem Reports (table: PR ID | Description | Resolution)
# 10. Test Conclusions
## 10.1 Overall Pass/Fail Summary
## 10.2 Outstanding Items
## 10.3 Certification Readiness Statement
# 11. Approvals (table: Role / Title | Name | Signature | Date)"""


class HTRAgent(BaseDocumentAgent):
    doc_id = "HTR"
    doc_title = "Hardware Test Report"
    stage = 4
    dep_specs: list[DepSpec] = [
        DepSpec("HVP", context_mode="summary"),
        DepSpec("HDS", context_mode="summary"),
        DepSpec("HRS", context_mode="summary"),
    ]
    dal_requirements = ["A", "B", "C", "D"]

    async def build_prompt(self, context: GenerationContext) -> tuple[str, str]:
        pi = context.project_info

        upstream = ""
        for doc_id in ["HVP", "HDS", "HRS"]:
            ctx = context.registry.get_context(doc_id, "summary") if context.registry else ""
            if ctx:
                upstream += f"\n=== {doc_id} Summary ===\n{ctx}\n"

        input_snippets = ""
        for key in ["SyRS", "SRD", "TestData"]:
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
            f"Generate the complete HTR — Hardware Test Report — "
            f"for project '{pi.project_name}' following DO-254 Section 6.3 requirements.\n"
            f"Hardware Device: {getattr(pi, 'hardware_ref', None) or '[Project Specific – To Be Completed]'}\n"
            f"{upstream}{input_snippets}{feedback}{additional}\n\n{SECTION_TEMPLATE}"
        )
        return system, user

    async def generate(self, context: GenerationContext) -> AsyncIterator[str]:
        system, user = await self.build_prompt(context)
        async for chunk in context.llm_service.stream(system, user):
            yield chunk
