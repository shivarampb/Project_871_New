---
document: SDP
version: 1
approved_at: "2026-04-26T10:33:51.304941"
session: "b113fe46-f0eb-4bd0-a85b-015379a74ee6"
---

# Software Development Plan (SDP)

## Smart Home Thermostat Controller (SHT-1000)

**Document ID:** SHT-SDP-001
**Revision:** 1.0
**Date:** July 10, 2024
**Project:** Smart Home Thermostat Controller (SHT-1000)
**Developer:** dfew
**Certification Authority:** dfe
**Aircraft:** ojs
**Design Assurance Level (DAL):** A

---

# 1. Purpose

This Software Development Plan (SDP) defines the processes, activities, and responsibilities for the development of the software for the Smart Home Thermostat Controller (SHT-1000) project. It outlines the overall strategy for planning, creating, and managing the software life cycle processes to achieve compliance with RTCA DO-178C, "Software Considerations in Airborne Systems and Equipment Certification," for Design Assurance Level A (DAL A) software. This plan ensures that all development activities are conducted in a systematic and controlled manner, enabling the production of high-quality software that meets the specified airworthiness requirements for the ojs aircraft. This document addresses the objectives of DO-178C §4 (Software Life Cycle Processes) and DO-178C §11.3 (Software Development Plan).

# 2. Scope

The scope of this SDP encompasses all software development life cycle processes for the Smart Home Thermostat Controller (SHT-1000) software, which is designated as Design Assurance Level A (DAL A). This includes the planning, definition, design, coding, and integration activities for the embedded firmware running on both the STM32H743 and ESP32-S3 microcontrollers. The plan covers the software components as described in SHT-SRD-001, including the Sensor Management Module, HVAC Control Module, UI Module, Connectivity Module, Data Management Module, and System Management Module.

This document identifies the specific activities, methods, standards, and tools to be used during the software development process. It defines the relationships between development activities and other life cycle processes (Software Requirements, Design, Code, Integration, Verification, Configuration Management, and Quality Assurance) as outlined in SHT-PSAC-001.

# 3. Reference Documents

| Document Title                                                                       | Document Number             | Revision |
| :----------------------------------------------------------------------------------- | :-------------------------- | :------- |
| Plan for Software Aspects of Certification                                           | SHT-PSAC-001                | 1.0      |
| System Requirements Specification                                                    | SHT-SyRS-001                | 1.2      |
| Software Requirements Document                                                       | SHT-SRD-001                 | 1.2      |
| Software Design Document                                                             | SHT-SDD-001                 | 1.2      |
| Software Development Plan                                                            | SHT-SDP-001                 | 1.0      |
| Software Verification Plan                                                           | SHT-SVP-001                 | [TBD]    |
| Software Configuration Management Plan                                               | SHT-SCMP-001                | 1.0      |
| Software Quality Assurance Plan                                                      | SHT-SQAP-001                | [TBD]    |
| Software Code Standards                                                              | SHT-SCS-001                 | [TBD]    |
| Software Tool Qualification Plan                                                     | SHT-STQP-001                | [TBD]    |
| Software Accomplishment Summary                                                      | SHT-SAS-001                 | [TBD]    |
| Integration Verification and Validation Report                                       | SHT-IVVR-001                | [TBD]    |
| RTCA DO-178C, Software Considerations in Airborne Systems and Equipment Certification | RTCA DO-178C                | Current  |
| RTCA DO-330, Software Tool Qualification Considerations                              | RTCA DO-330                 | Current  |
| RTCA DO-331, Model-Based Development and Verification Supplement to DO-178C and DO-278A | RTCA DO-331                 | Current  |
| RTCA DO-332, Object-Oriented Technology and Related Techniques Supplement to DO-178C and DO-278A | RTCA DO-332                 | Current  |
| RTCA DO-333, Formal Methods Supplement to DO-178C and DO-278A                       | RTCA DO-333                 | Current  |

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
| TCL     | Tool Qualification Level                                   |
| TQL     | Tool Qualification Level                                   |
| UI      | User Interface                                             |
| VCS     | Version Control System                                     |
| WCET    | Worst-Case Execution Time                                  |

# 5. Software Development Lifecycle

## 5.1 Lifecycle Model

The software development for the SHT-1000 project will follow a modified V-model lifecycle, tailored to meet the DAL A objectives of DO-178C §4.2. This model emphasizes clear traceability between life cycle processes, iterative refinement within phases, and rigorous verification activities throughout. The primary phases and their interdependencies are depicted below:

