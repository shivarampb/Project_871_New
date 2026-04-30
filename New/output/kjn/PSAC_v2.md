---
document: PSAC
version: 2
approved_at: "2026-04-29T14:36:35.358078"
session: "fcabfb5a-5440-43af-b1b0-6dd6a54f9eed"
---

# Plan for Software Aspects of Certification (PSAC)

**Document Number:** SW-PSAC-001
**Version:** 1.0
**Date:** October 26, 2023
**Project:** kjn

---

## 1. Purpose

This Plan for Software Aspects of Certification (PSAC) documents the planned software life cycle processes and activities for the **kjn** software. It establishes the framework for achieving DO-178C compliance at **DAL A** and satisfying the certification requirements of the **uyhj** aircraft. This plan is submitted to the certification authority, **CEMILAC**, to obtain agreement on the proposed means of compliance for the software aspects of the system certification.

## 2. Scope

This PSAC covers the software lifecycle for the **kjn** system, including the application software, operating system integration, and associated support tools. The software performs safety-critical environmental control functions, including sensor acquisition, HVAC control logic, user interface management, and wireless connectivity. This plan encompasses all software activities from requirements definition through certification, as defined by DO-178C §2.1.

## 3. Reference Documents

| Document Title | Document Number | Revision |
|----------------|-----------------|----------|
| DO-178C, Software Considerations in Airborne Systems and Equipment Certification | DO-178C | Current |
| DO-330, Software Tool Qualification Considerations | DO-330 | Current |
| Plan for Software Aspects of Certification | SW-PSAC-001 | 1.0 |
| Software Development Plan | SW-SDP-001 | 1.0 |
| Software Verification Plan | SW-SVP-001 | 1.0 |
| Software Quality Assurance Plan | SW-SQAP-001 | 1.0 |
| Software Configuration Management Plan | SW-SCMP-001 | 1.0 |
| Software Requirements Specification | SW-SRS-001 | 1.0 |
| Software Design Specification | SW-SDS-001 | 1.0 |
| System Requirements Specification | kjn-SyRS-001 | 1.2 |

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

The **kjn** software is an embedded environmental controller designed for the **uyhj** aircraft. It functions as a critical thermostat system responsible for monitoring ambient conditions and controlling HVAC equipment. The system interfaces with aircraft sensors (temperature/humidity) and actuators (relays) via defined I/O channels. Additionally, it provides a local touchscreen interface for operator interaction and supports wireless connectivity for external system communication.

### 5.2 Software Function

The **kjn** software architecture is modular, comprising the following primary functions derived from the high-level requirements:

*   **Sensor Management Module:** Acquires temperature and humidity data via I2C, applies filtering algorithms (moving average), and performs fault detection on sensor inputs.
*   **HVAC Control Module:** Implements setpoint logic, operational scheduling, and manages relay outputs for heating and cooling systems. This module contains the core safety-critical control algorithms.
*   **UI Module:** Manages the display rendering, handles touch events, and controls the screen state machine to provide status and control inputs to the flight crew.
*   **Connectivity Module:** Handles wireless communication (Wi-Fi/BLE), MQTT messaging for data transmission, NTP synchronization, and Over-The-Air (OTA) update capabilities.
*   **Data Management Module:** Handles Non-Volatile Memory (NVM) configuration storage, system logging, and data serialization.
*   **System Management Module:** Provides watchdog services, power management initialization, and high-level fault handling and recovery.

### 5.3 Software Partitioning

To achieve DAL A compliance and facilitate verification, the software employs a partitioned architecture (DO-178C §2.4.1). The application is logically separated into the modules described above. The **HVAC Control Module** and **Sensor Management Module** are allocated DAL A due to their direct impact on safety. The **Connectivity Module** is allocated a lower DAL (where permitted via partitioning analysis) to prevent non-safety-critical data traffic from affecting the control loops. Inter-partition communication is strictly controlled through defined data and control coupling mechanisms.

## 6. Certification Considerations

### 6.1 Certification Basis

