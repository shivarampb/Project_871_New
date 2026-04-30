"""
AI-based extraction of ProjectInfo fields from uploaded input documents.
Two-pass strategy:
  Pass 1 — fast regex/keyword scan (no LLM cost, catches obvious values)
  Pass 2 — deep LLM analysis of full combined text (catches buried/implicit values)
"""
from __future__ import annotations
import json
import re


# ─── Pass 1: regex / keyword scan ────────────────────────────────────────────

_DAL_RE    = re.compile(r'\bDAL[-\s]?([ABCDE])\b', re.IGNORECASE)
_VER_RE    = re.compile(r'\bv(?:ersion)?\s*(\d+\.\d+(?:\.\d+)?)\b', re.IGNORECASE)
_LANG_RE   = re.compile(r'\b(Ada\s*\d*|C\+\+|MISRA[-\s]?C|VHDL|Verilog|Python|Java|Assembly)\b', re.IGNORECASE)
_RTOS_RE   = re.compile(r'\b(INTEGRITY|VxWorks|LynxOS|ThreadX|FreeRTOS|RTEMS|QNX|PikeOS|ARINC\s*653)\b', re.IGNORECASE)
_COMPILER_RE = re.compile(r'\b(Green\s*Hills\s*MULTI|GCC|LLVM|IAR\s*EWARM|Keil|ARM\s*Compiler|Wind\s*River|GNAT)\b', re.IGNORECASE)
_PROC_RE   = re.compile(r'\b(PowerPC|MPC\d+|ARM\s*Cortex[-\w]+|SPARC|x86|AMD\s*\w+|Intel\s*\w+|Xilinx\s*\w+|Virtex[-\w]+)\b', re.IGNORECASE)
_AUTH_RE   = re.compile(r'\b(FAA|EASA|DGCA|CEMILAC|ANAC|CASA|TCCA|CAAI|JCAB)\b', re.IGNORECASE)


def _regex_scan(texts: dict[str, str]) -> dict:
    """Quick regex pass — no LLM needed."""
    combined = " ".join(texts.values())
    result: dict = {}

    m = _DAL_RE.search(combined)
    if m:
        result["dal_level"] = m.group(1).upper()

    m = _LANG_RE.search(combined)
    if m:
        result["programming_language"] = m.group(0)

    m = _RTOS_RE.search(combined)
    if m:
        result["rtos"] = m.group(0)

    m = _COMPILER_RE.search(combined)
    if m:
        result["compiler"] = m.group(0)

    m = _PROC_RE.search(combined)
    if m:
        result["processor"] = m.group(0)

    m = _AUTH_RE.search(combined)
    if m:
        result["cert_authority"] = m.group(0)

    m = _VER_RE.search(combined)
    if m:
        result["version"] = m.group(1)

    return result


# ─── Pass 2: deep LLM extraction ─────────────────────────────────────────────

async def _llm_extract(input_texts: dict[str, str], llm_service, max_chars_per_doc: int = 4000) -> dict:
    """Full LLM extraction — reads up to max_chars_per_doc from each uploaded file."""
    combined = ""
    for key in ["SyRS", "SRD", "SDD", "SSA"]:
        text = input_texts.get(key, "").strip()
        if text:
            combined += f"\n\n=== {key} ===\n{text[:max_chars_per_doc]}"

    if not combined.strip():
        return {}

    system = (
        "You are an expert DO-178C/DO-254 documentation analyst at an avionics engineering firm. "
        "Extract every piece of project metadata you can find from the provided documents. "
        "Be thorough — read carefully including headers, tables, footers, and cover pages."
    )

    user = (
        "Extract ALL of the following fields from the documents below.\n"
        "Return ONLY a valid JSON object with these exact keys (use \"\" for not found):\n\n"
        "{\n"
        '  "project_name":         "(full software/hardware item name)",\n'
        '  "aircraft_type":        "(aircraft platform or system name)",\n'
        '  "dal_level":            "(single letter: A, B, C, D, or E)",\n'
        '  "dev_org":              "(full developing organisation name)",\n'
        '  "cert_authority":       "(certifying authority: FAA / EASA / CEMILAC / DGCA etc.)",\n'
        '  "spm_name":             "(Software/Hardware Project Manager full name)",\n'
        '  "sqa_name":             "(SQA lead full name)",\n'
        '  "der_name":             "(DER name and designation number)",\n'
        '  "description":          "(concise software/hardware functional description)",\n'
        '  "programming_language": "(language(s) used)",\n'
        '  "rtos":                 "(RTOS name and version, or None)",\n'
        '  "compiler":             "(compiler name and version)",\n'
        '  "processor":            "(target processor or FPGA part number)",\n'
        '  "hardware_ref":         "(hardware board part number or EDA tools reference)",\n'
        '  "version":              "(document version number)"\n'
        "}\n\n"
        "Rules:\n"
        "- dal_level must be exactly one letter: A, B, C, D, or E\n"
        "- Do NOT invent values — only extract what is explicitly stated\n"
        "- Return raw JSON only, no markdown fences\n\n"
        f"Documents:{combined}"
    )

    buffer: list[str] = []
    try:
        async for chunk in llm_service.stream(system, user):
            buffer.append(chunk)
        raw = "".join(buffer)
        # Find the JSON object in the response
        match = re.search(r'\{.*\}', raw, re.DOTALL)
        if match:
            data = json.loads(match.group())
            # Normalise DAL level
            dal = str(data.get("dal_level", "")).strip().upper()
            if dal in {"A", "B", "C", "D", "E"}:
                data["dal_level"] = dal
            elif dal:
                data["dal_level"] = ""
            return data
    except Exception:
        pass
    return {}