*   **Planning Process:** Establishes the overall software life cycle plans, including this SDP, PSAC, SVP, SCMP, SQAP, STQP, and SCS. (DO-178C §4.1, §11.1)
*   **Requirements Process:** Defines the software requirements based on system requirements (SHT-SyRS-001). This includes detailed functional and non-functional requirements documented in SHT-SRD-001. (DO-178C §4.3, §11.7)
*   **Design Process:** Translates the software requirements into a detailed software architecture and low-level design, documented in SHT-SDD-001. This includes module design, data structures, interfaces, and algorithms. (DO-178C §4.4, §11.8)
*   **Coding Process:** Implements the software design in source code (C11), adhering to SHT-SCS-001 and best coding practices. (DO-178C §4.5, §11.9)
*   **Integration Process:** Combines software components and modules onto the target hardware, ensuring correct inter-module communication and overall system functionality. (DO-178C §4.6, §11.10)
*   **Verification Process:** Independently verifies the outputs of each development process against its inputs and objectives. This includes reviews, analyses, and tests, as detailed in SHT-SVP-001. (DO-178C §6, §11.11)
*   **Configuration Management Process:** Controls the integrity and traceability of all software life cycle data, as defined in SHT-SCMP-001. (DO-178C §7, §11.4)
*   **Quality Assurance Process:** Oversees all life cycle processes to ensure compliance with approved plans, standards, and procedures, as defined in SHT-SQAP-001. (DO-178C §8, §11.6)
*   **Certification Liaison Process:** Manages communication and deliverables with the dfe Certification Authority and DER, culminating in the Software Accomplishment Summary (SHT-SAS-001). (DO-178C §10, §11.13)

Iteration and feedback loops are integral to this model. Issues discovered during later stages will trigger re-evaluation and updates to earlier artifacts, ensuring consistency and correctness across the lifecycle.

## 5.2 Transition Criteria

Formal phase transitions will occur only upon the successful completion of specified entry and exit criteria. These criteria ensure that each phase is adequately prepared for and its outputs are sufficiently robust for subsequent phases, particularly for DAL A software.

| Phase Transition               | Entry Criteria                                               | Exit Criteria                                                |
| :----------------------------- | :----------------------------------------------------------- | :----------------------------------------------------------- |
| **Planning → Requirements**    | - System Requirements Specification (SHT-SyRS-001) approved. <br> - All software plans (PSAC, SDP, SCMP, SQAP, SVP) approved. | - Software Requirements Document (SHT-SRD-001) reviewed and baselined. <br> - Requirements traceability to SHT-SyRS-001 established and reviewed. <br> - Software Requirements Review (SRR) completed and documented. <br> - Test Cases and Procedures for low-level requirements started (DO-178C §6.3.2.c). |
| **Requirements → Design**      | - SHT-SRD-001 formally reviewed and baselined. <br> - All identified software requirements issues resolved. | - Software Design Document (SHT-SDD-001) reviewed and baselined. <br> - Design traceability to SHT-SRD-001 established and reviewed. <br> - Software Design Review (SDR) completed and documented. <br> - Low-level test procedures for DAL A completed (DO-178C §6.3.2.c). |
| **Design → Coding**            | - SHT-SDD-001 formally reviewed and baselined. <br> - All identified design issues resolved. <br> - Software Code Standards (SHT-SCS-001) approved. | - All software units coded according to SHT-SDD-001 and SHT-SCS-001. <br> - Source code peer reviewed and static analysis performed. <br> - Source code configuration controlled (SCMP). <br> - Code traceability to SHT-SDD-001 established and reviewed. |
| **Coding → Integration**       | - All software units coded, reviewed, and tested at the unit level. <br> - Source code is baselined. <br> - Object code generated and verified against source code, as applicable. | - All software modules integrated. <br> - Integration tests executed with results documented. <br> - Resolution of integration test findings. <br> - Integration Verification and Validation Report (SHT-IVVR-001) updated. |
| **Integration → Verification** | - All software components integrated. <br> - Integration tests successfully completed. <br> - Test environment and tools qualified/verified as per SHT-STQP-001. | - All verification activities (reviews, analyses, tests) completed per SHT-SVP-001. <br> - All problem reports closed or dispositioned. <br> - All software life cycle data reviewed and baselined for certification. <br> - Software Configuration Index (SHT-SCI-001) and Software Environment Configuration Index (SHT-SECI-001) generated. |

# 6. Software Requirements Process

