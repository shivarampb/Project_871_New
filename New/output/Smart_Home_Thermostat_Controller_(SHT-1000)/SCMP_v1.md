---
document: SCMP
version: 1
approved_at: "2026-04-26T10:29:32.394340"
session: "b113fe46-f0eb-4bd0-a85b-015379a74ee6"
---

# Software Configuration Management Plan (SCMP)

**Document ID:** SHT-SCMP-001
**Revision:** 1.0
**Date:** June 03, 2024
**Project:** Smart Home Thermostat Controller (SHT-1000)
**Developer:** dfew
**Certification Authority:** dfe
**Aircraft:** ojs
**Design Assurance Level (DAL):** A

---

# 1. Purpose

This Software Configuration Management Plan (SCMP) defines the processes, activities, and responsibilities for configuration management of all software life cycle data for the Smart Home Thermostat Controller (SHT-1000) project. The primary purpose of this document is to ensure the integrity, traceability, and control of all software items throughout the entire software life cycle, from planning to deployment and maintenance. This plan ensures compliance with DO-178C, "Software Considerations in Airborne Systems and Equipment Certification," objectives for Design Assurance Level A (DAL A) software, specifically addressing §7 (Software Configuration Management) and §11.4 (Software Configuration Management Process). By implementing these robust configuration management procedures, dfew ensures that the correct and approved versions of software artifacts are consistently used, enabling reproducible builds and supporting the certification basis for the ojs aircraft.

# 2. Scope

The scope of this SCMP encompasses all software life cycle processes and data items (software configuration items) associated with the Smart Home Thermostat Controller (SHT-1000) software, designated as DAL A. This includes, but is not limited to, plans, requirements, design, source code (C11), object code, executable code, verification cases, procedures, results, problem reports, software development environment data, and all documentation generated throughout the software life cycle. The software components covered are the embedded firmware running on both the STM32H743 and ESP32-S3 microcontrollers, as described in SHT-PSAC-001 and SHT-SRD-001.

This plan applies to all personnel involved in the development, verification, quality assurance, and certification of the SHT-1000 software. All configuration management activities shall be performed with the rigor appropriate for DAL A software, emphasizing control, traceability, and independence where required.

# 3. Reference Documents

| Document Title                                                                    | Document Number             | Revision |
| :-------------------------------------------------------------------------------- | :-------------------------- | :------- |
| Plan for Software Aspects of Certification                                        | SHT-PSAC-001                | 1.0      |
| System Requirements Specification                                                 | SHT-SyRS-001                | 1.2      |
| Software Requirements Document                                                    | SHT-SRD-001                 | 1.2      |
| Software Design Document                                                          | SHT-SDD-001                 | 1.2      |
| Software Development Plan                                                         | SHT-SDP-001                 | [TBD]    |
| Software Verification Plan                                                        | SHT-SVP-001                 | 1.0      |
| Software Configuration Management Plan                                            | SHT-SCMP-001                | 1.0      |
| Software Quality Assurance Plan                                                   | SHT-SQAP-001                | [TBD]    |
| Software Code Standards                                                           | SHT-SCS-001                 | [TBD]    |
| Software Tool Qualification Plan                                                  | SHT-STQP-001                | [TBD]    |
| Software Accomplishment Summary                                                   | SHT-SAS-001                 | [TBD]    |
| Integration Verification and Validation Report                                    | SHT-IVVR-001                | [TBD]    |
| RTCA DO-178C, Software Considerations in Airborne Systems and Equipment Certification | RTCA DO-178C                | Current  |
| RTCA DO-330, Software Tool Qualification Considerations                           | RTCA DO-330                 | Current  |

# 4. Acronyms

