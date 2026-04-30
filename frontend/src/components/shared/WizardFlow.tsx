/**
 * WizardFlow — Document Intake pipeline.
 * No breadcrumb/step-indicator shown.
 * Every step has rich aerospace SVG illustrations.
 */
import { useState, useRef } from 'react'
import {
  Play, RotateCcw, ChevronLeft,
  CheckSquare, Square, CheckCircle2, Circle,
  Cpu, Code2, Upload, FileText, X, Loader2,
  CheckCircle, AlertCircle, SkipForward, MessageCircle, Shield, Settings2,
} from 'lucide-react'
import {
  DocId, Standard, DOC_TITLES,
  STAGE1_DOCS, STAGE4_DOCS,
  HW_PLANNING_DOCS, HW_STAGE4_DOCS,
} from '../../types/document'
import { useDocumentStore } from '../../store/documentStore'
import { useSessionStore }  from '../../store/sessionStore'
import { useProjectStore }  from '../../store/projectStore'
import { TEMPLATES, Template } from '../../data/templates'
import { SectionChat }      from '../chat/SectionChat'

type StageKey = 'stage1' | 'stage4' | 'planning'
interface DocGroup { id: string; label: string; docs: DocId[] }

const INPUT_DEPS: Partial<Record<string, string[]>> = {
  PSAC: ['SyRS', 'SRD', 'SDD', 'SSA'],
  SDP:  ['SyRS'],
  SVP:  ['SyRS'],
  SQAP: ['SyRS'],
}
const INPUT_DOC_INFO: Record<string, { title: string; field: string; accept: string }> = {
  SyRS: { title: 'System Requirements Specification', field: 'syrs', accept: '.pdf,.doc,.docx,.txt' },
  SRD:  { title: 'System Requirements Document',      field: 'srd',  accept: '.pdf,.doc,.docx,.txt' },
  SDD:  { title: 'System Design Document',            field: 'sdd',  accept: '.pdf,.doc,.docx,.txt' },
  SSA:  { title: 'Software / System Architecture',      field: 'ssa',  accept: '.pdf,.doc,.docx,.txt' },
}
function getRequiredInputDocs(docs: DocId[]): string[] {
  const needed = new Set<string>()
  docs.forEach(d => INPUT_DEPS[d]?.forEach(inp => needed.add(inp)))
  return [...needed]
}
function getStages(std: Standard): { id: StageKey; label: string; desc: string; num: string }[] {
  if (std === 'DO-178C') return [
    { id: 'stage1', label: 'Stage 1 — Planning & Development', desc: 'Planning, development & verification documents', num: '①' },
    { id: 'stage4', label: 'Stage 4 — Certification',          desc: 'Certification completion documents',            num: '④' },
  ]
  return [
    { id: 'planning', label: 'Planning',  desc: 'Hardware planning documents',  num: '①' },
    { id: 'stage4',   label: 'Stage 4',   desc: 'Hardware completion documents', num: '④' },
  ]
}
function getDocGroups(std: Standard, stage: StageKey): DocGroup[] {
  if (std === 'DO-178C') {
    if (stage === 'stage1') return [{ id: 'sw-s1', label: 'Stage 1 Documents', docs: STAGE1_DOCS }]
    return [{ id: 'sw-s4', label: 'Stage 4 Documents', docs: STAGE4_DOCS }]
  }
  if (stage === 'planning') return [{ id: 'hw-plan', label: 'Planning Documents', docs: HW_PLANNING_DOCS }]
  return [{ id: 'hw-s4', label: 'Stage 4 Documents', docs: HW_STAGE4_DOCS }]
}


// ─── Wizard template options ─────────────────────────────────────────────────

interface WizardTemplate { id: string; name: string; standard: 'DO-178C' | 'DO-254'; stage: StageKey; desc: string; docCount: number }
const WIZARD_TEMPLATES: WizardTemplate[] = [
  {
    id: 'TPL-SW-S1', name: 'DO-178C Stage 1 Full Suite', standard: 'DO-178C', stage: 'stage1',
    desc: 'All Stage 1 planning & development docs: PSAC, SDP, SVP, SQAP, SCMP, SRS, SDS',
    docCount: 7,
  },
  {
    id: 'TPL-SW-S4', name: 'DO-178C Stage 4 Certification Suite', standard: 'DO-178C', stage: 'stage4',
    desc: 'All Stage 4 certification completion docs: SCS, SAS, SECI, SCI, IVVR',
    docCount: 5,
  },
  {
    id: 'TPL-HW-PL', name: 'DO-254 Planning Suite', standard: 'DO-254', stage: 'planning',
    desc: 'All hardware planning docs: PHAC, HDP, HVVP, HCMP, HQAP, HRS, HDS',
    docCount: 7,
  },
  {
    id: 'TPL-HW-S4', name: 'DO-254 Completion Suite', standard: 'DO-254', stage: 'stage4',
    desc: 'All hardware completion docs: HArS, HAS, HECI, HCI',
    docCount: 4,
  },
]


// ─── Template Placeholder Question Map ──────────────────────────────────────
// Maps [TOKEN] placeholders found in templates to questions for the user.
// Tokens that map to shared project_info fields are excluded (asked separately).

/** Tokens that are already covered by standard project_info fields → skip */
const COVERED_TOKENS = new Set([
  'PROJECT_NAME','DAL_LEVEL','CERT_AUTHORITY','AIRCRAFT_TYPE','DEV_ORG',
  'LANGUAGE','LANGUAGE_STD','COMPILER','COMPILER_VERSION','COMPILER_NAME',
  'PROCESSOR','OS_VERSION','RTOS_VERSION','RTOS_NAME',
  // doc-reference placeholders (auto-filled from doc list)
  'PSAC_STATUS','PSAC_VER','SDP_STATUS','SDP_VER','SVP_STATUS','SVP_VER',
  'SQAP_STATUS','SQAP_VER','SCMP_STATUS','SCMP_VER','SRS_STATUS','SRS_VER',
  'SDS_STATUS','SDS_VER','SCS_STATUS','SCS_VER','IVVR_STATUS','IVVR_VER',
  'SAS_STATUS','SAS_VER','SECI_STATUS','SECI_VER','SCI_STATUS','SCI_VER',
  'PHAC_STATUS','PHAC_VER','HDP_STATUS','HDP_VER','HVVP_STATUS','HVVP_VER',
  'HCMP_STATUS','HCMP_VER','HQAP_STATUS','HQAP_VER','HRS_STATUS','HRS_VER',
  'HDS_STATUS','HDS_VER','HARS_STATUS','HARS_VER','HVR_STATUS','HVR_VER',
  // numeric auto-fill placeholders (filled at cert time, not upfront)
  'TC_TOTAL','TC_PASSED','TC_FAILED','TC_PCT','HLR_COUNT','LLR_COUNT',
  'STMT_COV','DEC_COV','MCDC_COV','COVERAGE_RESULT','COVERAGE_ID',
  'A1_SCORE','A1_TOTAL','A2_SCORE','A2_TOTAL','A3_SCORE','A3_TOTAL',
  'A4_SCORE','A4_TOTAL','A7_SCORE','A7_TOTAL','COV_ID','COV_STATUS',
  'PR_TOTAL','PR_CLOSED','PR_PCT','WAIVERS','DEVIATION_COUNT','FINDING_COUNT',
  'OPEN_ITEMS_COUNT','DEACT_LINES','INT_TC_COUNT','ATP_IDS','ATP_STATUS',
  // memory/hardware numeric (filled from design, not user input)
  'FLASH_BASE','FLASH_END','FLASH_SIZE','RAM_BASE','RAM_END','RAM_SIZE',
  'NVRAM_BASE','NVRAM_END','NVRAM_SIZE','CPU_BUDGET','MEM_BUDGET',
  // auto-resolved from context
  'SW_VERSION','SW_PART_NUMBER','SW_SIZE','SW_CRC','BUILD_VERSION',
  'HW_PART_NUMBER','HW_HASH','PCB_PART_NUMBER','PCB_VERSION',
  'CIN_ID','HW_CIN_ID','HW_STD_ID','DELIVERY_DATE','DELIVERY_MEDIA',
  'CERT_DATE','PLAN_DATES','DEV_DATES','VER_DATES','DESIGN_DATE',
  'REQ_DATE','PROTO_DATE','PROC_TIME','MIN_SLACK',
])

interface TemplateQuestion {
  token:    string   // e.g. "IDE_TOOL"
  label:    string   // e.g. "IDE & Debug Tools"
  question: string
  optional: boolean
}