The Software Requirements Process, in accordance with DO-178C §4.3, transforms the system-level requirements specified in SHT-SyRS-001 into detailed, verifiable software requirements documented in SHT-SRD-001.

*   **Requirements Derivation:** Software requirements are derived directly from the allocated system requirements, ensuring that each system function is addressed at the software level. Any derived requirements or safety-related requirements are clearly identified.
*   **Requirements Attributes:** All software requirements in SHT-SRD-001 will be uniquely identified, unambiguous, complete, consistent, verifiable, traceable, and implementable.
*   **Traceability:** Bidirectional traceability will be established and maintained between SHT-SyRS-001 and SHT-SRD-001, and subsequently from SHT-SRD-001 to SHT-SDD-001 and SHT-SVP-001. This is managed using a requirements management tool (e.g., Jira/Confluence).
*   **Requirements Review:** Software requirements will undergo formal peer reviews to ensure correctness, completeness, and consistency before being baselined. The dfe Certification Authority will participate in the Software Requirements Review (SRR).
*   **Requirements Allocation:** Requirements will be allocated to specific software components (e.g., Sensor Management Module, HVAC Control Module).
*   **Change Control:** All changes to baselined requirements will follow the formal change control process defined in SHT-SCMP-001, including impact analysis and approval by the Change Control Board (CCB).

# 7. Software Design Process

The Software Design Process, guided by DO-178C §4.4, translates the software requirements (SHT-SRD-001) into a detailed software architecture and low-level design, documented in SHT-SDD-001.

*   **Architectural Design:** Defines the high-level structure of the software, including major components, their interfaces, and overall control flow, aligning with the RTOS-based architecture described in SHT-SRD-001 (Application, Middleware, HAL, BSP layers).
*   **Low-Level Design:** Detailed design of each software unit, specifying algorithms, data structures, states, transitions, and external interfaces (e.g., `SensorReading_t` in `sensor_mgr.h`). Special attention is given to the design of inter-task communication (using FreeRTOS queues/semaphores as per SRD) and error handling.
*   **Design Principles:** Design will adhere to principles such as separation of concerns, defense in depth, real-time determinism (including WCET analysis for critical paths), minimal footprint, and testability, as outlined in SHT-SDD-001.
*   **Design Traceability:** Bidirectional traceability will be established and maintained between SHT-SRD-001 and SHT-SDD-001.
*   **Design Reviews:** Formal Software Design Reviews (SDR) will be conducted by independent personnel (SQA) to verify the design against requirements, design principles, and standards. Special attention will be paid to criticality (DAL A) and potential error conditions.
*   **Resource Allocation:** The design process will consider resource constraints, explicitly tracking RAM and Flash usage per module.

# 8. Software Coding Process

The Software Coding Process, in compliance with DO-178C §4.5, involves the implementation of the detailed software design (SHT-SDD-001) into source code.

*   **Programming Language:** All software will be developed using the C11 programming language.
*   **Coding Standards:** Development will strictly adhere to the project's Software Code Standards (SHT-SCS-001), which define naming conventions, formatting, complexity limits, and restrictions on language features unsuitable for DAL A (e.g., dynamic memory allocation, recursion).
*   **Traceability to Design:** Each code unit will be directly traceable to its corresponding low-level design element in SHT-SDD-001. Comments within the code will reference design elements.
*   **Code Review:** All source code will undergo formal peer reviews by an independent reviewer (Software Developer from another team or SQA). Review checklists will ensure adherence to coding standards, design specifications, and security best practices.
*   **Static Analysis:** Automated static analysis tools will be regularly used to identify potential defects, coding standard violations, and complexity issues. All reported issues will be analyzed and resolved or formally dispositioned.
*   **Compiler Warning Levels:** The GCC ARM compiler will be configured to the highest warning level (`-Wall`, `-Wextra`, `-Werror`) to treat warnings as errors, ensuring all code compiles cleanly.
*   **Unit Testing:** Each software unit will be unit tested as part of the coding process, verifying its functionality in isolation.

# 9. Software Integration Process

The Software Integration Process, aligned with DO-178C §4.6, systematically combines the developed software units and modules, integrates them with the RTOS and target hardware, and verifies their collective functionality.

*   **Build Environment:** The software will be built using the specified development environment (GCC ARM compiler) and configuration-controlled scripts and makefiles. Reproducible builds will be ensured through the SCMP.
*   **Incremental Integration:** Integration will be performed incrementally, starting with core modules and gradually adding additional functionality.
*   **Integration Strategy:**
    *   **Component Integration:** Individual software units are integrated into larger components (e.g., Sensor Management Module).
    *   **Module Integration:** Software components for each MCU (STM32H743, ESP32-S3) are integrated and verified separately.
    *   **System Integration:** The integrated software for both MCUs is combined with the fvdf hardware.
