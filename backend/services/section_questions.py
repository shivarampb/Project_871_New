"""
Section Questions Service — generates contextual questions for missing document fields.

Design:
  - "shared" fields (project_name, dal_level, aircraft_type, etc.) are asked ONCE
    and reused across all selected documents.
  - "doc-specific" fields have unique names (e.g. svp_test_tools, scs_coding_standard)
    and are ALWAYS asked for their document. Answers are stored as structured context
    and injected into every agent via additional_context.
  - De-duplication is by field name only — unique field names = never skipped.
"""
from __future__ import annotations

# ─────────────────────────────────────────────────────────────────────────────
# Shared field names — asked at most ONCE across all selected documents.
# These map directly onto ProjectInfo attributes on the backend.
# ─────────────────────────────────────────────────────────────────────────────
_SHARED_FIELDS = frozenset({
    "project_name", "description", "aircraft_type", "dal_level",
    "cert_authority", "dev_org", "spm_name", "sqa_name", "der_name",
    "programming_language", "compiler", "processor", "rtos",
    "hardware_ref", "version",
})

# Per-document questions ordered by section.
# Each question dict keys:
#   section   – heading label shown in chat
#   field     – unique key; shared fields → stored in project_info dict;
#               doc-specific fields → stored in additional_context block
#   question  – text shown to user
#   optional  – True means user can skip
SECTION_QUESTIONS: dict[str, list[dict]] = {

    # ── DO-178C Stage 1 ──────────────────────────────────────────────────────

    "PSAC": [
        {"section": "§1 Purpose & Scope",     "field": "project_name",         "question": "What is the full project name?"},
        {"section": "§1 Purpose & Scope",     "field": "description",          "question": "Briefly describe what this software does and its function in the aircraft system.", "optional": True},
        {"section": "§1 Purpose & Scope",     "field": "aircraft_type",        "question": "What aircraft type or platform is this software designed for? (e.g. A320, F/A-18, ATR-72)"},
        {"section": "§2 Certification Basis", "field": "dal_level",            "question": "What is the Design Assurance Level?\n  A = Catastrophic  B = Hazardous  C = Major  D = Minor"},
        {"section": "§2 Certification Basis", "field": "cert_authority",       "question": "Who is the certification authority? (e.g. FAA, EASA, DGCA, CEMILAC, ANAC)"},
        {"section": "§3 Organization",        "field": "dev_org",              "question": "What is the full name of the developing organisation?"},
        {"section": "§3 Organization",        "field": "spm_name",             "question": "Who is the Software Project Manager (SPM)?", "optional": True},
        {"section": "§3 Organization",        "field": "sqa_name",             "question": "Who is the Software Quality Assurance (SQA) lead?", "optional": True},
        {"section": "§3 Organization",        "field": "der_name",             "question": "Who is the Designated Engineering Representative (DER)?", "optional": True},
        {"section": "§4 Software Overview",   "field": "programming_language", "question": "What programming language(s) are used? (e.g. Ada 2012, C99, C++)"},
        {"section": "§4 Software Overview",   "field": "compiler",             "question": "What compiler and version are used? (e.g. GCC 9.3, Green Hills MULTI 7.1, IAR Embedded Workbench 9.0)"},
        {"section": "§4 Software Overview",   "field": "processor",            "question": "What is the target processor / CPU? (e.g. PowerPC MPC5566, ARM Cortex-M7, TI TMS570LS)"},
        {"section": "§4 Software Overview",   "field": "rtos",                 "question": "What Real-Time Operating System (RTOS) is used? (Enter 'None' for bare-metal)"},
        {"section": "§4 Software Overview",   "field": "hardware_ref",         "question": "What is the target hardware reference / board part number? (e.g. DP-AVX-2024, LPC54628-EVK)"},
        {"section": "§5 Document Control",    "field": "version",              "question": "What version number should this document start at? (e.g. 1.0)", "optional": True},
    ],

    "SDP": [
        {"section": "§5 Lifecycle Model",    "field": "programming_language", "question": "What programming language(s) are used for development?"},
        {"section": "§5 Lifecycle Model",    "field": "rtos",                 "question": "What RTOS is used? (Enter 'None' for bare-metal)"},
        {"section": "§10 Development Tools", "field": "compiler",             "question": "What compiler(s) and version(s) are used?"},
        {"section": "§10 Development Tools", "field": "processor",            "question": "What is the target processor and development board?"},
        {"section": "§10 Development Tools", "field": "hardware_ref",         "question": "What is the target hardware reference / board?"},
        {"section": "§10 Development Tools", "field": "sdp_ide_tools",        "question": "What IDE and debug tools are used? (e.g. Eclipse + Lauterbach TRACE32, IAR Workbench + J-Link)"},
        {"section": "§11 CM Toolset",        "field": "sdp_cm_tool",          "question": "What configuration management (CM) tool is used? (e.g. Git + GitLab, SVN, PTC Integrity)"},
    ],

    "SVP": [
        {"section": "§7 Structural Coverage", "field": "dal_level",           "question": "Confirm the DAL level — determines structural coverage:\n  DAL-A: MC/DC  DAL-B: Decision  DAL-C: Statement"},
        {"section": "§8 Test Environment",    "field": "svp_test_hardware",   "question": "What hardware or simulator is used for software testing? (e.g. target board, hardware-in-the-loop rig, QEMU)"},
        {"section": "§11 Verification Tools", "field": "svp_test_tools",      "question": "What test tools are used? (e.g. VectorCAST 2023, LDRA TBvision 9.8, custom GDB scripts)"},
        {"section": "§11 Verification Tools", "field": "svp_coverage_tool",   "question": "What structural coverage tool measures MC/DC or decision coverage? (e.g. VectorCAST, BullseyeCoverage)", "optional": True},
    ],

    "SQAP": [
        {"section": "§4 QA Activities",   "field": "sqa_name",              "question": "Who is the SQA lead / SQA team representative?", "optional": True},
        {"section": "§4 QA Activities",   "field": "sqap_audit_schedule",   "question": "What are the planned QA audit intervals and gate criteria? (e.g. bi-weekly review, phase-gate audits at SRR/PDR/CDR/TRR)"},
        {"section": "§5 Non-conformance", "field": "sqap_ncr_process",      "question": "What is the non-conformance reporting (NCR) process / tool used? (e.g. JIRA, PTC Windchill, paper NCR forms)", "optional": True},
    ],

    "SCMP": [
        {"section": "§5 CM Items",       "field": "scmp_cm_system",         "question": "What version control system manages the software baseline? (e.g. Git + GitHub Enterprise, SVN 1.14, PTC Integrity 11.1)"},
        {"section": "§5 CM Items",       "field": "scmp_baseline_naming",   "question": "What is the baseline / release naming convention? (e.g. PROJECT-v1.0.0-BASELINE, SW-REL-1.0-CERT)"},
        {"section": "§6 Change Control", "field": "scmp_change_process",    "question": "What change control / problem reporting tool is used? (e.g. JIRA, Bugzilla, PTC Integrity CRs)", "optional": True},
    ],

    "SRS": [
        {"section": "§4 Functional Requirements", "field": "description",              "question": "Provide a high-level description of the software's functional requirements."},
        {"section": "§4 Functional Requirements", "field": "srs_perf_constraints",     "question": "What are the key performance constraints? (e.g. worst-case execution time < 10ms, stack < 64 KB, CPU load < 40%)"},
        {"section": "§4 Functional Requirements", "field": "srs_interfaces",           "question": "What are the key external interfaces and communication buses? (e.g. ARINC 429, MIL-STD-1553, CAN bus, discrete I/O)"},
        {"section": "§5 Safety Requirements",     "field": "srs_safety_requirements",  "question": "List any derived safety requirements or partition isolation requirements (e.g. memory protection, watchdog, CRC checks)."},
    ],

    "SDS": [
        {"section": "§4 Software Architecture",   "field": "sds_architecture",         "question": "Describe the top-level software architecture. (e.g. partitioned single-core, layered HAL + App + Services, ARINC 653 partitions)"},
        {"section": "§4 Software Architecture",   "field": "sds_task_scheduling",      "question": "How are software tasks/threads scheduled? (e.g. 10ms/100ms cyclic, preemptive priority-based RTOS, cooperative scheduler)"},
        {"section": "§5 Module Decomposition",    "field": "sds_major_modules",         "question": "List the major software modules or components. (e.g. Navigation Engine, Display Manager, BITE Handler, Communication Driver)"},
        {"section": "§6 Inter-module Interfaces", "field": "sds_icd",                   "question": "How is inter-module communication handled? (e.g. shared memory with semaphore, message queues, function call interfaces)", "optional": True},
    ],

    "SCS": [
        {"section": "§3 Coding Standards",    "field": "programming_language",      "question": "What programming language does this standard cover? (e.g. C, Ada, C++)"},
        {"section": "§3 Coding Standards",    "field": "scs_coding_standard",       "question": "Which coding standard applies? (e.g. MISRA-C:2012, JSF AV C++ Rev. C, AUTOSAR C++14, HIS Metrics)"},
        {"section": "§4 Static Analysis",     "field": "scs_static_analysis_tool",  "question": "What static analysis tool enforces the coding standard? (e.g. PC-lint Plus 2.0, Polyspace Code Prover, CodeSonar 7.2)"},
        {"section": "§5 Complexity Metrics",  "field": "scs_complexity_limit",      "question": "What cyclomatic complexity limit is imposed per function / module? (e.g. max 10 per MISRA Advisory Rule 15.5)", "optional": True},
    ],

    # ── DO-178C Stage 4 ──────────────────────────────────────────────────────

    "SECI": [
        {"section": "§2 Software Environment",  "field": "programming_language",    "question": "What programming language(s) and versions were used in the final build?"},
        {"section": "§2 Software Environment",  "field": "compiler",                "question": "What is the compiler name, version, and build flags used to produce the final executable?"},
        {"section": "§3 SW Components",         "field": "processor",               "question": "What is the target processor and board identifier for the certified deliverable?"},
        {"section": "§3 SW Components",         "field": "rtos",                    "question": "What RTOS version is part of the certified deliverable? (Enter 'None' for bare-metal)"},
        {"section": "§2 Development Tools",     "field": "seci_tool_list",          "question": "List ALL development and verification tools with exact versions used in this certification (compiler, linker, static analyser, test tool, CM tool, etc.)."},
        {"section": "§4 HW Reference",          "field": "seci_hw_cert_ref",        "question": "What is the hardware part number / drawing number this software is certified against? (ICD reference)"},
        {"section": "§5 Checksums",             "field": "seci_checksum_method",    "question": "What checksum or CRC method is used to verify the software load? (e.g. CRC-32, MD5, SHA-256)", "optional": True},
    ],

    "SCI": [
        {"section": "§2 SW Items",          "field": "sci_deliverable",         "question": "Describe the software deliverable: binary/executable name, version label, and checksum type used. (e.g. NAV_SW_v1.0.bin, SHA-256)"},
        {"section": "§3 Certified Baseline","field": "sci_cm_baseline",         "question": "What CM system tag or label identifies the final certified baseline? (e.g. Git tag v1.0.0-CERT, SVN rev 4240)"},
        {"section": "§4 Load Procedure",    "field": "sci_load_procedure",      "question": "What is the loading / flashing procedure for the target hardware? (tool name, port, steps)"},
        {"section": "§5 Configuration IDs", "field": "sci_part_numbers",        "question": "What part numbers / document numbers identify the certified configuration? (HW drawing, SW load part)", "optional": True},
    ],

    "IVVR": [
        {"section": "§4 Test Results",      "field": "ivvr_test_summary",       "question": "Summarise the overall test pass rate and any known open deviations, waivers, or Problem Reports. (e.g. 98.5% pass, 3 open PRs approved by DER)"},
        {"section": "§5 Coverage Results",  "field": "ivvr_coverage_results",   "question": "What structural coverage level was achieved? State coverage type and percentage. (e.g. MC/DC 100% achieved for DAL-A)"},
        {"section": "§6 Tool Qualification","field": "ivvr_tool_qualification",  "question": "Which test and verification tools required DO-330 qualification? List tool names and TQL levels. (e.g. VectorCAST TQL-5, LDRA TQL-5)"},
        {"section": "§7 Regression",        "field": "ivvr_regression_scope",   "question": "What is the regression test scope? (e.g. full suite re-run on every build, risk-based selection)", "optional": True},
    ],

    "SAS": [
        {"section": "§2 System Overview",    "field": "sas_function_statement",  "question": "Provide a concise statement of the software's function and its contribution to system safety. (e.g. 'Computes nav solution; loss of function is hazardous')"},
        {"section": "§3 Compliance Summary", "field": "sas_compliance_summary",  "question": "Confirm all DO-178C Table A-1 through A-10 objectives are met for this DAL level. Any partial compliance?"},
        {"section": "§4 Deviations",         "field": "sas_deviations",          "question": "Are there any approved deviations or alternative means of compliance (AMoC) accepted by the certification authority?", "optional": True},
        {"section": "§5 Open Items",         "field": "der_name",                "question": "Who is the DER signing off on software compliance? Provide name and designation number.", "optional": True},
    ],

    # ── DO-254 Planning ───────────────────────────────────────────────────────

    "PHAC": [
        {"section": "§1 Purpose",              "field": "project_name",          "question": "What is the full project / hardware item name?"},
        {"section": "§1 Purpose",              "field": "aircraft_type",         "question": "What aircraft platform or system does this hardware support?"},
        {"section": "§2 Cert Basis",           "field": "dal_level",             "question": "What is the Design Assurance Level for this hardware item?\n  A = Catastrophic  B = Hazardous  C = Major  D = Minor"},
        {"section": "§2 Cert Basis",           "field": "cert_authority",        "question": "Who is the certification authority? (e.g. FAA, EASA, CEMILAC)"},
        {"section": "§3 Organization",         "field": "dev_org",               "question": "What is the developing organisation's full name?"},
        {"section": "§3 Organization",         "field": "spm_name",              "question": "Who is the Hardware Project Manager?", "optional": True},
        {"section": "§3 Organization",         "field": "der_name",              "question": "Who is the DER responsible for hardware certification?", "optional": True},
        {"section": "§4 HW Overview",          "field": "phac_hw_item",          "question": "What is the hardware item? (e.g. FPGA part number, ASIC name, PCB reference, device family)"},
        {"section": "§4 HW Overview",          "field": "phac_eda_tools",        "question": "What EDA/synthesis tools are used? (e.g. Xilinx Vivado 2021.2, Synopsys Design Compiler G-2012.06)"},
        {"section": "§5 Document Control",     "field": "version",               "question": "What version number should this document start at?", "optional": True},
    ],

    "HDP": [
        {"section": "§5 Design Tools",   "field": "hdp_hdl_language",       "question": "What HDL language is used? (e.g. VHDL 2008, Verilog-2005, SystemVerilog)"},
        {"section": "§5 Design Tools",   "field": "hdp_eda_sim_tool",       "question": "What HDL simulator / EDA tool is used? (e.g. ModelSim 10.7, Questa 2022.3, Vivado Simulator)"},
        {"section": "§5 Design Tools",   "field": "hdp_fpga_device",        "question": "What is the target FPGA/ASIC device family and exact part number? (e.g. Xilinx Virtex-7 XC7V485T, Intel Cyclone V 5CEFA9)"},
        {"section": "§6 Lifecycle",      "field": "hdp_lifecycle_model",    "question": "Describe the hardware development lifecycle model used. (e.g. waterfall, V-model with peer reviews at each gate)", "optional": True},
    ],

    "HVVP": [
        {"section": "§6 Coverage",      "field": "dal_level",                "question": "Confirm the DAL — determines required functional coverage:\n  DAL-A/B: 100% functional coverage  DAL-C: TBD"},
        {"section": "§6 Coverage",      "field": "hvvp_coverage_metric",     "question": "What functional coverage metric is targeted? (e.g. 100% statement + branch for DAL-A/B, toggle coverage)"},
        {"section": "§7 Test Tools",    "field": "hvvp_sim_tools",           "question": "What simulation / verification tools are used? (e.g. ModelSim 10.7, Cadence VCS, SymbiFlow, custom testbench)"},
        {"section": "§8 Test Bench",    "field": "hvvp_testbench_approach",  "question": "Describe the testbench approach. (e.g. self-checking VHDL testbench, UVM environment, hardware-in-the-loop rig)", "optional": True},
    ],

    "HCMP": [
        {"section": "§4 CM System",     "field": "hcmp_cm_system",           "question": "What version control system manages hardware design files? (e.g. Git + GitHub, Perforce, PTC Integrity)"},
        {"section": "§4 CM System",     "field": "hcmp_baseline_naming",     "question": "What is the hardware baseline naming convention? (e.g. HW-PROJECT-v1.0-CERT)", "optional": True},
    ],

    "HQAP": [
        {"section": "§4 QA Activities", "field": "sqa_name",                 "question": "Who leads hardware quality assurance?", "optional": True},
        {"section": "§4 QA Activities", "field": "hqap_audit_schedule",      "question": "What are the planned hardware QA audit intervals? (e.g. at schematic review, layout review, prototype build)"},
    ],

    "HRS": [
        {"section": "§4 Requirements",  "field": "hrs_functional_requirements", "question": "Describe the top-level hardware functional requirements and key interfaces. (e.g. FPGA implements 4-channel ARINC 429 receiver, 1553 RT, discrete I/O)"},
        {"section": "§5 Safety Req",    "field": "hrs_safety_requirements",     "question": "List derived safety requirements for the hardware item. (e.g. memory scrubbing, single-event upset mitigation, watchdog timer)", "optional": True},
    ],

    "HDS": [
        {"section": "§4 Architecture",  "field": "hds_architecture",         "question": "Describe the hardware architecture — major functional blocks, data paths, and board-level interfaces."},
        {"section": "§4 Architecture",  "field": "hds_fpga_resources",       "question": "What FPGA/ASIC technology and resource utilisation is expected? (e.g. 60% LUTs, 12 DSP blocks, 4 BRAM 18K)"},
        {"section": "§5 Interfaces",    "field": "hds_interface_buses",      "question": "What communication buses or protocols does this hardware implement? (e.g. ARINC 429, MIL-STD-1553, LVDS, SpaceWire)"},
    ],

    # ── DO-254 Stage 4 ────────────────────────────────────────────────────────

    "HAS": [
        {"section": "§2 HW Description","field": "has_function_statement",   "question": "Provide a brief statement of the hardware item's function and its contribution to system safety."},
        {"section": "§3 Compliance",    "field": "has_compliance_summary",   "question": "Confirm all DO-254 Table A-1 through A-7 objectives are satisfied for this DAL level. Any open items?"},
        {"section": "§4 Open Items",    "field": "der_name",                 "question": "Who is the DER signing hardware compliance? Provide name and designation number.", "optional": True},
    ],
}