/** Map of important template tokens to human-readable questions */
const PLACEHOLDER_QUESTION_MAP: Record<string, Omit<TemplateQuestion, 'token'>> = {
  // Development environment
  IDE_TOOL:              { label: 'IDE & Debug Tools',           optional: false, question: 'What IDE and debug tools are used? (e.g. Eclipse CDT 2023-12 + Lauterbach TRACE32, IAR Embedded Workbench 9.40)' },
  VCS_TOOL:              { label: 'Version Control System',      optional: false, question: 'What version control system and tool are used? (e.g. Git + GitLab CE 16.0, SVN 1.14, PTC Integrity 11.1)' },
  BUILD_SYSTEM:          { label: 'Build System',                optional: false, question: 'What build system or build tool is used? (e.g. CMake 3.27 + Ninja, GNU Make 4.3, custom Makefile)' },
  REQ_TOOL:              { label: 'Requirements Management Tool',optional: false, question: 'What requirements management tool is used? (e.g. IBM DOORS 9.7, PTC Integrity, Polarion ALM, Excel-based)' },
  // Verification & testing
  TEST_FRAMEWORK:        { label: 'Test Framework / Harness',    optional: false, question: 'What test framework or test harness is used? (e.g. VectorCAST 2023.SP3, LDRA TBvision 9.8, custom Unity framework)' },
  COVERAGE_TOOL:         { label: 'Coverage Measurement Tool',   optional: false, question: 'What structural coverage measurement tool is used? (e.g. VectorCAST 2023, BullseyeCoverage 8.3, LDRA, gcov)' },
  COVERAGE_ANALYSER:     { label: 'Coverage Analyser',           optional: true,  question: 'What coverage analyser tool is used? (e.g. VectorCAST, LDRA, BullseyeCoverage)' },
  STATIC_ANALYSIS_TOOL:  { label: 'Static Analysis Tool',        optional: false, question: 'What static analysis tool is used? (e.g. PC-lint Plus 2.0, Polyspace Code Prover R2023b, CodeSonar 7.3, Coverity 2023)' },
  STATIC_TOOL:           { label: 'Static Analysis Tool',        optional: true,  question: 'What static analysis tool is used for code verification? (e.g. PC-lint Plus, Polyspace, CodeSonar)' },
  TARGET_HW:             { label: 'Test / Target Hardware',      optional: false, question: 'What target hardware or test rig is used for software testing? (e.g. DP-AVX-2024 board, HIL rig HC-01, QEMU emulator)' },
  SIMULATOR:             { label: 'Software Simulator',          optional: true,  question: 'What software simulator is used for unit testing? (e.g. QEMU 8.0, custom x86 host build, Simics 6.0)' },
  // Standards & coding rules
  CODING_STANDARD:       { label: 'Coding Standard',             optional: false, question: 'Which coding standard is applied? (e.g. MISRA-C:2012, JSF AV C++ Rev. C, AUTOSAR C++14, HIS Metrics)' },
  NAMING_CONVENTION:     { label: 'Naming Convention',           optional: true,  question: 'What naming convention is used for variables/functions? (e.g. Hungarian notation, camelCase, SCREAMING_SNAKE for constants)' },
  NAMING_CONVENTIONS_DETAIL: { label: 'Naming Conventions Detail', optional: true, question: 'Describe the detailed naming conventions (e.g. module_FunctionName(), g_globalVar, c_constant)' },
  // Process
  MODEL_TYPE:            { label: 'Lifecycle Model',             optional: false, question: 'What software lifecycle model is used? (e.g. V-model with formal gate reviews, incremental, modified waterfall)' },
  FUNCTIONS:             { label: 'Software Functions',          optional: false, question: 'List the key functions this software performs. (e.g. route computation, terrain awareness, autopilot engage/disengage logic)' },
  FRAME_RATE:            { label: 'Cyclic Frame Rate (ms)',       optional: false, question: 'What is the cyclic executive frame rate in milliseconds? (e.g. 10ms outer loop / 5ms inner loop, 20ms)' },
  PARTITION_COUNT:       { label: 'Partition Count',             optional: true,  question: 'How many software partitions are used? (e.g. 3 partitions: Safety-Monitor / Navigation / Display)' },
  PARTITION_DESCRIPTIONS:{ label: 'Partition Descriptions',      optional: true,  question: 'Describe each software partition and its DAL level. (e.g. Partition 1: NAV-CORE DAL-A, Partition 2: DISPLAY DAL-C)' },
  IPC_MECHANISM:         { label: 'IPC Mechanism',               optional: true,  question: 'What inter-partition communication mechanism is used? (e.g. shared memory with semaphore, ARINC 653 sampling/queuing ports)' },
  PR_TOOL:               { label: 'Problem Report Tool',         optional: false, question: 'What problem reporting and change request tool is used? (e.g. JIRA 9.4, Bugzilla 5.0, PTC Integrity CR module, paper forms)' },
  NCR_TOOL:              { label: 'Non-Conformance Tool',        optional: true,  question: 'What non-conformance reporting (NCR) tool is used? (can be same as PR tool)' },
  QA_REPORTING_LINE:     { label: 'QA Reporting Line',           optional: true,  question: 'Who does the QA function report to? (e.g. Chief Engineer independent of Software Development Manager)' },
  AUDIT_FREQUENCY:       { label: 'QA Audit Frequency',         optional: false, question: 'What is the QA audit frequency and schedule? (e.g. bi-weekly process audits, formal gate audit at each phase)' },
  REGRESSION_STRATEGY:   { label: 'Regression Strategy',        optional: true,  question: 'What is the regression test strategy? (e.g. full suite on every build, risk-based selection after targeted changes)' },
  MAX_COMPLEXITY:        { label: 'Max Cyclomatic Complexity',   optional: true,  question: 'What is the maximum allowed cyclomatic complexity per function? (e.g. ≤10 per MISRA Advisory, ≤15 with QA approval)' },
  MAX_SLOC:              { label: 'Max Function Size (SLOC)',    optional: true,  question: 'What is the maximum allowed function size in source lines of code? (e.g. ≤200 SLOC)' },
  MAX_NESTING:           { label: 'Max Nesting Depth',           optional: true,  question: 'What is the maximum allowed nesting depth per function? (e.g. ≤4 levels)' },
  RETENTION_YEARS:       { label: 'Data Retention Period (yrs)', optional: true,  question: 'How many years beyond aircraft service life must data be retained? (e.g. 10 years, per company policy)' },
  // RTOS details
  RTOS_VENDOR:           { label: 'RTOS Vendor',                optional: true,  question: 'What is the RTOS vendor name? (e.g. Wind River, Green Hills, LynuxWorks, FreeRTOS / AWS)' },
  RTOS_TAS:              { label: 'RTOS Time & Space Partition', optional: true,  question: 'Does the RTOS provide time and space partitioning (ARINC 653)? (Yes/No and product name)' },
  // DO-254 hardware
  HDL_LANGUAGE:          { label: 'HDL Language',               optional: false, question: 'What HDL language is used for hardware design? (e.g. VHDL 2008, Verilog-2005, SystemVerilog IEEE 1800-2017)' },
  SYNTH_TOOL:            { label: 'Synthesis Tool',             optional: false, question: 'What FPGA synthesis / implementation tool is used? (e.g. Xilinx Vivado 2023.2, Intel Quartus Prime Pro 22.4, Synopsys DC G-2012)' },
  SIM_TOOL:              { label: 'HDL Simulator',              optional: false, question: 'What HDL simulator is used for hardware verification? (e.g. ModelSim 10.7e, Questa Advanced Simulator 2022.3, Vivado Sim)' },
  FPGA_TARGET:           { label: 'FPGA Target Device',         optional: false, question: 'What is the FPGA target device (full part number)? (e.g. Xilinx Virtex-7 XC7V485T-2FFG1157C, Intel Cyclone V 5CEFA9F23I7)' },
  PCB_TOOL:              { label: 'PCB Design Tool',            optional: true,  question: 'What PCB design tool is used? (e.g. Altium Designer 23.8, Cadence Allegro 17.4, Mentor PADS Professional)' },
  PCB_VAULT:             { label: 'PCB Component Library',      optional: true,  question: 'What component library or vault is used for PCB design? (e.g. company vault, IPC-7351 footprints)' },
  DESIGN_METHODOLOGY:    { label: 'HW Design Methodology',      optional: true,  question: 'What hardware design methodology is followed? (e.g. top-down HDL, schematic-first, IP-based integration)' },
  LOGIC_ANALYSER:        { label: 'Logic Analyser',             optional: true,  question: 'What logic analyser or debug tool is used for hardware testing? (e.g. Lauterbach TRACE32, Xilinx ILA, Keysight)' },
  PATTERN_GEN:           { label: 'Test Pattern Generator',     optional: true,  question: 'What test pattern generation tool is used? (e.g. custom VHDL testbench, Python-based, Cocotb framework)' },
  CLK_FREQ:              { label: 'Clock Frequency (MHz)',       optional: true,  question: 'What is the primary clock frequency of the FPGA/hardware? (e.g. 100 MHz, 200 MHz)' },
  ISOLATION_MECHANISM:   { label: 'Partition Isolation Mechanism', optional: true, question: 'What mechanism provides partition isolation? (e.g. MPU, IOMMU, ARINC 653 hypervisor, custom gate logic)' },
  SAFETY_MECHANISMS:     { label: 'Safety Mechanisms',          optional: true,  question: 'What safety mechanisms are implemented? (e.g. watchdog timer, CRC checks, dual-channel processing, memory scrubbing)' },
  FORMAL_TOOL:           { label: 'Formal Verification Tool',   optional: true,  question: 'Is any formal verification tool used? (e.g. Synopsys VC Formal, Cadence JasperGold, SymbiFlow/Yosys, or None)' },
}

/** Extract unique placeholder tokens from a template's section content */
function extractTemplatePlaceholders(template: Template | undefined): TemplateQuestion[] {
  if (!template) return []

  const tokenPattern = /\[([A-Z][A-Z0-9_]+)\]/g
  const found = new Set<string>()

  const scanText = (text: string) => {
    let m
    tokenPattern.lastIndex = 0
    while ((m = tokenPattern.exec(text)) !== null) {
      found.add(m[1])
    }
  }

  for (const section of template.sections) {
    if (typeof section.content === 'string') {
      scanText(section.content)
    } else if (Array.isArray(section.content)) {
      section.content.forEach(scanText)
    }
  }

  const questions: TemplateQuestion[] = []
  const seen = new Set<string>()

  for (const token of found) {
    if (COVERED_TOKENS.has(token)) continue
    const q = PLACEHOLDER_QUESTION_MAP[token]
    if (!q) continue
    // De-dup by label (COVERAGE_TOOL and COVERAGE_ANALYSER have same label)
    if (seen.has(q.label)) continue
    seen.add(q.label)
    questions.push({ token, ...q })
  }

  return questions
}


// ─────────────────────────── SVG ILLUSTRATIONS ───────────────────────────────

