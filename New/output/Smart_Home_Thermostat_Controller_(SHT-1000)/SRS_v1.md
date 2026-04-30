---
document: SRS
version: 1
approved_at: "2026-04-26T10:31:54.878051"
session: "b113fe46-f0eb-4bd0-a85b-015379a74ee6"
---

This Software Requirements Specification (SRS) for the Smart Home Thermostat Controller (SHT-1000) has been prepared in accordance with DO-178C, "Software Considerations in Airborne Systems and Equipment Certification," specifically addressing the objectives of §5.1 (Software Requirements Process) and §11.9 (Software Requirements Data). The SHT-1000 software is categorized as Design Assurance Level A (DAL A), necessitating a rigorous and comprehensive definition of its requirements to ensure flight safety for the ojs aircraft.

---

# Software Requirements Specification (SRS)
## Smart Home Thermostat Controller (SHT-1000)

**Document ID:** SHT-SRS-001 (Supersedes SHT-SRD-001)
**Revision:** 1.0 (Derived from SHT-SRD-001 v1.2)
**Date:** May 10, 2024
**Project:** Smart Home Thermostat Controller (SHT-1000)
**Developer:** dfew
**Certification Authority:** dfe
**Aircraft:** ojs
**Design Assurance Level (DAL):** A

---

# 1. Purpose

This Software Requirements Specification (SRS) defines the complete set of software requirements for the Smart Home Thermostat Controller (SHT-1000) embedded firmware. It serves as the authoritative document for the software development, verification, and validation activities, ensuring that the software fulfills its intended functions within the ojs aircraft environment and adheres to Design Assurance Level A (DAL A) objectives as specified in the Plan for Software Aspects of Certification (SHT-PSAC-001).

This document translates the system-level requirements outlined in the System Requirements Specification (SHT-SyRS-001) into verifiable software-level requirements, providing the foundation for the software design, coding, integration, and testing processes. This SRS is crucial for demonstrating compliance with DO-178C objectives for DAL A software. (DO-178C §5.1, §11.9)

# 2. Scope

The scope of this SRS covers all embedded software developed for the Smart Home Thermostat Controller (SHT-1000) system. This includes the firmware running on the primary STM32H743 microcontroller and the connectivity firmware on the ESP32-S3 module. The software is responsible for climate control, sensor management, user interface interaction, wireless communication, data management, and system health monitoring, all critical for the safe and reliable operation of the SHT-1000 within the ojs aircraft.

The major software components covered by this specification include:
*   **Sensor Management Module:** Temperature/humidity acquisition, filtering, and fault detection.
*   **HVAC Control Module:** Setpoint logic, scheduling, and relay management for heating/cooling.
*   **UI Module:** Display rendering, touch event handling, and screen state management.
*   **Connectivity Module (ESP32-S3):** Wi-Fi, BLE, MQTT communication, NTP time synchronization, and Over-The-Air (OTA) updates.
*   **Data Management Module:** Non-Volatile Memory (NVM) configuration, event logging, and data serialization.
*   **System Management Module:** Watchdog timer management, power management, and comprehensive fault handling.

This SRS is developed under the premise of DAL A, meaning all requirements herein are subject to the most stringent verification objectives, including Modified Condition/Decision Coverage (MC/DC) and Data/Control Coupling analysis.

# 3. Reference Documents

The following documents are referenced in the preparation of this SRS:

| Document Title                                                                  | Document Number         | Revision |
| :------------------------------------------------------------------------------ | :---------------------- | :------- |
| Plan for Software Aspects of Certification                                      | SHT-PSAC-001            | 1.0      |
| System Requirements Specification                                               | SHT-SyRS-001            | 1.2      |
| Software Requirements Document (Predecessor to this SRS)                        | SHT-SRD-001             | 1.2      |
| Software Design Document                                                        | SHT-SDD-001             | 1.2      |
| Software Development Plan                                                       | SHT-SDP-001             | [TBD]    |
| Software Verification Plan                                                      | SHT-SVP-001             | [TBD]    |
| Software Configuration Management Plan                                          | SHT-SCMP-001            | [TBD]    |
| Software Quality Assurance Plan                                                 | SHT-SQAP-001            | [TBD]    |
| Software Code Standards                                                         | SHT-SCS-001             | [TBD]    |
| RTCA DO-178C, Software Considerations in Airborne Systems and Equipment Certification | RTCA DO-178C            | Current  |
| RTCA DO-330, Software Tool Qualification Considerations                         | RTCA DO-330             | Current  |
| RTCA DO-331, Model-Based Development and Verification Supplement                | RTCA DO-331             | Current  |
| RTCA DO-332, Object-Oriented Technology and Related Techniques Supplement       | RTCA DO-332             | Current  |
| RTCA DO-333, Formal Methods Supplement                                          | RTCA DO-333             | Current  |
| UL 60730-1: Automatic Electrical Controls – General Requirements                | UL 60730-1              | Current  |
| FCC Part 15 Subpart B: Unintentional Radiators                                  | FCC Part 15 Subpart B   | Current  |
| ASHRAE Standard 135: BACnet Data Communication Protocol                         | ASHRAE Standard 135     | Current  |
| IEC 62368-1: Audio/Video, IT and Communication Equipment Safety                 | IEC 62368-1             | Current  |

