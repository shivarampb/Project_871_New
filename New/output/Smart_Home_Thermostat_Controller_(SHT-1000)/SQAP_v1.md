---
document: SQAP
version: 1
approved_at: "2026-04-26T10:28:19.920772"
session: "b113fe46-f0eb-4bd0-a85b-015379a74ee6"
---

# Software Quality Assurance Plan (SQAP)

## Smart Home Thermostat Controller (SHT-1000)

**Document ID:** SHT-SQAP-001
**Revision:** [Project Specific – To Be Completed]
**Date:** [Project Specific – To Be Completed]
**Project:** Smart Home Thermostat Controller (SHT-1000)
**Developer:** dfew
**Certification Authority:** dfe
**Aircraft:** ojs
**Design Assurance Level (DAL):** A

---

# 1. Purpose

This Software Quality Assurance Plan (SQAP) defines the activities, responsibilities, and procedures employed by dfew to assure the quality of the software for the Smart Home Thermostat Controller (SHT-1000) project. The primary purpose of this plan is to ensure that all software life cycle processes and products comply with the objectives of DO-178C, "Software Considerations in Airborne Systems and Equipment Certification," for Design Assurance Level (DAL) A software. This includes verifying adherence to all approved plans, standards, and specifications, as well as identifying, documenting, and tracking non-conformances. This SQAP addresses the objectives outlined in DO-178C §8 (Software Quality Assurance) and DO-178C §11.6 (Software Quality Assurance Accomplishments Summary).

# 2. Scope

The scope of this SQAP encompasses all software life cycle processes and products developed for the Smart Home Thermostat Controller (SHT-1000) system, which is designated as Design Assurance Level A (DAL A). This includes, but is not limited to, planning documents, requirements, design, code, test data, test procedures, verification results, configuration management records, and software life cycle environment configurations. All software quality assurance activities will be performed independently from the software development and verification teams to ensure objectivity and effectiveness. The activities defined herein are applicable throughout the entire software life cycle, from planning through post-certification support.

# 3. Reference Documents

| Document Title                                                                       | Document Number       | Revision     |
| :----------------------------------------------------------------------------------- | :-------------------- | :----------- |
| Plan for Software Aspects of Certification                                           | SHT-PSAC-001          | 1.0          |
| System Requirements Specification                                                    | SHT-SyRS-001          | 1.2          |
| Software Requirements Document                                                       | SHT-SRD-001           | 1.2          |
| Software Design Document                                                             | SHT-SDD-001           | 1.2          |
| Software Development Plan                                                            | SHT-SDP-001           | [TBD]        |
| Software Verification Plan                                                           | SHT-SVP-001           | [TBD]        |
| Software Configuration Management Plan                                               | SHT-SCMP-001          | [TBD]        |
| Software Quality Assurance Plan                                                      | SHT-SQAP-001          | [TBD]        |
| Software Code Standards                                                              | SHT-SCS-001           | [TBD]        |
| Software Tool Qualification Plan                                                     | SHT-STQP-001          | [TBD]        |
| Software Accomplishment Summary                                                      | SHT-SAS-001           | [TBD]        |
| RTCA DO-178C, Software Considerations in Airborne Systems and Equipment Certification | RTCA DO-178C          | Current      |
| RTCA DO-330, Software Tool Qualification Considerations                              | RTCA DO-330           | Current      |
| RTCA DO-331, Model-Based Development and Verification Supplement                     | RTCA DO-331           | Current      |
| RTCA DO-332, Object-Oriented Technology and Related Techniques Supplement            | RTCA DO-332           | Current      |
| RTCA DO-333, Formal Methods Supplement                                               | RTCA DO-333           | Current      |

# 4. Acronyms

| Acronym | Definition                                                               |
| :------ | :----------------------------------------------------------------------- |
| DAL     | Design Assurance Level                                                   |
| DER     | Designated Engineering Representative                                    |
| MC/DC   | Modified Condition / Decision Coverage                                   |
| PSAC    | Plan for Software Aspects of Certification                               |
| SCMP    | Software Configuration Management Plan                                   |
| SCS     | Software Code Standards                                                  |
| SDP     | Software Development Plan                                                |
| SDS     | Software Design Specification (Synonym for SDD)                          |
| SQA     | Software Quality Assurance                                               |
| SQAP    | Software Quality Assurance Plan                                          |
| SRS     | Software Requirements Specification (Synonym for SRD)                    |
| SVP     | Software Verification Plan                                               |
| SAS     | Software Accomplishment Summary                                          |
| SCI     | Software Configuration Index                                             |
| SECI    | Software Environment Configuration Index                                 |
| IVVR    | Integration Verification and Validation Report                           |
| SyRS    | System Requirements Specification                                        |
| SRD     | Software Requirements Document                                           |
| SDD     | Software Design Document                                                 |
| RTOS    | Real-Time Operating System                                               |
| I/O     | Input/Output                                                             |
| HVAC    | Heating, Ventilation, and Air Conditioning                               |
| NVM     | Non-Volatile Memory                                                      |
| UI      | User Interface                                                           |
| BLE     | Bluetooth Low Energy                                                     |
| MQTT    | Message Queuing Telemetry Transport                                      |
| NTP     | Network Time Protocol                                                    |
| OTA     | Over-The-Air                                                             |
| MCU     | Microcontroller Unit                                                     |
| HAL     | Hardware Abstraction Layer                                               |
| BSP     | Board Support Package                                                    |
| TBD     | To Be Determined                                                         |
| TQL     | Tool Qualification Level                                                 |
| WCET    | Worst-Case Execution Time                                                |

