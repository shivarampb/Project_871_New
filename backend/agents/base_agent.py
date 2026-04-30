"""
Base agent interface for DO-178C document generation.
"""
from __future__ import annotations
from abc import ABC, abstractmethod
from dataclasses import dataclass, field
from typing import AsyncIterator, Literal

ContextMode = Literal["full", "summary"]

@dataclass
class DepSpec:
    doc_id: str
    context_mode: ContextMode = "full"

@dataclass
class ValidationResult:
    passed: bool
    issues: list[str] = field(default_factory=list)

class BaseDocumentAgent(ABC):
    doc_id: str
    doc_title: str
    stage: int
    dep_specs: list[DepSpec]
    dal_requirements: list[str]   # DAL levels that require this doc

    @property
    def dependencies(self) -> list[str]:
        return [d.doc_id for d in self.dep_specs]

    @abstractmethod
    async def build_prompt(self, context: "GenerationContext") -> tuple[str, str]:
        """Return (system_prompt, user_message)."""
        ...

    @abstractmethod
    async def generate(self, context: "GenerationContext") -> AsyncIterator[str]:
        ...

    async def validate_output(self, content: str) -> ValidationResult:
        issues = []
        placeholder_count = content.count("[Project Specific")
        if placeholder_count > 15:
            issues.append(f"Too many placeholders ({placeholder_count}). Extract more values from context.")
        # Check for required section headings
        if "# 1." not in content and "# 1 " not in content:
            issues.append("Missing Section 1 (Purpose/Scope)")
        if len(content) < 500:
            issues.append("Document is too short — likely incomplete generation.")
        return ValidationResult(passed=len(issues) == 0, issues=issues)

    async def generate_summary(self, content: str, llm_service) -> str:
        """
        Fast regex-based summary extractor — no LLM call.
        Pulls the first sentence/paragraph of each top-level section
        and key value lines (DAL, tool, version assignments).
        Falls back to the first 600 chars if content is too short.
        """
        import re

        if len(content) < 400:
            return content[:600]

        lines = content.splitlines()
        summary_parts: list[str] = []

        # 1. Grab doc title and first paragraph
        body_lines: list[str] = []
        for line in lines[:30]:
            stripped = line.strip()
            if stripped and not stripped.startswith("#"):
                body_lines.append(stripped)
            if len(body_lines) >= 3:
                break
        if body_lines:
            summary_parts.append(" ".join(body_lines))

        # 2. Grab first sentence of each top-level section (# N.)
        section_re = re.compile(r"^#{1,2}\s+(\d+\.?\s+.+)$")
        value_re   = re.compile(
            r"(?:DAL|Level|Version|Compiler|Language|RTOS|Processor|Authority|"
            r"Organisation|Manager|Engineer|Standard)\s*[:\|]\s*(.+)",
            re.IGNORECASE,
        )

        current_section = ""
        section_body: list[str] = []
        collected_sections = 0

        for line in lines:
            stripped = line.strip()
            m = section_re.match(stripped)
            if m:
                # Flush previous section
                if current_section and section_body and collected_sections < 6:
                    first = next((s for s in section_body if s), "")
                    if first:
                        summary_parts.append(f"{current_section}: {first[:120]}")
                    collected_sections += 1
                current_section = m.group(1).strip()
                section_body = []
            elif stripped and current_section and not stripped.startswith("|") and not stripped.startswith("-"):
                section_body.append(stripped)

            # Also capture key=value lines
            vm = value_re.search(stripped)
            if vm:
                summary_parts.append(stripped[:120])

        # Deduplicate while preserving order
        seen: set[str] = set()
        unique: list[str] = []
        for p in summary_parts:
            key = p[:60]
            if key not in seen:
                seen.add(key)
                unique.append(p)

        summary = "\n".join(unique[:12])
        return summary if summary else content[:600]

    async def self_correct(self, content: str, issues: list[str], context: "GenerationContext") -> AsyncIterator[str]:
        """Re-generate with correction instructions."""
        correction_prompt = (
            "The following issues were found in the generated document:\n"
            + "\n".join(f"- {i}" for i in issues)
            + "\n\nPlease regenerate the complete document fixing all issues. "
            "Extract real values from the provided context — do not use placeholders for known information."
        )
        corrected_context = GenerationContext(
            project_info=context.project_info,
            input_doc_texts=context.input_doc_texts,
            registry=context.registry,
            llm_service=context.llm_service,
            attempt_number=context.attempt_number,
            rejection_feedback=correction_prompt,
            additional_instructions=context.additional_instructions,
        )
        async for chunk in self.generate(corrected_context):
            yield chunk


@dataclass
class GenerationContext:
    project_info: object           # ProjectInfo instance
    input_doc_texts: dict[str, str]
    registry: object               # ContextRegistry instance
    llm_service: object            # LLMService instance
    attempt_number: int = 1
    rejection_feedback: str | None = None
    additional_instructions: str | None = None