# 4. Acronyms

The following acronyms are used in this SRS:

| Acronym | Definition                                                 |
| :------ | :--------------------------------------------------------- |
| DAL     | Design Assurance Level                                     |
| DER     | Designated Engineering Representative                      |
| MC/DC   | Modified Condition / Decision Coverage                     |
| PSAC    | Plan for Software Aspects of Certification                 |
| SCMP    | Software Configuration Management Plan                     |
| SCS     | Software Code Standards                                    |
| SDP     | Software Development Plan                                  |
| SDS     | Software Design Specification (Synonym for SDD)            |
| SQA     | Software Quality Assurance                                 |
| SQAP    | Software Quality Assurance Plan                            |
| SRS     | Software Requirements Specification (Synonym for SRD)      |
| SVP     | Software Verification Plan                                 |
| SAS     | Software Accomplishment Summary                            |
| SCI     | Software Configuration Index                               |
| SECI    | Software Environment Configuration Index                   |
| IVVR    | Integration Verification and Validation Report             |
| SyRS    | System Requirements Specification                          |
| SRD     | Software Requirements Document                             |
| SDD     | Software Design Document                                   |
| RTOS    | Real-Time Operating System                                 |
| I/O     | Input/Output                                               |
| HVAC    | Heating, Ventilation, and Air Conditioning                 |
| NVM     | Non-Volatile Memory                                        |
| UI      | User Interface                                             |
| BLE     | Bluetooth Low Energy                                       |
| MQTT    | Message Queuing Telemetry Transport                        |
| NTP     | Network Time Protocol                                      |
| OTA     | Over-The-Air                                               |
| MCU     | Microcontroller Unit                                       |
| HAL     | Hardware Abstraction Layer                                 |
| BSP     | Board Support Package                                      |
| TBD     | To Be Determined                                           |
| TQL     | Tool Qualification Level                                   |
| WCET    | Worst-Case Execution Time                                  |

# 5. Software Overview

The SHT-1000 software comprises the embedded firmware responsible for all intelligent climate control functions of the Smart Home Thermostat Controller within the ojs aircraft. Running on a dual-MCU architecture (STM32H743 for core control and ESP32-S3 for connectivity), the software must operate continuously and reliably, given its DAL A classification and potential catastrophic impact on aircraft environmental systems.

Key software functions include:
*   **Accurate Environmental Monitoring:** Acquiring, filtering, and validating temperature and humidity data.
*   **Precise HVAC Control:** Implementing complex setpoint logic, scheduling, and direct control of 24VAC HVAC relays.
*   **Intuitive User Interaction:** Managing a local touchscreen interface, displaying status, and accepting user commands.
*   **Robust Wireless Communication:** Providing secure Wi-Fi and BLE connectivity for remote control, monitoring, and integration with external systems via MQTT.
*   **System Health Management:** Monitoring hardware components, detecting faults, performing graceful degradation or safe shutdown, and logging critical events.
*   **Data Persistence:** Storing configuration settings, schedules, and logs in non-volatile memory.
*   **Real-Time Operation:** Utilizing a Real-Time Operating System (RTOS) to ensure deterministic response times for critical functions.

The software adheres to a layered architecture (Application, Middleware, HAL, BSP) and is modularized into the components described in Section 2, ensuring maintainability, testability, and adherence to DAL A development and verification standards. (DO-178C §5.1.1)

# 6. Requirements Classification

Software requirements for the SHT-1000 are classified to facilitate organization, traceability, and verification activities. (DO-178C §5.1.2)