| Acronym | Definition                                                 |
| :------ | :--------------------------------------------------------- |
| BLE     | Bluetooth Low Energy                                       |
| BSP     | Board Support Package                                      |
| CCB     | Change Control Board                                       |
| CI      | Configuration Item                                         |
| CM      | Configuration Management                                   |
| DAL     | Design Assurance Level                                     |
| DER     | Designated Engineering Representative                      |
| HAL     | Hardware Abstraction Layer                                 |
| HVAC    | Heating, Ventilation, and Air Conditioning                 |
| I/O     | Input/Output                                               |
| IVVR    | Integration Verification and Validation Report             |
| MC/DC   | Modified Condition / Decision Coverage                     |
| MCU     | Microcontroller Unit                                       |
| MQTT    | Message Queuing Telemetry Transport                        |
| NTP     | Network Time Protocol                                      |
| NVM     | Non-Volatile Memory                                        |
| OTA     | Over-The-Air                                               |
| PSAC    | Plan for Software Aspects of Certification                 |
| RTOS    | Real-Time Operating System                                 |
| SAS     | Software Accomplishment Summary                            |
| SCI     | Software Configuration Index                               |
| SCMP    | Software Configuration Management Plan                     |
| SCS     | Software Code Standards                                    |
| SDD     | Software Design Document (Synonym for SDS)                 |
| SDP     | Software Development Plan                                  |
| SDS     | Software Design Specification                              |
| SECI    | Software Environment Configuration Index                   |
| SQA     | Software Quality Assurance                                 |
| SQAP    | Software Quality Assurance Plan                            |
| SRD     | Software Requirements Document (Synonym for SRS)           |
| SRS     | Software Requirements Specification                        |
| STQP    | Software Tool Qualification Plan                           |
| SVP     | Software Verification Plan                                 |
| SyRS    | System Requirements Specification                          |
| TBD     | To Be Determined                                           |
| TQL     | Tool Qualification Level                                   |
| UI      | User Interface                                             |
| VCS     | Version Control System                                     |
| WCET    | Worst-Case Execution Time                                  |

# 5. Configuration Management Overview

The Configuration Management (CM) system for the SHT-1000 software is established to control the software life cycle data items required for DAL A certification, in accordance with DO-178C §7. The CM system ensures that the integrity of software products is maintained throughout the development and verification life cycle, allowing for consistent and reproducible builds.

The key objectives of the CM system are to:
*   Identify all software configuration items (CIs) and their versions.
*   Control changes to baselined CIs through a formal Change Control Board (CCB) process.
*   Record and report the status of CIs and changes.
*   Ensure that the software development and verification environment is controlled and identified.
*   Support audit activities to verify compliance with CM procedures.
*   Provide a robust mechanism for archive and retrieval of software artifacts.

The CM authority will be held by the Software Configuration Manager, who is independent of the development team and reports to the Project Manager. This independence, appropriate for DAL A, ensures unbiased oversight of CM activities. The Software Quality Assurance (SQA) team, as per SHT-SQAP-001, will periodically audit the CM process for compliance.

All software life cycle data, including source code (C11), associated build scripts, verification cases, and documentation, shall be stored in controlled repositories accessible only to authorized personnel. Automated tools will be utilized to facilitate version control, issue tracking, and build management, reducing the potential for human error.

# 6. Configuration Items

All software life cycle data items that are subject to formal control and management are designated as Configuration Items (CIs). For DAL A software, the identification of CIs is comprehensive, covering all outputs of the software life cycle processes. CIs are uniquely identified by a document ID or filename, version number, and a checksum or hash for integrity verification.

DO-178C §7.2.1 requires the identification of software CIs. The following table identifies categories of CIs for the SHT-1000 project:

| CI Category                   | ID Format                  | Examples                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                         |
| :---------------------------- | :------------------------- | :------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| **Plans & Standards**         | SHT-\[PLAN]-XXX-YYY vZ.Z  | SHT-PSAC-001 v1.0, SHT-SDP-001 v[TBD], SHT-SCMP-001 v1.0, SHT-SQAP-001 v[TBD], SHT-SVP-001 v1.0, SHT-SCS-001 v[TBD], SHT-STQP-001 v[TBD]                                                                                                                                                                                                                                                                                                                                                                                               |
| **Requirements**              | SHT-\[REQ]-XXX-YYY vZ.Z  | SHT-SyRS-001 v1.2, SHT-SRD-001 v1.2                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                  |
| **Design**                    | SHT-\[DESIGN]-XXX-YYY vZ.Z | SHT-SDD-001 v1.2                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                     |
| **Source Code**               | \[MODULE].c, \[MODULE].h   | `hvac_control.c`, `hvac_control.h`, `sensor_mgr.c`, `sensor_mgr.h`, `ui_module.c`, `connectivity_module.c`, `data_management.c`, `system_management.c` (for both STM32H743 and ESP32-S3 firmware)                                                                                                                                                                                                                                                                                                                          |
| **Build & Link Files**        | \*.mk, \*.ld, \*.bat, \*.sh | `Makefile`, `linker_script_stm32.ld`, `build.sh`                                                                                                                                                                                                                                                                                                                                                                                                                                                                                   |
| **Object Code**               | \*.o, \*.lib               | `hvac_control.o`, `sensor_mgr.o`, `libmqtt.a`                                                                                                                                                                                                                                                                                                                                                                                                                                                                                      |
| **Executable Object Code**    | \*.elf, \*.bin, \*.hex     | `sht1000_firmware_stm32.elf`, `sht1000_firmware_esp32.bin`, `sht1000_firmware.hex`                                                                                                                                                                                                                                                                                                                                                                                                                                                  |
| **Verification Data**         | SHT-V-\[ID]-XXX-YYY vZ.Z   | SHT-V-UnitTests-001, SHT-V-IntegrationTests-001, SHT-V-SoftwareTests-001, SHT-V-HSITests-001, SHT-IVVR-001 v[TBD], test scripts (`test_hvac.py`), test data (`sensor_stimuli.csv`), structural coverage reports (e.g., MC/DC reports), data/control coupling analysis reports, WCET analysis reports.                                                                                                                                                                                                                          |
| **Problem Reports**           | PR-\[YEAR]-\[SEQ]          | PR-2024-001 (associated with issue tracking system)                                                                                                                                                                                                                                                                                                                                                                                                                                                                                  |
| **Software Life Cycle Environment** | SHT-SECI-XXX-YYY vZ.Z  | SHT-SECI-001 v[TBD] (listing OS, compiler, IDE, debugger, static analysis tools, version control system, test tools, qualification data, etc., with specific versions and configurations for DAL A)                                                                                                                                                                                                                                                                                                                              |
| **Certification Data**        | SHT-\[CERT]-XXX-YYY vZ.Z   | SHT-SAS-001 v[TBD], SHT-SCI-001 v[TBD]                                                                                                                                                                                                                                                                                                                                                                                                                                                                                             |
| **Tool Qualification Data**   | SHT-TQD-\[TOOL]-YYY vZ.Z   | SHT-TQD-GCC-001 (Qualification evidence for the C11 compiler), SHT-TQD-Debugger-001, SHT-TQD-VCS-001 (e.g. Git qualification)                                                                                                                                                                                                                                                                                                                                                                                                         |

All CIs will be assigned a unique identifier and version number. Changes to any baselined CI will result in a new version or revision, traceable through the version control system and change records.

# 7. CM Tools and Repository

The CM system for SHT-1000 will leverage a combination of commercial-off-the-shelf (COTS) and custom tools, integrated to provide a comprehensive and controlled environment. The selection of tools and their qualification status (as per SHT-STQP-001 and DO-330) is critical for DAL A.

DO-178C §7.2.2 requires the establishment of a controlled environment. The primary CM tools and repository are as follows:

