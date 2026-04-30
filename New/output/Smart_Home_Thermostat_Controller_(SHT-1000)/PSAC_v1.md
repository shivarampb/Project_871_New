---
document: PSAC
version: 1
approved_at: "2026-04-29T01:02:02.945153"
session: "a1870efe-143d-4ba5-820a-4cea89c42e45"
---

# Plan for Software Aspects of Certification (PSAC)

**Document ID:** SHT-PSAC-001
**Version:** 1.0
**Date:** March 5, 2024
**Project:** Smart Home Thermostat Controller (SHT-1000)
**Aircraft:** jhk
**Developing Organisation:** vgbnh
**Certifying Authority:** jh

---

## 1. Purpose
This Plan for Software Aspects of Certification (PSAC) documents the planned software life cycle processes and activities for the Smart Home Thermostat Controller (SHT-1000) software. It establishes the framework for achieving DO-178C compliance at Design Assurance Level (DAL) A and serves as the primary agreement between the developing organisation (vgbnh) and the certification authority (jh). This PSAC defines the software environment, life cycle, and means of compliance to ensure that the software performs its intended function with the highest level of safety integrity.

## 2. Scope
This PSAC covers the software design, implementation, and verification for the SHT-1000 system installed on the jhk aircraft. The scope includes the embedded firmware running on the STM32H743 microcontroller, the FreeRTOS operating system integration, and associated low-level drivers. It encompasses the complete software life cycle from requirements definition through certification and post-certification maintenance.

## 3. Reference Documents

| Document Title | Document Number | Revision |
|----------------|------------------|----------|
| DO-178C, Software Considerations in Airborne Systems and Equipment Certification | DO-178C | Current |
| DO-330, Software Tool Qualification Considerations | DO-330 | Current |
| DO-248C, FAA and industry position papers for DO-178C | DO-248C | Current |
| System Requirements Specification, SHT-1000 | SHT-SyRS-001 | 1.2 |
| Software Requirements Document, SHT-1000 | SHT-SRD-001 | 1.2 |
| Software Design Document, SHT-1000 | SHT-SDD-001 | 1.2 |
| IEEE Std 1233-1998: Guide for Developing System Requirements Specifications | IEEE 1233 | - |
| IEC 62368-1: Audio/Video, IT and Communication Equipment Safety | IEC 62368 | - |

## 4. Acronyms

| Acronym | Definition |
|---------|-----------|
| DAL | Design Assurance Level |
| DER | Designated Engineering Representative |
| MC/DC | Modified Condition / Decision Coverage |
| PSAC | Plan for Software Aspects of Certification |
| SCMP | Software Configuration Management Plan |
| SCS | Software Construction Specification |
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

## 5. Software Overview

### 5.1 System Description
The Smart Home Thermostat Controller (SHT-1000) is an embedded controller designed to manage environmental conditions. It monitors ambient temperature and humidity, controls HVAC systems via relay outputs, provides a local touchscreen interface, and communicates wirelessly with external networks. The system operates continuously and is required to respond to environmental changes and user commands in real-time.

On the jhk aircraft, the SHT-1000 is classified as a Catastrophic (DAL A) system, meaning failure of the temperature control logic could result in loss of the aircraft or loss of life. Therefore, the software implements strict partitioning and safety monitoring to prevent interference between critical control functions and non-critical features (such as the touchscreen UI or wireless connectivity).

### 5.2 Software Function
The SHT-1000 firmware provides the following primary functions:
*   **Sensor Management:** Acquisition and filtering of temperature/humidity data via I2C interface (SHT31 sensor).
*   **HVAC Control:** Setpoint logic, user-configurable scheduling, and relay management for heating/cooling units.
*   **User Interface:** Display rendering, touch event handling, and screen state machine management.
*   **Connectivity:** Wi-Fi, BLE, MQTT, and NTP services (hosted on a separate partition/core where applicable).
*   **Data Management:** Non-Volatile Memory (NVM) configuration storage, logging, and data serialization.
*   **System Management:** Watchdog supervision, power management, and fault handling.

### 5.3 Software Partitioning
The software architecture employs a partitioned environment supported by the Memory Protection Unit (MPU) on the STM32H743. This ensures that software components classified at DAL A (specifically the HVAC Control and System Management modules) are isolated from components classified at a lower DAL (such as Connectivity and UI). Partitioning is enforced to prevent interference in terms of timing, memory, and resource sharing between the DAL A and Non-DAL A partitions. Inter-partition communication is strictly controlled via well-defined APIs and protected memory buffers.

## 6. Certification Considerations

### 6.1 Certification Basis
The certification basis for the SHT-1000 software is DO-178C, **Software Considerations in Airborne Systems and Equipment Certification**, issued by the certification authority jh.

### 6.2 DAL Determination
The System Safety Assessment (SSA) has classified the SHT-1000 software functions as **Design Assurance Level (DAL) A** (Catastrophic). Failure of the HVAC control logic to maintain safe environmental conditions could result in hazardous conditions leading to loss of life and/or loss of the aircraft. Consequently, the software lifecycle processes must satisfy all objectives for DAL A as defined in Table A-7 of DO-178C.