| Category         | Description                                                                                                                                                                                                                                                                                              | Examples                                                                                                                                                                                                                                                                         |
| :--------------- | :------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | :------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| **Functional**   | Specifies what the software must do, describing its behavior, operations, and the capabilities it provides to the user and other systems. These are derived from the `SyRS` and define the core purpose of the SHT-1000 software.                                                                           | The software shall read temperature from the SHT31 sensor. The software shall control the HVAC relay based on the current setpoint. The software shall display the current temperature on the UI. The software shall send sensor data via MQTT.                                      |
| **Performance**  | Defines the quantitative constraints on the software's functional requirements, such as speed, response time, throughput, accuracy, and resource utilization (CPU, memory). Critical for real-time and DAL A systems.                                                                                      | The software shall update the display within 100ms of a touch event. The temperature reading accuracy shall be ±0.5°C. The HVAC control loop shall execute every 5 seconds. The WCET of critical tasks shall not exceed 70% of their allocated period.                               |
| **Interface**    | Specifies how the software interacts with hardware components, other software modules, external systems, and human users. Covers communication protocols, data formats, and API definitions.                                                                                                                | The software shall communicate with the SHT31 sensor via I2C. The software shall use RTOS queues for inter-task communication. The software shall accept touch inputs via the display controller driver. The software shall send MQTT messages to the cloud backend.                 |
| **Safety**       | Requirements specifically focused on preventing hazardous conditions or mitigating their effects. For DAL A, these are paramount and often derived directly from system-level safety assessments. Includes fault detection, isolation, recovery, and reporting.                                             | The software shall detect a sensor failure and activate a failsafe HVAC mode. The software shall initiate a system reset upon detection of a critical watchdog timeout. The software shall log all detected faults to NVM. The software shall perform a self-test at startup. |
| **Reliability**  | Defines the capability of the software to perform its required functions under stated conditions for a specified period. Includes error handling, fault tolerance, and availability.                                                                                                                       | The software shall recover from temporary Wi-Fi disconnections without requiring a reset. The software shall ensure data integrity for NVM storage. The software shall perform cyclic redundancy checks (CRC) on stored configuration data.                                        |
| **Maintainability** | Specifies requirements related to the ease with which the software can be modified, adapted, or corrected. Important for long-term support and future enhancements.                                                                                                                                    | The software shall adhere to the coding standards defined in SHT-SCS-001. All software modules shall have well-defined, documented interfaces.                                                                                                                                  |
| **Security**     | Defines requirements for protecting the software and its data from unauthorized access, modification, or disclosure. Critical for connected devices, especially in an airborne environment.                                                                                                                | The software shall use TLS 1.2 or higher for all MQTT communications. The software shall validate OTA firmware updates with a digital signature. User credentials shall be stored encrypted in NVM.                                                                              |

# 7. High-Level Requirements (HLRs)

High-Level Requirements (HLRs) describe the primary capabilities and functionalities the SHT-1000 software must provide. These are directly derived from the SHT-SyRS-001 and the SHT-SRD-001 major functional components. All HLRs are designated DAL A and require thorough verification. (DO-178C §5.1.3)

| HLR ID       | Shall Statement                                                                                                                                                                                                                                                                                           | Source SyRS            | DAL | Verification Method |
| :----------- | :-------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | :--------------------- | :-- | :------------------ |
| **SHT-HLR-001** | The software shall accurately acquire and manage environmental sensor data.                                                                                                                                                                                                                               | SHT-SyRS-001 §3.1      | A   | Test, Analysis      |
| **SHT-HLR-002** | The software shall provide precise control of the HVAC system based on user-defined parameters and environmental conditions.                                                                                                                                                                              | SHT-SyRS-001 §3.1      | A   | Test, Analysis      |
| **SHT-HLR-003** | The software shall present an intuitive and responsive local User Interface (UI) for configuration and monitoring.                                                                                                                                                                                        | SHT-SyRS-001 §3.1      | A   | Test, Review        |
| **SHT-HLR-004** | The software shall establish and maintain secure wireless communication with external systems.                                                                                                                                                                                                            | SHT-SyRS-001 §3.2      | A   | Test, Analysis      |
| **SHT-HLR-005** | The software shall reliably manage and persist system configuration and operational data.                                                                                                                                                                                                                | SHT-SRD-001 §2.2       | A   | Test, Review        |
| **SHT-HLR-006** | The software shall monitor system health and implement appropriate fault detection, handling, and reporting mechanisms to maintain safe operation.                                                                                                                                                        | SHT-PSAC-001 §5.2      | A   | Test, Analysis      |
| **SHT-HLR-007** | The software shall maintain accurate real-time clock (RTC) functionality for scheduling and logging purposes.                                                                                                                                                                                            | SHT-SRD-001 §2.2       | A   | Test, Analysis      |
| **SHT-HLR-008** | The software shall support Over-The-Air (OTA) firmware updates securely.                                                                                                                                                                                                                                | SHT-SRD-001 §2.2       | A   | Test, Analysis      |
| **SHT-HLR-009** | The software shall implement a Real-Time Operating System (RTOS) to manage concurrent tasks and ensure deterministic execution of time-critical functions.                                                                                                                                                | SHT-SRD-001 §3.2       | A   | Review, Analysis    |

