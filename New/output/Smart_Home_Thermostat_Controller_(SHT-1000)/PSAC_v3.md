---
document: PSAC
version: 3
approved_at: "2026-04-28T01:24:42.166299"
session: "53302f4f-4a50-4588-9100-79ba72093175"
---

# Plan for Software Aspects of Certification (PSAC)

**Document ID:** SHT-PSAC-001
**Project:** Smart Home Thermostat Controller (SHT-1000)
**Aircraft:** jl
**Design Assurance Level:** DAL A (Catastrophic)
**Certifying Authority:** hu
**Developing Organisation:** h

---

## 1. Purpose
This Plan for Software Aspects of Certification (PSAC) documents the planned software life cycle processes and activities for the Smart Home Thermostat Controller (SHT-1000) software. It establishes the framework for achieving compliance with DO-178C, **Design Assurance Level (DAL) A**, and satisfying the certification requirements of the certification authority, **hu**. This document defines the software scope, life cycle, environment, and means of compliance to be used for the development and verification of the SHT-1000 embedded firmware.

## 2. Scope
The scope of this PSAC covers the complete software life cycle for the SHT-1000 firmware, including:
*   Application layer firmware running on the **STM32H743** microcontroller.
*   Connectivity and communication firmware running on the **ESP32-S3** co-processor.
*   The **FreeRTOS** operating system integration and configuration.
*   All software tools used for development, verification, and configuration management.

The software controls critical HVAC functions via relay outputs and manages sensor data. A failure of this software could result in a catastrophic condition on the **jl** aircraft (e.g., loss of cabin climate control leading to hazardous environmental conditions or fire risk), hence the classification as DAL A.

## 3. Reference Documents

| Document Title | Document Number | Revision |
|----------------|-----------------|----------|
| System Requirements Specification | SHT-SyRS-001 | 1.2 |
| Software Requirements Document | SHT-SRD-001 | 1.2 |
| Software Design Document | SHT-SDD-001 | 1.2 |
| DO-178C, Software Considerations in Airborne Systems and Equipment Certification | DO-178C | Current |
| DO-330, Software Tool Qualification Considerations | DO-330 | Current |
| Software Development Plan (SDP) | SHT-SDP-001 | [Project Specific - TBD] |
| Software Verification Plan (SVP) | SHT-SVP-001 | [Project Specific - TBD] |
| Software Configuration Management Plan (SCMP) | SHT-SCMP-001 | [Project Specific - TBD] |
| Software Quality Assurance Plan (SQAP) | SHT-SQAP-001 | [Project Specific - TBD] |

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
The SHT-1000 is an embedded, wall-mounted thermostat controller designed for the **jl** aircraft environment. It replaces conventional thermostats by providing intelligent climate control through sensor-driven automation, user-configurable schedules, and remote access capabilities. The system operates continuously, responding to environmental changes and user commands in real time. The system consists of two main processing units: the **STM32H743** for core control and the **ESP32-S3** for wireless connectivity.

### 5.2 Software Function
The software performs the following critical functions:
*   **Sensor Management:** Acquisition of ambient temperature and humidity via I2C (SHT31 sensor), applying moving average filtering, and fault detection.
*   **HVAC Control:** Execution of setpoint logic, scheduling, and management of 24VAC relay outputs for heating and cooling.
*   **User Interface:** Rendering to a local touchscreen, handling touch events, and managing screen state machines.
*   **Connectivity (ESP32-S3):** Managing Wi-Fi, BLE, MQTT communication, NTP time synchronization, and Over-The-Air (OTA) updates.
*   **Data Management:** Non-Volatile Memory (NVM) configuration storage, event logging, and data serialization.
*   **System Management:** Watchdog supervision, power management, and fault handling.

### 5.3 Software Partitioning
To achieve DAL A compliance and prevent interference between functions of differing criticality, the software architecture employs partitioning.
*   **Hardware Partitioning:** Sequestration of control logic (STM32H743) from wireless connectivity (ESP32-S3) to limit the impact of connectivity failures on safety-critical control loops.
*   **Software Partitioning:** Within the STM32H743, the application is organized into distinct modules (Sensor, HVAC, UI, Data, System). Inter-task communication uses RTOS queues or semaphores to enforce data integrity and prevent race conditions.
*   The architecture follows a layered approach: Application Layer, Middleware Layer (RTOS, stacks), Hardware Abstraction Layer (HAL), and Board Support Package (BSP).