### 6.3 Previously Developed Software
No previously developed software is currently planned for reuse in the DAL A core functions. Any use of existing software components will undergo a full DAL A qualification assessment or reverse engineering process to ensure compliance. Status: [Project Specific – To Be Completed].

### 6.4 Tool Qualification
Software tools used in the development and verification process are qualified per DO-178C Section 12 and DO-330. The following tools require qualification:

| Tool | Version | TQL | Rationale |
|------|---------|-----|-----------|
| GCC ARM Compiler (arm-none-eabi-gcc) | [COMPILER_VERSION] | TQL-1 | Code generation tool; output is not verified independently for DAL A. |
| [COVERAGE_TOOL] | [VERSION] | TQL-4 | Used for verification (MC/DC analysis); automates verification activities. |
| [STATIC_ANALYSIS_TOOL] | [VERSION] | TQL-5 | Used for code analysis; detects errors but does not add code. |
| [BUILD_SYSTEM] | [VERSION] | TQL-5 | Used for load generation; output is verified by other means. |

## 7. Software Life Cycle

### 7.1 Lifecycle Model Overview
The software life cycle follows a **V-Model** approach with formal reviews and audits at each phase transition. This model ensures traceability from system requirements down to source code and back up to verification cases. Phases include:
1.  Requirements Definition (System & Software)
2.  Preliminary Design (Architecture)
3.  Detailed Design (Low-Level)
4.  Coding (Implementation)
5.  Integration (Hardware/Software)
6.  Verification (Testing & Analysis)

### 7.2 Transition Criteria
Progression between life cycle phases is strictly controlled.

| Phase | Entry Criteria | Exit Criteria |
|-------|----------------|---------------|
| Planning | Project Authorization available | PSAC, SDP, SQAP, SCMP, SVP approved and baselined. |
| Requirements | System Requirements allocated to Software | Software Requirements baselined; Traceability to Sys Requirements established; SRR held. |
| Design | Software Requirements baselined | High-Level and Low-Level Design baselined; Architecture complies with Partitioning requirements; PDR/CDR held. |
| Coding | Design baselined | Source Code compliant with SCS; Code Reviews completed; Unit Testing readiness verified. |
| Integration | Units compiled and linked successfully | Integrated Software Load verified; Integration Tests completed; SW/HW interface verified. |
| Verification | Software Load available | All Requirements-Based Testing completed; Structural Coverage (100% MC/DC) achieved; All anomalies resolved. |
| Certification | All Verification data complete | SAS, SCI, SECI completed; Final SOI Audit held; TIA submission ready. |

## 8. Software Life Cycle Environment

### 8.1 Development Tools
The development environment utilizes industry-standard tools configured to ensure reproducibility and safety.

| Tool | Version | Purpose | DO-330 TCL |
|------|---------|---------|------------|
| [IDE_TOOL] | [VERSION] | Integrated Development Environment | TCL 4 / 5 |
| [VCS_TOOL] | [VERSION] | Version Control System | TCL 5 |
| [BUILD_SYSTEM] | [VERSION] | Build Automation | TCL 5 |
| [STATIC_ANALYSIS_TOOL] | [VERSION] | Static Code Analysis | TCL 5 |
| [COVERAGE_TOOL] | [VERSION] | Code Coverage Analysis (MC/DC) | TCL 4 |
| [REQ_TOOL] | [VERSION] | Requirements Management | TCL 5 |

### 8.2 Target Hardware
The target hardware environment provides the execution platform for the SHT-1000 software.

| Item | Part Number | Description |
|------|-------------|-------------|
| MCU | STM32H743 | High-performance ARM Cortex-M7 MCU with Double Precision FPU and L1-Cache. |
| Platform | rggy | Custom carrier board/interface hardware. |
| Comm Module | ESP32-S3 | Wi-Fi and Bluetooth connectivity module (isolated interface). |

### 8.3 RTOS and Runtime Environment
The software utilizes **FreeRTOS** as the real-time operating system. For DAL A compliance, the RTOS kernel configuration is restricted to deterministic features. Memory protection is enabled via the STM32H743 MPU. Dynamic memory allocation is prohibited in DAL A partitions.
*   **Programming Language:** C11
*   **Compiler:** GCC ARM (arm-none-eabi-gcc)
*   **Host Environment:** [HOST_ENV]

## 9. Means of Compliance

The following table maps the DO-178C objectives for DAL A to the planning documents and evidence artifacts.