The certification basis is defined by the airworthiness standards applicable to the **uyhj** aircraft. Software development and verification will comply with DO-178C, **Design Assurance Level A (Catastrophic)**. All objectives for DAL A in Table A-1 (Software Planning), Table A-2 (Software Requirements), Table A-3 (Software Design), Table A-4 (Software Code and Integration), Table A-5 (Verification), Table A-6 (Configuration Management), Table A-7 (Quality Assurance), Table A-8 (Tool Qualification), and Table A-9 (Accomplishment Summary) of DO-178C will be satisfied.

### 6.2 DAL Determination

The software is assigned **DAL A** because a failure of the **kjn** environmental control system could result in a **Catastrophic** failure condition for the aircraft. Uncontrolled temperature variations or smoke indication failures in critical avionics bays could lead to loss of essential systems. This classification drives the requirements for rigorous structural coverage analysis (MC/DC) and strict configuration management.

### 6.3 Previously Developed Software

No previously developed software is utilized in the **kjn** project without re-evaluation. Any existing code components will be treated as new development or verified to the current DAL A standards per DO-178C §4.4. The use of COTS software (RTOS) is addressed in Section 6.4.

### 6.4 Tool Qualification

The following tools are subject to qualification per DO-330:

| Tool | Version | TQL | Rationale |
|------|---------|-----|-----------|
| Compiler | dfgvbhn | TQL-1 | Generates object code. Output is not verified independently. |
| Linker/Locator | dfgvbhn | TQL-1 | Generates executable code. Output is not verified independently. |
| RTOS | fgh | TQL-1 | Provides partitioning/scheduling services. |
| Dynamic Analysis Tool | [To Be Defined] | TQL-5 | Used for verification (coverage analysis). Output is verified independently. |

## 7. Software Life Cycle

### 7.1 Lifecycle Model Overview

The **kjn** software life cycle follows a modified **V-Model** compliant with DO-178C §2.1. This model ensures traceability and verification at each stage. The process includes distinct phases: Planning, Requirements Definition, High-Level Design, Low-Level Design, Coding, Integration, and Verification. Formal reviews (Requirements Review, Critical Design Review, Test Readiness Review) serve as phase transitions.

### 7.2 Transition Criteria

| Phase | Entry Criteria | Exit Criteria |
|-------|----------------|---------------|
| Planning | Project Charter approved | Plans (PSAC, SDP, SQAP, SCMP, SVP) approved by DER |
| Requirements | SyRS approved, Plans approved | SRS baselined, Requirements Review held, Traceability to SyRS established |
| Design | SRS baselined | SDS (HLD and LLD) baselined, CDR held, Traceability to Requirements established |
| Coding | SDS baselined | Source Code reviewed, baselined, and compliant with SCS, Traceability to Design established |
| Integration | Code baselined | Integrated Software loaded to Target, Integration Test Procedures executed |
| Verification | All artifacts baselined | Test Cases executed, Structural Coverage (MC/DC) achieved, Verification Reports complete |
| Certification | All Reviews complete | SAS and SCI complete, Final Certification Package submitted |

## 8. Software Life Cycle Environment

### 8.1 Development Tools

| Tool | Version | Purpose | DO-330 TCL |
|------|---------|---------|------------|
| IDE | [Project Specific – To Be Completed] | Editing, Debugging | TCL 4 / 5 |
| Compiler | dfgvbhn | Code Generation | TCL 1 |
| RTOS | fgh | Kernel/Partitioning | TCL 1 |
| Requirements Tool | [Project Specific – To Be Completed] | Traceability Management | TCL 4 |
| Configuration Mgmt | [Project Specific – To Be Completed] | Version Control | TCL 4 |

### 8.2 Target Hardware

| Item | Part Number | Description |
|------|-------------|-------------|
| Processor | fghbn | Main Avionics Processor |
| Hardware | vbn | Specific Line Replaceable Unit (LRU) Chassis |
| Display Controller | [Project Specific – To Be Completed] | Touchscreen Interface Driver |

### 8.3 RTOS and Runtime Environment

The software operates on the **fgh** Real-Time Operating System. The runtime environment utilizes a **Cyclic Executive** framework for the safety-critical partitions (DAL A) to ensure determinism, while standard RTOS tasks may be used for lower-DAL partitions within the constraints of the partitioning scheme. The programming language is **rtfgh**.

## 9. Means of Compliance