## 6. Certification Considerations

### 6.1 Certification Basis
The certification basis for the SHT-1000 software is **DO-178C**, **Design Assurance Level A (Catastrophic)**.
*   This requires that error conditions in the software that could lead to a Catastrophic failure condition are eliminated.
*   All objectives for DAL A in Table A-1 of DO-178C shall be satisfied.

### 6.2 DAL Determination
The SHT-1000 has been assigned **DAL A**.
*   **Rationale:** The software controls HVAC equipment which, if malfunctioning (e.g., uncontrolled heating or failure to activate cooling in an overheat scenario), could lead to loss of life or catastrophic loss of the aircraft **jl**.
*   This determination drives the requirements for Structural Coverage (Modified Condition/Decision Coverage - MC/DC) and strict configuration management.

### 6.3 Previously Developed Software
*   **RTOS:** FreeRTOS is utilized as the COTS kernel. It will be treated as Previously Developed Software. Qualification data or full verification of the kernel aspects used (scheduling, queues, semaphores) will be performed to the applicable DAL A objectives.
*   **HAL Drivers:** STM32 HAL/LL drivers provided by STMicroelectronics are considered Previously Developed Software and will be qualified or verified according to project standards.

### 6.4 Tool Qualification
Tools used to generate or verify output where the output is not verified independently will be qualified according to DO-330.

| Tool | Version | TQL (Target Qualification Level) | Rationale |
|------|---------|----------------------------------|-----------|
| GCC ARM (arm-none-eabi-gcc) | [To Be Extracted from Build Env] | TQL 5 | Code generation tool; output is verified by MC/DC analysis, but qualification simplifies process. |
| Linker/Loader | [To Be Extracted from Build Env] | TQL 5 | Code generation; output verified. |
| Static Analysis Tool | [To Be Determined] | TQL 1 | Verification tool; output eliminates verification activities. |
| Coverage Analysis Tool | [To Be Determined] | TQL 1 | Verification tool; used to verify MC/DC coverage. |

## 7. Software Life Cycle

### 7.1 Lifecycle Model Overview
The software life cycle follows a **V-Model** (incremental) with formal reviews at each phase transition. This model ensures that verification activities are linked directly to each level of development.
Phases include:
1.  Planning (PSAC, SDP, SQAP, SCMP, SVP)
2.  Requirements Definition (SyRS, SRD)
3.  Preliminary Design (High-level architecture)
4.  Detailed Design (SDD)
5.  Coding (Source Code)
6.  Integration (Integration procedures)
7.  Verification (Test cases, results, coverage analysis)

### 7.2 Transition Criteria
Formal reviews and audits determine readiness to proceed to the next phase.

| Phase | Entry Criteria | Exit Criteria |
|-------|----------------|---------------|
| Requirements | Baseline PSAC approved; System Requirements available | SRD reviewed and baselined; Traceability to SyRS established. |
| Design | SRD baselined | SDD reviewed and baselined; Traceability to SRD established. |
| Coding | SDD baselined; Coding standards defined | Source Code reviewed; Standards compliance verified. |
| Integration | Source Code baselined; Unit tests passed | Integration tests executed; Results reviewed. |
| Verification | All test artifacts available | Structural Coverage (MC/DC) achieved; All anomalies closed. |

## 8. Software Life Cycle Environment

### 8.1 Development Tools

| Tool | Version | Purpose | DO-330 TCL |
|------|---------|---------|------------|
| GCC ARM (arm-none-eabi-gcc) | [Project Specific - TBD] | Compilation/Linking | TCL 5 |
| IDE (Eclipse / VS Code) | [Project Specific - TBD] | Editing/Debugging | TCL 4/5 |
| Git | [Project Specific - TBD] | Configuration Management | N/A (Process tool) |
| JIRA / Bug Tracker | [Project Specific - TBD] | Problem Reporting | N/A (Process tool) |

### 8.2 Target Hardware

| Item | Part Number | Description |
|------|-------------|-------------|
| Main MCU | STM32H743 | ARM Cortex-M7 core microcontroller for main logic. |
| Comm Module | ESP32-S3 | Wi-Fi and Bluetooth co-processor. |
| Sensor | SHT31 | Temperature and Humidity sensor. |
| Hardware Platform | hj | Custom carrier board/interface. |