/** Avionics cockpit panel — used on Standard selection */
function CockpitPanelSVG() {
  return (
    <svg viewBox="0 0 480 180" fill="none" xmlns="http://www.w3.org/2000/svg" className="w-full opacity-90">
      <defs>
        <radialGradient id="cp-bg" cx="50%" cy="40%" r="60%">
          <stop offset="0%" stopColor="#0f1e3a"/>
          <stop offset="100%" stopColor="#050b14"/>
        </radialGradient>
        <filter id="cp-glow"><feGaussianBlur stdDeviation="2" result="b"/><feMerge><feMergeNode in="b"/><feMergeNode in="SourceGraphic"/></feMerge></filter>
        <filter id="cp-soft"><feGaussianBlur stdDeviation="1"/><feMerge><feMergeNode/><feMergeNode in="SourceGraphic"/></feMerge></filter>
      </defs>
      <rect width="480" height="180" fill="url(#cp-bg)" rx="10"/>
      {/* Panel bezel */}
      <rect x="8" y="8" width="464" height="164" rx="7" fill="none" stroke="#1a2f55" strokeWidth="1.5"/>
      {/* Left ADI instrument */}
      <circle cx="80" cy="90" r="52" fill="#070d1a" stroke="#1e3a5f" strokeWidth="1.5"/>
      <circle cx="80" cy="90" r="46" fill="#0a1525"/>
      <rect x="34" y="66" width="92" height="48" fill="#1a3a6b" rx="2" opacity="0.5"/>
      <rect x="34" y="66" width="92" height="24" fill="#1a5c3a" rx="2" opacity="0.6"/>
      <line x1="34" y1="90" x2="126" y2="90" stroke="#22c55e" strokeWidth="0.8" opacity="0.5"/>
      <line x1="80" y1="44" x2="80" y2="136" stroke="#3b82f6" strokeWidth="0.5" opacity="0.4"/>
      {/* ADI horizon line */}
      <path d="M48 90 L80 82 L112 90" stroke="#22c55e" strokeWidth="2" strokeLinecap="round" filter="url(#cp-glow)"/>
      <circle cx="80" cy="90" r="3" fill="#22c55e" filter="url(#cp-glow)"/>
      {/* tick marks */}
      {[-30,-20,-10,10,20,30].map(deg => {
        const rad = (deg*Math.PI)/180; const x2 = 80+46*Math.sin(rad); const y2 = 90-46*Math.cos(rad)
        return <line key={deg} x1={80+38*Math.sin(rad)} y1={90-38*Math.cos(rad)} x2={x2} y2={y2} stroke="#3b82f6" strokeWidth="0.7" opacity="0.6"/>
      })}
      <text x="80" y="152" textAnchor="middle" fill="#60a5fa" fontSize="7" fontFamily="monospace">ADI</text>

      {/* Center HSI */}
      <circle cx="240" cy="90" r="52" fill="#070d1a" stroke="#1e3a5f" strokeWidth="1.5"/>
      <circle cx="240" cy="90" r="46" fill="#0a1525"/>
      <circle cx="240" cy="90" r="38" fill="none" stroke="#1a2f55" strokeWidth="1"/>
      {[0,30,60,90,120,150,180,210,240,270,300,330].map(d => {
        const rad=(d*Math.PI)/180; const c=Math.cos(rad); const s=Math.sin(rad)
        return <line key={d} x1={240+38*s} y1={90-38*c} x2={240+46*s} y2={90-46*c} stroke="#3b82f6" strokeWidth={d%90===0?1.2:0.6} opacity="0.7"/>
      })}
      {/* compass rose labels */}
      {[['N',0],['E',90],['S',180],['W',270]].map(([lbl,d]) => {
        const rad=(Number(d)*Math.PI)/180
        return <text key={lbl} x={240+32*Math.sin(rad)} y={90-32*Math.cos(rad)+3} textAnchor="middle" fill="#60a5fa" fontSize="7" fontFamily="monospace">{lbl}</text>
      })}
      {/* heading bug */}
      <polygon points="240,44 243,52 237,52" fill="#f59e0b" filter="url(#cp-soft)"/>
      <line x1="240" y1="90" x2="240" y2="56" stroke="#f59e0b" strokeWidth="1.2" opacity="0.7"/>
      <text x="240" y="152" textAnchor="middle" fill="#60a5fa" fontSize="7" fontFamily="monospace">HSI</text>

      {/* Right engine gauges */}
      <circle cx="400" cy="90" r="52" fill="#070d1a" stroke="#1e3a5f" strokeWidth="1.5"/>
      <circle cx="400" cy="90" r="46" fill="#0a1525"/>
      {/* N1 arc */}
      <path d="M 370 122 A 38 38 0 1 1 430 122" stroke="#1a2f55" strokeWidth="6" fill="none" strokeLinecap="round"/>
      <path d="M 370 122 A 38 38 0 0 1 420 68" stroke="#10b981" strokeWidth="6" fill="none" strokeLinecap="round" filter="url(#cp-glow)" opacity="0.9"/>
      {/* needle */}
      <line x1="400" y1="90" x2="422" y2="66" stroke="#f59e0b" strokeWidth="2" strokeLinecap="round" filter="url(#cp-soft)"/>
      <circle cx="400" cy="90" r="4" fill="#1e3a5f" stroke="#60a5fa" strokeWidth="1"/>
      <text x="400" y="108" textAnchor="middle" fill="#10b981" fontSize="9" fontFamily="monospace" fontWeight="bold">84.2</text>
      <text x="400" y="118" textAnchor="middle" fill="#60a5fa" fontSize="6" fontFamily="monospace">N1 %</text>
      <text x="400" y="152" textAnchor="middle" fill="#60a5fa" fontSize="7" fontFamily="monospace">ENGINE</text>

      {/* Bottom data strip */}
      <rect x="8" y="155" width="464" height="13" fill="#0b1525" rx="0"/>
      {[['GS','248 kt'],['ALT','FL350'],['VS','+200'],['OAT','-52°C'],['SAT','ISA+0'],['TIME','14:23Z']].map(([k,v],i) => (
        <g key={k}>
          <text x={30+i*76} y="165" fill="#475569" fontSize="5.5" fontFamily="monospace">{k}</text>
          <text x={56+i*76} y="165" fill="#60a5fa" fontSize="5.5" fontFamily="monospace" fontWeight="bold">{v}</text>
        </g>
      ))}
    </svg>
  )
}

/** Certification badge wall — used on Stage selection */
function CertBadgeWallSVG({ color }: { color: string }) {
  return (
    <svg viewBox="0 0 360 120" fill="none" xmlns="http://www.w3.org/2000/svg" className="w-full">
      <defs>
        <filter id="cbw-glow"><feGaussianBlur stdDeviation="2.5" result="b"/><feMerge><feMergeNode in="b"/><feMergeNode in="SourceGraphic"/></feMerge></filter>
      </defs>
      {/* Shield shape */}
      <path d="M60 10 L100 24 L100 60 Q100 86 60 100 Q20 86 20 60 L20 24 Z"
        fill={`${color}14`} stroke={color} strokeWidth="1.5" filter="url(#cbw-glow)"/>
      <path d="M60 22 L88 33 L88 58 Q88 78 60 90 Q32 78 32 58 L32 33 Z"
        fill={`${color}0a`} stroke={color} strokeWidth="0.8" opacity="0.5"/>
      <path d="M42 56 L53 68 L78 44" stroke={color} strokeWidth="3" strokeLinecap="round" strokeLinejoin="round" filter="url(#cbw-glow)"/>
      <text x="60" y="106" textAnchor="middle" fill={color} fontSize="7" fontFamily="monospace" fontWeight="bold">DO-178C</text>

      {/* Document stack */}
      <rect x="130" y="20" width="64" height="80" rx="4" fill="#0a1525" stroke={`${color}66`} strokeWidth="1.2" transform="rotate(-4 130 20)"/>
      <rect x="134" y="16" width="64" height="80" rx="4" fill="#0b1628" stroke={`${color}88`} strokeWidth="1.2" transform="rotate(-2 134 16)"/>
      <rect x="138" y="12" width="64" height="80" rx="4" fill="#0f1e3a" stroke={color} strokeWidth="1.5"/>
      <rect x="146" y="24" width="40" height="3" rx="1.5" fill={color} opacity="0.9"/>
      <rect x="146" y="32" width="32" height="2" rx="1" fill={color} opacity="0.5"/>
      <rect x="146" y="38" width="36" height="2" rx="1" fill={color} opacity="0.4"/>
      <rect x="146" y="44" width="28" height="2" rx="1" fill={color} opacity="0.35"/>
      <rect x="146" y="56" width="40" height="12" rx="2" fill={`${color}22`} stroke={`${color}44`} strokeWidth="0.8"/>
      <text x="166" y="66" textAnchor="middle" fill={color} fontSize="7" fontFamily="monospace" fontWeight="bold">PSAC</text>

      {/* Timeline / process flow */}
      <circle cx="252" cy="35" r="12" fill={`${color}18`} stroke={color} strokeWidth="1.2"/>
      <text x="252" y="39" textAnchor="middle" fill={color} fontSize="8" fontFamily="monospace" fontWeight="bold">P</text>
      <line x1="264" y1="35" x2="278" y2="35" stroke={`${color}66`} strokeWidth="1.5" strokeDasharray="3 2"/>
      <circle cx="290" cy="35" r="12" fill={`${color}18`} stroke={color} strokeWidth="1.2"/>
      <text x="290" y="39" textAnchor="middle" fill={color} fontSize="8" fontFamily="monospace" fontWeight="bold">D</text>
      <line x1="302" y1="35" x2="316" y2="35" stroke={`${color}66`} strokeWidth="1.5" strokeDasharray="3 2"/>
      <circle cx="328" cy="35" r="12" fill={`${color}22`} stroke={color} strokeWidth="1.5" filter="url(#cbw-glow)"/>
      <path d="M322 35 L326 39 L334 31" stroke={color} strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"/>
      <text x="252" y="57" textAnchor="middle" fill={`${color}88`} fontSize="6" fontFamily="monospace">Plan</text>
      <text x="290" y="57" textAnchor="middle" fill={`${color}88`} fontSize="6" fontFamily="monospace">Dev</text>
      <text x="328" y="57" textAnchor="middle" fill={color} fontSize="6" fontFamily="monospace">Cert</text>

      {/* DAL levels */}
      {['A','B','C','D'].map((lv,i) => (
        <g key={lv}>
          <rect x={230+i*32} y="68" width="26" height="26" rx="4"
            fill={i===0 ? `${color}22` : '#0a1525'}
            stroke={i===0 ? color : `${color}44`} strokeWidth={i===0?1.5:0.8}/>
          <text x={243+i*32} y="85" textAnchor="middle" fill={i===0?color:`${color}66`}
            fontSize="9" fontFamily="monospace" fontWeight="bold">{lv}</text>
        </g>
      ))}
      <text x="290" y="105" textAnchor="middle" fill={`${color}66`} fontSize="6" fontFamily="monospace">DAL LEVEL</text>
    </svg>
  )
}

