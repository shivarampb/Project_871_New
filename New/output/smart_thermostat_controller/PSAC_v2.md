---
document: PSAC
version: 2
approved_at: "2026-04-28T15:23:27.340180"
session: "2211e872-3b04-4cb5-981b-3b9ff8e5d5f5"
---

# Plan for Software Aspects of Certification (PSAC)

**Document ID:** SHT-PSAC-001
**Version:** 1.0
**Date:** May 23, 2024
**Project:** Smart Thermostat Controller
**Aircraft:** Seka
**Software DAL:** A (Catastrophic)

---

## 1. Purpose

This Plan for Software Aspects of Certification (PSAC) defines the means by which Data Patterns (India) Limited intends to satisfy the software certification requirements for the Smart Thermostat Controller project. This document is submitted to the Certification Authority, CEMILAC, to establish agreement on the proposed software life cycle, standards, and methods of compliance with DO-178C, *Software Considerations in Airborne Systems and Equipment Certification*.

## 2. Scope

The scope of this PSAC covers the software development and verification activities for the Smart Thermostat Controller (SHT-1000) embedded firmware. This includes:
*   Application Layer software (HVAC control logic, Scheduling, UI).
*   Middleware Layer (RTOS tasks, MQTT client, BLE stack, Display drivers).
*   Hardware Abstraction Layer (HAL) and Board Support Package (BSP).
*   The software executes on the `soeijfls` hardware platform, utilizing the `seuowjf` processor and `seoijrls` RTOS.

This software is intended for installation on the **Seka** aircraft. As the Design Assurance Level (DAL) is assigned as **A (Catastrophic)**, this plan addresses the most rigorous rigor and objectives defined in DO-178C.

## 3. Reference Documents

| Document Title | Document Number | Revision |
|----------------|-----------------|----------|
| DO-178C, Software Considerations in Airborne Systems and Equipment Certification | DO-178C | Current |
| DO-330, Software Tool Qualification Considerations | DO-330 | Current |
| CAST-10, What is a "Simple" Electronic Component? | CAST-10 | Current |
| CAST-22, Clarification of DO-178C "Software Tool Qualification" | CAST-22 | Current |
| System Requirements Specification – Smart Home Thermostat Controller | SHT-SyRS-001 | 1.2 |
| Software Requirements Document – Smart Home Thermostat Controller | SHT-SRD-001 | 1.2 |
| Software Design Document – Smart Home Thermostat Controller | SHT-SDD-001 | 1.2 |
| Software Development Plan (SDP) | SHT-SDP-001 | 1.0 |
| Software Verification Plan (SVP) | SHT-SVP-001 | 1.0 |
| Software Configuration Management Plan (SCMP) | SHT-SCMP-001 | 1.0 |
| Software Quality Assurance Plan (SQAP) | SHT-SQAP-001 | 1.0 |

## 4. Acronyms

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

## 5. Software Overview

### 5.1 System Description

The Smart Thermostat Controller (SHT-1000) is an embedded airborne system designed to monitor and control environmental parameters (temperature and humidity) within the Seka aircraft cabin. The system interfaces with aircraft HVAC systems via relays, provides a local touchscreen interface for crew interaction, and communicates with avionics buses via wireless connectivity modules.

The software ensures precise climate control, handles sensor data acquisition with filtering, manages system states, and performs continuous health monitoring. Given DAL A classification, the software is designed to prevent catastrophic failure conditions resulting from system malfunctions.

### 5.2 Software Function

The firmware is organized into six major functional modules as defined in the SHT-SRD-001:
1.  **Sensor Management Module:** Acquires temperature/humidity data via I2C, applies moving average filters, and detects sensor faults.
2.  **HVAC Control Module:** Implements setpoint logic, user-configurable schedules, and manages relay outputs for heating/cooling units.
3.  **UI Module:** Manages display rendering, touch event handling, and screen state machines.
4.  **Connectivity Module:** Manages Wi-Fi, BLE, MQTT, NTP, and OTA updates (Note: OTA functionality will be strictly controlled per airworthiness requirements).
5.  **Data Management Module:** Handles Non-Volatile Memory (NVM) configuration, logging, and data serialization.
6.  **System Management Module:** Provides watchdog services, power management, and fault handling.

### 5.3 Software Partitioning

To comply with DAL A requirements and facilitate verification (DO-178C §2.4), the software architecture employs a partitioned approach.
*   **Partitioning Strategy:** The application is divided into time and space-partitioned components where possible to isolate critical functionality (HVAC Control, System Management) from less critical functionality (UI, Connectivity) to prevent cascading failures.
*   **RTOS Structure:** The `seoijrls` RTOS manages tasks with prioritized scheduling. Inter-task communication uses RTOS queues and semaphores; shared memory access is strictly prohibited to avoid data coupling.