# 8. Low-Level Requirements (LLRs)

Low-Level Requirements (LLRs) provide detailed, atomic, and verifiable statements that elaborate on the HLRs. These are primarily derived from the SHT-SRD-001 and further refined by the SHT-SDD-001, ensuring complete coverage for DAL A. (DO-178C §5.1.4)

| LLR ID          | Statement                                                                                                                                                                                                                                                                                                    | Derived From HLR | Verification Method |
| :-------------- | :----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | :--------------- | :------------------ |
| **SHT-LLR-001.1** | The Sensor Management Module shall poll the SHT31 sensor via I2C every 30 seconds to acquire temperature and humidity data.                                                                                                                                                                                 | SHT-HLR-001      | Test                |
| **SHT-LLR-001.2** | The Sensor Management Module shall apply a moving average filter with a window size of N=5 to raw temperature and humidity readings. (Derived from SHT-SDD-001 §4.1.3)                                                                                                                                     | SHT-HLR-001      | Test, Analysis      |
| **SHT-LLR-001.3** | The Sensor Management Module shall detect SHT31 sensor communication errors (e.g., NACK on I2C) and report them to the System Management Module.                                                                                                                                                           | SHT-HLR-001      | Test                |
| **SHT-LLR-001.4** | The Sensor Management Module shall detect out-of-range temperature readings (e.g., < -40°C or > 85°C) and report them as faults.                                                                                                                                                                         | SHT-HLR-001      | Test                |
| **SHT-LLR-001.5** | The Sensor Management Module shall provide the latest filtered and validated temperature and humidity readings via a thread-safe API.                                                                                                                                                                      | SHT-HLR-001      | Test, Review        |
| **SHT-LLR-002.1** | The HVAC Control Module shall determine the required HVAC state (heating, cooling, off) based on the current temperature, setpoint, and operational mode (e.g., Auto, Heat, Cool).                                                                                                                           | SHT-HLR-002      | Test, Analysis      |
| **SHT-LLR-002.2** | The HVAC Control Module shall activate/deactivate 24VAC HVAC relays (heating, cooling, fan) according to the determined HVAC state.                                                                                                                                                                      | SHT-HLR-002      | Test                |
| **SHT-LLR-002.3** | The HVAC Control Module shall implement a configurable deadband for temperature control to prevent short cycling of the HVAC equipment.                                                                                                                                                                    | SHT-HLR-002      | Test                |
| **SHT-LLR-002.4** | The HVAC Control Module shall support a 7-day programmable schedule with up to 4 periods per day, each having distinct setpoints.                                                                                                                                                                           | SHT-HLR-002      | Test                |
| **SHT-LLR-003.1** | The UI Module shall render the current temperature, humidity, operational mode, and setpoint on the local display.                                                                                                                                                                                         | SHT-HLR-003      | Test                |
| **SHT-LLR-003.2** | The UI Module shall detect and process touch events from the display panel, translating them into system commands (e.g., setpoint adjustment, mode change).                                                                                                                                                  | SHT-HLR-003      | Test                |
| **SHT-LLR-003.3** | The UI Module shall implement a screen state machine to manage navigation between different UI screens (e.g., main screen, schedule screen, settings screen).                                                                                                                                              | SHT-HLR-003      | Test, Review        |
| **SHT-LLR-003.4** | The UI Module shall provide visual feedback for all user interactions (e.g., button press animation, setpoint change confirmation).                                                                                                                                                                      | SHT-HLR-003      | Test                |
| **SHT-LLR-004.1** | The Connectivity Module shall establish and maintain a Wi-Fi connection to the designated aircraft network.                                                                                                                                                                                                | SHT-HLR-004      | Test                |
| **SHT-LLR-004.2** | The Connectivity Module shall communicate with a cloud backend via MQTT, sending sensor data, HVAC status, and receiving control commands.                                                                                                                                                                 | SHT-HLR-004      | Test                |
| **SHT-LLR-004.3** | The Connectivity Module shall use TLS 1.2 or higher for all MQTT communication sessions.                                                                                                                                                                                                                 | SHT-HLR-004      | Test, Analysis      |
| **SHT-LLR-004.4** | The Connectivity Module shall provide Bluetooth Low Energy (BLE) connectivity for local commissioning and mobile application pairing.                                                                                                                                                                    | SHT-HLR-004      | Test                |
| **SHT-LLR-004.5** | The Connectivity Module shall synchronize the system's real-time clock using Network Time Protocol (NTP) at system startup and every 24 hours thereafter.                                                                                                                                                | SHT-HLR-004      | Test                |
| **SHT-LLR-005.1** | The Data Management Module shall store and retrieve system configuration parameters (e.g., Wi-Fi credentials, setpoints, schedules) in the MCU's Non-Volatile Memory (NVM).                                                                                                                                | SHT-HLR-005      | Test                |
| **SHT-LLR-005.2** | The Data Management Module shall implement data serialization and deserialization routines for NVM storage and network transmission, ensuring data integrity.                                                                                                                                            | SHT-HLR-005      | Test, Review        |
| **SHT-LLR-005.3** | The Data Management Module shall maintain an event log in NVM, recording critical system events, faults, and operational changes.                                                                                                                                                                       | SHT-HLR-005      | Test                |
| **SHT-LLR-006.1** | The System Management Module shall manage an independent hardware watchdog timer to detect and recover from software halts.                                                                                                                                                                              | SHT-HLR-006      | Test, Analysis      |
| **SHT-LLR-006.2** | The System Management Module shall implement a comprehensive fault handling strategy, including detection, logging, notification, and recovery (e.g., graceful shutdown, failsafe operation).                                                                                                               | SHT-HLR-006      | Test, Analysis      |
| **SHT-LLR-006.3** | The System Management Module shall perform power-on self-tests (POST) to verify critical hardware and software components at startup.                                                                                                                                                                    | SHT-HLR-006      | Test                |
| **SHT-LLR-006.4** | Upon detection of a critical fault (e.g., persistent sensor failure, internal communication error), the software shall transition the HVAC system to a predefined safe state (e.g., Off or lowest-risk mode).                                                                                               | SHT-HLR-006      | Test, Analysis      |
| **SHT-LLR-008.1** | The Connectivity Module shall receive firmware updates via the OTA mechanism.                                                                                                                                                                                                                              | SHT-HLR-008      | Test                |
| **SHT-LLR-008.2** | The software shall verify the integrity and authenticity of received OTA firmware images using cryptographic signatures (e.g., ECDSA) before initiating an update.                                                                                                                                        | SHT-HLR-008      | Test, Analysis      |
| **SHT-LLR-008.3** | The software shall implement a rollback mechanism to the previous firmware version in case of a failed OTA update or post-update boot failure.                                                                                                                                                             | SHT-HLR-008      | Test, Analysis      |
| **SHT-LLR-009.1** | All inter-task communication within the RTOS shall exclusively utilize RTOS queues or semaphores for data exchange and synchronization. (Derived from SHT-SRD-001 §5.2)                                                                                                                                    | SHT-HLR-009      | Review, Analysis    |
| **SHT-LLR-009.2** | The software shall define and adhere to Worst-Case Execution Time (WCET) budgets for all DAL A tasks to ensure real-time determinism. (Derived from SHT-SDD-001 §2.2)                                                                                                                                      | SHT-HLR-009      | Analysis            |