/** Document pipeline flow — used on Document selection step */
function DocPipelineSVG({ color }: { color: string }) {
  const docs = ['PSAC','SDP','SVP','SCMP','SQAP','SRS','SDS','SCS']
  return (
    <svg viewBox="0 0 480 90" fill="none" xmlns="http://www.w3.org/2000/svg" className="w-full">
      <defs>
        <filter id="dp-glow"><feGaussianBlur stdDeviation="1.5" result="b"/><feMerge><feMergeNode in="b"/><feMergeNode in="SourceGraphic"/></feMerge></filter>
      </defs>
      {/* connector line */}
      <line x1="24" y1="45" x2="456" y2="45" stroke={`${color}22`} strokeWidth="1" strokeDasharray="4 3"/>
      {docs.map((d, i) => {
        const x = 24 + i * 58
        return (
          <g key={d}>
            <circle cx={x} cy="45" r="22" fill="#0b1525" stroke={`${color}55`} strokeWidth="1.2"/>
            <circle cx={x} cy="45" r="17" fill={`${color}14`} stroke={color} strokeWidth="1" filter="url(#dp-glow)"/>
            <text x={x} y="49" textAnchor="middle" fill={color} fontSize="7.5" fontFamily="monospace" fontWeight="bold">{d}</text>
            <circle cx={x} cy="45" r="22" fill="none" stroke={`${color}33`} strokeWidth="0.5"
              strokeDasharray={`${Math.PI*44*0.7} ${Math.PI*44*0.3}`}
              strokeDashoffset={Math.PI*44*0.125}/>
          </g>
        )
      })}
    </svg>
  )
}

/** Upload / extraction animation — used on Upload step */
function UploadExtractSVG({ color }: { color: string }) {
  return (
    <svg viewBox="0 0 380 120" fill="none" xmlns="http://www.w3.org/2000/svg" className="w-full">
      <defs>
        <filter id="ue-glow"><feGaussianBlur stdDeviation="2" result="b"/><feMerge><feMergeNode in="b"/><feMergeNode in="SourceGraphic"/></feMerge></filter>
      </defs>
      {/* Source doc */}
      <rect x="20" y="20" width="80" height="80" rx="6" fill="#0a1525" stroke={`${color}66`} strokeWidth="1.5"/>
      <rect x="20" y="20" width="80" height="14" rx="6" fill={`${color}22`}/>
      <rect x="20" y="26" width="80" height="8" fill={`${color}22`}/>
      <text x="60" y="33" textAnchor="middle" fill={color} fontSize="7" fontFamily="monospace" fontWeight="bold">SyRS.pdf</text>
      {[38,48,58,68,78,88].map(y => (
        <rect key={y} x="30" y={y} width={30+Math.sin(y)*15} height="2.5" rx="1" fill={`${color}44`}/>
      ))}
      {/* Arrow with data particles */}
      <path d="M108 60 Q140 60 160 60" stroke={color} strokeWidth="1.5" fill="none" strokeDasharray="5 3" opacity="0.7"/>
      <polygon points="158,55 168,60 158,65" fill={color} opacity="0.7"/>
      {[0,1,2].map(i => (
        <circle key={i} cx={118+i*14} cy={58-i*3} r="2" fill={color} opacity={0.4+i*0.2} filter="url(#ue-glow)"/>
      ))}
      {/* AI extraction box */}
      <rect x="172" y="30" width="80" height="60" rx="6" fill="#0b1a2e" stroke={color} strokeWidth="1.5" filter="url(#ue-glow)"/>
      <text x="212" y="50" textAnchor="middle" fill={color} fontSize="9" fontFamily="monospace" fontWeight="bold">AI</text>
      <text x="212" y="63" textAnchor="middle" fill={`${color}88`} fontSize="6" fontFamily="monospace">Extract</text>
      <text x="212" y="74" textAnchor="middle" fill={`${color}88`} fontSize="6" fontFamily="monospace">Analyse</text>
      {/* Arrow out */}
      <path d="M256 60 Q276 60 296 60" stroke={color} strokeWidth="1.5" fill="none" strokeDasharray="5 3" opacity="0.7"/>
      <polygon points="294,55 304,60 294,65" fill={color} opacity="0.7"/>
      {/* Output fields */}
      <rect x="308" y="15" width="60" height="90" rx="5" fill="#0a1525" stroke={`${color}55`} strokeWidth="1"/>
      {[['Project','HAWK-X'],['DAL','DAL-A'],['Aircraft','F/A-18'],['Org','DataPat'],['CA','CEMILAC']].map(([k,v],i) => (
        <g key={k}>
          <text x="315" y={30+i*17} fill={`${color}66`} fontSize="5.5" fontFamily="monospace">{k}</text>
          <text x="315" y={40+i*17} fill={color} fontSize="6.5" fontFamily="monospace" fontWeight="bold">{v}</text>
        </g>
      ))}
    </svg>
  )
}

/** Q&A / chat illustration — used on Section Q&A step */
function QAChatSVG({ color }: { color: string }) {
  return (
    <svg viewBox="0 0 380 110" fill="none" xmlns="http://www.w3.org/2000/svg" className="w-full">
      <defs>
        <filter id="qa-glow"><feGaussianBlur stdDeviation="1.5" result="b"/><feMerge><feMergeNode in="b"/><feMergeNode in="SourceGraphic"/></feMerge></filter>
      </defs>
      {/* Bot avatar */}
      <circle cx="36" cy="36" r="20" fill="#0f1e3a" stroke={color} strokeWidth="1.5" filter="url(#qa-glow)"/>
      <circle cx="30" cy="33" r="3" fill={color} opacity="0.8"/>
      <circle cx="42" cy="33" r="3" fill={color} opacity="0.8"/>
      <path d="M29 42 Q36 47 43 42" stroke={color} strokeWidth="1.5" fill="none" strokeLinecap="round"/>
      {/* Bot speech bubble */}
      <rect x="62" y="14" width="200" height="36" rx="8" fill="#0f1e3a" stroke={`${color}55`} strokeWidth="1.2"/>
      <polygon points="62,30 52,36 62,42" fill="#0f1e3a" stroke={`${color}55`} strokeWidth="1"/>
      <text x="162" y="32" textAnchor="middle" fill={`${color}cc`} fontSize="8" fontFamily="monospace">What is the DAL level?</text>
      <text x="162" y="44" textAnchor="middle" fill={`${color}66`} fontSize="6.5" fontFamily="monospace">A=Catastrophic  B=Hazardous  C=Major</text>
      {/* User avatar */}
      <circle cx="344" cy="80" r="20" fill="#1a2744" stroke={`${color}66`} strokeWidth="1.2"/>
      <circle cx="338" cy="77" r="2.5" fill={`${color}88`}/>
      <circle cx="350" cy="77" r="2.5" fill={`${color}88`}/>
      <path d="M337 86 Q344 90 351 86" stroke={`${color}88`} strokeWidth="1.5" fill="none" strokeLinecap="round"/>
      {/* User speech bubble */}
      <rect x="118" y="60" width="214" height="30" rx="8" fill={`${color}18`} stroke={`${color}55`} strokeWidth="1.2"/>
      <polygon points="318,70 328,76 318,82" fill={`${color}18`} stroke={`${color}55`} strokeWidth="1"/>
      <text x="225" y="80" textAnchor="middle" fill="white" fontSize="8.5" fontFamily="monospace" fontWeight="bold">DAL-A — Catastrophic</text>
      {/* Progress dots */}
      {[0,1,2,3,4].map(i => (
        <circle key={i} cx={16+i*12} cy="100" r="4" fill={i<3?color:`${color}33`} filter={i<3?"url(#qa-glow)":undefined} opacity={i<3?1:0.5}/>
      ))}
      <text x="80" y="104" fill={`${color}66`} fontSize="6" fontFamily="monospace">3 of 5 answered</text>
    </svg>
  )
}

