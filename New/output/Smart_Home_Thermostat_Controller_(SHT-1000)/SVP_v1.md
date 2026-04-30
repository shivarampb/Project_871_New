---
document: SVP
version: 1
approved_at: "2026-04-26T12:49:18.865108"
session: "85044c55-df44-45ff-b039-b7502264fe2d"
---

**Software Verification Plan (SVP)**
**Project:** Smart Home Thermostat Controller (SHT-1000)
**Document Number:** SHT-SVP-001
**Version:** 1.0
**Date:** March 10, 2024

---

# 1. Purpose

This Software Verification Plan (SVP) defines the verification methods, processes, and environment for the SHT-1000 Smart Home Thermostat Controller software. The purpose of this plan is to ensure that the software satisfies the System and Software Requirements (SHT-SyRS-001, SHT-SRD-001) and conforms to the Software Design (SHT-SDD-001). This plan is established to achieve compliance with DO-178C §6 and §11.5 at Design Assurance Level (DAL) A.

# 2. Scope

The scope of this plan encompasses the verification of all software life cycle data and executable code for the SHT-1000 project. This includes:

*   **Application Firmware:** C11 code executing on the STM32H743 MCU, including Partition A (DAL A Critical: HVAC Control, Safety Monitoring) and Partition B (DAL D: User Interface, Connectivity).
*   **Connectivity Firmware:** Code executing on the ESP32-S3 module.
*   **Off-The-Shelf Software:** Qualification and usage verification of FreeRTOS.
*   **Tools:** Verification activities associated with tool qualification as defined in the PSAC.

Verification covers the entire software life cycle, from Requirements through to Integration and Hardware/Software (HW/SW) Integration testing.

# 3. Reference Documents

| Document Title | Document Number | Revision |
|----------------|-----------------|----------|
| Plan for Software Aspects of Certification | SHT-PSAC-001 | 1.0 |
| System Requirements Specification | SHT-SyRS-001 | 1.2 |
| Software Requirements Document | SHT-SRD-001 | 1.2 |
| Software Design Document | SHT-SDD-001 | 1.2 |
| Software Development Plan | SHT-SDP-001 | [Project Specific - To Be Completed] |
| Software Quality Assurance Plan | SHT-SQAP-001 | [Project Specific - To Be Completed] |
| Software Configuration Management Plan | SHT-SCMP-001 | [Project Specific - To Be Completed] |
| Software Code Standards (SCS) | SHT-SCS-001 | [Project Specific - To Be Completed] |
| DO-178C, Software Considerations in Airborne Systems and Equipment Certification | DO-178C | Current |
| DO-330, Software Tool Qualification Considerations | DO-330 | Current |

# 4. Acronyms

| Acronym | Definition |
|---------|-----------|
| DAL | Design Assurance Level |
| DER | Designated Engineering Representative |
| MC/DC | Modified Condition / Decision Coverage |
| PSAC | Plan for Software Aspects of Certification |
| SCMP | Software Configuration Management Plan |
| SCS | Software Code Standards |
| SDP | Software Development Plan |
| SDS | Software Design Specification |
| SQA | Software Quality Assurance |
| SQAP | Software Quality Assurance Plan |
| SRS | Software Requirements Specification |
| SVP | Software Verification Plan |
| SAS | Software Accomplishment Summary |
| SCI | Software Configuration Index |
| SECI | Software Environment Configuration Index |
| IVVR | Integration Verification and Validation Report |

# 5. Verification Overview

The SHT-1000 verification process follows a modified **V-Model**, as defined in the PSAC §7.1. Verification activities are conducted incrementally throughout the lifecycle to detect errors as early as possible.

*   **Qualitative Assurance:** Reviews and Analyses are performed to ensure correctness, consistency, and completeness of requirements and design.
*   **Quantitative Assurance:** Testing is performed to demonstrate that the executable object code satisfies requirements.
*   **Independence:** Per DO-178C §6.4 and DAL A requirements, verification of requirements, architecture, and code is performed by an organization independent of the development function. SQA audits the verification process.