# 9. Interface Requirements

Interface requirements define how the SHT-1000 software interacts with its hardware, other software components, and external systems. These are critical for DAL A to ensure proper integration and reduce risks. (DO-178C §5.1.5)

## 9.1 Hardware Interfaces

The software shall interface with the following hardware components:

| LLR ID          | Interface | Description                                                                                                                                      | Protocol/Type   | DAL |
| :-------------- | :-------- | :----------------------------------------------------------------------------------------------------------------------------------------------- | :-------------- | :-- |
| **SHT-LLR-IF-HW-001** | SHT31 Sensor    | Acquire temperature and humidity data.                                                                                                           | I2C (address [TBD])  | A   |
| **SHT-LLR-IF-HW-002** | HVAC Relays     | Control 24VAC HVAC equipment (heating, cooling, fan).                                                                                          | Digital GPIO Output | A   |
| **SHT-LLR-IF-HW-003** | Touchscreen Display | Render UI elements and detect touch inputs.                                                                                                      | SPI / Parallel RGB + I2C Touch Controller | A   |
| **SHT-LLR-IF-HW-004** | NVM (e.g., internal Flash/EEPROM) | Store system configuration, schedules, and event logs.                                                                                   | Internal MCU Interface | A   |
| **SHT-LLR-IF-HW-005** | Wi-Fi/BLE Module (ESP32-S3) | Communicate wirelessly with external devices and networks.                                                                                       | UART / SPI / Internal | A   |
| **SHT-LLR-IF-HW-006** | Hardware Watchdog | Periodically refresh the independent hardware watchdog to prevent system resets.                                                                 | Digital GPIO Output | A   |
| **SHT-LLR-IF-HW-007** | Power Management Unit | Monitor power supply status and manage power-saving modes.                                                                                       | Analog Input / Digital GPIO | A   |