/** Final review — aircraft + documents — used on Review step */
function ReviewSVG({ color }: { color: string }) {
  return (
    <svg viewBox="0 0 480 130" fill="none" xmlns="http://www.w3.org/2000/svg" className="w-full">
      <defs>
        <linearGradient id="rv-fuse" x1="0%" y1="50%" x2="100%" y2="50%">
          <stop offset="0%" stopColor="#1e3a5f"/>
          <stop offset="50%" stopColor={color} stopOpacity="0.8"/>
          <stop offset="100%" stopColor="#1e3a5f"/>
        </linearGradient>
        <filter id="rv-glow"><feGaussianBlur stdDeviation="2.5" result="b"/><feMerge><feMergeNode in="b"/><feMergeNode in="SourceGraphic"/></feMerge></filter>
      </defs>
      {/* Runway / launch strip */}
      <rect x="0" y="110" width="480" height="4" fill={`${color}22`}/>
      {[0,40,80,120,160,200,240,280,320,360,400,440].map(x => (
        <rect key={x} x={x+5} y="110" width="26" height="4" fill={`${color}55`}/>
      ))}
      {/* Aircraft */}
      <path d="M72,65 C90,57 130,55 195,55 L370,55 C420,55 460,60 480,65 C460,70 420,75 370,75 L195,75 C130,75 90,73 72,65 Z"
        fill="url(#rv-fuse)" stroke={color} strokeWidth="1" filter="url(#rv-glow)"/>
      <path d="M195,62 L55,18 L72,55 L182,62 Z" fill="#1d4ed8" stroke={color} strokeWidth="0.8" opacity="0.9"/>
      <path d="M195,68 L55,112 L72,75 L182,68 Z" fill="#1d4ed8" stroke={color} strokeWidth="0.8" opacity="0.9"/>
      <ellipse cx="108" cy="30" rx="32" ry="8" fill="#0f1f3d" stroke={color} strokeWidth="1"/>
      <ellipse cx="108" cy="100" rx="32" ry="8" fill="#0f1f3d" stroke={color} strokeWidth="1"/>
      <ellipse cx="76" cy="30" rx="9" ry="4" fill="#f97316" opacity="0.7" filter="url(#rv-glow)"/>
      <ellipse cx="76" cy="100" rx="9" ry="4" fill="#f97316" opacity="0.7" filter="url(#rv-glow)"/>
      <path d="M88,65 L46,51 L58,62 L86,65 Z" fill="#1d4ed8" opacity="0.8"/>
      <path d="M88,65 L46,79 L58,68 L86,65 Z" fill="#1d4ed8" opacity="0.8"/>
      <path d="M480,65 Q495,59 506,65 Q495,71 480,65 Z" fill="#93c5fd" opacity="0.4"/>
      {/* Doc checklist on right */}
      {['PSAC ✓','SDP ✓','SVP ✓','SQAP ✓'].map((lbl, i) => (
        <g key={lbl}>
          <rect x={340+Math.floor(i/2)*68} y={14+( i%2)*28} width="58" height="22" rx="4"
            fill={`${color}18`} stroke={color} strokeWidth="1" filter="url(#rv-glow)"/>
          <text x={369+Math.floor(i/2)*68} y={29+( i%2)*28} textAnchor="middle"
            fill={color} fontSize="8" fontFamily="monospace" fontWeight="bold">{lbl}</text>
        </g>
      ))}
    </svg>
  )
}

/** Circuit board — used on DO-254 stages */
function CircuitSVG({ color }: { color: string }) {
  return (
    <svg viewBox="0 0 380 100" fill="none" xmlns="http://www.w3.org/2000/svg" className="w-full opacity-80">
      <defs>
        <filter id="ci-glow"><feGaussianBlur stdDeviation="1.5" result="b"/><feMerge><feMergeNode in="b"/><feMergeNode in="SourceGraphic"/></feMerge></filter>
      </defs>
      {/* PCB traces */}
      <path d="M20 50 L60 50 L60 20 L120 20 L120 50 L180 50 L180 80 L240 80" stroke={color} strokeWidth="1.5" fill="none" opacity="0.7"/>
      <path d="M240 80 L260 80 L260 50 L320 50 L320 20 L360 20" stroke={color} strokeWidth="1.5" fill="none" opacity="0.7"/>
      <path d="M60 50 L60 80 L140 80 L140 50" stroke={`${color}66`} strokeWidth="1" fill="none"/>
      <path d="M200 20 L200 50 L280 50 L280 80" stroke={`${color}55`} strokeWidth="1" fill="none"/>
      {/* Via dots */}
      {[[60,20],[120,20],[120,50],[180,50],[240,80],[260,50],[320,50],[60,80],[140,80],[200,20],[280,80]].map(([x,y],i) => (
        <circle key={i} cx={x} cy={y} r="4" fill="#0b1525" stroke={color} strokeWidth="1.2" filter="url(#ci-glow)"/>
      ))}
      {/* Active vias */}
      {[[180,50],[240,80],[320,20]].map(([x,y],i) => (
        <circle key={`a${i}`} cx={x} cy={y} r="5" fill={`${color}44`} stroke={color} strokeWidth="1.5" filter="url(#ci-glow)"/>
      ))}
      {/* IC chip */}
      <rect x="148" y="32" width="44" height="36" rx="3" fill="#0b1525" stroke={color} strokeWidth="1.5" filter="url(#ci-glow)"/>
      <text x="170" y="54" textAnchor="middle" fill={color} fontSize="9" fontFamily="monospace" fontWeight="bold">FPGA</text>
      {/* Pin marks */}
      {[36,44,52,60].map(y => <line key={`l${y}`} x1="140" y1={y} x2="148" y2={y} stroke={color} strokeWidth="1" opacity="0.6"/>)}
      {[36,44,52,60].map(y => <line key={`r${y}`} x1="192" y1={y} x2="200" y2={y} stroke={color} strokeWidth="1" opacity="0.6"/>)}
    </svg>
  )
}

// ─── Helper components ────────────────────────────────────────────────────────
function DocBadge({ label, color }: { label: string; color: string }) {
  return (
    <span className="inline-flex items-center px-2 py-0.5 rounded text-xs font-mono font-bold"
      style={{ backgroundColor: `${color}20`, color, border: `1px solid ${color}44` }}>
      {label}
    </span>
  )
}

function StageCard({
  stage, selected, onClick, accentColor, docs, index, standard,
}: {
  stage: { id: StageKey; label: string; desc: string; num: string }
  selected: boolean; onClick: () => void; accentColor: string
  docs: DocId[]; index: number; standard: Standard
}) {
  const isHW = standard === 'DO-254'
  return (
    <button onClick={onClick}
      className="flex-1 text-left rounded-2xl border-2 p-5 transition-all duration-200 hover:scale-[1.01]"
      style={{
        borderColor:     selected ? accentColor : '#1e293b',
        backgroundColor: selected ? `${accentColor}0e` : '#09111f',
        boxShadow:       selected ? `0 0 40px ${accentColor}22` : '0 2px 16px #0005',
      }}>
      {/* Illustration */}
      <div className="mb-4 rounded-xl overflow-hidden border" style={{ borderColor: `${accentColor}22`, backgroundColor: '#060d1a' }}>
        {isHW
          ? <CircuitSVG color={accentColor} />
          : <CertBadgeWallSVG color={accentColor} />
        }
      </div>
      {/* Header */}
      <div className="flex items-center gap-2 mb-1">
        <span className="text-xs font-bold px-1.5 py-0.5 rounded" style={{ backgroundColor: `${accentColor}22`, color: accentColor }}>
          {stage.num}
        </span>
        {selected && <CheckCircle size={13} style={{ color: accentColor }}/>}
      </div>
      <div className="text-sm font-bold text-white mb-0.5">{stage.label}</div>
      <div className="text-xs text-gray-500 mb-3">{docs.length} documents · Click to select</div>
      {/* Doc badges */}
      <div className="flex flex-wrap gap-1.5">
        {docs.map(d => <DocBadge key={d} label={d} color={accentColor}/>)}
      </div>
    </button>
  )
}

function FileDropZone({ docKey, info, file, onFile, accentColor }: {
  docKey: string; info: { title: string; field: string; accept: string }
  file: File | null; onFile: (key: string, f: File | null) => void; accentColor: string
}) {
  const inputRef = useRef<HTMLInputElement>(null)
  return (
    <div className="rounded-2xl border-2 overflow-hidden"
      style={{ borderColor: file ? `${accentColor}88` : '#1e293b', backgroundColor: file ? `${accentColor}0d` : '#0b1120' }}>
      <div className="flex items-center justify-between px-4 py-3 border-b" style={{ borderColor: '#1e293b' }}>
        <div className="flex items-center gap-2">
          <FileText size={14} style={{ color: file ? accentColor : '#475569' }}/>
          <span className="text-xs font-bold" style={{ color: file ? accentColor : '#94a3b8' }}>{docKey}</span>
          <span className="text-xs text-gray-500">{info.title}</span>
        </div>
        {file && <button onClick={() => onFile(docKey, null)}><X size={12} className="text-gray-500"/></button>}
      </div>
      {file ? (
        <div className="flex items-center gap-3 px-4 py-3">
          <CheckCircle size={15} style={{ color: accentColor }}/>
          <div><div className="text-xs font-medium text-white">{file.name}</div>
          <div className="text-xs text-gray-500">{(file.size/1024).toFixed(1)} KB</div></div>
        </div>
      ) : (
        <button onClick={() => inputRef.current?.click()}
          className="w-full flex flex-col items-center gap-1.5 py-5 hover:bg-white/5 transition-colors">
          <Upload size={18} className="text-gray-600"/>
          <span className="text-xs text-gray-500">Click to browse</span>
          <span className="text-xs text-gray-700">{info.accept.replace(/\./g,'').toUpperCase()}</span>
        </button>
      )}
      <input ref={inputRef} type="file" accept={info.accept} className="hidden"
        onChange={e => { const f = e.target.files?.[0]; onFile(docKey, f ?? null); e.target.value = '' }}/>
    </div>
  )
}

function IllustrationBox({ children, color }: { children: React.ReactNode; color: string }) {
  return (
    <div className="w-full rounded-xl overflow-hidden border mb-6"
      style={{ borderColor: `${color}22`, backgroundColor: '#060d1a' }}>
      {children}
    </div>
  )
}

// ─── Main Component ────────────────────────────────────────────────────────────
interface Props {
  onGenerate: (docs: DocId[]) => void
  disabled?: boolean
  initialStandard?: Standard | null
}

