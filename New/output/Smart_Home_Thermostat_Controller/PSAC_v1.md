---
document: PSAC
version: 1
approved_at: "2026-04-26T13:39:53.801452"
session: "8d601e12-7437-423d-b92a-d370ab5de4c4"
---

# Plan for Software Aspects of Certification (PSAC)

**Document ID:** SHT-PSAC-001
**Version:** 1.0
**Date:** March 5, 2024
**Project:** Smart Home Thermostat Controller (SHT-1000)

---

## 1. Purpose

This Plan for Software Aspects of Certification (PSAC) documents the planned software life cycle processes and activities for the Smart Home Thermostat Controller (SHT-1000) software. It establishes the framework for achieving DO-178C compliance at Design Assurance Level (DAL) A and serves as the primary agreement between the Developing Organisation (g) and the Certification Authority (h). This PSAC defines the software scope, certification considerations, life cycle environment, and means of compliance for the SHT-1000 project.

## 2. Scope

The scope of this PSAC covers the complete software lifecycle of the SHT-1000 firmware, including the application software running on the STM32H743 microcontroller and the connectivity software running on the ESP32-S3 module. The software is responsible for safety-critical climate control functions, including sensor acquisition, HVAC relay control, user interface management, and wireless communication. This plan addresses all software requirements, design, coding, integration, and verification activities necessary to certify the SHT-1000 under DO-178C.

## 3. Reference Documents

| Document Title | Document Number | Revision |
|----------------|-----------------|----------|
| System Requirements Specification | SHT-SyRS-001 | 1.2 |
| Software Requirements Document | SHT-SRD-001 | 1.2 |
| Software Design Document | SHT-SDD-001 | 1.2 |
| DO-178C, Software Considerations in Airborne Systems and Equipment Certification | RTCA/DO-178C | Current |
| DO-330, Software Tool Qualification Considerations | RTCA/DO-330 | Current |
| IEEE Std 1233-1998 | Guide for Developing System Requirements Specifications | - |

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
| SAS | Software Software Accomplishment Summary |
| SCI | Software Configuration Index |
| SECI | Software Environment Configuration Index |
| IVVR | Integration Verification and Validation Report |

## 5. Software Overview

### 5.1 System Description

The SHT-1000 is a wall-mounted embedded thermostat controller designed for aircraft environmental control system applications (Aircraft: sd). It replaces conventional thermostats by providing intelligent climate control through sensor-driven automation, user-configurable schedules, and remote access. The system operates continuously and must respond to environmental changes and user commands in real time. The hardware architecture comprises a primary processing unit (STM32H743) for control and a secondary connectivity unit (ESP32-S3) for wireless communications.

### 5.2 Software Function

The SHT-1000 software performs the following critical functions:

*   **Sensor Management:** Acquires ambient temperature and humidity via I2C interface (SHT31 sensor), applies filtering (moving average), and validates data integrity.
*   **HVAC Control:** Executes PID or setpoint logic to manage heating/cooling states via 24VAC relay outputs. Manages safety interlocks and scheduling.
*   **User Interface (UI):** Renders display graphics on a touchscreen, manages touch events, and handles the screen state machine.
*   **Connectivity:** Manages Wi-Fi, BLE, MQTT, NTP, and OTA updates via the ESP32-S3 module.
*   **Data Management:** Handles Non-Volatile Memory (NVM) configuration storage, event logging, and data serialization.
*   **System Management:** Monitors watchdog timers, power states, and handles fault detection/reporting.

### 5.3 Software Partitioning

The software architecture employs a partitioned approach to prevent interference between DAL A (Catastrophic) functions and lower DAL functions.

*   **DAL A Partition (STM32H743):** Contains the HVAC Control Module and Sensor Management Module. These functions are critical to flight safety. This partition utilizes memory protection units (MPU) to ensure isolation.
*   **DAL D/C Partition (ESP32-S3):** Contains the Connectivity Module and UI elements not directly affecting safety-critical control loops. Data exchange between partitions is strictly controlled via robust, validated communication interfaces (UART/SPI) with data integrity checks (CRC/Checksums).

## 6. Certification Considerations

### 6.1 Certification Basis

The certification basis for the SHT-1000 software is DO-178C, **Design Assurance Level A (Catastrophic)**.
*   **Applicable Standard:** DO-178C
*   **Software Level:** A

Failure of the HVAC control software could result in loss of environmental control in the aircraft cabin, leading to catastrophic conditions based on the system safety assessment (Aircraft: sd).

### 6.2 DAL Determination