## 9.2 Software Interfaces

The software shall define and adhere to interfaces between its internal modules and external software components.

| LLR ID          | Interface         | Description                                                                                                                                                  | Type/Mechanism             | DAL |
| :-------------- | :---------------- | :----------------------------------------------------------------------------------------------------------------------------------------------------------- | :------------------------- | :-- |
| **SHT-LLR-IF-SW-001** | RTOS Services     | All tasks shall utilize RTOS services (e.g., tasks, queues, semaphores, mutexes, timers) for concurrent execution and inter-task communication.             | RTOS API                   | A   |
| **SHT-LLR-IF-SW-002** | HAL API           | The Application and Middleware Layers shall interface with hardware through the Hardware Abstraction Layer (HAL) API.                                      | C API (SHT-SDD-001 §3.1)   | A   |
| **SHT-LLR-IF-SW-003** | Sensor Manager API | Provides validated sensor readings and sensor fault status to other modules.                                                                               | C API (e.g., `Sensor_GetReadings()`) | A   |
| **SHT-LLR-IF-SW-004** | HVAC Control API  | Receives control parameters (setpoints, modes) and provides HVAC status.                                                                                     | C API (e.g., `HVAC_SetMode()`) | A   |
| **SHT-LLR-IF-SW-005** | UI Manager API    | Receives data for display, provides user inputs to application logic, and manages screen transitions.                                                    | C API (e.g., `UI_UpdateScreen()`) | A   |
| **SHT-LLR-IF-SW-006** | Connectivity API  | Provides methods for sending/receiving data over Wi-Fi/BLE/MQTT and receiving NTP time updates.                                                          | C API (e.g., `Net_SendMQTT()`) | A   |
| **SHT-LLR-IF-SW-007** | Data Manager API  | Provides methods for storing and retrieving persistent data from NVM and accessing event logs.                                                           | C API (e.g., `NVM_ReadConfig()`) | A   |
| **SHT-LLR-IF-SW-008** | System Manager API | Provides methods for fault reporting, system status queries, and initiating system actions (e.g., reset, safe state).                                    | C API (e.g., `Sys_ReportFault()`) | A   |

## 9.3 Data Interfaces

The software shall manage and process the following key data interfaces:

| LLR ID          | Interface       | Description                                                                                                                                                                                                                                                         | Format/Protocol    | DAL |
| :-------------- | :-------------- | :------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ | :----------------- | :-- |
| **SHT-LLR-IF-DA-001** | Environmental Data | Temperature (°C) and Humidity (%).                                                                                                                                                                                                                                  | Float (IEEE 754)   | A   |
| **SHT-LLR-IF-DA-002** | HVAC Control Data | Setpoint (°C), operational mode (e.g., Heat, Cool, Auto, Off), fan mode (e.g., Auto, On).                                                                                                                                                                         | Integer, Enum      | A   |
| **SHT-LLR-IF-DA-003** | Schedule Data     | Weekly schedule with daily periods, including start time and target setpoints.                                                                                                                                                                                      | Structure/Array of Structures | A   |
| **SHT-LLR-IF-DA-004** | Configuration Data | Wi-Fi credentials, deadband settings, display brightness, time zone, calibration offsets.                                                                                                                                                                           | Various (String, Integer, Float) | A   |
| **SHT-LLR-IF-DA-005** | MQTT Messages     | JSON-formatted messages for sensor readings, HVAC status, control commands, and fault notifications. Messages shall adhere to a defined schema. (Derived from SHT-PSAC-001 §5.2)                                                                                   | JSON (UTF-8) over MQTT | A   |
| **SHT-LLR-IF-DA-006** | NTP Time Data     | Network Time Protocol packets for time synchronization.                                                                                                                                                                                                             | NTP (UDP)          | A   |
| **SHT-LLR-IF-DA-007** | Firmware Image    | Encrypted and digitally signed binary image for Over-The-Air (OTA) updates.                                                                                                                                                                                         | Binary (Signed)    | A   |
| **SHT-LLR-IF-DA-008** | Event Log Data    | Timestamped records of system events, faults, mode changes, and critical operations, stored in NVM.                                                                                                                                                               | Structure (Timestamp, EventID, Data) | A   |

# 10. Safety Requirements

Given the DAL A classification, the following safety-related requirements are paramount for the SHT-1000 software to ensure the airworthiness of the ojs aircraft. These requirements are derived from the system-level safety assessment and hazard analysis, and are tightly linked to SHT-HLR-006. (DO-178C §5.1.7)