Given the partitioned architecture (STM32H743 Application Core vs. ESP32-S3 Connectivity Module), specific verification strategies are applied to ensure inter-partition communication does not violate safety or data integrity.

# 6. Verification Methods

Verification methods are applied according to the objectives defined in DO-178C Table A-3 (DAL A). The following methods are employed:

## 6.1 Reviews and Inspections

Reviews are conducted to ensure accuracy, consistency, and completeness of life cycle data.

*   **Requirements Reviews:** Verification of High-Level and Low-Level Requirements (SHT-SRD-001) against System Requirements (SHT-SyRS-001) for correctness, verifiability, and absence of contradictions.
*   **Design Reviews:** Verification of the Software Design (SHT-SDD-001) against Requirements to ensure architectural conformity, partitioning enforcement, and interface definition accuracy.
*   **Code Reviews:** Verification of Source Code against Low-Level Requirements and Design Standards. This includes compliance with the SCS (SHT-SCS-001) and adherence to coding rules (e.g., MISRA C:2012).
*   **Test Case Reviews:** Verification that test procedures (derived from Requirements) are correct, complete, and cover normal and robustness ranges.

## 6.2 Analyses

Analyses are conducted to verify characteristics that are not easily demonstrated through testing alone.

*   **Traceability Analysis:** A bidirectional traceability matrix is maintained to link:
    *   System Requirements $\leftrightarrow$ Software High-Level Requirements.
    *   Software High-Level Requirements $\leftrightarrow$ Software Low-Level Requirements.
    *   Software Low-Level Requirements $\leftrightarrow$ Source Code.
    *   Software Requirements $\leftrightarrow$ Test Cases.
    *   This ensures all requirements are verified and all code serves a requirement (no dead code).
*   **Structural Coverage Analysis:** Per §7 of this document and DO-178C §11.5, analysis is performed to ensure test suites exercise the code structure. MC/DC analysis is required for DAL A software.
*   **Data and Control Coupling Analysis:** Verification of data and control flow between software components and partitions. This specifically targets RTOS Queue/Semaphore usage and MPU boundary crossings to ensure no unauthorized interference occurs.
*   **Resource Usage Analysis:** Worst-Case Execution Time (WCET) analysis and Stack Usage analysis are performed to ensure timing and memory constraints are met on the STM32H743 and ESP32-S3.
*   **Timing Analysis:** Verification that sensor acquisition, HVAC control loops, and watchdog kicks meet specified timing deadlines.

## 6.3 Testing

Testing demonstrates that the executable code satisfies requirements.

*   **Unit Testing:** Verification of Low-Level Requirements at the function and module level (e.g., Sensor Moving Average Filter, Relay State Logic).
*   **Integration Testing:** Verification of the interaction between software modules and components (e.g., Sensor Manager providing data to HVAC Control).
*   **Hardware/Software Integration Testing:** Verification of the software executing on the target hardware (dhuse), including peripheral drivers (I2C, SPI, UART).
*   **System/Qualification Testing:** Verification of High-Level Requirements on the target hardware, simulating the operational environment of the UAV.

# 7. Structural Coverage Requirements

To satisfy DAL A objectives (DO-178C Table A-7), the following structural coverage analysis is required for **Partition A (DAL A)** software. Partition B (DAL D) will satisfy requirements consistent with its level.

| Coverage Type | DAL Requirement | Tool | Notes |
|---------------|-----------------|------|-------|
| Statement Coverage | 100% | [Coverage Tool] | Every executable statement must be invoked. |
| Decision Coverage | 100% | [Coverage Tool] | Every entry and exit point taken; every decision outcome (True/False) taken. |
| MC/DC | 100% | [Coverage Tool] | Every condition within a decision shown to independently affect the decision's outcome. |
| Data Coupling | 100% | Analysis/Script | All data element definitions and usages verified. |
| Control Coupling | 100% | Analysis/Script | All control transfers (jumps/calls) verified. |

Unachieved coverage must be justified in the Software Accomplishment Summary (SAS) with a rationale that the code is not executable or is dead code removed via configuration management.

# 8. Test Requirements

## 8.1 Test Case Structure

