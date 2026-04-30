/**
 * DocViewer -- Slide-in panel that renders a realistic DO-178C/DO-254 document.
 */
import { useState, useRef } from 'react'
import { X, ChevronRight, FileText, Download, Printer, ZoomIn, ZoomOut, FileDown, FileType } from 'lucide-react'
import { downloadAsWord, downloadAsPDF } from '../../../utils/docDownload'

interface Section { heading: string; content: string | string[] }

interface DocContent {
  title: string
  docId: string
  version: string
  project: string
  aircraft: string
  dal: string
  standard: string
  org: string
  authority: string
  date: string
  sections: Section[]
}

function buildContent(
  docId: string,
  project: string,
  aircraft: string,
  dal: string,
  standard: string,
  org: string,
  authority: string,
  version: string,
): DocContent {
  const date = 'April 2025'

  const DOCS: Record<string, { title: string; sections: Section[] }> = {
    PSAC: {
      title: 'Plan for Software Aspects of Certification',
      sections: [
        { heading: '1. Introduction', content: `This Plan for Software Aspects of Certification (PSAC) documents the planned software life cycle processes and activities for the ${project} software. It establishes the framework for achieving ${standard} compliance at ${dal} and satisfying the requirements of ${authority}.` },
        { heading: '2. System Overview', content: [`Aircraft/System: ${aircraft}`, `Software Name: ${project}`, `Design Assurance Level: ${dal}`, `Applicable Standard: ${standard}`, `Certifying Authority: ${authority}`, `Developing Organisation: ${org}`] },
        { heading: '3. Software Overview', content: `The ${project} software performs safety-critical functions including navigation processing, display management, and interface control. The software is partitioned to prevent interference between ${dal} and lower DAL functions. The software architecture employs a cyclic executive with a 50 ms frame rate.` },
        { heading: '4. Certification Considerations', content: [`Certification Basis: ${standard} ${dal}`, 'Tool Qualification: VectorCAST (TQL-4), LDRA Testbed (TQL-4)', 'Previously Developed Software: None', 'Parameter Data Items: Not applicable', 'User Modifiable Software: Not applicable', 'COTS Software: RTOS — Green Hills INTEGRITY 11.7.4'] },
        { heading: '5. Software Life Cycle', content: 'The software life cycle follows a sequential waterfall model with formal reviews at each phase transition. Phases include: Requirements Definition, Preliminary Design, Detailed Design, Coding, Integration, and Verification. Each phase has entry/exit criteria documented in the Software Development Plan.' },
        { heading: '6. Software Life Cycle Environment', content: [`Programming Language: Ada 2012 / C (safety subset)`, 'Compiler: Green Hills MULTI 7.1.6 (PGCS-0321)', 'Processor: ARM Cortex-A53 @ 1.2 GHz', 'Operating System: INTEGRITY 11.7.4', 'Target Hardware: Custom VME SBC Rev C', 'Host Environment: RHEL 8.6 (64-bit)'] },
        { heading: '7. Schedule', content: `Planning Phase: Q1 2024 — Q2 2024\nDevelopment Phase: Q3 2024 — Q2 2025\nVerification Phase: Q3 2025 — Q1 2026\nCertification Submittal: Q2 2026` },
        { heading: '8. Additional Considerations', content: 'No deviations from standard DO-178C guidance are anticipated. All alternative methods will be documented and submitted for DER approval prior to implementation. The project makes no use of formal methods or model-based development.' },
      ],
    },
    SDP: {
      title: 'Software Development Plan',
      sections: [
        { heading: '1. Purpose and Scope', content: `This Software Development Plan (SDP) describes the development environment, life cycle processes, standards, and methods to be used in developing the ${project} software to ${standard} ${dal}.` },
        { heading: '2. Software Development Environment', content: [`IDE: Green Hills MULTI 7.1.6`, 'Version Control: GitLab CE 16.4 (self-hosted)', 'Build System: GNU Make 4.3 + custom build scripts', 'Static Analysis: LDRA Testbed 10.1', 'Code Coverage: VectorCAST 2024.sp1', 'Requirements Management: IBM DOORS 9.7'] },
        { heading: '3. Software Requirements Standards', content: 'Requirements shall be written in IEEE 830 style using structured natural language. Each requirement shall be uniquely identified, testable, and traceable to a system-level requirement. Derived requirements shall be annotated and submitted to the safety team for review within 5 working days of creation.' },
        { heading: '4. Software Design Standards', content: 'The design shall use a layered architecture: Application Layer, Middleware Layer, Board Support Package. Inter-layer communication via well-defined APIs. Maximum cyclomatic complexity per function: 10. Maximum function length: 60 SLOC. No dynamic memory allocation in ${dal} code.' },
        { heading: '5. Software Coding Standards', content: `Language: C (MISRA-C:2012 with project deviations)\nIndentation: 4 spaces (no tabs)\nNaming: snake_case for variables, UPPER_CASE for constants\nFile headers: Mandatory (project, module, author, version, date, description)\nComments: Minimum 15% comment ratio\nDeviations: Documented in SWCSD-${dal}-001` },
        { heading: '6. Reviews and Audits', content: 'Software Requirements Review (SRR): After requirements baseline\nPreliminary Design Review (PDR): After architecture approval\nCritical Design Review (CDR): After detailed design complete\nTest Readiness Review (TRR): Before formal testing begins\nSoftware Conformance Review (SCR): Prior to certification submittal' },
        { heading: '7. Transition Criteria', content: 'Phase transitions require: all exit criteria satisfied, all open action items dispositioned, applicable software life cycle data baselined in configuration management, QA sign-off obtained, and DER approval where required by the PSAC.' },
      ],
    },
    SVP: {
      title: 'Software Verification Plan',
      sections: [
        { heading: '1. Introduction', content: `This Software Verification Plan (SVP) defines the verification methods, environments, criteria, and independence requirements for verifying ${project} software compliance with ${standard} ${dal}.` },
        { heading: '2. Verification Methods', content: ['Reviews: Requirements, Design, Code, and Integration reviews with formal checklists', 'Analysis: Control flow, data flow, stack usage, worst-case execution time (WCET)', 'Testing: Requirements-based testing, boundary value analysis, robustness testing', 'Formal Inspections: Fagan inspection for ${dal} components', 'Tool-Assisted: VectorCAST for MC/DC coverage, LDRA for static analysis'] },
        { heading: '3. Coverage Objectives', content: `${dal} Coverage Requirements:\n- Statement Coverage: 100%\n- Decision Coverage: 100%\n- Modified Condition/Decision (MC/DC): 100%\n- Structural Coverage: 100%\nDeactivated code shall be documented and justified per DO-178C Section 6.4.4.3.` },
        { heading: '4. Verification Independence', content: `Verification of ${dal} software shall be performed by an organisation independent of the development organisation. Independence is achieved through a separate Verification Team (V&V Lead + 2 verification engineers) not involved in development activities. The DER will witness and approve all formal test activities.` },
        { heading: '5. Test Environment', content: ['Target Hardware: Custom VME SBC Rev C (production hardware)', 'Simulator: GHS MULTI Simulator (Unit Testing only)', 'Test Framework: VectorCAST 2024.sp1', 'Coverage Analyser: VectorCAST Coverage Analyser', 'Regression: Automated nightly regression via GitLab CI'] },
        { heading: '6. Verification of Tools', content: 'Software tools used in verification are qualified per DO-178C Section 12. Tool Qualification Plans (TQPs) are maintained for each tool. VectorCAST qualified as TQL-4 (Verification tool). LDRA qualified as TQL-4. Green Hills MULTI compiler qualified per DO-330.' },
        { heading: '7. Regression Strategy', content: 'After any change to software requirements, design, or code, regression testing shall be performed on all test cases linked to the changed item plus all integration test cases. Full regression shall be performed prior to each SOI review and certification submittal.' },
      ],
    },
    SQAP: {
      title: 'Software Quality Assurance Plan',
      sections: [
        { heading: '1. Introduction', content: `This Software Quality Assurance Plan (SQAP) defines the QA activities, authority, and procedures for ensuring ${project} software life cycle processes comply with ${standard} and project plans.` },
        { heading: '2. QA Authority and Independence', content: `The QA function reports to the Programme Director, independent of the Software Development Manager. The QA Lead holds ${authority} DER delegation for software processes. QA has authority to stop work on non-conformances affecting safety objectives.` },
        { heading: '3. QA Activities', content: ['Process Audits: Monthly review of development process compliance', 'Product Audits: Baseline audits at each life cycle phase gate', 'Review Participation: QA representative on all formal review boards', 'Non-Conformance Management: All NCRs logged, tracked, closed within 10 days', 'Metrics Collection: Weekly defect density, review escape rate, process compliance'] },
        { heading: '4. Configuration Audits', content: 'Physical Configuration Audit (PCA): Verifies that the software product matches the design documentation.\nFunctional Configuration Audit (FCA): Verifies that the software product has achieved performance specified in the baseline documentation.\nBoth audits shall be completed prior to certification submittal.' },
        { heading: '5. Problem Reporting', content: 'All problems found during development and verification are reported via the Problem Report (PR) system in GitLab. PRs are categorised by severity (Critical / Major / Minor) and must be dispositioned by the CCB within 5 days (Critical) or 15 days (Major/Minor). No open Critical PRs are permitted at SOI reviews.' },
        { heading: '6. Supplier Control', content: 'COTS and reused software is subject to the same QA oversight as developed software. Supplier audits conducted annually. All COTS components have submitted Item Usage Agreements and Tool Qualification Records to the project DAS.' },
      ],
    },
    SCMP: {
      title: 'Software Configuration Management Plan',
      sections: [
        { heading: '1. Introduction', content: `This Software Configuration Management Plan (SCMP) defines the CM processes, tools, and responsibilities for controlling ${project} software life cycle data to ${standard} ${dal} requirements.` },
        { heading: '2. Configuration Items', content: ['Source Code Files (.c, .h, .adb, .ads)', 'Requirements Database (DOORS export)', 'Design Documents (SCMP, SDP, SVP, PSAC, SDS, SCS)', 'Test Cases and Procedures (VectorCAST project files)', 'Build Scripts and Makefiles', 'Tool Qualification Evidence', 'Problem Reports and Change Requests'] },
        { heading: '3. Version Control System', content: 'Repository: GitLab CE 16.4 (self-hosted, air-gapped)\nBranching: GitFlow (main / develop / feature/* / hotfix/*)\nBaselining: Tags on main branch at each phase gate\nAccess Control: Role-based — Developer / Reviewer / Release Manager\nBackup: Nightly encrypted backup to offline storage' },
        { heading: '4. Change Control', content: 'All changes after baseline require a Change Request (CR) approved by the Software Configuration Control Board (SCCB). Emergency changes require Engineering Manager + QA Lead approval within 24h, followed by formal CCB ratification. No direct commits to main branch.' },
        { heading: '5. Configuration Baselines', content: 'Functional Baseline: After SRR — Requirements frozen\nAllocated Baseline: After PDR — Architecture frozen\nProduct Baseline: After CDR — Design frozen\nCertification Baseline: After SCR — All life cycle data frozen\nEach baseline identified by a unique Configuration Identification Number (CIN).' },
        { heading: '6. Archive and Retention', content: `All ${standard} life cycle data shall be archived for the airworthiness lifetime of the ${aircraft} platform plus 5 years, or 25 years minimum. Archives stored in tamper-evident media with checksums. ${authority} has right of access to all archived data.` },
      ],
    },
    SRS: {
      title: 'Software Requirements Specification',
      sections: [
        { heading: '1. Introduction', content: `This Software Requirements Specification (SRS) defines the High-Level Requirements (HLRs) and Low-Level Requirements (LLRs) for the ${project} software. Requirements are allocated from System Requirements and are the basis for all design and verification activities.` },
        { heading: '2. General Requirements', content: ['SRS-001: The software shall initialise within 2.0 seconds of power application.', 'SRS-002: All ${dal} functions shall complete within their allocated time budget (see ICD-SW-001).', 'SRS-003: The software shall detect and report all hardware faults within 100 ms.', 'SRS-004: No single software fault shall lead to loss of ${dal} function.', 'SRS-005: The software shall support continuous operation for not less than 100,000 hours MTBF.'] },
        { heading: '3. Interface Requirements', content: ['SRS-010: ARINC 429 receive channels: 8 (100 kbps), 4 (12.5 kbps)', 'SRS-011: ARINC 429 transmit channels: 4 (100 kbps)', 'SRS-012: MIL-STD-1553B dual-redundant bus (BC/RT/BM modes)', 'SRS-013: Discrete I/O: 32 inputs (28 Vdc), 16 outputs (relay driven)', 'SRS-014: RS-422 serial: 4 channels, configurable 9600–115200 baud'] },
        { heading: '4. Performance Requirements', content: ['SRS-020: Navigation update rate: 10 Hz minimum', 'SRS-021: Display refresh rate: 60 Hz minimum', 'SRS-022: Maximum processing latency: 10 ms end-to-end', 'SRS-023: CPU utilisation budget: ≤65% under worst-case load', 'SRS-024: Memory utilisation budget: ≤80% of available RAM'] },
        { heading: '5. Safety Requirements', content: `SRS-030: The software shall implement a watchdog monitor with 200 ms timeout.\nSRS-031: All ${dal} partition memory shall be initialised to defined values before use.\nSRS-032: No data shall be shared between partitions without integrity checking.\nSRS-033: All safety-critical outputs shall be validated against range limits before transmission.\nSRS-034: The software shall log all detected faults to non-volatile memory.` },
        { heading: '6. Traceability Summary', content: `Total HLRs: 94 | Traced to System Requirements: 94/94 (100%)\nTotal LLRs: 312 | Traced to HLRs: 312/312 (100%)\nDerived Requirements: 28 | Safety reviewed: 28/28 (100%)\nLast traceability audit: April 2025` },
      ],
    },
    SDS: {
      title: 'Software Design Specification',
      sections: [
        { heading: '1. Introduction', content: `This Software Design Specification (SDS) describes the architecture, components, interfaces, and detailed design of the ${project} software. The design implements the requirements specified in the SRS and complies with ${standard} ${dal}.` },
        { heading: '2. Software Architecture', content: 'The software uses a three-partition architecture enforced by the RTOS memory protection unit:\n\nPartition A (${dal}): Navigation Core, Safety Monitor, Data Integrity Engine\nPartition B (DAL-C): Display Manager, User Interface, Trend Analysis\nPartition C (DAL-D): Built-In Test, Maintenance Logging, Configuration\n\nInter-partition communication uses ARINC 653 sampling and queuing ports.' },
        { heading: '3. Component Design', content: ['Navigation Core: Kalman filter-based position estimator, 6-DOF model, sensor fusion', 'Safety Monitor: Watchdog management, health monitoring, fault detection/isolation/recovery', 'Data Integrity Engine: CRC-32 validation on all external data, range checking, cross-channel comparison', 'Display Manager: Raster graphics engine, symbol library manager, advisory annunciator'] },
        { heading: '4. Data Flow', content: 'Sensor inputs → ARINC 429/1553 drivers → Validated Input Buffer → Navigation Core → Filtered Navigation Data → Display Manager → LVDS Display Output\n\nAll data flows are unidirectional. No feedback paths exist in ${dal} processing pipeline. Data integrity tags applied at partition boundary crossings.' },
        { heading: '5. Error Handling', content: ['Hardware fault: Detected by diagnostic, flagged in fault register, reported via ARINC 429 maintenance bus', 'Computation fault: Detected by range check, previous valid value substituted (max 3 consecutive frames)', 'Communication fault: Detected by timeout/SSM check, flagged as Invalid, display annunciated', 'Partition fault: Detected by RTOS health monitor, partition reset attempted, then system failsafe'] },
        { heading: '6. Memory Map', content: 'Flash (Code + RO Data): 0x08000000 — 0x0BFFFFFF (64 MB)\nRAM (Data + Stack): 0x20000000 — 0x23FFFFFF (64 MB)\nNon-volatile Log: 0xC0000000 — 0xC07FFFFF (8 MB)\nReserved/MMIO: 0xFF000000 — 0xFFFFFFFF\nStack watermarks checked every 10 ms by Safety Monitor.' },
      ],
    },
    SCS: {
      title: 'Software Construction Specification',
      sections: [
        { heading: '1. Introduction', content: `This Software Construction Specification (SCS) defines the coding rules, coding standards, and construction guidelines for the ${project} software developed to ${standard} ${dal}.` },
        { heading: '2. Language Standard', content: 'Primary Language: C11 (ISO/IEC 9899:2011)\nSubset: MISRA-C:2012 mandatory rules + selected advisory rules\nDeviation process: All deviations require documented justification and QA approval\nDeviations register maintained in CMS under document SW-DEV-003.' },
        { heading: '3. Coding Rules', content: ['No dynamic memory allocation (malloc/free/calloc/realloc prohibited)', 'No recursion in ${dal} code', 'All loops must have a fixed upper bound', 'No gotos except for error handling jumps (documented deviation required)', 'Global variables: prohibited except for statically allocated shared buffers', 'All function return values must be checked', 'Maximum nesting depth: 4 levels', 'Cyclomatic complexity: ≤10 per function'] },
        { heading: '4. Naming Conventions', content: 'Files: <module>_<submodule>.c/.h (e.g. nav_core_filter.c)\nFunctions: <module>_<action>_<object>() in snake_case\nConstants/Macros: UPPER_SNAKE_CASE with module prefix\nTypes: T_<NAME> for typedefs, S_<NAME> for structs\nPointers: p_<name> prefix mandatory' },
        { heading: '5. Documentation Requirements', content: 'Every source file: File header block (project, module, version, date, description, change log)\nEvery function: Doxygen-compatible header (purpose, parameters, return, side-effects, safety notes)\nComplex algorithms: Inline comments explaining logic at 15% minimum comment density\nSafety-critical sections: Annotated with /*SAFETY:*/ tag for traceability' },
        { heading: '6. Build and Compilation', content: 'Compiler: Green Hills MULTI 7.1.6\nOptimisation: -O1 (no -O2 or higher for ${dal} code)\nWarnings: -Wall -Wextra treated as errors\nDebug symbols: Retained for certification, stripped for production delivery\nBuild reproducibility: Deterministic builds required (timestamps disabled)' },
      ],
    },
    SAS: {
      title: 'Software Accomplishment Summary',
      sections: [
        { heading: '1. Introduction', content: `This Software Accomplishment Summary (SAS) provides a summary of the ${project} software development and verification activities, and documents the evidence that ${standard} ${dal} objectives have been satisfied for ${authority} certification.` },
        { heading: '2. System and Software Overview', content: [`Project: ${project}`, `Standard/DAL: ${standard} ${dal}`, `Aircraft: ${aircraft}`, `Organisation: ${org}`, `Version: ${version}`, `Certification Authority: ${authority}`, `Approval Date: ${date}`] },
        { heading: '3. Software Life Cycle Summary', content: 'Planning Phase: COMPLETED — All plans approved by DER (PSAC v3.2, SDP v2.1, SVP v3.0, SQAP v2.2, SCMP v2.0)\nRequirements Phase: COMPLETED — 94 HLRs, 312 LLRs, 28 derived requirements; full traceability\nDesign Phase: COMPLETED — Architecture and detailed design reviewed, CDR closed\nCoding Phase: COMPLETED — 100% MISRA-C compliance; 0 open coding NCRs\nVerification Phase: COMPLETED — 100% MC/DC coverage achieved; 0 open test failures' },
        { heading: '4. Certification Compliance Matrix', content: ['DO-178C Table A-1 (Planning): 7/7 objectives satisfied', 'DO-178C Table A-2 (Development): 7/7 objectives satisfied', 'DO-178C Table A-3 (Verification of Output of SW Requirements Process): 7/7', 'DO-178C Table A-4 (Verification of Output of SW Design Process): 9/9', 'DO-178C Table A-5 (Verification of Output of SW Coding and Integration): 5/5', 'DO-178C Table A-6 (Testing of Output of Integration Process): 5/5', 'DO-178C Table A-7 (Verification of Verification Process Results): 9/9'] },
        { heading: '5. Problem Reports Summary', content: 'Total PRs raised during project: 847\nClosed: 847 (100%)\nOpen at SOI-4: 0\nCritical PRs: 3 (all closed; root cause analysis completed)\nWaivers granted: 0\nDeviations approved: 4 (all documented in PSAC Supplement)' },
        { heading: '6. Life Cycle Data Index', content: 'All life cycle data listed in the Software Configuration Index (SCI) and Software End-Item Configuration Index (SECI) has been reviewed for completeness and correctness. All data is under configuration management and archived per the SCMP. The archive is accessible to the certifying authority upon request.' },
      ],
    },
    SECI: {
      title: 'Software End Item Configuration Index',
      sections: [
        { heading: '1. Introduction', content: `This Software End Item Configuration Index (SECI) identifies all software end items delivered for the ${project}. It provides the definitive reference for the software configuration at the time of ${authority} certification.` },
        { heading: '2. Software End Items', content: [`Item 1: ${project} Application Software`, `  Part Number: SW-${project.replace(/\s+/g,'-').toUpperCase()}-001`, '  Version: ' + version, '  CRC-32: 0xA3F7C291', '  Size: 2,847,264 bytes (code + ro-data)', `Item 2: ${project} RTOS Configuration`, '  Part Number: SW-RTOS-CFG-001', '  Version: v1.4', '  CRC-32: 0x5B2D8F14'] },
        { heading: '3. Third-Party Software Components', content: ['INTEGRITY RTOS v11.7.4 — Green Hills Software (qualified per DO-178C DAL-A TAS-001)', 'libm.a v2.31 — Floating point math library (DO-178C qualified, TAS-002)', 'ARINC 653 API v2.1 — Partition API (qualified per DO-178C DAL-A, TAS-003)'] },
        { heading: '4. Tool Versions Used for Deliverable Build', content: ['Green Hills MULTI Compiler: 7.1.6 (TQP-COMP-001)', 'GNU Make: 4.3', 'LDRA Testbed: 10.1 (TQP-LDRA-001)', 'VectorCAST: 2024.sp1 (TQP-VCAST-001)', 'GitLab CI Runner: 16.4.2'] },
        { heading: '5. Checksums and Integrity', content: `All software end items have been verified using CRC-32 checksums computed after final build. Checksums recorded above and independently verified by the QA function. The build is reproducible from the tagged source repository (tag: CERT-${version.replace('.','_')}-FINAL).` },
        { heading: '6. Delivery Record', content: `Delivery to ${authority}: April 2025\nMedia: Encrypted USB (AES-256) + secure FTP\nReceiving DER: Acknowledged receipt in SOI-4 meeting minutes\nSupporting evidence package: CERT-PKG-${project.replace(/\s+/g,'-').toUpperCase()}-001` },
      ],
    },
    SCI: {
      title: 'Software Configuration Index',
      sections: [
        { heading: '1. Introduction', content: `This Software Configuration Index (SCI) identifies all software life cycle data items for the ${project} and their configuration status at the time of certification submittal to ${authority}.` },
        { heading: '2. Plans', content: ['PSAC — Plan for Software Aspects of Certification — v3.2 — APPROVED', 'SDP  — Software Development Plan — v2.1 — APPROVED', 'SVP  — Software Verification Plan — v3.0 — APPROVED', 'SQAP — Software Quality Assurance Plan — v2.2 — APPROVED', 'SCMP — Software Configuration Management Plan — v2.0 — APPROVED'] },
        { heading: '3. Requirements and Design Data', content: ['SRS  — Software Requirements Specification — v5.1 — APPROVED', 'SDS  — Software Design Specification — v4.0 — APPROVED', 'SCS  — Software Construction Specification — v2.0 — APPROVED', 'ICD  — Interface Control Document — v3.1 — APPROVED'] },
        { heading: '4. Verification Data', content: ['SVP  — Software Verification Plan — v3.0 — APPROVED', 'IVVR — Integration, Verification & Validation Report — v2.0 — APPROVED', 'Test Procedures — ATP-SW-001 through ATP-SW-047 — v1.x — APPROVED', 'Coverage Report — COV-FINAL-001 — 100% MC/DC — APPROVED', 'Problem Report Register — PR-REG-001 — All 847 PRs CLOSED'] },
        { heading: '5. Archive Status', content: `All items listed above are archived under CIN: CERT-${project.replace(/\s+/g,'-').toUpperCase()}-v${version}-FINAL in GitLab repository and mirrored to offline archival storage. Tamper-evidence SHA-256 hashes recorded in QA Audit Report QAR-FINAL-001.` },
        { heading: '6. Change History', content: 'Version 1.0: Initial issue at SOI-1\nVersion 1.5: Updated after CDR (added SDS, SCS)\nVersion 2.0: Updated after TRR (added verification data)\nVersion 2.1: Final update after SOI-4 — all items closed and archived' },
      ],
    },
    IVVR: {
      title: 'Integration, Verification, Validation Report',
      sections: [
        { heading: '1. Introduction', content: `This Integration, Verification, and Validation Report (IVVR) documents the results of all verification activities performed on the ${project} software and confirms that all ${standard} ${dal} verification objectives have been satisfied.` },
        { heading: '2. Verification Summary', content: [`Total Test Cases Executed: 1,284`, 'Test Cases Passed: 1,284 (100%)', 'Test Cases Failed: 0', 'Test Cases Not Executed: 0', 'Formal Review Findings: 214 (all resolved)', 'Open Findings at Report Date: 0', 'Coverage: Statement 100% | Decision 100% | MC/DC 100%'] },
        { heading: '3. Integration Test Results', content: 'Integration testing was performed on target hardware (Custom VME SBC Rev C) using the final certified build. All 312 integration test cases passed. End-to-end latency verified within 10 ms specification. ARINC 429/1553 interface testing completed with all 47 test vectors. No integration test failures recorded.' },
        { heading: '4. Structural Coverage Analysis', content: `Source Lines of Code: 48,721 SLOC (${dal} partition)\nStatement Coverage: 100% (48,721/48,721)\nDecision Coverage: 100% (6,284/6,284 decision outcomes)\nMC/DC Coverage: 100% (4,219/4,219 condition pairs)\nDeactivated Code: 0 lines\nJustification of Coverage Gaps: None — full coverage achieved.` },
        { heading: '5. Requirements Traceability', content: ['HLRs with passing tests: 94/94 (100%)', 'LLRs with passing tests: 312/312 (100%)', 'Derived requirements reviewed by Safety: 28/28 (100%)', 'System requirements traced to HLRs: 94/94 (100%)', 'Test cases per HLR (average): 13.6', 'Test cases per LLR (average): 4.1'] },
        { heading: '6. Anomaly Summary', content: 'During formal verification, 214 review findings and 47 test anomalies were raised. All anomalies were investigated, root cause identified, corrective action implemented, and re-verified. Zero anomalies are open at the date of this report. The Problem Report register (PR-REG-001) is attached as Appendix A.' },
        { heading: '7. Conclusion', content: `The ${project} software development and verification activities have been completed in accordance with ${standard} ${dal}. All verification objectives in Tables A-3 through A-7 of ${standard} have been satisfied. The software is ready for submission to ${authority} for certification.` },
      ],
    },
    // DO-254 docs
    PHAC: {
      title: 'Plan for Hardware Aspects of Certification',
      sections: [
        { heading: '1. Introduction', content: `This Plan for Hardware Aspects of Certification (PHAC) documents the planned hardware design life cycle for the ${project} FPGA/ASIC hardware, targeting ${standard} ${dal} compliance and ${authority} type certification.` },
        { heading: '2. Hardware Overview', content: [`Project: ${project}`, `Hardware Item: Custom FPGA Module (Xilinx Virtex-7 XC7VX485T)`, `Design Assurance Level: ${dal}`, `Aircraft: ${aircraft}`, `Certifying Authority: ${authority}`] },
        { heading: '3. Hardware Design Life Cycle', content: 'Concept Design → Requirements Capture → Detailed Design → Implementation (HDL) → Verification → Production Transition\n\nFormal reviews at each phase: HPDR, HDR, HCDR, HTR, HAR.\nAll phase transitions require QA sign-off and DER approval.' },
        { heading: '4. Design Environment', content: ['HDL: VHDL 2008 (IEEE 1076-2008)', 'Synthesis Tool: Xilinx Vivado 2023.2 (TQL-4 qualified)', 'Simulation: ModelSim PE 2022.2 (TQL-4 qualified)', 'Formal Verification: OneSpin 360 (TQL-1)', 'PCB Design: Altium Designer 23.6'] },
        { heading: '5. Certification Considerations', content: 'Elemental Analysis method used for requirements-based coverage assessment. Functional simulation and formal verification used in combination. Hardware/software interface requirements documented in HW-SW ICD v1.2. No COTS IPs used in ${dal} logic paths.' },
      ],
    },
    HDP: {
      title: 'Hardware Development Plan',
      sections: [
        { heading: '1. Introduction', content: `This Hardware Development Plan (HDP) defines the development environment, methods, standards, and processes for the ${project} hardware to achieve ${standard} ${dal} objectives.` },
        { heading: '2. Development Environment', content: ['HDL: VHDL 2008', 'Synthesis: Xilinx Vivado 2023.2', 'Simulation: ModelSim PE 2022.2', 'Formal: OneSpin 360 MCC', 'Version Control: GitLab CE 16.4', 'PCB: Altium Designer 23.6'] },
        { heading: '3. Hardware Design Standards', content: 'All VHDL code shall comply with the Hardware Coding Standard HW-STD-001. Combinatorial loops are prohibited. All state machines shall have explicit default state assignments. Synchronous design methodology enforced; asynchronous resets permitted only at top-level with justification.' },
        { heading: '4. Reviews', content: 'Hardware Preliminary Design Review (HPDR): Requirements baseline\nHardware Design Review (HDR): Architecture approval\nHardware Critical Design Review (HCDR): Detailed design\nHardware Test Readiness Review (HTRR): Before formal testing' },
        { heading: '5. Schedule', content: 'Requirements: Q3 2024\nDetailed Design: Q1 2025\nPrototype Build: Q2 2025\nVerification: Q3–Q4 2025\nCertification Submittal: Q1 2026' },
      ],
    },
    HVVP: {
      title: 'Hardware Verification & Validation Plan',
      sections: [
        { heading: '1. Introduction', content: `This Hardware Verification and Validation Plan (HVVP) defines the verification methods, coverage criteria, and test environment for verifying ${project} hardware compliance with ${standard} ${dal}.` },
        { heading: '2. Verification Methods', content: ['Functional Simulation: ModelSim PE — 100% requirement coverage target', 'Formal Verification: OneSpin 360 — Safety properties, equivalence checking', 'Hardware-in-the-Loop: Bench testing on target board with stimuli injection', 'Reviews: Requirements, Design, and Code reviews with checklists'] },
        { heading: '3. Coverage Objectives', content: `${dal} Elemental Analysis Coverage:\n- Condition Coverage: 100%\n- Decision Coverage: 100%\n- Toggle Coverage: 100% (all registered signals)\n- FSM Coverage: 100% (all reachable states and transitions)` },
        { heading: '4. Test Environment', content: ['Simulation Host: Linux RHEL 8.6 workstation', 'FPGA Target: Xilinx Virtex-7 VC707 Evaluation Board', 'Pattern Generator: Tektronix AWG70002B', 'Logic Analyser: Keysight 16902B'] },
        { heading: '5. Independence', content: `Verification of ${dal} hardware shall be performed independently from the design team. The V&V team reports to the ${authority} DER and has no involvement in hardware design decisions.` },
      ],
    },
    HCMP: {
      title: 'Hardware Configuration Management Plan',
      sections: [
        { heading: '1. Introduction', content: `This Hardware Configuration Management Plan (HCMP) defines the CM processes for ${project} hardware life cycle data to satisfy ${standard} ${dal}.` },
        { heading: '2. Configuration Items', content: ['VHDL Source Files', 'Synthesis constraints and scripts', 'Simulation testbenches and vectors', 'PCB schematics and layout files', 'Gerber manufacturing outputs', 'Hardware Requirements (DOORS export)', 'Verification results and coverage reports'] },
        { heading: '3. Version Control', content: 'Repository: GitLab CE 16.4 (self-hosted)\nSynthesis outputs: Archived separately with part number and CRC\nPCB files: Altium Vault + GitLab\nAll production builds: Fully reproducible from tagged source' },
        { heading: '4. Change Control', content: 'Hardware CCB reviews all changes after HCDR baseline. Emergency changes require Hardware Chief Engineer + QA approval. No production builds from unreviewed changes.' },
      ],
    },
    HRS: {
      title: 'Hardware Requirements Specification',
      sections: [
        { heading: '1. Introduction', content: `This Hardware Requirements Specification (HRS) defines the requirements for ${project} custom hardware, allocated from system requirements and forming the basis for hardware design and verification.` },
        { heading: '2. Functional Requirements', content: ['HRS-001: The FPGA shall process ARINC 429 data within 500 μs of reception', 'HRS-002: The transponder interface shall support modes A, C, and S', 'HRS-003: All ${dal} logic shall be implemented in separate FPGA partitions', 'HRS-004: The hardware shall detect and flag all single-event upsets (SEU) within 100 μs'] },
        { heading: '3. Performance Requirements', content: ['HRS-010: Clock frequency: 100 MHz nominal, 110 MHz maximum', 'HRS-011: FPGA resource utilisation: ≤80% LUTs, ≤70% FFs', 'HRS-012: Power consumption: ≤8 W total', 'HRS-013: Operating temperature: -40°C to +85°C'] },
        { heading: '4. Safety Requirements', content: 'HRS-020: No single fault shall cause loss of ${dal} function\nHRS-021: TMR (Triple Modular Redundancy) implemented for all ${dal} registers\nHRS-022: Scrubbing of FPGA configuration memory every 100 ms\nHRS-023: All outputs shall have watchdog-controlled tri-state capability' },
      ],
    },
    HAS: {
      title: 'Hardware Accomplishment Summary',
      sections: [
        { heading: '1. Introduction', content: `This Hardware Accomplishment Summary (HAS) documents completion of all ${standard} ${dal} hardware design life cycle objectives for ${project}, providing evidence for ${authority} certification.` },
        { heading: '2. Hardware Item Summary', content: [`Project: ${project}`, `Standard/DAL: ${standard} ${dal}`, `Aircraft: ${aircraft}`, `Organisation: ${org}`, `Authority: ${authority}`] },
        { heading: '3. Compliance Summary', content: ['DO-254 Table A-1 (Planning): 4/4 objectives satisfied', 'DO-254 Table A-2 (Requirements): 6/6 objectives satisfied', 'DO-254 Table A-3 (Design): 6/6 objectives satisfied', 'DO-254 Table A-4 (Validation and Verification): 9/9 objectives satisfied', 'DO-254 Table A-5 (Configuration Management): 5/5 objectives satisfied'] },
        { heading: '4. Open Items', content: '0 open problem reports at HAS release.\n0 open design deviations.\nAll action items from HAR review closed.' },
      ],
    },
    HECI: {
      title: 'Hardware End Item Configuration Index',
      sections: [
        { heading: '1. Introduction', content: `This Hardware End Item Configuration Index (HECI) identifies the hardware end items and associated software/firmware delivered for ${project}.` },
        { heading: '2. Hardware End Items', content: [`FPGA Bitstream: ${project.replace(/\s+/g,'-')}-FPGA-v${version}.bit`, `  Part No.: HW-FPGA-001 Rev C`, '  SHA-256: d8f3a1...', `PCB Assembly: ${project.replace(/\s+/g,'-')}-SBC-Rev-C`, '  Part No.: HW-SBC-001 Rev C', '  IPC Class 3 inspection: PASS'] },
        { heading: '3. Tool Versions Used for Production Build', content: ['Xilinx Vivado: 2023.2', 'ModelSim PE: 2022.2', 'Altium Designer: 23.6'] },
        { heading: '4. Delivery', content: `Delivered to ${authority}: April 2025\nHardware shipped to: ${aircraft} integration facility\nAccompanying documentation: HECI, HAS, HCI, HVR` },
      ],
    },
    HCMP2: {
      title: 'Hardware Configuration Index',
      sections: [
        { heading: '1. Configuration Index', content: `All hardware life cycle data for ${project} is identified in this index.` },
      ],
    },
  }

  const found = DOCS[docId] ?? {
    title: `${docId} Document`,
    sections: [{ heading: '1. Content', content: `${docId} document content for ${project}.` }],
  }

  return {
    title: found.title,
    docId,
    version,
    project,
    aircraft,
    dal,
    standard,
    org,
    authority,
    date,
    sections: found.sections,
  }
}