| Tool                 | Purpose                                                                                                 | Version | Server/Location                                    | Qualification/Usage                                                                               |
| :------------------- | :------------------------------------------------------------------------------------------------------ | :------ | :------------------------------------------------- | :------------------------------------------------------------------------------------------------ |
| **Git**              | Distributed Version Control System for all source code, build scripts, and documentation files.         | 2.30.0  | `git.dfew.com/sht1000_repo`                        | Qualified as a Development Tool (TQL-5) - used for versioning.                                   |
| **Jira**             | Issue Tracking and Change Request Management for problem reports, change requests, and action items.      | 8.22.0  | `jira.dfew.com/SHT1000`                            | Used for workflow management, not directly for product generation.                                |
| **Confluence**       | Document Management and Collaboration for plans, requirements, design, and verification documentation.    | 7.18.0  | `confluence.dfew.com/SHT1000`                      | Used for document authoring and approval. Baselines are exported and stored in Git.               |
| **GCC (ARM-none-eabi)** | C11 Compiler for STM32H743 and ESP32-S3 firmware.                                                     | 10.3.1  | Build Server / Local Development Environments      | Qualified as Verification Tool (TQL-1) or Development Tool (TQL-3) depending on usage context (e.g. compiler warnings are verified). |
| **GDB**              | Debugger                                                                                                | 10.2    | Local Development Environments                     | Development Tool (TQL-5)                                                                          |
| **PC-Lint Plus**     | Static Analysis Tool for C11 code adherence to SHT-SCS-001 and defect detection.                        | 1.4     | CI/CD Pipeline                                     | Qualified as Verification Tool (TQL-3) - used to detect errors, thus reducing verification effort. |
| **LDRA Testbed**     | Unit Test, Integration Test, Software Level Test, Structural Coverage (Statement, Decision, MC/DC).       | 9.8     | Dedicated Verification Workstations / CI/CD Pipeline | Qualified as Verification Tool (TQL-1) - generates test results and coverage reports.             |
| **Jenkins**          | Continuous Integration/Continuous Deployment (CI/CD) server for automated builds and basic tests.         | 2.375.1 | `jenkins.dfew.com/SHT1000`                         | Development Tool (TQL-5) - orchestrates build and test execution.                                 |

The primary repository for all software source code, build configurations, and formal documentation is the Git repository. Final baselined documents (e.g., SHT-PSAC-001, SHT-SRD-001, SHT-SDD-001, SHT-SVP-001) are also maintained in PDF format within a controlled directory in the Git repository, after formal approval in Confluence. Executable object code, along with its associated build environment (captured in the SECI), will be archived in a read-only, secured network drive.

# 8. Baseline Management

Baselines represent a formally reviewed and agreed-upon snapshot of a set of Configuration Items at a specific point in time. Changes to baselined CIs require formal approval through the Change Control Process. DO-178C §7.2.3 mandates the establishment of baselines.

The SHT-1000 project will utilize the following baseline types:

| Baseline Type           | Trigger                                                                                                                                                                                                                                                                                                                                                                                                                              | Approver(s)                                                                           |
| :---------------------- | :----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | :------------------------------------------------------------------------------------ |
| **Development Baseline** | Established periodically (e.g., bi-weekly or at major sprint completions) to support internal development and testing cycles. Includes latest stable versions of all CIs. These baselines are primarily for internal team coordination and regression testing.                                                                                                                                                                      | Project Manager, Technical Lead                                                       |
| **Software Requirements Baseline** | Formal approval of SHT-SRD-001 and SHT-SyRS-001. Establishes the foundation for design and verification.                                                                                                                                                                                                                                                                                                                            | Project Manager, Lead Systems Engineer, Lead Software Engineer, SQA Manager, dfe DER |
| **Software Design Baseline** | Formal approval of SHT-SDD-001. Reflects the complete and stable software architecture and detailed design, fully traceable to baselined requirements.                                                                                                                                                                                                                                                                                       | Project Manager, Lead Software Engineer, SQA Manager, dfe DER                         |
| **Software Code Baseline** | Achieved when source code, build scripts, and associated object/executable code for a specific release candidate are frozen and verified against the Software Design Baseline. This baseline includes all configured source and generated object code for a release candidate.                                                                                                                                                         | Project Manager, Lead Software Engineer, SQA Manager                                  |
| **Software Verification Baseline** | Formal approval of all verification results, including unit, integration, software-level, and hardware/software integration tests, structural coverage (Statement, Decision, MC/DC), data/control coupling analysis, WCET analysis, and static analysis reports. Includes SHT-IVVR-001.                                                                                                                                                 | Project Manager, Lead Verification Engineer, SQA Manager, dfe DER                     |
| **Certification Baseline (Formal Baseline)** | Established when all DAL A objectives are satisfied for a specific software release. This is the final, formally certified baseline encompassing all approved software life cycle data required for certification. It includes the Software Configuration Index (SHT-SCI-001) and Software Environment Configuration Index (SHT-SECI-001). This baseline is presented to the Certification Authority (dfe). | Project Manager, SQA Manager, dfe DER                                                 |