Test cases shall be documented in accordance with the SDP and stored in the configuration management system. Each test case shall include:
*   **Test Case ID:** Unique identifier.
*   **Requirement Reference:** Link to SHT-SRD-001.
*   **Description:** Objective of the test.
*   **Initial Conditions:** State of hardware/software before test.
*   **Inputs:** Specific data values or physical actions.
*   **Procedure:** Step-by-step instructions.
*   **Expected Results:** Detailed description of the expected system response.
*   **Actual Results:** Outcome of the test execution.
*   **Pass/Fail Criterion:** Boolean determination.

## 8.2 Test Environment

Verification testing is conducted in three distinct environments:

1.  **Host Environment (Simulation):** Used primarily for Unit Testing and early Integration testing. Allows for automated execution and structural coverage collection without hardware dependency.
2.  **Target Hardware (STM32H743 & ESP32-S3):** Used for Hardware/Software Integration and Qualification testing.
    *   **dhuse Hardware:** The engineering test bench used for full system verification.
    *   **Debug Tools:** JTAG/SWD debuggers (e.g., ST-Link) for code instrumentation and logging.
3.  **On-Board Environment:** Final verification on the installed aircraft configuration (if applicable) or an equivalent hardware rig.

# 9. Verification Independence

As required by DO-178C for DAL A, verification activities are performed with independence from the software development function.

*   **Requirements & Design Verification:** Performed by the Verification Engineering team (Independent of System/Software Requirements engineering).
*   **Code Verification:** Performed by the Verification Engineering team (Independent of Code implementation).
*   **Test Selection & Results Analysis:** Performed by the Verification Engineering team.
*   **SQA:** The Software Quality Assurance team, independent of both development and verification, audits the process and outputs.

# 10. Regression Testing

Regression testing is triggered upon changes to Baseline configuration items. This includes:

*   **Change Impact:** Requirements changes, Design changes, or Code modifications.
*   **Environment Changes:** Upgrades to toolchains (GCC), OS versions (FreeRTOS), or hardware revisions.
*   **Corrective Action:** Re-verification of functionality associated with bug fixes to ensure no negative side effects were introduced.

The regression test suite is a subset of the full qualification test suite, selected based on the criticality of the modified component and potential for impact propagation.

# 11. Verification Tools

The following tools are utilized for the verification process. Tool Qualification levels (TQL) are assigned per DO-178C §12 and DO-330.

| Tool | Version | Purpose | DO-330 Status |
|------|---------|---------|---------------|
| GCC ARM (arm-none-eabi-gcc) | [Project Specific - To Be Completed] | Compiler (Source to Object) | TQL-1 |
| [Static Analysis Tool] | [Project Specific - To Be Completed] | Coding Standards Compliance (SCS) | TQL-5 |
| [Coverage Tool] | [Project Specific - To Be Completed] | Structural Coverage Analysis (MC/DC) | TQL-5 |
| [Unit Test Framework] | [Project Specific - To Be Completed] | Host-based Unit/Integration Testing | TQL-5 (or TQL-1 if results reviewed manually) |
| FreeRTOS | [Project Specific - To Be Completed] | RTOS Kernel (Verification of kernel behavior) | TQL-5 |

*Note: TQL-5 indicates the tool eliminates a verification objective (e.g., the coverage tool automates the analysis). TQL-1 indicates the tool outputs are verified.*

# 12. Pass/Fail Criteria Summary

| Criterion | Pass Condition |
|-----------|----------------|
| Review Completion | All review checklists complete with no open "Major" discrepancies. Minor discrepancies must be resolved or accepted with DER approval. |
| Requirement Coverage | 100% of High-Level and Low-Level Requirements are traced to verified test cases. |
| Code Coverage (DAL A) | 100% Statement, Decision, and MC/DC coverage achieved. Dead code removed or justified. |
| Coupling Analysis | 100% of Data and Control couplings verified. No unverified inter-partition transfers. |
| Correctness | Zero "High" severity anomalies unresolved. All test results match Expected Results. |
| Traceability | Bidirectional traceability matrix is complete and accurate. |
| Baseline Status | All verification artifacts (Reports, Logs) are placed under configuration control. |