| LLR ID          | Statement                                                                                                                                                                                                                                                                                                                                                           | Derived From HLR | Verification Method |
| :-------------- | :------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ | :--------------- | :------------------ |
| **SHT-LLR-SF-001** | The software shall continuously monitor the operational status of all critical sensors (e.g., SHT31, power input) and internal software tasks (e.g., via RTOS watchdog or task supervision).                                                                                                                                                                         | SHT-HLR-006      | Test, Analysis      |
| **SHT-LLR-SF-002** | Upon detection of a sensor failure (e.g., `SHT-LLR-001.3`, `SHT-LLR-001.4`), the software shall: a) Log the fault, b) Display a clear error message on the UI, c) Transmit a fault notification via MQTT, and d) Implement a predefined failsafe mode for HVAC control (e.g., turn off HVAC, maintain last known good state for a limited time).                   | SHT-HLR-006      | Test, Analysis      |
| **SHT-LLR-SF-003** | In the event of an unrecoverable software error or hardware watchdog timeout, the software shall ensure that all HVAC relays are de-energized to prevent unintended operation of aircraft environmental systems.                                                                                                                                                     | SHT-HLR-006      | Test, Analysis      |
| **SHT-LLR-SF-004** | The software shall periodically (e.g., every 10 seconds) verify the integrity of critical configuration data stored in NVM using a Cyclic Redundancy Check (CRC) or equivalent mechanism. If integrity is compromised, default safe values shall be used, and a fault logged.                                                                                     | SHT-HLR-005, SHT-HLR-006 | Test, Analysis      |
| **SHT-LLR-SF-005** | The software shall implement a 'guard time' or minimum off-time for HVAC compressor relays to prevent damage to equipment due to rapid cycling, which could lead to HVAC system failure.                                                                                                                                                                            | SHT-HLR-002      | Test, Analysis      |
| **SHT-LLR-SF-006** | All user inputs for safety-critical parameters (e.g., HVAC mode, emergency override) shall require explicit confirmation from the user through the UI to prevent accidental changes.                                                                                                                                                                                | SHT-HLR-003      | Test, Review        |
| **SHT-LLR-SF-007** | The software shall restrict the maximum and minimum temperature setpoints to ensure passenger comfort and safety within the ojs aircraft, preventing extreme temperature settings (e.g., Max 30°C, Min 15°C).                                                                                                                                                        | SHT-HLR-002      | Test, Review        |
| **SHT-LLR-SF-008** | The software shall ensure that no single point of failure in software logic can lead to a hazardous condition, particularly concerning the erroneous activation or deactivation of HVAC equipment. (Achieved through robust design, fault isolation, and defensive programming for DAL A).                                                                          | SHT-HLR-006      | Analysis            |

# 11. Requirements Traceability Matrix

This section provides a sample of the Requirements Traceability Matrix (RTM), demonstrating the linkage between High-Level Requirements (HLRs), Low-Level Requirements (LLRs), and their corresponding Verification Test Cases. A complete RTM will be maintained dynamically during the development and verification phases. (DO-178C §11.9)

| HLR ID       | LLR ID(s)                                   | Test Case ID (Example) |
| :----------- | :------------------------------------------ | :--------------------- |
| SHT-HLR-001  | SHT-LLR-001.1, SHT-LLR-001.2, SHT-LLR-001.3, SHT-LLR-001.4, SHT-LLR-001.5 | TC-SHT-SEN-001, TC-SHT-SEN-002, TC-SHT-SEN-003, TC-SHT-SEN-004, TC-SHT-SEN-005 |
| SHT-HLR-002  | SHT-LLR-002.1, SHT-LLR-002.2, SHT-LLR-002.3, SHT-LLR-002.4 | TC-SHT-HVAC-001, TC-SHT-HVAC-002, TC-SHT-HVAC-003, TC-SHT-HVAC-004 |
| SHT-HLR-003  | SHT-LLR-003.1, SHT-LLR-003.2, SHT-LLR-003.3, SHT-LLR-003.4 | TC-SHT-UI-001, TC-SHT-UI-002, TC-SHT-UI-003, TC-SHT-UI-004 |
| SHT-HLR-004  | SHT-LLR-004.1, SHT-LLR-004.2, SHT-LLR-004.3, SHT-LLR-004.4, SHT-LLR-004.5 | TC-SHT-CONN-001, TC-SHT-CONN-002, TC-SHT-CONN-003, TC-SHT-CONN-004, TC-SHT-CONN-005 |
| SHT-HLR-005  | SHT-LLR-005.1, SHT-LLR-005.2, SHT-LLR-005.3 | TC-SHT-DATA-001, TC-SHT-DATA-002, TC-SHT-DATA-003 |
| SHT-HLR-006  | SHT-LLR-006.1, SHT-LLR-006.2, SHT-LLR-006.3, SHT-LLR-006.4 | TC-SHT-SYS-001, TC-SHT-SYS-002, TC-SHT-SYS-003, TC-SHT-SYS-004 |
| SHT-HLR-008  | SHT-LLR-008.1, SHT-LLR-008.2, SHT-LLR-008.3 | TC-SHT-OTA-001, TC-SHT-OTA-002, TC-SHT-OTA-003 |
| SHT-HLR-009  | SHT-LLR-009.1, SHT-LLR-009.2                | TC-SHT-RTOS-001, TC-SHT-RTOS-002 |
| SHT-HLR-006 (Safety) | SHT-LLR-SF-001, SHT-LLR-SF-002, SHT-LLR-SF-003, SHT-LLR-SF-004, SHT-LLR-SF-005, SHT-LLR-SF-006, SHT-LLR-SF-007, SHT-LLR-SF-008 | TC-SHT-SAF-001, TC-SHT-SAF-002, TC-SHT-SAF-003, TC-SHT-SAF-004, TC-SHT-SAF-005, TC-SHT-SAF-006, TC-SHT-SAF-007, TC-SHT-SAF-008 |