Each baseline will be uniquely identified by a version number (e.g., SHT-SW-Baseline-1.0) and will have a corresponding tag in the Git repository. A Software Configuration Index (SCI), SHT-SCI-001, will be generated for each formal baseline, explicitly listing the exact version of every CI included in that baseline. A Software Environment Configuration Index (SECI), SHT-SECI-001, will similarly document the exact versions of all software development and verification tools and their configuration used to produce the executable code.

# 9. Change Control Process

Changes to baselined Configuration Items for the SHT-1000 software are managed through a formal Change Control Process, as required by DO-178C §7.3. The process ensures that all proposed changes are properly documented, evaluated for impact, approved by the appropriate authority, implemented, verified, and re-baselined.

The Change Control Process involves the following steps:

1.  **Change Request (CR) Submission:** Any individual can submit a Change Request for a baselined CI using the Jira issue tracking system. The CR must clearly describe the proposed change, the rationale, and the affected CIs.
2.  **Impact Analysis:** The Lead Software Engineer and Lead Verification Engineer will assess the technical impact of the proposed change on requirements, design, code, verification efforts, safety, and project schedule/cost. For DAL A, this analysis must be thorough and documented.
3.  **Change Control Board (CCB) Review:** The CCB is responsible for reviewing all Change Requests. The CCB will consist of:
    *   Project Manager (Chair)
    *   Lead Software Engineer
    *   Lead Verification Engineer
    *   SQA Manager
    *   Software Configuration Manager
    *   Other stakeholders (e.g., Systems Engineer, Hardware Engineer, dfe DER) as needed.
    The CCB will evaluate the impact analysis, prioritize the change, and either approve, reject, or defer the CR.
4.  **Approval/Rejection:**
    *   **Approval:** Approved changes are assigned to a responsible engineer for implementation. The CR status is updated in Jira.
    *   **Rejection/Deferral:** Rejected or deferred changes are documented with the reasons, and the CR status is updated.
5.  **Implementation:** The assigned engineer implements the change in the software development environment. All modifications to baselined CIs must be performed on controlled branches in the Git repository. Each commit must be linked to the Jira CR.
6.  **Verification and Regression Testing:** All changes undergo rigorous verification, including unit, integration, and software-level testing, as well as necessary regression testing, as specified in SHT-SVP-001. For DAL A, structural coverage (MC/DC) and data/control coupling analyses must be re-executed and re-verified as applicable.
7.  **Review and Acceptance:** The implemented change and its verification results are reviewed by the Lead Software Engineer and Lead Verification Engineer.
8.  **Update CI and Re-baseline:** Upon successful verification and acceptance, the modified CI is updated in the Git repository with a new version. If the change is significant or affects multiple baselined CIs, a new Development Baseline or formal baseline may be established, and the SHT-SCI-001 and SHT-SECI-001 are updated as necessary. The CR is closed in Jira.

# 10. Problem Reporting