| DO-178C Objective | Plan Reference | Evidence |
|-------------------|----------------|----------|
| Planning | PSAC, SDP, SQAP, SCMP, SVP | Approved Plans |
| Requirements | SDP §3 | Software Requirements Specification (SRS) |
| Design | SDP §4 | Software Design Specification (SDS) |
| Coding | SCS, SDP §5 | Source Code, Code Review Records |
| Integration | SDP §6 | Integration Procedures, IVVR |
| Verification - Requirements Based | SVP §2, §5 | Test Cases, Test Procedures, Test Results |
| Verification - Architecture/Code Coverage | SVP §3 | Coverage Analysis Reports (Statement, Decision, MC/DC) |
| Verification - Configuration Management | SCMP | SCI, Change Records, Problem Reports |
| Verification - Quality Assurance | SQAP | Audit Records, Standards Compliance Records |
| Tool Qualification | PSAC §6.4, Tool Qualification Dossiers | Tool Qualification Data |

## 10. Software Development Process
The Software Development Process is defined in the **Software Development Plan (SDP)** (Document ID: SHT-SDP-001). The SDP details the methods for requirements definition, design, coding, and integration, ensuring adherence to DO-178C standards. It includes standards for:
*   **Requirements Standards:** [REQUIREMENTS_FORMAT]
*   **Design Standards:** Max complexity [MAX_COMPLEXITY], Max SLOC [MAX_SLOC].
*   **Coding Standards:** C11 compliance with [CODING_STANDARD] deviations.

## 11. Verification Process
The Software Verification Process is defined in the **Software Verification Plan (SVP)** (Document ID: SHT-SVP-001). This plan outlines the methods for Reviews, Analyses, and Testing. For DAL A, the verification process requires independence from the development organization. Key verification activities include:
*   **Reviews:** Formal requirements, design, and code reviews.
*   **Analysis:** Control coupling, data coupling, stack usage, and WCET analysis.
*   **Testing:** Requirements-based testing with robustness and boundary value analysis.
*   **Coverage:** Achievement of 100% Statement, Decision, and MC/DC coverage.

## 12. Configuration Management
Software Configuration Management is performed in accordance with the **Software Configuration Management Plan (SCMP)**. This process ensures the integrity and traceability of all software life cycle data. It includes:
*   Baseline management of requirements, design, code, and test data.
*   Change control and traceability.
*   Issue tracking and problem reporting.
*   Archive and retrieval controls.
*   Configuration management records are maintained in the Software Configuration Index (SCI).

## 13. Quality Assurance
The Software Quality Assurance (SQA) process is defined in the **Software Quality Assurance Plan (SQAP)**. SQA is responsible for ensuring compliance with the PSAC and associated plans. SQA activities include:
*   Process auditing during all life cycle phases.
*   Review of standards and procedures.
*   Sign-off of transition criteria between phases.
*   Independence from the development team is maintained for DAL A objectives.

## 14. Supplier Oversight
There are no external software suppliers utilized for the DAL A core software components. All development is performed internally by vgbnh. If external components (e.g., COTS libraries) are utilized, they will be treated as suppliers, and oversight will be conducted per DO-178C §2.5. [Project Specific – To Be Completed].

## 15. Certification Authority Coordination

### 15.1 SOI Audits
Forminal Software Increment (SOI) audits will be coordinated with the Certifying Authority (jh) and the DER.

| Audit | Description | Expected Stage |
|-------|-------------|----------------|
| PSI | Planning/System Requirements | After PSAC approval |
| SOI #1 | Software Requirements & High-Level Design | After SRS baselined, PDR complete |
| SOI #2 | Low-Level Design & Implementation | After SDS baselined, Coding complete |
| SOI #3 | Verification & Integration | After 100% MC/DC achieved, IVVR ready |
| TAI | Terminal Audit | Prior to final certification submission |

### 15.2 Deliverables
The following documents and data are deliverables to the certification authority:

| Deliverable | Document Number | Revision |
|-------------|------------------|----------|
| Plan for Software Aspects of Certification | SHT-PSAC-001 | 1.0 |
| Software Development Plan | SHT-SDP-001 | [VERSION] |
| Software Verification Plan | SHT-SVP-001 | [VERSION] |
| Software Quality Assurance Plan | SHT-SQAP-001 | [VERSION] |
| Software Configuration Management Plan | SHT-SCMP-001 | [VERSION] |
| Software Requirements Specification | SHT-SRS-001 | 1.2 |
| Software Design Specification | SHT-SDS-001 | 1.2 |
| Software Code Standards | SHT-SCS-001 | 2.0 |
| Source Code | SHT-SRC-001 | [VERSION] |
| Verification Cases and Procedures | SHT-VRX-001 | [VERSION] |
| Verification Results | SHT-VRS-001 | [VERSION] |
| Structural Coverage Analysis | SHT-COV-001 | [VERSION] |
| Software Configuration Index | SHT-SCI-001 | [VERSION] |
| Software Accomplishment Summary | SHT-SAS-001 | [VERSION] |

## 16. Alternative Methods of Compliance
No deviations from standard DO-178C guidance are anticipated. All alternative methods will be documented and submitted for DER approval prior to implementation.

## 17. Document Revision History

| Revision | Date | Author | Changes |
|----------|------|--------|---------|
| 1.0 | March 5, 2024 | vgbnh | Initial Release |