The DAL A classification is derived from the System Safety Assessment Process (SSAP). The SHT-1000 controls cabin temperature and humidity. A failure to maintain environmental conditions or an uncommanded heating/cooling event could result in incapacitation of flight crew or passengers, constituting a Catastrophic failure condition as defined by the aircraft safety standards.

### 6.3 Previously Developed Software

No Previously Developed Software (PDS) is planned for use in the DAL A partitions. The code for the HVAC Control and Sensor Management modules is developed specifically for the SHT-1000 project in accordance with DAL A requirements.
*Note: The FreeRTOS kernel and C library are considered COTS/Off-the-Shelf software and are addressed under Tool Qualification or COTS usage guidelines.*

### 6.4 Tool Qualification

Tools used for the development and verification of DAL A software that automate processes (e.g., code generation) or eliminate verification activities (e.g., compiler optimization) require qualification.

| Tool | Version | TQL | Rationale |
|------|---------|-----|-----------|
| GCC ARM Compiler (arm-none-eabi-gcc) | TBD | TQL 1 | Generates object code; verification relies on correct code generation. Output needs verification or tool qualification. |
| FreeRTOS | TBD | TQL 1 | Provides RTOS kernel services used in safety-critical partitions. |
| Linker (LD) | TBD | TQL 5 | Part of the build environment; no output verification is omitted, but qualification is recommended for DAL A build chain. |
| Static Analysis Tool | TBD | TQL 5 | Used to detect errors; verification of its output is performed manually. |

## 7. Software Life Cycle

### 7.1 Lifecycle Model Overview

The software life cycle follows a **V-Model** (Waterfall) with formal reviews at each phase transition to ensure traceability and compliance. Phases include:
1.  Requirements Definition
2.  Preliminary Design
3.  Detailed Design
4.  Coding
5.  Integration
6.  Verification

This model supports the rigorous requirements traceability and independence of verification required for DAL A.

### 7.2 Transition Criteria

| Phase | Entry Criteria | Exit Criteria |
|-------|----------------|---------------|
| Planning | Project Charter approved, DO-178C training complete. | PSAC, SDP, SQAP, SCMP, SVP approved. |
| Requirements | System Requirements (SyRS) approved. | Software Requirements Specification (SRS) approved and baselined. |
| Design | SRS approved. | Software Design Specification (SDS) approved and baselined. |
| Coding | SDS approved. | Source Code completed, peer reviewed, and compliant with SCS. |
| Integration | Code modules completed. | Integrated software load ready for testing. |
| Verification | Software Load ready. | All test cases (Requirements-based, Structural, Robustness) passed with 100% coverage (MC/DC). |

## 8. Software Life Cycle Environment

### 8.1 Development Tools

| Tool | Version | Purpose | DO-330 TCL |
|------|---------|---------|------------|
| GCC ARM (arm-none-eabi-gcc) | TBD | Compilation/Linking | TCL 1 / TCL 4 |
| STM32CubeIDE / STM32CubeMX | TBD | HAL Generation, Config | TCL 4 (Qualification of code gen needed) |
| FreeRTOS | TBD | Real-time Operating System | TCL 1 (Kernel) |
| Git | TBD | Configuration Management | TCL 4 (Data management) |
| J-Link Debugger | TBD | Hardware Debugging | TCL 5 |

### 8.2 Target Hardware

| Item | Part Number | Description |
|------|-------------|-------------|
| Main MCU | STM32H743 | High-performance microcontroller for HVAC Control & Sensor Management. |
| Comms MCU | ESP32-S3 | Wireless module for Wi-Fi/BLE/MQTT. |
| Sensor | SHT31 | Temperature and Humidity Sensor. |
| Hardware Platform | SHT-1000 | Custom thermostat controller board. |

### 8.3 RTOS and Runtime Environment

The runtime environment utilizes **FreeRTOS**.
*   **Scheduler:** Preemptive priority-based scheduling.
*   **Memory Management:** Static memory allocation is used for safety-critical tasks to prevent heap fragmentation.
*   **Timing:** The system employs a cyclic executive logic within the RTOS tasks for periodic sensor polling and control loops.
*   **Inter-Task Communication:** RTOS Queues and Semaphores are used exclusively; shared global variables are prohibited between tasks.

## 9. Means of Compliance

The following matrix maps DO-178C objectives to the planning documents and evidence artifacts.

