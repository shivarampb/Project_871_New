/**
 * Shared template definitions — used by TemplatesPage and WizardFlow.
 */

export interface Template {
  id: string
  name: string
  standard: string
  docId: string
  version: string
  uses: number
  sections: Array<{ heading: string; content: string | string[] }>
}

export const TEMPLATES: Template[] = [
  // ── DO-178C ──────────────────────────────────────────────────────────────
  {
    id: 'TPL-001', name: 'Plan for Software Aspects of Certification (PSAC)',
    standard: 'DO-178C', docId: 'PSAC', version: 'v3.2', uses: 47,
    sections: [
      { heading: '1. Introduction', content: 'This Plan for Software Aspects of Certification (PSAC) documents the planned software life cycle processes and activities for the [PROJECT_NAME] software. It establishes the framework for achieving DO-178C compliance at [DAL_LEVEL] and satisfying the requirements of [CERT_AUTHORITY].' },
      { heading: '2. System Overview', content: ['Aircraft/System: [AIRCRAFT_TYPE]', 'Software Name: [PROJECT_NAME]', 'Design Assurance Level: [DAL_LEVEL]', 'Applicable Standard: DO-178C', 'Certifying Authority: [CERT_AUTHORITY]', 'Developing Organisation: [DEV_ORG]'] },
      { heading: '3. Software Overview', content: 'The [PROJECT_NAME] software performs safety-critical functions including [FUNCTIONS]. The software architecture employs a cyclic executive with a [FRAME_RATE] ms frame rate. Partitioning is used to prevent interference between [DAL_LEVEL] and lower DAL functions.' },
      { heading: '4. Certification Considerations', content: ['Certification Basis: DO-178C [DAL_LEVEL]', 'Tool Qualification: [TOOL_LIST]', 'Previously Developed Software: [PDS_STATUS]', 'COTS Software: [COTS_RTOS]'] },
      { heading: '5. Software Life Cycle', content: 'The software life cycle follows a [MODEL_TYPE] model with formal reviews at each phase transition. Phases include: Requirements Definition, Preliminary Design, Detailed Design, Coding, Integration, and Verification.' },
      { heading: '6. Software Life Cycle Environment', content: ['Programming Language: [LANGUAGE]', 'Compiler: [COMPILER_VERSION]', 'Processor: [PROCESSOR]', 'Operating System: [OS_VERSION]', 'Host Environment: [HOST_ENV]'] },
      { heading: '7. Schedule', content: 'Planning Phase: [PLAN_DATES]\nDevelopment Phase: [DEV_DATES]\nVerification Phase: [VER_DATES]\nCertification Submittal: [CERT_DATE]' },
      { heading: '8. Additional Considerations', content: 'No deviations from standard DO-178C guidance are anticipated. All alternative methods will be documented and submitted for DER approval prior to implementation.' },
    ],
  },
  {
    id: 'TPL-002', name: 'Software Development Plan (SDP)',
    standard: 'DO-178C', docId: 'SDP', version: 'v2.8', uses: 63,
    sections: [
      { heading: '1. Purpose and Scope', content: 'This Software Development Plan (SDP) describes the development environment, life cycle processes, standards, and methods to be used in developing the [PROJECT_NAME] software to DO-178C [DAL_LEVEL].' },
      { heading: '2. Software Development Environment', content: ['IDE: [IDE_TOOL]', 'Version Control: [VCS_TOOL]', 'Build System: [BUILD_SYSTEM]', 'Static Analysis: [STATIC_ANALYSIS_TOOL]', 'Code Coverage: [COVERAGE_TOOL]', 'Requirements Management: [REQ_TOOL]'] },
      { heading: '3. Software Requirements Standards', content: 'Requirements shall be written in [REQUIREMENTS_FORMAT] style. Each requirement shall be uniquely identified, testable, and traceable to a system-level requirement. Derived requirements shall be annotated and submitted to the safety team for review within [REVIEW_DAYS] working days.' },
      { heading: '4. Software Design Standards', content: 'Maximum cyclomatic complexity per function: [MAX_COMPLEXITY]. Maximum function length: [MAX_SLOC] SLOC. No dynamic memory allocation in [DAL_LEVEL] code. Inter-layer communication via well-defined APIs.' },
      { heading: '5. Software Coding Standards', content: ['Language Standard: [LANGUAGE_STD]', 'Coding Rules: [CODING_STANDARD]', 'Naming Conventions: [NAMING_CONVENTION]', 'Comment Ratio: Minimum [COMMENT_RATIO]%', 'Deviation Process: [DEVIATION_PROCESS]'] },
      { heading: '6. Reviews and Audits', content: ['Software Requirements Review (SRR): After requirements baseline', 'Preliminary Design Review (PDR): After architecture approval', 'Critical Design Review (CDR): After detailed design complete', 'Test Readiness Review (TRR): Before formal testing begins', 'Software Conformance Review (SCR): Prior to certification submittal'] },
      { heading: '7. Transition Criteria', content: 'Phase transitions require: all exit criteria satisfied, all open action items dispositioned, applicable software life cycle data baselined in configuration management, QA sign-off obtained.' },
    ],
  },
  {
    id: 'TPL-003', name: 'Software Verification Plan (SVP)',
    standard: 'DO-178C', docId: 'SVP', version: 'v4.0', uses: 55,
    sections: [
      { heading: '1. Introduction', content: 'This Software Verification Plan (SVP) defines the verification methods, environments, criteria, and independence requirements for verifying [PROJECT_NAME] software compliance with DO-178C [DAL_LEVEL].' },
      { heading: '2. Verification Methods', content: ['Reviews: Requirements, Design, Code, and Integration reviews with formal checklists', 'Analysis: Control flow, data flow, stack usage, WCET analysis', 'Testing: Requirements-based testing, boundary value analysis, robustness testing', 'Tool-Assisted: [COVERAGE_TOOL] for MC/DC coverage, [STATIC_TOOL] for static analysis'] },
      { heading: '3. Coverage Objectives', content: '[DAL_LEVEL] Coverage Requirements:\n- Statement Coverage: 100%\n- Decision Coverage: 100%\n- Modified Condition/Decision (MC/DC): 100%\n- Structural Coverage: 100%' },
      { heading: '4. Verification Independence', content: 'Verification of [DAL_LEVEL] software shall be performed by an organisation independent of the development organisation. Independence is achieved through a separate Verification Team not involved in development activities.' },
      { heading: '5. Test Environment', content: ['Target Hardware: [TARGET_HW]', 'Simulator: [SIMULATOR] (Unit Testing only)', 'Test Framework: [TEST_FRAMEWORK]', 'Coverage Analyser: [COVERAGE_ANALYSER]', 'Regression: [REGRESSION_STRATEGY]'] },
      { heading: '6. Tool Qualification', content: 'Software tools used in verification are qualified per DO-178C Section 12. Tool Qualification Plans (TQPs) are maintained for each tool. [COVERAGE_TOOL] qualified as TQL-4.' },
      { heading: '7. Regression Strategy', content: 'After any change to software requirements, design, or code, regression testing shall be performed on all test cases linked to the changed item plus all integration test cases. Full regression shall be performed prior to each SOI review.' },
    ],
  },
  {
    id: 'TPL-004', name: 'Software Quality Assurance Plan (SQAP)',
    standard: 'DO-178C', docId: 'SQAP', version: 'v2.1', uses: 38,
    sections: [
      { heading: '1. Introduction', content: 'This Software Quality Assurance Plan (SQAP) defines the QA activities, authority, and procedures for ensuring [PROJECT_NAME] software life cycle processes comply with DO-178C and project plans.' },
      { heading: '2. QA Authority and Independence', content: 'The QA function reports to the [QA_REPORTING_LINE], independent of the Software Development Manager. The QA Lead holds [CERT_AUTHORITY] DER delegation for software processes.' },
      { heading: '3. QA Activities', content: ['Process Audits: [AUDIT_FREQUENCY] review of development process compliance', 'Product Audits: Baseline audits at each life cycle phase gate', 'Review Participation: QA representative on all formal review boards', 'Non-Conformance Management: All NCRs logged and tracked', 'Metrics Collection: [METRICS_LIST]'] },
      { heading: '4. Configuration Audits', content: 'Physical Configuration Audit (PCA): Verifies the software product matches design documentation.\nFunctional Configuration Audit (FCA): Verifies the software product has achieved specified performance.\nBoth audits shall be completed prior to certification submittal.' },
      { heading: '5. Problem Reporting', content: 'All problems are reported via the Problem Report (PR) system in [PR_TOOL]. PRs are categorised by severity (Critical / Major / Minor) and dispositioned within [CRITICAL_DAYS] days (Critical) or [MAJOR_DAYS] days (Major/Minor).' },
    ],
  },
  {
    id: 'TPL-005', name: 'Software Configuration Management Plan (SCMP)',
    standard: 'DO-178C', docId: 'SCMP', version: 'v2.0', uses: 44,
    sections: [
      { heading: '1. Introduction', content: 'This Software Configuration Management Plan (SCMP) defines the CM processes, tools, and responsibilities for controlling [PROJECT_NAME] software life cycle data to DO-178C [DAL_LEVEL] requirements.' },
      { heading: '2. Configuration Items', content: ['Source Code Files ([FILE_EXTENSIONS])', 'Requirements Database ([REQ_TOOL] export)', 'Design Documents (PSAC, SDP, SVP, SQAP, SCMP, SRS, SDS, SCS)', 'Test Cases and Procedures ([TEST_TOOL] project files)', 'Build Scripts', 'Problem Reports and Change Requests'] },
      { heading: '3. Version Control System', content: 'Repository: [VCS_TOOL]\nBranching: [BRANCHING_STRATEGY]\nBaselining: [BASELINE_STRATEGY]\nAccess Control: Role-based — [ROLES]\nBackup: [BACKUP_STRATEGY]' },
      { heading: '4. Change Control', content: 'All changes after baseline require a Change Request (CR) approved by the Software Configuration Control Board (SCCB). Emergency changes require [EMERGENCY_APPROVAL] approval within [EMERGENCY_HOURS]h.' },
      { heading: '5. Configuration Baselines', content: ['Functional Baseline: After SRR — Requirements frozen', 'Allocated Baseline: After PDR — Architecture frozen', 'Product Baseline: After CDR — Design frozen', 'Certification Baseline: After SCR — All life cycle data frozen'] },
      { heading: '6. Archive and Retention', content: 'All DO-178C life cycle data shall be archived for the airworthiness lifetime of the [AIRCRAFT_TYPE] platform plus [RETENTION_YEARS] years minimum.' },
    ],
  },
  {
    id: 'TPL-006', name: 'Software Requirements Specification (SRS)',
    standard: 'DO-178C', docId: 'SRS', version: 'v3.1', uses: 52,
    sections: [
      { heading: '1. Introduction', content: 'This Software Requirements Specification (SRS) defines the High-Level Requirements (HLRs) and Low-Level Requirements (LLRs) for the [PROJECT_NAME] software. Requirements are the basis for all design and verification activities.' },
      { heading: '2. General Requirements', content: ['[PROJ]-001: The software shall initialise within [INIT_TIME] seconds of power application.', '[PROJ]-002: All [DAL_LEVEL] functions shall complete within their allocated time budget.', '[PROJ]-003: The software shall detect and report all hardware faults within [FAULT_TIME] ms.', '[PROJ]-004: No single software fault shall lead to loss of [DAL_LEVEL] function.'] },
      { heading: '3. Interface Requirements', content: ['ARINC 429 receive channels: [ARINC429_RX]', 'ARINC 429 transmit channels: [ARINC429_TX]', 'MIL-STD-1553B: [MIL1553_CONFIG]', 'Discrete I/O: [DISCRETE_IO]', 'Serial: [SERIAL_CONFIG]'] },
      { heading: '4. Performance Requirements', content: ['Update rate: [UPDATE_RATE] Hz minimum', 'Maximum processing latency: [MAX_LATENCY] ms end-to-end', 'CPU utilisation budget: ≤[CPU_BUDGET]% under worst-case load', 'Memory utilisation budget: ≤[MEM_BUDGET]% of available RAM'] },
      { heading: '5. Safety Requirements', content: 'Safety requirements shall be derived from the System Safety Assessment (SSA) and allocated to the software. All safety requirements shall be uniquely identified with prefix [SAFE_PREFIX] and reviewed by the Safety team.' },
      { heading: '6. Traceability Summary', content: 'Total HLRs: [HLR_COUNT] | Traced to System Requirements: [HLR_COUNT]/[HLR_COUNT] (100%)\nTotal LLRs: [LLR_COUNT] | Traced to HLRs: [LLR_COUNT]/[LLR_COUNT] (100%)' },
    ],
  },
  {
    id: 'TPL-007', name: 'Software Design Specification (SDS)',
    standard: 'DO-178C', docId: 'SDS', version: 'v3.5', uses: 41,
    sections: [
      { heading: '1. Introduction', content: 'This Software Design Specification (SDS) describes the architecture, components, interfaces, and detailed design of the [PROJECT_NAME] software.' },
      { heading: '2. Software Architecture', content: 'The software uses a [PARTITION_COUNT]-partition architecture enforced by the RTOS memory protection unit:\n\n[PARTITION_DESCRIPTIONS]\n\nInter-partition communication uses [IPC_MECHANISM].' },
      { heading: '3. Component Design', content: ['[COMPONENT_1]: [COMPONENT_1_DESC]', '[COMPONENT_2]: [COMPONENT_2_DESC]', '[COMPONENT_3]: [COMPONENT_3_DESC]'] },
      { heading: '4. Data Flow', content: '[DATA_FLOW_DESCRIPTION]\n\nAll data flows are unidirectional. Data integrity tags applied at partition boundary crossings.' },
      { heading: '5. Error Handling', content: ['Hardware fault: [HW_FAULT_HANDLING]', 'Computation fault: [COMP_FAULT_HANDLING]', 'Communication fault: [COMM_FAULT_HANDLING]', 'Partition fault: [PARTITION_FAULT_HANDLING]'] },
      { heading: '6. Memory Map', content: 'Flash (Code + RO Data): [FLASH_BASE] — [FLASH_END] ([FLASH_SIZE] MB)\nRAM (Data + Stack): [RAM_BASE] — [RAM_END] ([RAM_SIZE] MB)\nNon-volatile Log: [NVRAM_BASE] — [NVRAM_END] ([NVRAM_SIZE] MB)' },
    ],
  },
  {
    id: 'TPL-008', name: 'Software Construction Specification (SCS)',
    standard: 'DO-178C', docId: 'SCS', version: 'v2.0', uses: 33,
    sections: [
      { heading: '1. Introduction', content: 'This Software Construction Specification (SCS) defines the coding rules, coding standards, and construction guidelines for the [PROJECT_NAME] software developed to DO-178C [DAL_LEVEL].' },
      { heading: '2. Language Standard', content: 'Primary Language: [LANGUAGE_STD]\nSubset: [CODING_STANDARD] with project deviations\nDeviation process: All deviations require documented justification and QA approval.' },
      { heading: '3. Coding Rules', content: ['No dynamic memory allocation prohibited', 'No recursion in [DAL_LEVEL] code', 'All loops must have a fixed upper bound', 'Global variables: prohibited except for statically allocated shared buffers', 'All function return values must be checked', 'Maximum nesting depth: [MAX_NESTING] levels', 'Cyclomatic complexity: ≤[MAX_COMPLEXITY] per function'] },
      { heading: '4. Naming Conventions', content: '[NAMING_CONVENTIONS_DETAIL]' },
      { heading: '5. Documentation Requirements', content: 'Every source file: File header block\nEvery function: [DOCGEN_TOOL]-compatible header\nSafety-critical sections: Annotated with [SAFETY_TAG] tag for traceability' },
      { heading: '6. Build and Compilation', content: 'Compiler: [COMPILER]\nOptimisation: [OPT_LEVEL]\nWarnings: [WARNING_FLAGS] treated as errors\nBuild reproducibility: Deterministic builds required' },
    ],
  },
  {
    id: 'TPL-009', name: 'Software Accomplishment Summary (SAS)',
    standard: 'DO-178C', docId: 'SAS', version: 'v1.5', uses: 28,
    sections: [
      { heading: '1. Introduction', content: 'This Software Accomplishment Summary (SAS) provides a summary of [PROJECT_NAME] software development and verification activities, and documents evidence that DO-178C [DAL_LEVEL] objectives have been satisfied for [CERT_AUTHORITY] certification.' },
      { heading: '2. System and Software Overview', content: ['Project: [PROJECT_NAME]', 'Standard/DAL: DO-178C [DAL_LEVEL]', 'Aircraft: [AIRCRAFT_TYPE]', 'Organisation: [DEV_ORG]', 'Certification Authority: [CERT_AUTHORITY]'] },
      { heading: '3. Software Life Cycle Summary', content: 'Planning Phase: COMPLETED — All plans approved by DER\nRequirements Phase: COMPLETED — [HLR_COUNT] HLRs, [LLR_COUNT] LLRs\nDesign Phase: COMPLETED — CDR closed\nCoding Phase: COMPLETED — 100% [CODING_STANDARD] compliance\nVerification Phase: COMPLETED — 100% MC/DC coverage achieved' },
      { heading: '4. Certification Compliance Matrix', content: ['DO-178C Table A-1 (Planning): [A1_SCORE]/[A1_TOTAL] objectives satisfied', 'DO-178C Table A-2 (Development): [A2_SCORE]/[A2_TOTAL] objectives satisfied', 'DO-178C Table A-3 (Verification of SW Requirements): [A3_SCORE]/[A3_TOTAL]', 'DO-178C Table A-7 (Verification of Verification Results): [A7_SCORE]/[A7_TOTAL]'] },
      { heading: '5. Problem Reports Summary', content: 'Total PRs raised: [PR_TOTAL]\nClosed: [PR_CLOSED] ([PR_PCT]%)\nOpen at SOI-4: 0\nWaivers granted: [WAIVERS]' },
    ],
  },
  {
    id: 'TPL-010', name: 'Software Configuration Index (SCI)',
    standard: 'DO-178C', docId: 'SCI', version: 'v2.0', uses: 25,
    sections: [
      { heading: '1. Introduction', content: 'This Software Configuration Index (SCI) identifies all software life cycle data items for [PROJECT_NAME] and their configuration status at certification submittal to [CERT_AUTHORITY].' },
      { heading: '2. Plans', content: ['PSAC — Plan for Software Aspects of Certification — [PSAC_VER] — [PSAC_STATUS]', 'SDP  — Software Development Plan — [SDP_VER] — [SDP_STATUS]', 'SVP  — Software Verification Plan — [SVP_VER] — [SVP_STATUS]', 'SQAP — Software Quality Assurance Plan — [SQAP_VER] — [SQAP_STATUS]', 'SCMP — Software Configuration Management Plan — [SCMP_VER] — [SCMP_STATUS]'] },
      { heading: '3. Requirements and Design Data', content: ['SRS — Software Requirements Specification — [SRS_VER] — [SRS_STATUS]', 'SDS — Software Design Specification — [SDS_VER] — [SDS_STATUS]', 'SCS — Software Construction Specification — [SCS_VER] — [SCS_STATUS]'] },
      { heading: '4. Verification Data', content: ['IVVR — Integration, Verification & Validation Report — [IVVR_VER] — [IVVR_STATUS]', 'Test Procedures — [ATP_IDS] — [ATP_STATUS]', 'Coverage Report — [COV_ID] — [COVERAGE_RESULT] — [COV_STATUS]'] },
      { heading: '5. Archive Status', content: 'All items listed above are archived under CIN: [CIN_ID] in [VCS_TOOL] repository.' },
    ],
  },
  {
    id: 'TPL-011', name: 'Software End Item Configuration Index (SECI)',
    standard: 'DO-178C', docId: 'SECI', version: 'v1.8', uses: 22,
    sections: [
      { heading: '1. Introduction', content: 'This Software End Item Configuration Index (SECI) identifies all software end items delivered for [PROJECT_NAME].' },
      { heading: '2. Software End Items', content: ['Item 1: [PROJECT_NAME] Application Software\n  Part Number: [SW_PART_NUMBER]\n  Version: [SW_VERSION]\n  CRC-32: [SW_CRC]\n  Size: [SW_SIZE] bytes'] },
      { heading: '3. Third-Party Software Components', content: ['[RTOS_NAME] [RTOS_VERSION] — [RTOS_VENDOR] (qualified per DO-178C [DAL_LEVEL] [RTOS_TAS])'] },
      { heading: '4. Tool Versions Used for Deliverable Build', content: ['[COMPILER_NAME]: [COMPILER_VERSION] ([COMPILER_TQP])', '[BUILD_TOOL]: [BUILD_VERSION]', '[COVERAGE_TOOL]: [COV_VERSION] ([COV_TQP])'] },
      { heading: '5. Delivery Record', content: 'Delivery to [CERT_AUTHORITY]: [DELIVERY_DATE]\nMedia: [DELIVERY_MEDIA]\nReceiving DER: Acknowledged receipt in SOI-4 meeting minutes' },
    ],
  },
  {
    id: 'TPL-012', name: 'Integration, Verification & Validation Report (IVVR)',
    standard: 'DO-178C', docId: 'IVVR', version: 'v1.5', uses: 19,
    sections: [
      { heading: '1. Introduction', content: 'This Integration, Verification, and Validation Report (IVVR) documents the results of all verification activities performed on [PROJECT_NAME] software and confirms that all DO-178C [DAL_LEVEL] verification objectives have been satisfied.' },
      { heading: '2. Verification Summary', content: ['Total Test Cases Executed: [TC_TOTAL]', 'Test Cases Passed: [TC_PASSED] ([TC_PCT]%)', 'Test Cases Failed: [TC_FAILED]', 'Formal Review Findings: [FINDING_COUNT] (all resolved)', 'Coverage: Statement [STMT_COV]% | Decision [DEC_COV]% | MC/DC [MCDC_COV]%'] },
      { heading: '3. Integration Test Results', content: 'Integration testing was performed on target hardware ([TARGET_HW]) using the final certified build. All [INT_TC_COUNT] integration test cases passed. No integration test failures recorded.' },
      { heading: '4. Structural Coverage Analysis', content: 'Source Lines of Code: [SLOC] SLOC ([DAL_LEVEL] partition)\nStatement Coverage: [STMT_COV]%\nDecision Coverage: [DEC_COV]%\nMC/DC Coverage: [MCDC_COV]%\nDeactivated Code: [DEACT_LINES] lines' },
      { heading: '5. Conclusion', content: 'The [PROJECT_NAME] software development and verification activities have been completed in accordance with DO-178C [DAL_LEVEL]. All verification objectives have been satisfied. The software is ready for submission to [CERT_AUTHORITY].' },
    ],
  },

  // ── DO-254 ────────────────────────────────────────────────────────────────
  {
    id: 'TPL-013', name: 'Plan for Hardware Aspects of Certification (PHAC)',
    standard: 'DO-254', docId: 'PHAC', version: 'v2.5', uses: 29,
    sections: [
      { heading: '1. Introduction', content: 'This Plan for Hardware Aspects of Certification (PHAC) documents the planned hardware design life cycle for the [PROJECT_NAME] FPGA/ASIC hardware, targeting DO-254 [DAL_LEVEL] compliance and [CERT_AUTHORITY] type certification.' },
      { heading: '2. Hardware Overview', content: ['Project: [PROJECT_NAME]', 'Hardware Item: [HW_ITEM_DESCRIPTION]', 'Design Assurance Level: [DAL_LEVEL]', 'Aircraft: [AIRCRAFT_TYPE]', 'Certifying Authority: [CERT_AUTHORITY]'] },
      { heading: '3. Hardware Design Life Cycle', content: 'Concept Design → Requirements Capture → Detailed Design → Implementation (HDL) → Verification → Production Transition\n\nFormal reviews at each phase: HPDR, HDR, HCDR, HTR, HAR.' },
      { heading: '4. Design Environment', content: ['HDL: [HDL_LANGUAGE]', 'Synthesis Tool: [SYNTH_TOOL] ([SYNTH_TQL])', 'Simulation: [SIM_TOOL] ([SIM_TQL])', 'Formal Verification: [FORMAL_TOOL] ([FORMAL_TQL])', 'PCB Design: [PCB_TOOL]'] },
      { heading: '5. Certification Considerations', content: '[COVERAGE_METHOD] method used for requirements-based coverage assessment. Hardware/software interface requirements documented in HW-SW ICD [ICD_VERSION]. [COTS_IP_STATUS]' },
    ],
  },
  {
    id: 'TPL-014', name: 'Hardware Development Plan (HDP)',
    standard: 'DO-254', docId: 'HDP', version: 'v1.9', uses: 21,
    sections: [
      { heading: '1. Introduction', content: 'This Hardware Development Plan (HDP) defines the development environment, methods, standards, and processes for the [PROJECT_NAME] hardware to achieve DO-254 [DAL_LEVEL] objectives.' },
      { heading: '2. Development Environment', content: ['HDL: [HDL_LANGUAGE]', 'Synthesis: [SYNTH_TOOL]', 'Simulation: [SIM_TOOL]', 'Formal: [FORMAL_TOOL]', 'Version Control: [VCS_TOOL]', 'PCB: [PCB_TOOL]'] },
      { heading: '3. Hardware Design Standards', content: 'All HDL code shall comply with Hardware Coding Standard [HW_STD_ID]. Combinatorial loops are prohibited. All state machines shall have explicit default state assignments. [DESIGN_METHODOLOGY]' },
      { heading: '4. Reviews', content: ['Hardware Preliminary Design Review (HPDR): Requirements baseline', 'Hardware Design Review (HDR): Architecture approval', 'Hardware Critical Design Review (HCDR): Detailed design', 'Hardware Test Readiness Review (HTRR): Before formal testing'] },
      { heading: '5. Schedule', content: 'Requirements: [REQ_DATE]\nDetailed Design: [DESIGN_DATE]\nPrototype Build: [PROTO_DATE]\nVerification: [VER_DATES]\nCertification Submittal: [CERT_DATE]' },
    ],
  },
  {
    id: 'TPL-015', name: 'Hardware Verification & Validation Plan (HVVP)',
    standard: 'DO-254', docId: 'HVVP', version: 'v1.9', uses: 21,
    sections: [
      { heading: '1. Introduction', content: 'This Hardware Verification and Validation Plan (HVVP) defines the verification methods, coverage criteria, and test environment for verifying [PROJECT_NAME] hardware compliance with DO-254 [DAL_LEVEL].' },
      { heading: '2. Verification Methods', content: ['Functional Simulation: [SIM_TOOL] — [SIM_COVERAGE_TARGET]% requirement coverage target', 'Formal Verification: [FORMAL_TOOL] — Safety properties, equivalence checking', 'Hardware-in-the-Loop: Bench testing on target board with stimuli injection', 'Reviews: Requirements, Design, and Code reviews with checklists'] },
      { heading: '3. Coverage Objectives', content: '[DAL_LEVEL] Elemental Analysis Coverage:\n- Condition Coverage: 100%\n- Decision Coverage: 100%\n- Toggle Coverage: 100% (all registered signals)\n- FSM Coverage: 100% (all reachable states and transitions)' },
      { heading: '4. Test Environment', content: ['Simulation Host: [SIM_HOST]', 'FPGA Target: [FPGA_TARGET]', 'Pattern Generator: [PATTERN_GEN]', 'Logic Analyser: [LOGIC_ANALYSER]'] },
      { heading: '5. Independence', content: 'Verification of [DAL_LEVEL] hardware shall be performed independently from the design team. The V&V team reports to the [CERT_AUTHORITY] DER and has no involvement in hardware design decisions.' },
    ],
  },
  {
    id: 'TPL-016', name: 'Hardware Configuration Management Plan (HCMP)',
    standard: 'DO-254', docId: 'HCMP', version: 'v1.8', uses: 18,
    sections: [
      { heading: '1. Introduction', content: 'This Hardware Configuration Management Plan (HCMP) defines the CM processes for [PROJECT_NAME] hardware life cycle data to satisfy DO-254 [DAL_LEVEL].' },
      { heading: '2. Configuration Items', content: ['HDL Source Files ([HDL_EXTENSIONS])', 'Synthesis constraints and scripts', 'Simulation testbenches and vectors', 'PCB schematics and layout files', 'Hardware Requirements ([REQ_TOOL] export)', 'Verification results and coverage reports'] },
      { heading: '3. Version Control', content: 'Repository: [VCS_TOOL]\nSynthesis outputs: Archived separately with part number and CRC\nPCB files: [PCB_VAULT]\nAll production builds: Fully reproducible from tagged source' },
      { heading: '4. Change Control', content: 'Hardware CCB reviews all changes after HCDR baseline. Emergency changes require [EMERGENCY_APPROVAL] approval. No production builds from unreviewed changes.' },
    ],
  },
  {
    id: 'TPL-017', name: 'Hardware Quality Assurance Plan (HQAP)',
    standard: 'DO-254', docId: 'HQAP', version: 'v1.5', uses: 15,
    sections: [
      { heading: '1. Introduction', content: 'This Hardware Quality Assurance Plan (HQAP) defines the QA activities and procedures for ensuring [PROJECT_NAME] hardware life cycle processes comply with DO-254 and project plans.' },
      { heading: '2. QA Activities', content: ['Process Audits: [AUDIT_FREQUENCY] review of hardware development process', 'Product Audits: Baseline audits at each phase gate', 'Review Participation: QA representative on all formal hardware review boards', 'Non-Conformance Management: NCR system in [NCR_TOOL]'] },
      { heading: '3. Hardware Problem Reporting', content: 'All hardware problems found during design and verification are reported via the Hardware Problem Report (HPR) system. HPRs are categorised by severity and tracked to closure before certification submittal.' },
    ],
  },
  {
    id: 'TPL-018', name: 'Hardware Requirements Specification (HRS)',
    standard: 'DO-254', docId: 'HRS', version: 'v2.2', uses: 24,
    sections: [
      { heading: '1. Introduction', content: 'This Hardware Requirements Specification (HRS) defines the requirements for [PROJECT_NAME] custom hardware, allocated from system requirements and forming the basis for hardware design and verification.' },
      { heading: '2. Functional Requirements', content: ['HRS-001: The [HW_ITEM] shall process [DATA_TYPE] within [PROC_TIME] μs of reception', 'HRS-002: The [INTERFACE] shall support [SUPPORTED_MODES]', 'HRS-003: All [DAL_LEVEL] logic shall be implemented in separate [PARTITION_MECHANISM]', 'HRS-004: The hardware shall detect and flag all single-event upsets (SEU) within [SEU_TIME] μs'] },
      { heading: '3. Performance Requirements', content: ['Clock frequency: [CLK_FREQ] MHz nominal, [CLK_MAX] MHz maximum', 'Resource utilisation: ≤[LUT_BUDGET]% LUTs, ≤[FF_BUDGET]% FFs', 'Power consumption: ≤[POWER_BUDGET] W total', 'Operating temperature: [TEMP_RANGE]'] },
      { heading: '4. Safety Requirements', content: 'HRS-020: No single fault shall cause loss of [DAL_LEVEL] function\nHRS-021: [REDUNDANCY_MECHANISM] implemented for all [DAL_LEVEL] registers\nHRS-022: [SCRUBBING_POLICY]\nHRS-023: All outputs shall have watchdog-controlled tri-state capability' },
    ],
  },
  {
    id: 'TPL-019', name: 'Hardware Design Specification (HDS)',
    standard: 'DO-254', docId: 'HDS', version: 'v1.8', uses: 17,
    sections: [
      { heading: '1. Introduction', content: 'This Hardware Design Specification (HDS) describes the detailed design of [PROJECT_NAME] hardware, including architecture, HDL design, timing constraints, and interface definitions.' },
      { heading: '2. Hardware Architecture', content: 'The [HW_ITEM] is implemented on [DEVICE_FAMILY]. The architecture consists of [ARCH_DESCRIPTION]. [DAL_LEVEL] critical functions are separated in [PARTITION_MECHANISM].' },
      { heading: '3. Interface Definitions', content: ['[INTERFACE_1]: [INTERFACE_1_DESC]', '[INTERFACE_2]: [INTERFACE_2_DESC]', 'Clock Domains: [CLOCK_DOMAIN_DESC]', 'Reset Strategy: [RESET_STRATEGY]'] },
      { heading: '4. Timing Analysis', content: 'Critical paths and timing constraints are defined in [CONSTRAINTS_FILE]. All paths must achieve closure at [TARGET_FREQ] MHz. Worst-case slack: [MIN_SLACK] ns.' },
    ],
  },
  {
    id: 'TPL-020', name: 'Hardware Architecture Specification (HArS)',
    standard: 'DO-254', docId: 'HArS', version: 'v1.5', uses: 13,
    sections: [
      { heading: '1. Introduction', content: 'This Hardware Architecture Specification (HArS) describes the top-level hardware architecture for [PROJECT_NAME], defining partitioning, safety mechanisms, and design choices that support DO-254 [DAL_LEVEL] compliance.' },
      { heading: '2. Architectural Overview', content: '[ARCH_OVERVIEW_DESCRIPTION]\n\nThe architecture supports [DAL_LEVEL] assurance through [SAFETY_MECHANISMS].' },
      { heading: '3. Partitioning Strategy', content: ['[DAL_LEVEL] partition: [DAL_PARTITION_DESC]', 'Lower DAL partitions: [LOWER_DAL_DESC]', 'Partition isolation mechanism: [ISOLATION_MECHANISM]'] },
      { heading: '4. Safety Mechanisms', content: ['SEU mitigation: [SEU_MITIGATION]', 'Watchdog mechanism: [WATCHDOG_DESC]', 'Power sequencing: [POWER_SEQ]', 'Fault detection: [FAULT_DETECT]'] },
    ],
  },
  {
    id: 'TPL-021', name: 'Hardware Accomplishment Summary (HAS)',
    standard: 'DO-254', docId: 'HAS', version: 'v1.8', uses: 16,
    sections: [
      { heading: '1. Introduction', content: 'This Hardware Accomplishment Summary (HAS) documents completion of all DO-254 [DAL_LEVEL] hardware design life cycle objectives for [PROJECT_NAME], providing evidence for [CERT_AUTHORITY] certification.' },
      { heading: '2. Hardware Item Summary', content: ['Project: [PROJECT_NAME]', 'Standard/DAL: DO-254 [DAL_LEVEL]', 'Aircraft: [AIRCRAFT_TYPE]', 'Organisation: [DEV_ORG]', 'Authority: [CERT_AUTHORITY]'] },
      { heading: '3. Compliance Summary', content: ['DO-254 Table A-1 (Planning): [A1_SCORE]/[A1_TOTAL] objectives satisfied', 'DO-254 Table A-2 (Requirements): [A2_SCORE]/[A2_TOTAL] objectives satisfied', 'DO-254 Table A-3 (Design): [A3_SCORE]/[A3_TOTAL] objectives satisfied', 'DO-254 Table A-4 (Validation and Verification): [A4_SCORE]/[A4_TOTAL] objectives satisfied'] },
      { heading: '4. Open Items', content: '[OPEN_ITEMS_COUNT] open problem reports at HAS release.\n[DEVIATION_COUNT] open design deviations.\nAll HAR review action items closed.' },
    ],
  },
  {
    id: 'TPL-022', name: 'Hardware End Item Configuration Index (HECI)',
    standard: 'DO-254', docId: 'HECI', version: 'v1.5', uses: 12,
    sections: [
      { heading: '1. Introduction', content: 'This Hardware End Item Configuration Index (HECI) identifies the hardware end items and associated firmware delivered for [PROJECT_NAME].' },
      { heading: '2. Hardware End Items', content: ['FPGA Bitstream: [BITSTREAM_FILENAME]\n  Part No.: [HW_PART_NUMBER]\n  SHA-256: [HW_HASH]', 'PCB Assembly: [PCB_PART_NUMBER]\n  Inspection: [INSPECTION_RESULT]'] },
      { heading: '3. Tool Versions for Production Build', content: ['[SYNTH_TOOL]: [SYNTH_VERSION]', '[SIM_TOOL]: [SIM_VERSION]', '[PCB_TOOL]: [PCB_VERSION]'] },
      { heading: '4. Delivery', content: 'Delivered to [CERT_AUTHORITY]: [DELIVERY_DATE]\nHardware shipped to: [INTEGRATION_FACILITY]\nAccompanying documentation: HECI, HAS, HCI, HVR' },
    ],
  },
  {
    id: 'TPL-023', name: 'Hardware Configuration Index (HCI)',
    standard: 'DO-254', docId: 'HCI', version: 'v1.3', uses: 11,
    sections: [
      { heading: '1. Introduction', content: 'This Hardware Configuration Index (HCI) identifies all hardware life cycle data items for [PROJECT_NAME] and their status at certification submittal.' },
      { heading: '2. Planning Documents', content: ['PHAC — Plan for Hardware Aspects of Certification — [PHAC_VER] — [PHAC_STATUS]', 'HDP  — Hardware Development Plan — [HDP_VER] — [HDP_STATUS]', 'HVVP — Hardware Verification & Validation Plan — [HVVP_VER] — [HVVP_STATUS]', 'HCMP — Hardware Configuration Management Plan — [HCMP_VER] — [HCMP_STATUS]'] },
      { heading: '3. Technical Data', content: ['HRS  — Hardware Requirements Specification — [HRS_VER] — [HRS_STATUS]', 'HDS  — Hardware Design Specification — [HDS_VER] — [HDS_STATUS]', 'HArS — Hardware Architecture Specification — [HARS_VER] — [HARS_STATUS]'] },
      { heading: '4. Verification Data', content: ['HVR  — Hardware Verification Results — [HVR_VER] — [HVR_STATUS]', 'Coverage Report — [COVERAGE_ID] — [COVERAGE_RESULT]'] },
      { heading: '5. Archive Status', content: 'All items archived under CIN: [HW_CIN_ID] in [VCS_TOOL] repository.' },
    ],
  },
]