| DO-178C Objective | Plan Reference | Evidence |
|-------------------|----------------|----------|
| Planning | SDP, SQAP, SCMP, SVP, PSAC | Approved Plans |
| Requirements | SRS | SRS, Review Records |
| Design | SDS | SDS, Review Records |
| Code | SCS | Source Code, Review Records |
| Integration | SVP | Integration Procedures, IVVR |
| Verification (Low-Level) | SVP | Test Cases, Test Results |
| Verification (High-Level) | SVP | Test Cases, Test Results |
| Structural Coverage (MC/DC) | SVP | Coverage Analysis Reports |
| Data/Control Coupling | SVP | Analysis Reports |
| Configuration Management | SCMP | SCI, CM Status Reports |
| Quality Assurance | SQAP | Audit Reports, SOC Records |
| Tool Qualification | Tool Qualification Dossier | TQL-1/5 Dossiers |
| Certification Liaison | PSAC | Meeting Minutes, Compliance Statements |

## 10. Software Development Process

The software development process is detailed in the **Software Development Plan (SW-SDP-001)**. It defines the standards for coding (SCS), design description, and traceability. The process emphasizes strict adherence to the DAL A requirements, including formal methods for requirements analysis and design to ensure safety and correctness.

## 11. Verification Process

The verification process is defined in the **Software Verification Plan (SW-SVP-001)**. For DAL A, verification includes:
*   **Reviews:** Inspections of all requirements, design, and code.
*   **Analysis:** Traceability analysis, data and control coupling analysis, and resource usage analysis.
*   **Testing:** Unit testing, integration testing, hardware/software integration testing, and acceptance testing.
*   **Coverage:** Achievement of **Modified Condition/Decision Coverage (MC/DC)** for all source code, verifying that every condition within a decision has been shown to independently affect the decision's outcome (DO-178C §6.4.4.2).

## 12. Configuration Management

Configuration management activities are governed by the **Software Configuration Management Plan (SW-SCMP-001)**. This includes:
*   Identification and baselining of all life cycle data.
*   Change control and traceability.
*   Status accounting and archive retrieval.
*   The **Software Configuration Index (SCI)** will list all configuration items.

## 13. Quality Assurance

The **Software Quality Assurance Plan (SW-SQAP-001)** defines the independence of the SQA organization. SQA is responsible for monitoring compliance with the PSAC, SDP, SVP, SCMP, and applicable standards. SQA conducts audits and reviews at planned points (SOI #1, SOI #2, SOI #3, SOI #4) and has the authority to halt non-compliant activities.

## 14. Supplier Oversight

Data Patterns (India) Limited is the primary developer. For any supplier-provided items (e.g., the **fgh** RTOS or third-party libraries), oversight will be conducted in accordance with DO-178C §2.5. This includes reviewing the supplier's accreditation, process, and performing acceptance testing of the supplied software.

## 15. Certification Authority Coordination

### 15.1 SOI Audits

The following Software Orientation and Integration (SOI) audits will be coordinated with CEMILAC/DER:

| Audit | Description | Expected Stage |
|-------|-------------|----------------|
| SOI #1 | Planning Review | End of Planning Phase |
| SOI #2 | Requirements/Design Review | End of Requirements/High-Level Design |
| SOI #3 | Code/Integration Review | End of Coding/Unit Testing |
| SOI #4 | Final Audit | Prior to Certification Submission |

### 15.2 Deliverables

| Deliverable | Document Number | Revision |
|-------------|-----------------|----------|
| PSAC | SW-PSAC-001 | 1.0 |
| SRS | SW-SRS-001 | 1.0 |
| SDS | SW-SDS-001 | 1.0 |
| Source Code | N/A | 1.0 |
| Test Cases/Procedures | SW-TC-xxx | 1.0 |
| Verification Results | SW-VR-xxx | 1.0 |
| Tool Qualification Data | SW-TQ-xxx | 1.0 |
| SAS | SW-SAS-001 | 1.0 |
| SCI | SW-SCI-001 | 1.0 |

## 16. Alternative Methods of Compliance

No deviations from standard DO-178C guidance are anticipated for the **kjn** project. All alternative methods will be documented and submitted for DER approval prior to implementation.

## 17. Document Revision History

| Revision | Date | Author | Changes |
|----------|------|--------|---------|
| 1.0 | October 26, 2023 | Systems Engineering | Initial Release for Project kjn |