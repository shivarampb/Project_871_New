// ─── Document IDs ────────────────────────────────────────────────────────────
export type DocId =
  // DO-178C  Stage 1 (Planning & Development)
  | 'PSAC' | 'SVP' | 'SDP' | 'SQAP' | 'SCMP' | 'SRS' | 'SDS' | 'SCS'
  // DO-178C  Stage 4 (Completion)
  | 'SAS' | 'SECI' | 'SCI' | 'IVVR'
  // DO-254  Planning Documents
  | 'PHAC' | 'HDP' | 'HVVP' | 'HCMP' | 'HQAP' | 'HRS' | 'HDS' | 'HArS'
  // DO-254  Stage 4 Documents
  | 'HAS' | 'HECI' | 'HCI'

export type DocStatus =
  | 'pending' | 'generating' | 'awaiting_approval'
  | 'approved' | 'rejected' | 'failed' | 'invalidated' | 'skipped' | 'in_review'

export interface DocumentVersion {
  version: number
  content: string
  summary?: string
  approved_at: string | null
}

export interface DocMeta {
  doc_id: DocId
  doc_title: string
  standard: Standard
  stage: 'planning' | 'stage1' | 'stage4'
  dependencies: string[]
  dal_requirements: string[]
}

export type Standard = 'DO-178C' | 'DO-254'

// ─── Titles ───────────────────────────────────────────────────────────────────
export const DOC_TITLES: Record<string, string> = {
  // DO-178C Stage 1
  PSAC:  'Plan for Software Aspects of Certification',
  SVP:   'Software Verification Plan',
  SDP:   'Software Development Plan',
  SQAP:  'Software Quality Assurance Plan',
  SCMP:  'Software Configuration Management Plan',
  SRS:   'Software Requirements Specification',
  SDS:   'Software Design Specification',
  SCS:   'Software Construction Specification',
  // DO-178C Stage 4
  SAS:   'Software Accomplishment Summary',
  SECI:  'Software End Item Configuration Index',
  SCI:   'Software Configuration Index',
  IVVR:  'Integration, Verification, Validation Report',
  // DO-254 Planning
  PHAC:  'Plan for Hardware Aspects of Certification',
  HDP:   'Hardware Development Plan',
  HVVP:  'Hardware Verification & Validation Plan',
  HCMP:  'Hardware Configuration Management Plan',
  HQAP:  'Hardware Quality Assurance Plan',
  HRS:   'Hardware Requirements Specification',
  HDS:   'Hardware Design Specification',
  HArS:  'Hardware Architecture Specification',
  // DO-254 Stage 4
  HAS:   'Hardware Accomplishment Summary',
  HECI:  'Hardware End Item Configuration Index',
  HCI:   'Hardware Configuration Index',
}

// ─── Document groupings ───────────────────────────────────────────────────────

// DO-178C
export const STAGE1_DOCS:   DocId[] = ['PSAC','SVP','SDP','SQAP','SCMP','SRS','SDS','SCS']
export const STAGE4_DOCS:   DocId[] = ['SAS','SECI','SCI','IVVR']
export const ALL_178C_DOCS: DocId[] = [...STAGE1_DOCS, ...STAGE4_DOCS]

// DO-254
export const HW_PLANNING_DOCS: DocId[] = ['PHAC','HDP','HVVP','HCMP','HQAP','HRS','HDS','HArS']
export const HW_STAGE4_DOCS:   DocId[] = ['HAS','HECI','HCI']
export const ALL_254_DOCS:     DocId[] = [...HW_PLANNING_DOCS, ...HW_STAGE4_DOCS]

// Legacy alias so older imports keep compiling
export const HW_STAGE1_DOCS = HW_PLANNING_DOCS

export const ALL_DOCS: DocId[] = [...ALL_178C_DOCS, ...ALL_254_DOCS]