export function WizardFlow({ onGenerate, disabled, initialStandard }: Props) {
  const { selectedDocs, setSelectedDocs } = useDocumentStore()
  const { sessionId }                     = useSessionStore()
  const { setProjectInfo, setUploadedDocs } = useProjectStore()

  const [step, setStep]         = useState(initialStandard ? 1 : 0)
  const [standard, setStandard] = useState<Standard | null>(initialStandard ?? null)
  const [stage, setStage]       = useState<StageKey | null>(null)
  const [files, setFiles]       = useState<Record<string, File | null>>({})
  const [uploading, setUploading] = useState(false)
  const [uploadErr, setUploadErr] = useState('')
  const [extracted, setExtracted] = useState<Record<string, string> | null>(null)
  const [additionalContext, setAdditionalContext] = useState('')
  const [selectedTemplateId, setSelectedTemplateId] = useState('')
  const [customTemplateFile, setCustomTemplateFile] = useState<File | null>(null)
  const [templateStructureHint, setTemplateStructureHint] = useState('')
  const [templateQuestions, setTemplateQuestions] = useState<TemplateQuestion[]>([])

  const accentColor    = standard === 'DO-254' ? '#10b981' : '#3b82f6'
  const stages         = standard ? getStages(standard) : []
  const groups         = standard && stage ? getDocGroups(standard, stage) : []
  const requiredInputs = getRequiredInputDocs(selectedDocs)
  const canGenerate    = selectedDocs.length > 0 && !disabled

  const handleStandard = (std: Standard) => { setStandard(std); setStage(null); setSelectedDocs([]); setStep(1) }
  const handleStage    = (stg: StageKey) => {
    if (!standard) return
    setStage(stg)
    setSelectedDocs(getDocGroups(standard, stg).flatMap(g => g.docs))
    setStep(2)
  }
  const toggleDoc = (docId: DocId) =>
    setSelectedDocs(selectedDocs.includes(docId) ? selectedDocs.filter(d => d !== docId) : [...selectedDocs, docId])
  const handleSelectAll  = (g: DocGroup) => setSelectedDocs([...selectedDocs.filter(d => !g.docs.includes(d)), ...g.docs])
  const handleClearAll   = (g: DocGroup) => setSelectedDocs(selectedDocs.filter(d => !g.docs.includes(d)))
  const handleReset = () => { setStandard(null); setStage(null); setSelectedDocs([]); setFiles({}); setExtracted(null); setUploadErr(''); setAdditionalContext(''); setSelectedTemplateId(''); setCustomTemplateFile(null); setTemplateStructureHint(''); setStep(0) }
  const handleBack  = () => {
    setExtracted(null)
    setUploadErr('')
    // Skip step 4 (upload) going backwards when there are no required input docs
    setStep(s => {
      if (s === 5 && requiredInputs.length === 0) return 3
      return Math.max(0, s - 1)
    })
  }
  const setFile = (key: string, f: File | null) => setFiles(prev => ({ ...prev, [key]: f }))

  const handleUpload = async () => {
    if (!sessionId) return
    setUploading(true); setUploadErr(''); setExtracted(null)
    try {
      const fd = new FormData()
      fd.append('session_id', sessionId)
      for (const key of requiredInputs) { const f = files[key]; if (f) fd.append(INPUT_DOC_INFO[key].field, f) }
      const resp = await fetch('/api/upload-docs', { method: 'POST', body: fd })
      if (!resp.ok) throw new Error(`Upload failed: ${resp.status}`)
      const data = await resp.json()
      const ext: Record<string, string> = data.extracted ?? {}
      setExtracted(ext)
      setUploadedDocs(data.uploaded ?? [])
      if (Object.keys(ext).length > 0) {
        setProjectInfo({
          project_name: ext.project_name || '', dal_level: (['A','B','C','D','E'].includes(ext.dal_level) ? ext.dal_level : 'A') as any,
          aircraft_type: ext.aircraft_type || '', dev_org: ext.dev_org || '', cert_authority: ext.cert_authority || '',
          programming_language: ext.programming_language || '', processor: ext.processor || '',
          compiler: ext.compiler || '', rtos: ext.rtos || '', hardware_ref: ext.hardware_ref || '',
        })
      }
      setStep(5)
    } catch (e: any) { setUploadErr(e.message ?? 'Upload failed') }
    finally { setUploading(false) }
  }

  return (
    <div className="flex flex-col items-center w-full h-full px-6 py-8 select-none">

      {/* ── Step 0: Standard selection ──────────────────────────────── */}
      {step === 0 && (
        <div className="w-full max-w-2xl mx-auto">
          {/* Hero cockpit illustration */}
          <IllustrationBox color="#3b82f6">
            <CockpitPanelSVG />
          </IllustrationBox>

          <div className="text-center mb-6">
            <h2 className="text-2xl font-black text-white mb-1">Select Certification Standard</h2>
            <p className="text-sm text-gray-400">Choose the standard that applies to your project</p>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <button onClick={() => handleStandard('DO-178C')}
              className="group text-left rounded-2xl border-2 p-5 transition-all duration-300 hover:scale-[1.02]"
              style={{ borderColor: '#1e3a5f', backgroundColor: '#070f1e' }}>
              <div className="flex items-center gap-3 mb-3">
                <div className="p-2.5 rounded-xl" style={{ backgroundColor: '#1d3461' }}>
                  <Code2 size={22} className="text-blue-400"/>
                </div>
                <div>
                  <div className="text-lg font-black text-white">DO-178C</div>
                  <div className="text-xs font-semibold text-blue-400">Airborne Software</div>
                </div>
              </div>
              <p className="text-xs text-gray-400 leading-relaxed mb-3">
                Planning, development & certification documents for software per RTCA/DO-178C.
              </p>
              <div className="flex items-center gap-1.5 flex-wrap">
                {['PSAC','SDP','SVP','SCMP','SQAP'].map(d => <DocBadge key={d} label={d} color="#3b82f6"/>)}
                <span className="text-xs text-gray-600">+7 more</span>
              </div>
            </button>

            <button onClick={() => handleStandard('DO-254')}
              className="group text-left rounded-2xl border-2 p-5 transition-all duration-300 hover:scale-[1.02]"
              style={{ borderColor: '#14372d', backgroundColor: '#050e0a' }}>
              <div className="flex items-center gap-3 mb-3">
                <div className="p-2.5 rounded-xl" style={{ backgroundColor: '#14372d' }}>
                  <Cpu size={22} className="text-emerald-400"/>
                </div>
                <div>
                  <div className="text-lg font-black text-white">DO-254</div>
                  <div className="text-xs font-semibold text-emerald-400">Airborne Hardware</div>
                </div>
              </div>
              <p className="text-xs text-gray-400 leading-relaxed mb-3">
                PHAC, HDP, HVVP and hardware lifecycle documents per RTCA/DO-254.
              </p>
              <div className="flex items-center gap-1.5 flex-wrap">
                {['PHAC','HDP','HVVP','HCMP'].map(d => <DocBadge key={d} label={d} color="#10b981"/>)}
                <span className="text-xs text-gray-600">+7 more</span>
              </div>
            </button>
          </div>
        </div>
      )}

      {/* ── Step 1: Stage selection ──────────────────────────────────── */}
      {step === 1 && standard && (
        <div className="w-full max-w-2xl mx-auto">
          <div className="text-center mb-6">
            <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full mb-2 text-xs font-mono font-bold"
              style={{ backgroundColor: `${accentColor}18`, color: accentColor, border: `1px solid ${accentColor}33` }}>
              {standard}
            </div>
            <h2 className="text-xl font-black text-white mb-1">Select Pipeline Stage</h2>
            <p className="text-sm text-gray-400">Choose the certification stage for document generation</p>
          </div>
          <div className="flex flex-col sm:flex-row gap-4">
            {stages.map((s, i) => {
              const docs = getDocGroups(standard, s.id).flatMap(g => g.docs)
              return (
                <StageCard key={s.id} stage={s} selected={stage === s.id}
                  onClick={() => handleStage(s.id)} accentColor={accentColor}
                  docs={docs} index={i} standard={standard}/>
              )
            })}
          </div>
        </div>
      )}

      {/* ── Step 2: Documents ───────────────────────────────────────── */}
      {step === 2 && standard && stage && (
        <div className="w-full max-w-2xl mx-auto">
          <IllustrationBox color={accentColor}>
            <DocPipelineSVG color={accentColor}/>
          </IllustrationBox>
          <h2 className="text-lg font-bold text-white mb-1">Select Documents to Generate</h2>
          <p className="text-xs text-gray-400 mb-5">{standard} · {stage.replace('stage','Stage ').replace('planning','Planning')}</p>
          <div className="space-y-3">
            {groups.map(group => {
              const allSel = group.docs.every(d => selectedDocs.includes(d))
              const selCount = group.docs.filter(d => selectedDocs.includes(d)).length
              return (
                <div key={group.id} className="rounded-2xl border-2 overflow-hidden"
                  style={{ borderColor: `${accentColor}44`, backgroundColor: '#0b1120' }}>
                  <div className="flex items-center justify-between px-4 py-3 border-b"
                    style={{ borderColor: `${accentColor}22`, backgroundColor: `${accentColor}12` }}>
                    <span className="text-xs font-bold text-white">{group.label}</span>
                    <div className="flex items-center gap-3">
                      <span className="text-xs text-gray-500">{selCount}/{group.docs.length}</span>
                      <button onClick={() => allSel ? handleClearAll(group) : handleSelectAll(group)}
                        className="flex items-center gap-1 px-2.5 py-1 rounded-lg text-xs font-medium"
                        style={{ color: accentColor, border: `1px solid ${accentColor}44` }}>
                        {allSel ? <Square size={10}/> : <CheckSquare size={10}/>}
                        {allSel ? 'Clear all' : 'Select all'}
                      </button>
                    </div>
                  </div>
                  <div className="p-2 space-y-0.5 max-h-72 overflow-y-auto">
                    {group.docs.map(docId => {
                      const sel = selectedDocs.includes(docId)
                      return (
                        <button key={docId} onClick={() => toggleDoc(docId)}
                          className="w-full flex items-center gap-3 px-3 py-2.5 rounded-xl text-left transition-all duration-150"
                          style={{ backgroundColor: sel ? `${accentColor}18` : 'transparent', border: `1px solid ${sel ? accentColor+'44' : 'transparent'}` }}>
                          {sel ? <CheckCircle2 size={15} style={{ color: accentColor, flexShrink: 0 }}/> : <Circle size={15} className="text-gray-700 flex-shrink-0"/>}
                          <span className="font-mono text-xs font-bold w-12 shrink-0" style={{ color: sel ? accentColor : '#64748b' }}>{docId}</span>
                          <span className="text-xs text-gray-400 leading-tight">{DOC_TITLES[docId] ?? docId}</span>
                        </button>
                      )
                    })}
                  </div>
                </div>
              )
            })}
            <button onClick={() => { if (selectedDocs.length > 0) setStep(3) }}
              disabled={selectedDocs.length === 0}
              className="w-full mt-2 py-3 rounded-2xl text-sm font-bold transition-all duration-200 disabled:opacity-30"
              style={{ backgroundColor: `${accentColor}22`, color: accentColor, border: `2px solid ${accentColor}55` }}>
              Continue with {selectedDocs.length} document{selectedDocs.length !== 1 ? 's' : ''} →
            </button>
          </div>
        </div>
      )}

      {/* ── Step 3: Template Selection ──────────────────────────────── */}
      {step === 3 && standard && (
        <div className="w-full max-w-2xl mx-auto">
          <IllustrationBox color={accentColor}>
            <DocPipelineSVG color={accentColor}/>
          </IllustrationBox>
          <h2 className="text-lg font-bold text-white mb-1">Choose a Starting Template</h2>
          <p className="text-xs text-gray-400 mb-5">
            Optionally start from a pre-built certified template suite, or let the AI generate everything from your project info
          </p>
          <div className="space-y-3 mb-6">
            {/* Generate from scratch option */}
            <button
              onClick={() => setSelectedTemplateId('')}
              className="w-full flex items-center gap-4 p-4 rounded-2xl border-2 text-left transition-all"
              style={{ borderColor: selectedTemplateId === '' ? accentColor : '#1e293b', backgroundColor: selectedTemplateId === '' ? `${accentColor}0e` : '#09111f' }}
            >
              <div className="w-10 h-10 rounded-xl flex items-center justify-center flex-shrink-0"
                style={{ backgroundColor: `${accentColor}18`, border: `1px solid ${accentColor}33` }}>
                <Settings2 size={18} style={{ color: accentColor }}/>
              </div>
              <div className="flex-1 min-w-0">
                <div className="text-sm font-bold text-white">Generate from Scratch</div>
                <div className="text-xs text-gray-500 mt-0.5">
                  AI generates all selected documents using your project info and {standard} guidelines
                </div>
              </div>
              {selectedTemplateId === '' && <CheckCircle size={16} style={{ color: accentColor, flexShrink: 0 }}/>}
            </button>
            {/* Template suite options filtered by standard */}
            {WIZARD_TEMPLATES.filter(t => t.standard === standard && t.stage === stage).map(tpl => (
              <button key={tpl.id}
                onClick={() => { setSelectedTemplateId(tpl.id); setCustomTemplateFile(null) }}
                className="w-full flex items-center gap-4 p-4 rounded-2xl border-2 text-left transition-all"
                style={{ borderColor: selectedTemplateId === tpl.id ? accentColor : '#1e293b', backgroundColor: selectedTemplateId === tpl.id ? `${accentColor}0e` : '#09111f' }}
              >
                <div className="w-10 h-10 rounded-xl flex items-center justify-center flex-shrink-0"
                  style={{ backgroundColor: `${accentColor}18`, border: `1px solid ${accentColor}33` }}>
                  <FileText size={18} style={{ color: accentColor }}/>
                </div>
                <div className="flex-1 min-w-0">
                  <div className="text-sm font-bold text-white">{tpl.name}</div>
                  <div className="text-xs text-gray-500 mt-0.5">{tpl.desc}</div>
                  <div className="flex items-center gap-2 mt-1.5">
                    <span className="text-xs font-mono font-bold px-2 py-0.5 rounded"
                      style={{ backgroundColor: `${accentColor}18`, color: accentColor }}>
                      {tpl.docCount} docs
                    </span>
                    <span className="text-xs font-bold px-2 py-0.5 rounded"
                      style={{ backgroundColor: '#1a2744', color: '#64748b' }}>
                      {tpl.standard}
                    </span>
                  </div>
                </div>
                {selectedTemplateId === tpl.id && <CheckCircle size={16} style={{ color: accentColor, flexShrink: 0 }}/>}
              </button>
            ))}

            {/* Upload custom template */}
            {(() => {
              const isUpload = selectedTemplateId === '__upload__'
              const uploadInputRef = { current: null as HTMLInputElement | null }
              return (
                <div>
                  <button
                    onClick={() => { setSelectedTemplateId('__upload__'); setCustomTemplateFile(null) }}
                    className="w-full flex items-center gap-4 p-4 rounded-2xl border-2 text-left transition-all"
                    style={{ borderColor: isUpload ? accentColor : '#1e293b', backgroundColor: isUpload ? `${accentColor}0e` : '#09111f' }}
                  >
                    <div className="w-10 h-10 rounded-xl flex items-center justify-center flex-shrink-0"
                      style={{ backgroundColor: `${accentColor}18`, border: `1px solid ${accentColor}33` }}>
                      <Upload size={18} style={{ color: accentColor }}/>
                    </div>
                    <div className="flex-1 min-w-0">
                      <div className="text-sm font-bold text-white">Upload Your Own Template</div>
                      <div className="text-xs text-gray-500 mt-0.5">
                        Use a custom .docx or .pdf template as the reference structure for generation
                      </div>
                    </div>
                    {isUpload && <CheckCircle size={16} style={{ color: accentColor, flexShrink: 0 }}/>}
                  </button>

                  {/* File drop zone — shown only when upload is selected */}
                  {isUpload && (
                    <div className="mt-2 rounded-2xl border-2 overflow-hidden"
                      style={{ borderColor: customTemplateFile ? `${accentColor}88` : `${accentColor}33`, backgroundColor: customTemplateFile ? `${accentColor}0d` : '#090f1e' }}>
                      {customTemplateFile ? (
                        <div className="flex items-center gap-3 px-4 py-3">
                          <CheckCircle size={16} style={{ color: accentColor }}/>
                          <div className="flex-1 min-w-0">
                            <div className="text-xs font-bold text-white truncate">{customTemplateFile.name}</div>
                            <div className="text-xs text-gray-500">{(customTemplateFile.size / 1024).toFixed(1)} KB</div>
                          </div>
                          <button onClick={() => setCustomTemplateFile(null)}>
                            <X size={13} className="text-gray-500 hover:text-white transition-colors"/>
                          </button>
                        </div>
                      ) : (
                        <button
                          onClick={() => {
                            const inp = document.createElement('input')
                            inp.type = 'file'
                            inp.accept = '.docx,.pdf,.doc'
                            inp.onchange = (e) => {
                              const f = (e.target as HTMLInputElement).files?.[0]
                              if (f) setCustomTemplateFile(f)
                            }
                            inp.click()
                          }}
                          className="w-full flex flex-col items-center gap-2 py-5 hover:bg-white/5 transition-colors"
                        >
                          <Upload size={20} style={{ color: accentColor, opacity: 0.6 }}/>
                          <span className="text-xs text-gray-400">Click to browse for template file</span>
                          <span className="text-xs text-gray-600">DOCX · PDF · DOC</span>
                        </button>
                      )}
                    </div>
                  )}
                </div>
              )
            })()}
          </div>
          <button
            disabled={selectedTemplateId === '__upload__' && !customTemplateFile}
            onClick={() => {
              if (selectedTemplateId === '__upload__' && customTemplateFile) {
                const uploadHint = `Using custom uploaded template: ${customTemplateFile.name}. `
                setTemplateStructureHint(uploadHint)
                setProjectInfo({ additional_context: uploadHint + additionalContext })
              } else if (selectedTemplateId && selectedTemplateId !== '__upload__') {
                const suite = WIZARD_TEMPLATES.find(t => t.id === selectedTemplateId)
                if (suite) {
                  // Extract template-specific placeholder questions
                  // Get the FIRST template for any selected doc in this suite
                  const firstTpl = TEMPLATES.find(t =>
                    selectedDocs.includes(t.docId as DocId) && t.standard === standard
                  )
                  const allTplForStage = TEMPLATES.filter(t =>
                    selectedDocs.includes(t.docId as DocId) && t.standard === standard
                  )
                  // Build a combined template for placeholder extraction
                  const combinedTemplate = allTplForStage.reduce<Template | null>((acc, t) => {
                    if (!acc) return t
                    return { ...acc, sections: [...acc.sections, ...t.sections] }
                  }, null)
                  setTemplateQuestions(extractTemplatePlaceholders(combinedTemplate ?? undefined))
                  // Build structural guidance from real TEMPLATES sections for selected docs
                  const lines: string[] = []
                  selectedDocs.forEach(docId => {
                    const tpl = TEMPLATES.find(t => t.docId === docId && t.standard === standard)
                    if (tpl) {
                      const sectionDetails = tpl.sections.map(s => {
                        const contentPreview = Array.isArray(s.content)
                          ? s.content.slice(0, 6).join(' | ')
                          : (typeof s.content === 'string' ? s.content.slice(0, 240) : '')
                        return `  - ${s.heading}${contentPreview ? `\n      ${contentPreview}` : ''}`
                      }).join('\n')
                      lines.push(`${docId} (${tpl.name} ${tpl.version}) sections:\n${sectionDetails}`)
                    }
                  })
                  const structureHint = lines.length > 0
                    ? `IMPORTANT: Use the "${suite.name}" certified template suite as the structural reference. ` +
                      `Each generated document MUST follow the exact section headings, ordering, and content scope ` +
                      `defined in the templates below. Do not invent new top-level sections; replace placeholders ` +
                      `like [PROJECT_NAME] with actual project values.\n\n` +
                      lines.join('\n\n') + '\n\n'
                    : `Using "${suite.name}" template suite as the structural reference.\n\n`
                  setTemplateStructureHint(structureHint)
                  setProjectInfo({ additional_context: structureHint + additionalContext })
                }
              } else {
                // No template chosen — clear any previously set hint
                setTemplateStructureHint('')
                setTemplateQuestions([])
                setProjectInfo({ additional_context: additionalContext })
              }
              setStep(requiredInputs.length > 0 ? 4 : 5)
            }}
            className="w-full py-3 rounded-2xl text-sm font-bold transition-all duration-200 disabled:opacity-40"
            style={{ backgroundColor: `${accentColor}22`, color: accentColor, border: `2px solid ${accentColor}55` }}
          >
            {selectedTemplateId === '__upload__'
              ? (customTemplateFile ? `Continue with Custom Template →` : 'Upload a file to continue')
              : selectedTemplateId
                ? `Continue with Template →`
                : 'Continue without Template →'}
          </button>
        </div>
      )}

      {/* ── Step 4: Upload ───────────────────────────────────────────── */}
      {step === 4 && (
        <div className="w-full max-w-2xl mx-auto">
          <IllustrationBox color={accentColor}>
            <UploadExtractSVG color={accentColor}/>
          </IllustrationBox>
          <h2 className="text-lg font-bold text-white mb-1">Upload Source Documents</h2>
          <p className="text-xs text-gray-400 mb-5">Upload input files to extract project context automatically</p>
          <div className="mb-4 space-y-2">
            {requiredInputs.map(inp => {
              const neededBy = selectedDocs.filter(d => INPUT_DEPS[d]?.includes(inp))
              return (
                <div key={inp} className="flex items-start gap-3 p-3 rounded-xl border text-xs"
                  style={{ borderColor: `${accentColor}33`, backgroundColor: `${accentColor}0d` }}>
                  <span className="font-mono font-bold px-2 py-0.5 rounded shrink-0 mt-0.5"
                    style={{ backgroundColor: `${accentColor}22`, color: accentColor }}>{inp}</span>
                  <div>
                    <div className="text-gray-300 font-medium">{INPUT_DOC_INFO[inp]?.title}</div>
                    <div className="text-gray-500 mt-0.5">
                      Required by:{' '}
                      {neededBy.map((d, i) => (
                        <span key={d}><span className="font-mono font-semibold" style={{ color: accentColor }}>{d}</span>{i < neededBy.length-1 ? ', ':''}</span>
                      ))}
                    </div>
                  </div>
                </div>
              )
            })}
          </div>
          <div className="space-y-3 mb-5">
            {requiredInputs.map(key => (
              <FileDropZone key={key} docKey={key} info={INPUT_DOC_INFO[key]} file={files[key] ?? null} onFile={setFile} accentColor={accentColor}/>
            ))}
          </div>
          {uploadErr && (
            <div className="flex items-center gap-2 mb-4 px-3 py-2 rounded-xl bg-red-900/30 border border-red-700/50 text-red-300 text-xs">
              <AlertCircle size={13}/> {uploadErr}
            </div>
          )}
          <div className="flex flex-col gap-2">
            <button onClick={handleUpload} disabled={uploading || requiredInputs.every(k => !files[k])}
              className="w-full flex items-center justify-center gap-2 py-3 rounded-2xl text-sm font-bold transition-all duration-200 disabled:opacity-40"
              style={{ backgroundColor: accentColor, color: '#fff', boxShadow: `0 4px 20px ${accentColor}44` }}>
              {uploading ? <><Loader2 size={15} className="animate-spin"/> Extracting…</> : <><Upload size={15}/> Upload &amp; Extract Project Info</>}
            </button>
            <button onClick={() => setStep(5)} className="w-full flex items-center justify-center gap-2 py-2.5 rounded-2xl text-xs text-gray-500 hover:text-gray-300 transition-colors">
              <SkipForward size={13}/> Skip — proceed without uploading
            </button>
            <div className="flex items-center gap-2 mt-1 px-1">
              <MessageCircle size={11} className="text-gray-600"/>
              <span className="text-xs text-gray-600">Next: Project info assistant will ask a few questions</span>
            </div>
          </div>
        </div>
      )}

      {/* ── Step 5: Section Q&A ──────────────────────────────────────── */}
      {step === 5 && (
        <div className="w-full max-w-2xl mx-auto">
          <IllustrationBox color={accentColor}>
            <QAChatSVG color={accentColor}/>
          </IllustrationBox>
          <h2 className="text-lg font-bold text-white mb-1">Project Information</h2>
          <p className="text-xs text-gray-400 mb-5">Answer a few questions so documents are accurate and compliant</p>
          <SectionChat selectedDocs={selectedDocs} onDone={() => setStep(6)} accentColor={accentColor} templateQuestions={templateQuestions}/>
        </div>
      )}

      {/* ── Step 6: Review & Generate ───────────────────────────────── */}
      {step === 6 && (
        <div className="w-full max-w-2xl mx-auto">
          <IllustrationBox color={accentColor}>
            <ReviewSVG color={accentColor}/>
          </IllustrationBox>
          <h2 className="text-lg font-bold text-white mb-1">Review &amp; Generate</h2>
          <p className="text-xs text-gray-400 mb-5">Confirm your selection and start document generation</p>

          {extracted && Object.keys(extracted).length > 0 && (
            <div className="mb-4 rounded-2xl border overflow-hidden" style={{ borderColor: `${accentColor}44`, backgroundColor: '#0b1120' }}>
              <div className="px-4 py-2.5 border-b flex items-center gap-2" style={{ borderColor: `${accentColor}22`, backgroundColor: `${accentColor}12` }}>
                <CheckCircle size={14} style={{ color: accentColor }}/>
                <span className="text-xs font-bold text-white">Extracted from uploaded documents</span>
              </div>
              <div className="divide-y" style={{ borderColor: '#1e293b' }}>
                {[['Project Name',extracted.project_name],['DAL Level',extracted.dal_level],['Aircraft Type',extracted.aircraft_type],
                  ['Developer',extracted.dev_org],['Cert Authority',extracted.cert_authority],['Language',extracted.programming_language],
                  ['Processor',extracted.processor],['Compiler',extracted.compiler],['RTOS',extracted.rtos],
                ].filter(([,v]) => v).map(([label,value]) => (
                  <div key={label as string} className="flex justify-between px-4 py-2 text-xs">
                    <span className="text-gray-500">{label}</span>
                    <span className="font-medium text-white">{value}</span>
                  </div>
                ))}
              </div>
            </div>
          )}

          <div className="rounded-2xl border p-4 mb-5" style={{ borderColor: `${accentColor}33`, backgroundColor: `${accentColor}0d` }}>
            <div className="flex justify-between text-xs mb-2">
              <span className="text-gray-400">Standard</span><span className="font-bold text-white">{standard}</span>
            </div>
            <div className="flex justify-between text-xs mb-2">
              <span className="text-gray-400">Template</span>
              <span className="font-bold" style={{ color: selectedTemplateId ? accentColor : '#475569' }}>
                {selectedTemplateId === '__upload__' ? (customTemplateFile ? customTemplateFile.name : 'Custom Upload') : selectedTemplateId ? (WIZARD_TEMPLATES.find(t => t.id === selectedTemplateId)?.name ?? 'Custom') : 'None (from scratch)'}
              </span>
            </div>
            <div className="flex justify-between text-xs mb-3">
              <span className="text-gray-400">Stage</span>
              <span className="font-bold text-white">{stage?.replace('stage','Stage ').replace('planning','Planning').toUpperCase()}</span>
            </div>
            <div className="flex flex-wrap gap-1.5 pt-3 border-t" style={{ borderColor: `${accentColor}22` }}>
              {selectedDocs.map(d => (
                <span key={d} className="text-xs font-mono font-bold px-2 py-0.5 rounded"
                  style={{ backgroundColor: `${accentColor}22`, color: accentColor }}>{d}</span>
              ))}
            </div>
          </div>

          {/* Additional project context — fed to LLM to eliminate placeholders */}
          <div className="mb-4">
            <label className="flex items-center gap-2 text-xs font-semibold text-gray-300 mb-2">
              <span style={{ color: accentColor }}>✦</span>
              Additional Project Details
              <span className="text-gray-600 font-normal">(optional — helps avoid placeholders)</span>
            </label>
            <textarea
              value={additionalContext}
              onChange={e => {
                setAdditionalContext(e.target.value)
                setProjectInfo({ additional_context: templateStructureHint + e.target.value })
              }}
              rows={4}
              placeholder={
                "Provide any project-specific details the AI may not know, e.g.:\n" +
                "• CM tool: Git + GitLab CE 14.0\n" +
                "• Test tool: VectorCAST 2023.sp3\n" +
                "• Safety monitor: LockStep ARM Cortex-M7 watchdog"
              }
              className="w-full text-xs text-gray-300 rounded-xl px-3 py-2.5 border focus:outline-none resize-none leading-relaxed"
              style={{ backgroundColor: '#060c18', borderColor: additionalContext ? `${accentColor}66` : '#1a2744' }}
              onFocus={e => (e.currentTarget.style.borderColor = `${accentColor}88`)}
              onBlur={e => (e.currentTarget.style.borderColor = additionalContext ? `${accentColor}66` : '#1a2744')}
            />
            <p className="text-xs text-gray-600 mt-1.5 leading-relaxed">
              This context is injected into every document prompt so the AI can fill in
              project-specific sections instead of leaving placeholders.
            </p>
          </div>

          <button onClick={() => { if (canGenerate) onGenerate(selectedDocs) }} disabled={!canGenerate}
            className="w-full flex items-center justify-center gap-2.5 py-4 rounded-2xl text-sm font-bold tracking-wide transition-all duration-200 disabled:opacity-40"
            style={{ backgroundColor: accentColor, color: '#fff', boxShadow: canGenerate ? `0 8px 32px ${accentColor}55` : 'none' }}>
            <Play size={16} fill="currentColor"/>
            Generate {selectedDocs.length} Document{selectedDocs.length !== 1 ? 's' : ''}
          </button>
        </div>
      )}

      {/* Back / Reset */}
      {step > 0 && (
        <div className="flex items-center gap-4 mt-8">
          <button onClick={handleBack} className="flex items-center gap-1.5 text-xs text-gray-500 hover:text-gray-300 transition-colors">
            <ChevronLeft size={14}/> Back
          </button>
          <button onClick={handleReset} className="flex items-center gap-1.5 text-xs text-gray-600 hover:text-gray-400 transition-colors">
            <RotateCcw size={11}/> Start over
          </button>
        </div>
      )}
    </div>
  )
}