## 6. Certification Considerations

### 6.1 Certification Basis

The software certification basis is **DO-178C**.
*   **Safety Objectives:** The software satisfies the safety objectives assigned to DAL A as per DO-178C Table A-1 through Table A-10.
*   **Independence:** Independence between requirements engineering, implementation, and verification activities is enforced for DAL A (DO-178C §2.3.2).

### 6.2 DAL Determination

The Design Assurance Level is **DAL A (Catastrophic)**.
*   **Rationale:** Failure of the Thermostat Controller to regulate cabin temperature or failure of the watchdog/fault management system could lead to loss of critical avionics cooling or uncontrolled environmental conditions, potentially resulting in catastrophic failure of the aircraft and loss of life. This determination is derived from the System Safety Assessment (SSA) process for the Seka aircraft.

### 6.3 Previously Developed Software

[Project Specific – To Be Completed] *Note: If any COTS or previously developed software (e.g., the BLE stack or specific RTOS drivers) is used, the qualification strategy for such software will be detailed here in accordance with DO-178C §12.2.*

### 6.4 Tool Qualification

The following tools are anticipated for use and require qualification under DO-330 if their output is not verified (DO-178C §12.2.1).

| Tool | Version | TQL | Rationale |
|------|---------|-----|-----------|
| Compiler / Linker | `sdijs` | TBD (Likely TQL-1) | Generates executable object code. |
| RTOS | `seoijrls` | TBD | Provides partitioning/scheduling services. |
| Debugger / IDE | [Project Specific] | TQL-5 | Development support (output verified). |
| Code Coverage Analyzer | [Project Specific] | TBD (Likely TQL-1 or TQL-4) | verifies structural coverage (MC/DC). |
| Configuration Management | [Project Specific] | TQL-5 | Process enforcement (output verified). |

## 7. Software Life Cycle

### 7.1 Lifecycle Model Overview

Data Patterns utilizes a modified **V-Model** software life cycle, compliant with DO-178C §4.1. This model ensures that verification activities are linked directly to each development phase.
*   **Left Side of V:** Planning, Requirements, Design, Coding (Implementation in `sjieo`).
*   **Right Side of V:** Reviews, Analysis, Testing (Integration, Hardware/Software Integration).
*   **Traceability:** Bi-directional traceability is maintained from System Requirements down to Source Code and up to Test Cases/Procedures.

### 7.2 Transition Criteria

| Phase | Entry Criteria | Exit Criteria |
|-------|----------------|---------------|
| **Planning** | Project authorization identified | PSAC, SDP, SQAP, SCMP, SVP approved by QA. |
| **Requirements** | SyRS available, Planning complete | SRS complete; traceability to SyRS established; Requirements Review held. |
| **Design** | SRS approved, Design standards selected | SDS (High and Low Level) complete; Allocations defined; Design Review held. |
| **Implementation** | SDS approved, Coding standards defined | Source Code review complete; Compliance with SCS; Units compiled successfully. |
| **Integration / Verification** | Code available, Test environment ready | Integration tests complete; Structural coverage (MC/DC) achieved; All reviews complete. |

## 8. Software Life Cycle Environment

### 8.1 Development Tools

| Tool | Version | Purpose | DO-330 TCL (Target) |
|------|---------|---------|---------------------|
| Compiler | `sdijs` | Compile/Link `sjieo` code | Category 1 (Code Generation) |
| RTOS | `seoijrls` | Runtime environment | Category 1 |
| Source Code Editor | [Project Specific] | Coding | Category 3 |
| Debugger | [Project Specific] | Debugging | Category 3 |
| Requirements Tool | [Project Specific] | Traceability | Category 5 |
| Configuration Mgmt | [Project Specific] | Version Control | Category 5 |

### 8.2 Target Hardware

| Item | Part Number | Description |
|------|-------------|-------------|
| Processor | `seuowjf` | Main processing unit. |
| Hardware Platform | `soeijfls` | Custom Avionics Hardware Target. |

### 8.3 RTOS and Runtime Environment

The software operates on the **`seoijrls`** Real-Time Operating System. The environment configuration is documented in the **Software Environment Configuration Index (SECI)**. The runtime environment provides task scheduling, interrupt handling, and inter-process communication mechanisms used by the application.

## 9. Means of Compliance

This section maps the DO-178C objectives to the specific plans and evidence generated by Data Patterns.