### 8.3 RTOS and Runtime Environment
*   **Operating System:** FreeRTOS.
*   **Programming Language:** C11.
*   **Runtime Environment:** Bare-metal / RTOS environment on embedded target (No standard OS libraries).

## 9. Means of Compliance

| DO-178C Objective | Plan Reference | Evidence |
|-------------------|----------------|----------|
| Software Planning | SHT-PSAC-001, SHT-SDP-001 | Planning Documents |
| Software Requirements | SHT-SRD-001 | Requirements Specification |
| Software Architecture/Design | SHT-SDD-001 | Design Specification |
| Source Code Compliance | SHT-SDP-001, SHT-SCS | Code Review Records |
| Traceability | SHT-SDP-001, SHT-SVP-001 | Traceability Matrix |
| Testing (Requirements Coverage) | SHT-SVP-001 | Test Procedures & Results |
| Structural Coverage (MC/DC) | SHT-SVP-001 | Coverage Analysis Reports |
| Configuration Management | SHT-SCMP-001 | SCI, CM Audits |
| Quality Assurance | SHT-SQAP-001 | QA Records, Reviews |
| Tool Qualification | DO-330 TQP | Tool Qualification Dossiers |

## 10. Software Development Process
The software development process is detailed in the **Software Development Plan (SDP)** [SHT-SDP-001]. It covers:
*   Requirements analysis and allocation.
*   Detailed design standards (Data coupling, Control coupling).
*   Coding standards (MISRA C adherence).
*   Integration strategies.

## 11. Verification Process
The verification process is detailed in the **Software Verification Plan (SVP)** [SHT-SVP-001]. It includes:
*   Reviews, Analysis, and Testing methods.
*   Independence requirements (Verification independence from Development for DAL A).
*   Test case derivation from High-Level and Low-Level requirements.
*   Requirements-based testing and Structural coverage analysis (MC/DC).

## 12. Configuration Management
Configuration management activities are defined in the **Software Configuration Management Plan (SCMP)** [SHT-SCMP-001]. It ensures:
*   Baseline control of all life cycle data.
*   Traceability between Requirements, Design, Code, and Tests.
*   Change control and problem reporting.
*   Archive and retrieval.

## 13. Quality Assurance
Software Quality Assurance (SQA) activities are defined in the **Software Quality Assurance Plan (SQAP)** [SHT-SQAP-001].
*   SQA is responsible for ensuring compliance with the PSAC and associated plans.
*   SQA conducts process audits and SOI #1, #2, #3 audits in coordination with the certification authority.

## 14. Supplier Oversight
If software components (e.g., drivers for the ESP32-S3) are supplied by external vendors, the **Supplier Oversight** plan defined in the SDP and PSAC will be applied. This ensures the supplier complies with DAL A requirements or provides data sufficient for qualification.

## 15. Certification Authority Coordination

### 15.1 SOI Audits

| Audit | Description | Expected Stage |
|-------|-------------|----------------|
| SOI #1 | Review of Planning | Early Planning / Requirements |
| SOI #2 | Review of Development | Implementation / Coding |
| SOI #3 | Final Review / Compliance | Verification / Certification |

### 15.2 Deliverables

| Deliverable | Document Number | Revision |
|-------------|-----------------|----------|
| PSAC | SHT-PSAC-001 | 1.0 |
| SRS (SRD) | SHT-SRD-001 | 1.2 |
| SDS (SDD) | SHT-SDD-001 | 1.2 |
| Source Code | SHT-CODE-001 | [Baseline] |
| Test Cases/Procedures | SHT-TC-XXX | [Baseline] |
| Verification Results | SHT-VR-XXX | [Baseline] |
| SAS | SHT-SAS-001 | [Final] |
| SCI | SHT-SCI-001 | [Current] |

## 16. Alternative Methods of Compliance
No deviations from standard DO-178C guidance are anticipated. All alternative methods (if required due to technical constraints) will be documented and submitted for DER approval prior to implementation.

## 17. Document Revision History

| Revision | Date | Author | Changes |
|----------|------|--------|---------|
| 1.0 | March 5, 2024 | h | Initial Release based on SHT-1000 project requirements. |