*   **Integration Testing:** Dedicated integration tests will be developed and executed to verify the interfaces and interactions between integrated software components and modules. These tests will verify the correctness of data flow, control flow, timing, and resource utilization.
*   **RTOS Integration:** FreeRTOS kernel and application tasks will be integrated, and inter-task communication mechanisms (queues, semaphores) will be thoroughly tested.
*   **Hardware Integration:** The integrated software will be tested on the target fvdf hardware, interacting with actual peripherals (SHT31 sensor, HVAC relays, touchscreen).
*   **Build Verification:** Automated build verification tests will be executed after each significant integration step to ensure stability and detect regressions.
*   **Problem Reporting:** Any issues identified during integration will be documented and managed through the problem reporting and corrective action process (see Section 12).

# 10. Development Environment

The software development environment for the SHT-1000 project will be rigorously controlled and configured to ensure consistency, reproducibility, and compliance with DAL A objectives (DO-178C §11.12).

## 10.1 Development Tools

All software development tools used will be identified, their versions controlled, and their usage justified. Tools that automate, modify, or verify life cycle processes will be qualified according to DO-330 and SHT-STQP-001, or their outputs will be independently verified.

| Tool                          | Version      | Purpose                                            | DO-330 TCL |
| :---------------------------- | :----------- | :------------------------------------------------- | :--------- |
| **Compiler:** GCC ARM         | [Specific Version – TBD, e.g., 10.3.1] | Compiles C11 source code to object code for STM32H743 and ESP32-S3. | TQL-5      |
| **Linker:** GNU Linker (part of GCC ARM) | [Specific Version – TBD] | Links object files to create executable binaries.  | TQL-5      |
| **IDE:** Visual Studio Code with PlatformIO | [Specific Version – TBD] | Integrated Development Environment for coding, debugging, and building. | TQL-5      |
| **RTOS:** FreeRTOS            | [Specific Version – TBD, e.g., 10.5.1] | Real-Time Operating System kernel for task scheduling, inter-task communication. | COTS (DO-178C §12.3) |
| **Version Control System:** Git | [Specific Version – TBD, e.g., 2.30.0] | Manages source code and documentation versions.    | Not Qualified (CM Tool) |
| **Requirements Management:** Jira/Confluence | [Specific Version – TBD] | Manages requirements, traceability, and documentation. | TQL-5      |
| **Static Analysis Tool:** Coverity | [Specific Version – TBD] | Automates source code analysis for defects and coding standards compliance. | TQL-3      |
| **Unit Test Framework:** Unity | [Specific Version – TBD] | Framework for developing and executing unit tests. | TQL-5      |
| **Debugger:** OpenOCD / GDB   | [Specific Version – TBD] | On-chip debugger for target hardware.              | Not Qualified |
| **Test Automation Framework:** Python Scripts | [Specific Version – TBD] | Automates execution of integration and system tests. | TQL-5      |

*Note on TCL*: TQL-5 is applied where the tool automates or aids a life cycle process but whose output is verified by another means (e.g., inspection, testing). TQL-3 is applied where the tool verifies outputs of development processes, and its anomalous behavior could fail to detect errors. For DAL A, compilers are often TQL-5 if generated code is extensively verified through testing, or TQL-1 if the compiler directly generates verified object code without subsequent testing verifying object code to source. Given the extensive verification for DAL A, TQL-5 is appropriate for the compiler, assuming its outputs are verified through comprehensive testing.

The specific versions of all tools will be documented in the Software Environment Configuration Index (SECI) and managed by the SCMP.

## 10.2 Target Hardware

The software will be developed for and executed on the following target hardware:

*   **Microcontrollers:**
    *   **Main Control:** STM32H743 (for HVAC control, UI, sensor management)
    *   **Connectivity:** ESP32-S3 (for Wi-Fi, BLE, MQTT, NTP, OTA)
*   **Board:** Custom dfew hardware (fvdf)
*   **Peripherals:** SHT31 temperature/humidity sensor, 24VAC relay outputs, touchscreen display, NVM, wireless communication modules.

The hardware details are further described in SHT-SyRS-001 and SHT-SRD-001.

# 11. Roles and Responsibilities

The following roles and responsibilities are defined for the SHT-1000 software development project, ensuring that all DO-178C objectives for DAL A are met.