The Problem Reporting process ensures that all anomalies, defects, and non-conformances identified during any phase of the SHT-1000 software life cycle are systematically documented, tracked, analyzed, and resolved. This process is critical for DAL A software to ensure that the final product is free from known defects. DO-178C §7.4 specifies the management of problem reports.

Problems are typically identified during reviews, inspections, analyses, or testing. The Jira issue tracking system will be used for all problem reports (PRs).

| Severity Level | Definition                                                                                                                                                                                                     | Response Time                                                               |
| :------------- | :------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | :-------------------------------------------------------------------------- |
| **Critical**   | Causes system failure, renders the software unusable, or directly impacts safety-critical functions (DAL A). No known workaround. Prevents further progress.                                                     | Immediate analysis, workaround within 4 hours, fix plan within 24 hours.    |
| **Major**      | Impairs major software functions, causes significant performance degradation, or results in incorrect output for critical operations. A workaround may exist, but it's not practical for long-term use.         | Analysis within 1 business day, fix plan within 3 business days.            |
| **Moderate**   | Affects non-critical functions, causes minor performance issues, or results in incorrect output for non-critical operations. A reasonable workaround exists, or the impact is minimal.                         | Analysis within 3 business days, fix plan within 5 business days.           |
| **Minor**      | Aesthetic issues, minor documentation errors, or very low-impact functional anomalies that do not affect the operational readiness or safety of the system.                                                   | Analysis within 5 business days, fix plan within 10 business days or next release. |
| **Enhancement** | A request for new functionality or improvement to existing functionality that is not a defect.                                                                                                                 | Reviewed during planning cycles, scheduled for future release if approved.  |

**Problem Reporting Process:**

1.  **Problem Identification & Submission:** Any team member identifying a problem submits a Problem Report (PR) in Jira, providing a clear description, steps to reproduce, observed vs. expected behavior, and relevant logs/screenshots. The submitter assigns an initial severity level.
2.  **Triage:** The Software Configuration Manager, in coordination with the Lead Software Engineer, will triage new PRs, confirm severity, assign ownership, and link to affected CIs.
3.  **Investigation & Analysis:** The assigned engineer investigates the problem, identifies the root cause, and determines potential solutions. Impact analysis on other CIs is conducted.
4.  **Resolution:** The engineer implements the fix, adhering to the Change Control Process for baselined CIs (if applicable).
5.  **Verification:** The fix is verified by an independent verification engineer (per SHT-SVP-001). This includes retesting the original defect and performing regression testing to ensure no new defects were introduced.
6.  **Closure:** Once the fix is verified and approved, the PR is closed in Jira. All associated changes are formally controlled.

All problem reports and their resolutions will be recorded in Jira, ensuring a complete audit trail. Trend analysis of problem reports will be conducted to identify recurring issues or areas for process improvement.

# 11. Configuration Status Accounting

Configuration Status Accounting (CSA) involves recording and reporting the status of all Configuration Items and the history of changes made to them. This ensures accurate and up-to-date information is available to all stakeholders, supporting the traceability objectives for DAL A software. DO-178C §7.5 outlines the requirements for CSA.

The primary outputs of the CSA process are:
*   **Software Configuration Index (SCI) - SHT-SCI-001:** This document provides a complete list of all CIs included in a specific formal baseline, along with their precise version numbers, dates, and approval status. The SCI is generated at each formal baseline (e.g., Certification Baseline).
*   **Software Environment Configuration Index (SECI) - SHT-SECI-001:** This document lists the exact versions and configurations of all software tools (compiler, linker, static analyzer, debugger, operating system, etc.) used to develop and verify the software for a specific formal baseline. It is crucial for reproducibility and is generated alongside the SCI.
*   **Change Reports:** Periodic reports summarizing approved/rejected changes, their implementation status, and verification results. These reports are generated from Jira.
*   **Problem Report Summaries:** Overviews of open, closed, and deferred problem reports, including severity and trend analysis. These are also generated from Jira.
*   **Build Manifests:** Generated automatically by the CI/CD system (Jenkins) for each successful build, listing all source files, their versions, and compiler/linker options used to create the executable.