# 5. SQA Organisation

The Software Quality Assurance function for the SHT-1000 project is an independent organization reporting directly to dfew Project Management, ensuring separation from the software development and verification teams. This independence ensures objectivity in assessing software life cycle processes and products.

| Role               | Responsibility                                                                                                                                                                                                                                | Reporting Line        |
| :----------------- | :-------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | :-------------------- |
| SQA Manager        | Overall management and oversight of all SQA activities. Approves SQA Plans, audit schedules, and non-conformance dispositions. Ensures SQA personnel are adequately trained and have necessary resources. Reviews and approves SQA records.      | dfew Project Director |
| SQA Lead Engineer  | Plans, schedules, and executes SQA audits and reviews. Manages non-conformance tracking and resolution. Prepares SQA reports. Acts as the primary SQA interface with development, verification, and configuration management teams.               | SQA Manager           |
| SQA Engineer       | Conducts detailed audits and reviews of software life cycle processes and products. Documents audit findings, non-conformances, and verification of corrective actions. Assists in preparing SQA reports.                                     | SQA Lead Engineer     |

DO-178C §8.1.1 states that the Software Quality Assurance organization should be independent of the software development organization. This organizational structure ensures that the SQA team can objectively monitor and evaluate compliance without undue influence from development pressures.

# 6. SQA Activities

Software Quality Assurance activities are performed throughout the software life cycle to ensure compliance with DO-178C objectives for DAL A. These activities include process audits, product reviews, and audits of Stages of Involvement (SOI) by the Certification Authority (dfe).

## 6.1 Process Audits

Process audits verify that the software life cycle processes adhere to the approved plans, standards, and procedures (e.g., SDP, SVP, SCMP, SCS). Audits confirm that personnel are trained, tools are used correctly, and activities are performed as defined. DO-178C §8.2.1 emphasizes the need for an independent software quality assurance function to audit compliance with software plans and standards.

| Audit Type                                      | Frequency                                                                                               | Trigger                                                                                                                                                               |
| :---------------------------------------------- | :------------------------------------------------------------------------------------------------------ | :-------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Planning Documents Audit (PSAC, SDP, SVP, SCMP, SQAP, STQP, SCS) | Annually, or upon significant revision of a plan.                                                       | Approval of new or revised planning document. Prior to major life cycle phase commencement.                                                                             |
| Requirements Process Audit                      | Prior to formal baseline of SHT-SRD-001. Periodically during requirements definition and maintenance.   | Completion of SHT-SRD-001 (or significant revisions). Major change requests to requirements.                                                                           |
| Design Process Audit                            | Prior to formal baseline of SHT-SDD-001. Periodically during design definition and maintenance.         | Completion of SHT-SDD-001 (or significant revisions). Design reviews for critical modules.                                                                              |
| Coding Process Audit                            | Periodically during implementation. Prior to formal code baseline.                                      | Completion of significant code modules. Random sampling of code prior to unit/integration testing. Final code freeze.                                                     |
| Integration Process Audit                       | Periodically during integration. Prior to formal integration test baseline.                             | Completion of major integration builds. Review of integration procedures and results.                                                                                   |
| Verification Process Audit                      | Prior to formal baseline of SHT-SVP-001 and IVVR. Periodically during testing and review activities.    | Completion of verification test cases/procedures. Closure of major verification phases (e.g., unit test complete, integration test complete).                          |
| Configuration Management Process Audit          | Bi-annually, or upon significant changes to SCMP or CM toolchain.                                       | Post-baseline activities (e.g., change request processing, software load configuration, release process).                                                               |
| Problem Reporting & Resolution Process Audit    | Quarterly, or as needed based on anomaly rates.                                                         | Significant increase in problem reports. Prior to major software releases.                                                                                              |
| Tool Qualification Process Audit (DO-330)       | As defined in SHT-STQP-001. Prior to tool usage for DAL A.                                              | Qualification of new development/verification tools. Update/upgrade of qualified tools.                                                                                 |
| Software Life Cycle Environment Audit           | Annually, or upon significant changes to the development/verification environment.                        | Baseline of SECI. Introduction of new hardware/software components in the environment.                                                                                  |

## 6.2 Product Reviews

SQA conducts independent reviews of software life cycle products for completeness, consistency, correctness, traceability, and adherence to standards. Product reviews are essential for identifying defects early in the life cycle, reducing the cost of rework. For DAL A, rigorous review of all artifacts is critical (DO-178C Table A-2, Objectives 1, 3, 5, 7, 9, 11, 13, 15