# 12. Derived Requirements

Derived requirements are those software requirements that are not directly traceable to higher-level system requirements but are necessitated by the chosen design, architecture, or specific implementation details to meet the overall system objectives, particularly for DAL A. These requirements are generated during the software requirements and design processes. (DO-178C §5.1.5.c, §6.2.1.a)

| Derived Req ID | Statement                                                                                                                                                                                                                                      | Rationale                                                                                                                                                                                                                                                                     |
| :------------- | :--------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | :---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| **SHT-DR-001** | The software shall enforce mutual exclusion for access to shared data structures used by multiple RTOS tasks.                                                                                                                                     | Derived from SHT-HLR-009 (RTOS usage) and SHT-SRD-001 §5.2 (inter-task communication). Essential for preventing data corruption in a concurrent DAL A environment.                                                                                                                |
| **SHT-DR-002** | The Connectivity Module (ESP32-S3) shall implement a hardware-accelerated cryptographic engine for TLS and digital signature verification.                                                                                                         | Derived from SHT-LLR-004.3 and SHT-LLR-008.2. Ensures efficient and secure cryptographic operations, crucial for performance and security in a DAL A system, leveraging ESP32-S3 hardware capabilities.                                                                         |
| **SHT-DR-003** | The UI Module shall implement robust input validation for all user-configurable settings to prevent erroneous or malicious data entry from affecting system operation.                                                                            | Derived from SHT-HLR-003 and SHT-HLR-006 (Safety). Prevents invalid data from propagating into critical control logic, especially important for DAL A.                                                                                                                             |
| **SHT-DR-004** | The software shall implement a 'heartbeat' mechanism for inter-MCU communication between the STM32H743 and ESP32-S3 to detect communication failures.                                                                                             | Derived from SHT-HLR-004 and SHT-HLR-006. Ensures the health of the dual-MCU architecture by promptly identifying communication breakdowns, allowing for appropriate fault handling.                                                                                             |
| **SHT-DR-005** | The software shall incorporate redundant storage (e.g., dual-bank flash, wear leveling) for critical NVM configuration data to mitigate the risk of data loss or corruption over time.                                                              | Derived from SHT-HLR-005 and SHT-LLR-SF-004. Enhances the reliability and integrity of persistent data storage, which is critical for system operation and safety, especially for DAL A.                                                                                        |
| **SHT-DR-006** | The software shall use a static memory allocation scheme, avoiding dynamic memory allocation (malloc/free) in the operational software path to ensure deterministic memory usage and prevent memory leaks/fragmentation.                              | Derived from DAL A requirements for deterministic behavior and resource management. Essential for predictable performance and avoiding potential runtime failures in a high-assurance system.                                                                                       |
| **SHT-DR-007** | The software shall implement a detailed system health status reporting mechanism to the System Management Module, consolidating status from all sub-modules (e.g., sensor health, HVAC relay status, communication link status).                         | Derived from SHT-HLR-006. Provides a centralized, comprehensive view of system health, enabling effective fault diagnosis, reporting, and management, as required for DAL A.                                                                                                   |
| **SHT-DR-008** | The software shall perform input range checking and sanity checks on all data received from external sources (e.g., MQTT commands, BLE configurations) before applying them to internal system states.                                                  | Derived from SHT-HLR-004 and SHT-HLR-006. Essential for defending against corrupted or malicious external inputs, which could lead to unsafe operation in a DAL A system.                                                                                                       |