| DO-178C Objective | Plan Reference | Evidence |
|-------------------|----------------|----------|
| Planning | PSAC, SDP, SQAP, SCMP, SVP | Approved Plans |
| Requirements | SDP §3.1, SRS | SRS (SHT-SRD-001) |
| Design | SDP §3.2, SDS | SDS (SHT-SDD-001) |
| Coding | SDP §3.3, SCS | Source Code, SCS records |
| Integration | SDP §3.4, SVP §4 | Integration Procedures, IVVR |
| Verification (All Levels) | SVP | Test Cases, Test Results |
| Structural Coverage (MC/DC) | SVP §5.3 | Coverage Analysis Reports |
| Configuration Management | SCMP | SCI, SECI, Change Records |
| Quality Assurance | SQAP | Audit Reports, Reviews |
| Tool Qualification | PSAC §6.4, Tool Qualification Dossier | Tool Qualification Data |
| Certification Liaison | PSAC §15 | Meeting Minutes, SOI #1/#2/#3 Records |

## 10. Software Development Process

The software development process is detailed in the **Software Development Plan (SDP)**. The SDP defines the standards for requirements elicitation, architectural design, detailed component design, and coding conventions. It emphasizes the use of defensive programming and strict adherence to the Software Code Standards (SCS), specifically prohibiting dynamic memory allocation in safety-critical partitions.

## 11. Verification Process

The verification process is defined in the **Software Verification Plan (SVP)**.
For DAL A, the verification includes:
*   **Reviews:** Formal reviews of Requirements, Design, and Code.
*   **Testing:** Requirements-based testing (High-level and Low-level tests), Robustness testing.
*   **Coverage Analysis:** 100% Statement Coverage, 100% Decision Coverage, 100% MC/DC, and 100% Data/Control Coupling coverage.
*   **Independence:** Verification of safety-critical code will be performed by personnel independent of the development function (DO-178C Table A-7, Objective 6).

## 12. Configuration Management

Configuration management activities are defined in the **Software Configuration Management Plan (SCMP)**.
This includes:
*   Identification of all Configuration Items (CIs).
*   Change control and baseline management.
*   Status accounting and traceability (Requirements -> Design -> Code -> Tests).
*   Archive and retrieval.
*   Configuration management records will be maintained in the SCI.

## 13. Quality Assurance

Software Quality Assurance (SQA) activities are defined in the **Software Quality Assurance Plan (SQAP)**.
SQA is responsible for ensuring compliance with the PSAC, SDP, SVP, and SCMP. SQA conducts process audits, SOI #1/#2/#3 audits, and ensures that deviations are recorded and resolved prior to certification submittal. SQA has independence from the software development and verification teams.

## 14. Supplier Oversight

As the developer (**g**) is responsible for the entire software lifecycle, no external software supplier oversight is required for the application software. However, oversight activities for the COTS RTOS (FreeRTOS) and Compiler tool chains will be conducted as defined in the Tool Qualification Plan (part of PSAC §6.4) to ensure compliance with DAL A requirements.

## 15. Certification Authority Coordination

### 15.1 SOI Audits

| Audit | Description | Expected Stage |
|-------|-------------|----------------|
| SOI #1 | Review of Planning documents (PSAC, SDP, SQAP, SCMP, SVP). | Prior to Requirements Review |
| SOI #2 | Review of Requirements and Design, progress of implementation. | Prior to Qualification Testing |
| SOI #3 | Final review of all artifacts, compliance, and Software Accomplishment Summary (SAS). | Prior to Final Certification Submittal |

### 15.2 Deliverables

| Deliverable | Document Number | Revision |
|-------------|-----------------|----------|
| Plan for Software Aspects of Certification | SHT-PSAC-001 | 1.0 |
| Software Development Plan | SHT-SDP-001 | TBD |
| Software Verification Plan | SHT-SVP-001 | TBD |
| Software Quality Assurance Plan | SHT-SQAP-001 | TBD |
| Software Configuration Management Plan | SHT-SCMP-001 | TBD |
| Software Code Standards | SHT-SCS-001 | TBD |
| Software Requirements Specification | SHT-SRD-001 | 1.2 |
| Software Design Specification | SHT-SDD-001 | 1.2 |
| Source Code | - | TBD |
| Software Verification Cases & Procedures | - | TBD |
| Software Verification Results | - | TBD |
| Software Configuration Index | SHT-SCI-001 | TBD |
| Software Environment Configuration Index | SHT-SECI-001 | TBD |
| Software Accomplishment Summary | SHT-SAS-001 | TBD |
| Tool Qualification Data | - | TBD |

## 16. Alternative Methods of Compliance

No deviations from standard DO-178C guidance are anticipated at this time. All alternative methods will be documented and submitted for DER approval prior to implementation. If necessary, formal methods may be employed to satisfy specific objectives without full testing, subject to DER approval.

## 17. Document Revision History

| Revision | Date | Author | Changes |
|----------|------|--------|---------|
| 1.0 | March 5, 2024 | g | Initial Release based on Project SHT-1000 requirements |