| Role                           | Responsibilities                                             | Assignee |
| :----------------------------- | :----------------------------------------------------------- | :------- |
| **Software Project Manager**   | - Overall management and oversight of software development. <br> - Ensures adherence to plans, schedule, and budget. <br> - Primary interface with Certification Authority (dfe) and DER. <br> - Approves all major software life cycle documents. | [dfew Project Manager – TBD] |
| **Software Requirements Engineer** | - Derives and documents software requirements (SHT-SRD-001). <br> - Maintains traceability to system requirements (SHT-SyRS-001). <br> - Participates in requirements reviews. | [dfew Requirements Engineer – TBD] |
| **Software Design Engineer**   | - Develops high-level and low-level software design (SHT-SDD-001). <br> - Selects algorithms and data structures. <br> - Defines software interfaces. <br> - Maintains traceability from requirements to design. | [dfew Design Engineer – TBD] |
| **Software Developer**         | - Implements software units in C11 based on SHT-SDD-001. <br> - Adheres to SHT-SCS-001. <br> - Performs unit testing and code reviews. <br> - Implements bug fixes and enhancements. | [dfew Software Developer – TBD] |
| **Software Integration Engineer** | - Integrates software units and modules. <br> - Builds and configures the software for target hardware. <br> - Develops and executes integration tests. <br> - Manages build processes and tools. | [dfew Integration Engineer – TBD] |
| **Software Verification Engineer** | - Develops and executes verification plans (SHT-SVP-001), test cases, and procedures. <br> - Conducts reviews, analyses, and tests (unit, integration, system, and hardware/software integration tests). <br> - Achieves required structural coverage (MC/DC for DAL A). <br> - Reports verification results. | [dfew Verification Engineer – TBD] |
| **Software Configuration Management Engineer** | - Implements and enforces the SCMP (SHT-SCMP-001). <br> - Manages version control system. <br> - Controls baselines and releases. <br> - Maintains SCI and SECI. <br> - Supports CCB activities. | [dfew CM Engineer – TBD] |
| **Software Quality Assurance Engineer** | - Implements and enforces the SQAP (SHT-SQAP-001). <br> - Performs independent audits and reviews of processes and products. <br> - Ensures compliance with DO-178C objectives and project plans. <br> - Identifies, documents, and tracks non-conformances. | [dfew SQA Engineer – TBD] |
| **Designated Engineering Representative (DER)** | - Serves as the primary liaison between dfew and dfe. <br> - Reviews and approves software life cycle data for compliance with DO-178C. <br> - Provides guidance on certification strategy. | [dfe DER – TBD] |

# 12. Problem Reporting and Corrective Action

The problem reporting and corrective action process ensures that all identified anomalies, defects, or non-conformances within the software life cycle data or processes are formally documented, tracked, analyzed, and resolved. This process is critical for DAL A software and is managed in accordance with DO-178C §11.5 and SHT-SCMP-001.

*   **Identification and Documentation:** Any person identifying a problem (e.g., during reviews, testing, static analysis) shall document it using the designated problem tracking system (e.g., Jira). The problem report will include a unique identifier, description, severity, impact, and steps to reproduce.
*   **Triage and Prioritization:** Problem reports will be triaged by the Software Project Manager or a designated team lead to assess severity, determine impact on safety, and assign priority.
*   **Analysis and Investigation:** The assigned engineer will investigate the problem to determine its root cause, impact on affected components, and potential workarounds or solutions.
*   **Correction and Resolution:**
    *   For changes to baselined items, the formal Change Control Board (CCB) process defined in SHT-SCMP-001 will be followed. This includes impact analysis, approval, and re-verification of affected components.
    *   Source code modifications will follow the coding standards and review process (Section 8).
    *   Design modifications will follow the design process and review (Section 7).
    *   Requirements modifications will follow the requirements process and review (Section 6).
*   **Verification of Fix:** All corrective actions will be verified through appropriate testing (e.g., re-running failed tests, new regression tests) and reviews to ensure the problem is resolved and no new issues have been introduced.
*   **Closure:** Once the fix is verified and re-verification activities are completed, the problem report will be formally closed in the tracking system.
*   **Metrics and Reporting:** Problem report data will be collected and analyzed to identify trends, measure defect rates, and provide input for process improvement. Regular reports will be provided to the Software Project Manager and SQA.
*   **Traceability:** Problem reports will be linked to the affected life cycle artifacts (requirements, design, code, test cases) and the associated corrective actions within the configuration management system.