The Git repository and Jira will serve as the primary source for all status accounting information. The Software Configuration Manager is responsible for maintaining the accuracy and completeness of CSA data and for generating required reports.

# 12. Configuration Audits

Configuration Audits are formal examinations conducted to ensure that the software life cycle data accurately reflects the baselined products and that the configuration management process itself is being followed. For DAL A software, rigorous and independent audits are essential for certification. DO-178C §7.6 specifies the need for configuration audits.

The following types of audits will be performed for the SHT-1000 project:

| Audit Type                       | Timing                                                                                             | Conducted By                                    | Purpose                                                                                                                                                                |
| :------------------------------- | :------------------------------------------------------------------------------------------------- | :---------------------------------------------- | :----------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| **Functional Configuration Audit (FCA)** | Prior to the establishment of the Certification Baseline (pre-SAS approval).                   | SQA Team, with dfe DER observation/participation | Verify that the executable object code performs according to the software requirements and system requirements, as demonstrated by the verification results (SHT-IVVR-001). |
| **Physical Configuration Audit (PCA)**   | Prior to the establishment of the Certification Baseline (pre-SAS approval).                   | SQA Team, with dfe DER observation/participation | Verify that all software Configuration Items are accurately identified, documented, and conform to the applicable baselines (SHT-SCI-001, SHT-SECI-001).                 |
| **Internal CM Process Audits**   | Periodically throughout the software life cycle (e.g., quarterly or at major milestones).          | SQA Team (independent from CM organization)     | Ensure adherence to the procedures defined in this SCMP and effectiveness of the CM system.                                                                              |

**Audit Process:**

1.  **Planning:** The SQA Manager plans the audit, defines the scope, and informs relevant stakeholders.
2.  **Execution:** The audit team examines selected CIs, documentation, and records (e.g., Git logs, Jira entries, build manifests) against the established baselines and process descriptions. Interviews with personnel may be conducted.
3.  **Reporting:** Audit findings, including non-conformances and observations, are documented in an audit report and submitted to the Project Manager and CCB.
4.  **Corrective Actions:** For any non-conformances, corrective action requests (CARs) are raised in Jira, assigned to responsible personnel, and tracked to closure.
5.  **Follow-up:** The SQA team follows up on CARs to ensure effective implementation and verify their closure.

# 13. Archive and Retention

The archiving and retention process ensures that all baselined software life cycle data, including the executable object code, development environment, and associated records, are safely stored and retrievable for the specified retention period. This is a critical requirement for DAL A software, as specified in DO-178C §7.7, to support future maintenance, re-certification, or investigations.

**Archived Items:**
*   All CIs included in the Certification Baseline, as defined by SHT-SCI-001.
*   The complete software development and verification environment, as defined by SHT-SECI-001, including specific versions of compilers, linkers, debuggers, static analysis tools, OS versions, and associated qualification data (SHT-STQP-001).
*   All formal documentation, including plans, requirements, design, verification reports, and the SAS.
*   All problem reports and change records (from Jira).
*   All audit reports and corrective action records.
*   Final executable object code, along with associated checksums/hashes.

**Archive Medium and Location:**
*   All digital artifacts will be archived on a dedicated, secured, read-only network storage system, replicated off-site for disaster recovery.
*   Physical copies of critical documents (e.g., approved SAS, SCI, SECI) may also be retained in a secure, fire-protected storage facility.

**Retention Period:**
All archived software life cycle data for the SHT-1000 project shall be retained for the operational lifetime of the ojs aircraft or for a minimum of 25 years from the date of final certification, whichever is longer. This ensures that the data is available for the entire support lifecycle of the system.

**Retrieval:**
Procedures for retrieving archived data will be documented and tested periodically. Access to archived data is restricted to authorized personnel only, and any retrieval must be formally logged. Retrieved data will be verified for integrity (e.g., via checksums) upon retrieval.