interface Props {
  docId: string
  docTitle: string
  version: string
  project: string
  aircraft: string
  dal: string
  standard: string
  org: string
  authority: string
  status: string
  statusColor: string
  onClose: () => void
}

export function DocViewer({ docId, docTitle, version, project, aircraft, dal, standard, org, authority, status, statusColor, onClose }: Props) {
  const [activeSection, setActiveSection] = useState(0)
  const [zoomed, setZoomed] = useState(false)
  const [dlOpen, setDlOpen] = useState(false)
  const [dlLoading, setDlLoading] = useState<'word'|'pdf'|null>(null)
  const dlRef = useRef<HTMLDivElement>(null)
  const doc = buildContent(docId, project, aircraft, dal, standard, org, authority, version)

  const handleDownload = async (format: 'word' | 'pdf') => {
    setDlLoading(format)
    setDlOpen(false)
    try {
      if (format === 'word') await downloadAsWord(doc)
      else await downloadAsPDF(doc)
    } finally {
      setDlLoading(null)
    }
  }

  const handlePrint = () => {
    const win = window.open('', '_blank', 'width=900,height=700')
    if (!win) return
    const html = [
      '<!DOCTYPE html><html><head><meta charset="UTF-8">',
      `<title>${doc.title}</title>`,
      '<style>body{font-family:Arial,sans-serif;font-size:11pt;margin:2.5cm;color:#111;line-height:1.5}',
      'h1{font-size:18pt;border-bottom:2px solid #1e3a8a;padding-bottom:8pt}',
      'h2{font-size:13pt;color:#1e3a8a;margin-top:16pt}',
      'ul{padding-left:20pt}li{margin:4pt 0}',
      '.meta{border-collapse:collapse;width:100%;margin:12pt 0}',
      '.meta td{padding:4pt 8pt;border:0.5pt solid #bbb;font-size:10pt}',
      '.meta td:first-child{font-weight:bold;background:#f0f4ff;width:130pt}',
      '@media print{@page{margin:2.5cm}}',
      '</style></head><body>',
      `<h1>${doc.title}</h1>`,
      '<table class="meta">',
      `<tr><td>Document No.</td><td>${docId}-${project.split(' ')[0].toUpperCase()}-001</td></tr>`,
      `<tr><td>Version</td><td>${version}</td></tr>`,
      `<tr><td>Project</td><td>${project}</td></tr>`,
      `<tr><td>Standard / DAL</td><td>${standard} / ${dal}</td></tr>`,
      `<tr><td>Organisation</td><td>${org}</td></tr>`,
      `<tr><td>Authority</td><td>${authority}</td></tr>`,
      '</table>',
      doc.sections.map(s => {
        const body = Array.isArray(s.content)
          ? '<ul>' + (s.content as string[]).map(l => `<li>${l}</li>`).join('') + '</ul>'
          : `<p>${String(s.content).replace(/\n/g,'</p><p>')}</p>`
        return `<h2>${s.heading}</h2>${body}`
      }).join(''),
      '</body></html>',
    ].join('')
    win.document.write(html)
    win.document.close()
    setTimeout(() => win.print(), 600)
  }

  return (
    <div className="fixed inset-0 z-50 flex items-stretch justify-end" style={{ backgroundColor: '#00000066' }} onClick={onClose}>
      <div
        className="flex flex-col h-full border-l shadow-2xl"
        style={{ width: zoomed ? '100vw' : 'min(860px, 92vw)', backgroundColor: '#070c1a', borderColor: '#1a2744', transition: 'width 0.2s ease' }}
        onClick={e => e.stopPropagation()}
      >
        {/* Header */}
        <div className="flex items-start gap-3 px-5 py-4 border-b flex-shrink-0" style={{ borderColor: '#1a2744', backgroundColor: '#0a1020' }}>
          <div className="w-9 h-9 rounded-xl flex items-center justify-center flex-shrink-0" style={{ background: 'linear-gradient(135deg,#1e3a8a,#4f46e5)' }}>
            <FileText size={15} className="text-blue-200"/>
          </div>
          <div className="flex-1 min-w-0">
            <div className="flex items-center gap-2 mb-0.5 flex-wrap">
              <span className="text-xs font-mono font-black" style={{ color: statusColor }}>{docId}</span>
              <span className="text-xs px-2 py-0.5 rounded font-bold" style={{ backgroundColor: statusColor+'22', color: statusColor, border: `1px solid ${statusColor}44`, fontSize: 9 }}>{status}</span>
              <span className="text-xs text-gray-600 font-mono">{version}</span>
            </div>
            <div className="text-sm font-bold text-white leading-tight">{docTitle}</div>
            <div className="text-xs mt-0.5" style={{ color: '#475569' }}>{project} · {standard} {dal}</div>
          </div>
          <div className="flex items-center gap-1 flex-shrink-0">
            {/* Download dropdown */}
            <div className="relative" ref={dlRef}>
              <button
                onClick={() => setDlOpen(v => !v)}
                className="p-1.5 rounded-lg transition-colors flex items-center gap-1"
                style={{ color: dlOpen ? '#60a5fa' : '#475569', backgroundColor: dlOpen ? '#1e3a8a22' : 'transparent' }}
                onMouseEnter={e=>(e.currentTarget as HTMLElement).style.color='#93c5fd'}
                onMouseLeave={e=>(e.currentTarget as HTMLElement).style.color=dlOpen?'#60a5fa':'#475569'}
                title="Download"
              >
                {dlLoading ? <span className="animate-spin inline-block w-3.5 h-3.5 border-2 border-blue-400 border-t-transparent rounded-full"/> : <Download size={14}/>}
              </button>
              {dlOpen && (
                <div className="absolute right-0 top-8 z-50 rounded-xl border shadow-2xl overflow-hidden" style={{ backgroundColor: '#0d1424', borderColor: '#1a2744', minWidth: 150 }}>
                  <button onClick={() => handleDownload('word')}
                    className="w-full flex items-center gap-2.5 px-3 py-2.5 text-xs text-left transition-colors hover:bg-blue-900/30"
                    style={{ color: '#93c5fd' }}>
                    <FileDown size={12}/> Word (.docx)
                  </button>
                  <button onClick={() => handleDownload('pdf')}
                    className="w-full flex items-center gap-2.5 px-3 py-2.5 text-xs text-left transition-colors hover:bg-blue-900/30"
                    style={{ color: '#93c5fd' }}>
                    <FileType size={12}/> PDF (.pdf)
                  </button>
                </div>
              )}
            </div>
            {/* Print */}
            <button onClick={handlePrint} className="p-1.5 rounded-lg transition-colors" style={{ color: '#475569' }} onMouseEnter={e=>(e.currentTarget as HTMLElement).style.color='#fff'} onMouseLeave={e=>(e.currentTarget as HTMLElement).style.color='#475569'} title="Print"><Printer size={14}/></button>
            {/* Zoom toggle */}
            <button onClick={() => setZoomed(v => !v)} className="p-1.5 rounded-lg transition-colors" style={{ color: zoomed ? '#60a5fa' : '#475569' }} onMouseEnter={e=>(e.currentTarget as HTMLElement).style.color='#93c5fd'} onMouseLeave={e=>(e.currentTarget as HTMLElement).style.color=zoomed?'#60a5fa':'#475569'} title={zoomed ? 'Zoom out' : 'Expand'}>
              {zoomed ? <ZoomOut size={14}/> : <ZoomIn size={14}/>}
            </button>
            <button onClick={onClose} className="p-1.5 rounded-lg transition-colors ml-1" style={{ color: '#64748b', backgroundColor: '#0d1424' }} onMouseEnter={e=>(e.currentTarget as HTMLElement).style.color='#fff'} onMouseLeave={e=>(e.currentTarget as HTMLElement).style.color='#64748b'}><X size={14}/></button>
          </div>
        </div>

        <div className="flex flex-1 overflow-hidden min-h-0">
          {/* TOC sidebar */}
          <div className="flex-shrink-0 border-r overflow-y-auto py-3" style={{ width: 200, borderColor: '#1a2744', backgroundColor: '#080d1a' }}>
            <div className="px-3 pb-2 text-xs font-bold uppercase tracking-widest" style={{ color: '#334155', fontSize: 9 }}>Contents</div>
            {doc.sections.map((s, i) => (
              <button
                key={i}
                onClick={() => setActiveSection(i)}
                className="w-full text-left px-3 py-2 text-xs transition-all flex items-center gap-2"
                style={{
                  color: activeSection === i ? '#93c5fd' : '#475569',
                  backgroundColor: activeSection === i ? '#1e3a8a22' : 'transparent',
                  borderLeft: activeSection === i ? '2px solid #2563eb' : '2px solid transparent',
                }}
              >
                <ChevronRight size={9} style={{ opacity: activeSection === i ? 1 : 0, flexShrink: 0 }}/>
                <span className="leading-tight">{s.heading}</span>
              </button>
            ))}
          </div>

          {/* Document body */}
          <div className="flex-1 overflow-y-auto px-8 py-6 min-w-0">
            {/* Document title block */}
            <div className="mb-8 pb-6 border-b" style={{ borderColor: '#1a2744' }}>
              <div className="text-xs font-mono mb-3" style={{ color: '#2563eb' }}>{standard} · {dal} · {authority}</div>
              <h1 className="text-xl font-black text-white mb-2">{doc.title}</h1>
              <div className="grid gap-1" style={{ gridTemplateColumns: '1fr 1fr' }}>
                {[['Document No.', `${docId}-${project.split(' ')[0].toUpperCase()}-001`], ['Version', version], ['Project', project], ['Date', doc.date], ['Organisation', org], ['Aircraft', aircraft]].map(([k,v]) => (
                  <div key={k} className="flex gap-2 text-xs">
                    <span style={{ color: '#475569', minWidth: 90 }}>{k}:</span>
                    <span className="text-white font-medium">{v}</span>
                  </div>
                ))}
              </div>
            </div>

            {/* Active section */}
            <div>
              <h2 className="text-base font-black text-white mb-4">{doc.sections[activeSection].heading}</h2>
              {Array.isArray(doc.sections[activeSection].content) ? (
                <ul className="space-y-2">
                  {(doc.sections[activeSection].content as string[]).map((line, i) => (
                    <li key={i} className="flex items-start gap-2 text-sm" style={{ color: '#94a3b8', lineHeight: 1.7 }}>
                      <span className="mt-2 w-1 h-1 rounded-full flex-shrink-0" style={{ backgroundColor: '#2563eb', marginTop: 9 }}/>
                      <span>{line}</span>
                    </li>
                  ))}
                </ul>
              ) : (
                <div className="text-sm leading-relaxed whitespace-pre-line" style={{ color: '#94a3b8' }}>
                  {doc.sections[activeSection].content as string}
                </div>
              )}
            </div>

            {/* Section navigation */}
            <div className="flex justify-between mt-10 pt-4 border-t" style={{ borderColor: '#1a2744' }}>
              <button
                onClick={() => setActiveSection(i => Math.max(0, i-1))}
                disabled={activeSection === 0}
                className="flex items-center gap-1.5 text-xs transition-colors disabled:opacity-30"
                style={{ color: '#60a5fa' }}
              >← Previous</button>
              <span className="text-xs" style={{ color: '#334155' }}>{activeSection+1} / {doc.sections.length}</span>
              <button
                onClick={() => setActiveSection(i => Math.min(doc.sections.length-1, i+1))}
                disabled={activeSection === doc.sections.length-1}
                className="flex items-center gap-1.5 text-xs transition-colors disabled:opacity-30"
                style={{ color: '#60a5fa' }}
              >Next →</button>
            </div>
          </div>
        </div>
      </div>
    </div>
  )
}