# Labels for display in chat and in context blocks
FIELD_LABELS: dict[str, str] = {
    # Shared fields
    "project_name":                "Project Name",
    "aircraft_type":               "Aircraft / Platform",
    "dal_level":                   "DAL Level",
    "dev_org":                     "Developer Organisation",
    "cert_authority":              "Certification Authority",
    "spm_name":                    "Project Manager",
    "sqa_name":                    "SQA Lead",
    "der_name":                    "DER Name",
    "description":                 "Software Description",
    "programming_language":        "Programming Language",
    "compiler":                    "Compiler & Version",
    "processor":                   "Target Processor",
    "rtos":                        "RTOS",
    "hardware_ref":                "Hardware Reference",
    "version":                     "Document Version",
    # SDP
    "sdp_ide_tools":               "IDE & Debug Tools",
    "sdp_cm_tool":                 "CM Tool",
    # SVP
    "svp_test_hardware":           "Test Hardware / Simulator",
    "svp_test_tools":              "Verification Test Tools",
    "svp_coverage_tool":           "Coverage Measurement Tool",
    # SQAP
    "sqap_audit_schedule":         "QA Audit Schedule",
    "sqap_ncr_process":            "Non-Conformance Reporting",
    # SCMP
    "scmp_cm_system":              "CM / Version Control System",
    "scmp_baseline_naming":        "Baseline Naming Convention",
    "scmp_change_process":         "Change Control Tool",
    # SRS
    "srs_perf_constraints":        "Performance Constraints",
    "srs_interfaces":              "External Interfaces & Buses",
    "srs_safety_requirements":     "Safety-Derived Requirements",
    # SDS
    "sds_architecture":            "Software Architecture",
    "sds_task_scheduling":         "Task Scheduling Model",
    "sds_major_modules":           "Major Software Modules",
    "sds_icd":                     "Inter-Module Communication",
    # SCS
    "scs_coding_standard":         "Coding Standard",
    "scs_static_analysis_tool":    "Static Analysis Tool",
    "scs_complexity_limit":        "Complexity Metric Limit",
    # SECI
    "seci_tool_list":              "Full Tool & Version List",
    "seci_hw_cert_ref":            "HW Cert Reference (Part No.)",
    "seci_checksum_method":        "Checksum / CRC Method",
    # SCI
    "sci_deliverable":             "Software Deliverable Description",
    "sci_cm_baseline":             "Certified CM Baseline Tag",
    "sci_load_procedure":          "Load / Flash Procedure",
    "sci_part_numbers":            "Configuration Part Numbers",
    # IVVR
    "ivvr_test_summary":           "Test Results Summary",
    "ivvr_coverage_results":       "Structural Coverage Achieved",
    "ivvr_tool_qualification":     "Tool Qualification (DO-330)",
    "ivvr_regression_scope":       "Regression Test Scope",
    # SAS
    "sas_function_statement":      "Software Function & Safety Contribution",
    "sas_compliance_summary":      "Compliance Summary",
    "sas_deviations":              "Approved Deviations / AMoC",
    # PHAC
    "phac_hw_item":                "Hardware Item Description",
    "phac_eda_tools":              "EDA / Synthesis Tools",
    # HDP
    "hdp_hdl_language":            "HDL Language",
    "hdp_eda_sim_tool":            "HDL Simulator / EDA Tool",
    "hdp_fpga_device":             "FPGA / ASIC Device & Part No.",
    "hdp_lifecycle_model":         "HW Development Lifecycle",
    # HVVP
    "hvvp_coverage_metric":        "Functional Coverage Metric",
    "hvvp_sim_tools":              "Simulation / Verification Tools",
    "hvvp_testbench_approach":     "Testbench Approach",
    # HCMP
    "hcmp_cm_system":              "HW CM / Version Control System",
    "hcmp_baseline_naming":        "HW Baseline Naming Convention",
    # HQAP
    "hqap_audit_schedule":         "HW QA Audit Schedule",
    # HRS
    "hrs_functional_requirements": "HW Functional Requirements",
    "hrs_safety_requirements":     "HW Safety Requirements",
    # HDS
    "hds_architecture":            "HW Architecture Description",
    "hds_fpga_resources":          "FPGA / ASIC Resource Usage",
    "hds_interface_buses":         "HW Communication Buses",
    # HAS
    "has_function_statement":      "HW Function & Safety Contribution",
    "has_compliance_summary":      "HW Compliance Summary",
}