# ─── Public API ───────────────────────────────────────────────────────────────

async def extract_project_info(input_texts: dict[str, str], llm_service) -> dict:
    """
    Two-pass extraction:
      1. Fast regex scan (free, instant)
      2. Deep LLM pass on full text
    LLM results take precedence; regex fills in any gaps.
    Empty strings are discarded so they don't overwrite found values.
    """
    # Pass 1: regex
    regex_result = _regex_scan(input_texts)

    # Pass 2: LLM deep analysis
    llm_result = await _llm_extract(input_texts, llm_service)

    # Merge: LLM wins for non-empty values; regex fills gaps
    merged: dict = {}
    all_keys = set(regex_result) | set(llm_result)
    for key in all_keys:
        llm_val   = str(llm_result.get(key,   "")).strip()
        regex_val = str(regex_result.get(key, "")).strip()
        if llm_val:
            merged[key] = llm_val
        elif regex_val:
            merged[key] = regex_val

    return merged


async def re_analyse_for_missing(
    input_texts: dict[str, str],
    existing_info: dict,
    missing_fields: list[str],
    llm_service,
) -> dict:
    """
    Targeted re-analysis: focus the LLM specifically on the missing fields.
    Returns only newly found values (caller merges into existing_info).
    """
    if not input_texts or not missing_fields:
        return {}

    combined = ""
    for key in ["SyRS", "SRD", "SDD", "SSA"]:
        text = input_texts.get(key, "").strip()
        if text:
            combined += f"\n\n=== {key} ===\n{text[:5000]}"

    if not combined.strip():
        return {}

    fields_str = "\n".join(f'  "{f}": ""' for f in missing_fields)
    already_str = "\n".join(
        f"  {k}: {v}" for k, v in existing_info.items() if v
    )

    system = (
        "You are an expert DO-178C/DO-254 documentation analyst. "
        "Search the documents thoroughly for the requested missing fields."
    )
    user = (
        f"We already extracted these values from the documents:\n{already_str}\n\n"
        f"But we could NOT find values for these fields:\n{fields_str}\n\n"
        "Please search the documents again carefully — including tables, headers, "
        "footers, cover pages, and appendices — and extract only these missing fields.\n"
        "Return ONLY a JSON object with just these keys (use \"\" if truly not found):\n"
        "{" + fields_str + "}\n\n"
        "Rules: dal_level must be A/B/C/D/E only. Return raw JSON, no markdown.\n\n"
        f"Documents:{combined}"
    )

    buffer: list[str] = []
    try:
        async for chunk in llm_service.stream(system, user):
            buffer.append(chunk)
        raw = "".join(buffer)
        match = re.search(r'\{.*\}', raw, re.DOTALL)
        if match:
            data = json.loads(match.group())
            # Return only non-empty values for the requested fields
            return {
                k: str(v).strip()
                for k, v in data.items()
                if k in missing_fields and str(v).strip()
            }
    except Exception:
        pass
    return {}