| DO-178C Objective | Plan Reference | Evidence |
|-------------------|-----------------|----------|
| **Planning (Table A-1)** | PSAC, SDP, SQAP, SCMP, SVP | SAS, Standards, Status Reports |
| **Requirements (Table A-2)** | SVP, SDP | SRS, Traceability Matrices |
| **Design (Table A-3)** | SDP, SCS | SDS, Design Descriptions |
| **Coding (Table A-3)** | SCS, SDP | Source Code listings |
| **Integration (Table A-4)** | SVP | Integration Procedures/Results |
| **Verification of Low-Level Req (Table A-5)** | SVP, SDS | Test Cases/Procedures, Results |
| **Verification of High-Level Req (Table A-5)** | SVP, SRS | Test Cases/Procedures, Results |
| **Structural Coverage (MC/DC) (Table A-7)** | SVP | Coverage Analysis Reports |
| **Process Compliance (Table A-9)** | SQAP, SCMP | QA Records, Audit Reports |
| **Configuration Management (Table A-8)** | SCMP | SCI, Version descriptions, Change records |

## 10. Software Development Process

The Software Development Process is defined in detail in the **Software Development Plan (SHT-SDP-001)**.
*   **Standards:** The development adheres to the **Software Code Standards (SCS)**, specifically tailored for the `sjieo` programming language.
*   **Methodology:** Structured design with formal reviews (Peer Reviews, Technical Reviews) at each milestone.

## 11. Verification Process

The Verification Process is defined in the **Software Verification Plan (SHT-SVP-001)**.
*   **Methods:** Reviews, Analyses, and Tests are employed.
*   **Independence:** Verification of requirements and code (including MC/DC coverage analysis) is performed by personnel independent of the development group (DO-178C §6.4.2).
*   **Coverage:** As DAL A, **Modified Condition/Decision Coverage (MC/DC)** is achieved for all software components.

## 12. Configuration Management

Configuration Management activities are defined in the **Software Configuration Management Plan (SHT-SCMP-001)**.
*   **Identification:** Baselines for Requirements, Design, Code, and Tools.
*   **Change Control:** Formal CR (Change Request) process involving QA and DER approval.
*   **Status Accounting:** Traceability matrices (SRS <-> SDS <-> Code <-> Tests).
*   **Archiving:** Secure storage of all life cycle data.
*   **Release:** Software is released via the Software Configuration Index (SCI).

## 13. Quality Assurance

The Quality Assurance process is defined in the **Software Quality Assurance Plan (SHT-SQAP-001)**.
*   **SQA Independence:** SQA reports directly to organizational management independent of the project team.
*   **Reviews:** SQA conducts process audits and SOI #1 readiness reviews.
*   **Sign-off:** No transition to the next life cycle phase occurs without SQA approval.

## 14. Supplier Oversight

All software development is performed internally by Data Patterns (India) Limited. No external software suppliers are utilized for Level A software components. If external suppliers are engaged for hardware or non-critical components, oversight will be conducted per DO-178C §12.1.2.

## 15. Certification Authority Coordination

### 15.1 SOI Audits

The following Stages of Involvement (SOI) audits are coordinated with CEMILAC.

| Audit | Description | Expected Stage |
|-------|-------------|----------------|
| **SOI #1** | Plan Review / Compliance Statement | Review of PSAC, SDP, SQAP, SCMP, SVP. |
| **SOI #2** | Development / Verification | Review of Requirements, Design, and Verification results prior to integration. |
| **SOI #3** | Integration / Testing / Accomplishment | Review of Integration results, Coverage Analysis, and final build. |
| **SOI #4** | Final Certification / Closing | Review of SAS, Certification Liaison, and Artifact delivery. |

### 15.2 Deliverables

| Deliverable | Document Number | Revision |
|-------------|-----------------|----------|
| Plan for Software Aspects of Certification | SHT-PSAC-001 | 1.0 |
| Software Development Plan | SHT-SDP-001 | 1.0 |
| Software Verification Plan | SHT-SVP-001 | 1.0 |
| Software Configuration Management Plan | SHT-SCMP-001 | 1.0 |
| Software Quality Assurance Plan | SHT-SQAP-001 | 1.0 |
| Software Requirements Specification | SHT-SRS-001 | TBD |
| Software Design Specification | SHT-SDS-001 | TBD |
| Source Code | SHT-CODE-001 | TBD |
| Software Accomplishment Summary | SHT-SAS-001 | TBD |
| Software Configuration Index | SHT-SCI-001 | TBD |
| Software Verification Cases & Results | SHT-SVCR-001 | TBD |

## 16. Alternative Methods of Compliance

No alternative methods of compliance to DO-178C are proposed at this time. All objectives will be met through the standard process defined herein.

## 17. Document Revision History

| Revision | Date | Author | Changes |
|----------|------|--------|---------|
| 1.0 | May 23, 2024 | Systems Engineering | Initial Release for Seka Project |