DEFAULT_QUESTIONS: list[dict] = [
    {"section": "§1 General",      "field": "project_name",   "question": "What is the project name?"},
    {"section": "§1 General",      "field": "dal_level",      "question": "What is the Design Assurance Level? (A/B/C/D)"},
    {"section": "§1 General",      "field": "aircraft_type",  "question": "What aircraft / platform is this for?"},
    {"section": "§2 Organisation", "field": "dev_org",        "question": "What is the developing organisation name?"},
    {"section": "§2 Organisation", "field": "cert_authority", "question": "Who is the certification authority?"},
]

# Fields that are NOT part of the standard ProjectInfo model — their answers
# should be stored as structured additional context rather than as direct fields.
def is_context_field(field: str) -> bool:
    """Return True if this field answer should be stored in additional_context."""
    return field not in _SHARED_FIELDS


def get_missing_questions(doc_ids: list[str], project_info: dict) -> list[dict]:
    """
    Return de-duplicated list of questions for fields that are empty in project_info.
    Ordered by document priority (order in doc_ids list), then by section within each doc.

    Shared fields are asked at most once.
    Doc-specific fields are always asked (unique names prevent de-duplication).
    """
    seen_fields: set[str] = set()
    result: list[dict] = []

    for doc_id in doc_ids:
        questions = SECTION_QUESTIONS.get(doc_id, DEFAULT_QUESTIONS)
        for q in questions:
            field    = q["field"]
            optional = q.get("optional", False)

            # For shared fields: skip if already queued or already answered
            if field in _SHARED_FIELDS:
                if field in seen_fields:
                    continue
                val = project_info.get(field, "")
                if val and str(val).strip() not in ("", "[Project Specific \u2013 To Be Completed]"):
                    seen_fields.add(field)
                    continue

            # For doc-specific fields: skip if already answered (stored in context block)
            else:
                if field in seen_fields:
                    continue
                # Check if already in additional_context
                ctx = project_info.get("additional_context", "")
                label = FIELD_LABELS.get(field, field)
                if f"[{label}]:" in str(ctx):
                    seen_fields.add(field)
                    continue

            seen_fields.add(field)
            result.append({
                "doc_id":          doc_id,
                "section":         q["section"],
                "field":           field,
                "question":        q["question"],
                "label":           FIELD_LABELS.get(field, field),
                "optional":        optional,
                "store_as_context": is_context_field(field),
            })

    return result
