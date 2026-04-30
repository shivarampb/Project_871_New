/**
 * NextDocSuggestion — Shows which documents are ready to generate next,
 * based on the DO-178C/DO-254 dependency chain.
 *
 * A doc's dependencies are "satisfied" as soon as they reach
 * awaiting_approval OR approved status (generation is complete).
 */
import { useState, useEffect, useRef } from 'react'
import { ChevronRight, X, Rocket } from 'lucide-react'
import { useDocumentStore } from '../../store/documentStore'

type DocId = string

const DEPS: Record<DocId, DocId[]> = {
  // DO-178C Stage 1
  PSAC: [],
  SVP:  ['PSAC'],
  SQAP: ['PSAC'],
  SCMP: ['PSAC', 'SVP'],
  SDP:  ['PSAC', 'SCMP', 'SQAP'],
  SRS:  ['PSAC', 'SDP'],
  SDS:  ['PSAC', 'SDP'],
  SCS:  ['PSAC', 'SDP'],
  // DO-178C Stage 4 — need all Stage 1 docs complete
  SECI: ['PSAC', 'SDP', 'SVP', 'SQAP', 'SCMP', 'SRS', 'SDS', 'SCS'],
  SCI:  ['PSAC', 'SDP', 'SVP', 'SQAP', 'SCMP', 'SRS', 'SDS', 'SCS'],
  IVVR: ['PSAC', 'SDP', 'SVP', 'SQAP', 'SCMP', 'SRS', 'SDS', 'SCS'],
  SAS:  ['PSAC', 'SDP', 'SVP', 'SQAP', 'SCMP', 'SRS', 'SDS', 'SCS', 'SECI', 'SCI', 'IVVR'],
  // DO-254 Planning
  PHAC: [],
  HDP:  ['PHAC'],
  HVVP: ['PHAC'],
  HCMP: ['PHAC', 'HVVP'],
  HQAP: ['PHAC'],
  HRS:  ['PHAC', 'HDP'],
  HDS:  ['PHAC', 'HDP'],
  HArS: ['PHAC', 'HDP'],
  // DO-254 Stage 4
  HECI: ['PHAC', 'HDP', 'HVVP', 'HCMP', 'HQAP', 'HRS', 'HDS', 'HArS'],
  HCI:  ['PHAC', 'HDP', 'HVVP', 'HCMP', 'HQAP', 'HRS', 'HDS', 'HArS'],
  HAS:  ['PHAC', 'HDP', 'HVVP', 'HCMP', 'HQAP', 'HRS', 'HDS', 'HArS', 'HECI', 'HCI'],
}

const DOC_LABELS: Record<DocId, string> = {
  // DO-178C Stage 1
  PSAC: 'Plan for Software Aspects of Certification',
  SVP:  'Software Verification Plan',
  SQAP: 'Software Quality Assurance Plan',
  SCMP: 'Software Configuration Management Plan',
  SDP:  'Software Development Plan',
  SRS:  'Software Requirements Specification',
  SDS:  'Software Design Specification',
  SCS:  'Software Construction Specification',
  // DO-178C Stage 4
  SECI: 'Software End Item Configuration Index',
  SCI:  'Software Configuration Index',
  IVVR: 'Integration, Verification, Validation Report',
  SAS:  'Software Accomplishment Summary',
  // DO-254 Planning
  PHAC: 'Plan for Hardware Aspects of Certification',
  HDP:  'Hardware Development Plan',
  HVVP: 'Hardware Verification & Validation Plan',
  HCMP: 'Hardware Configuration Management Plan',
  HQAP: 'Hardware Quality Assurance Plan',
  HRS:  'Hardware Requirements Specification',
  HDS:  'Hardware Design Specification',
  HArS: 'Hardware Architecture Specification',
  // DO-254 Stage 4
  HECI: 'Hardware End Item Configuration Index',
  HCI:  'Hardware Configuration Index',
  HAS:  'Hardware Accomplishment Summary',
}

// Statuses that unlock dependents
const DONE_STATUSES = new Set(['awaiting_approval', 'approved'])
// Statuses that mean the doc is already "handled" — don't suggest it
const HANDLED_STATUSES = new Set(['awaiting_approval', 'approved', 'generating', 'failed', 'skipped', 'invalidated'])

interface SuggestedDoc { id: DocId; label: string }

function computeAvailable(
  docs: Record<string, { status: string }>,
  selectedDocs: DocId[],
): SuggestedDoc[] {
  const selectedSet = new Set(selectedDocs)
  const doneSet = new Set(
    Object.entries(docs)
      .filter(([, d]) => DONE_STATUSES.has(d.status))
      .map(([id]) => id),
  )

  return Object.entries(DEPS)
    .filter(([doc, deps]) => {
      if (!selectedSet.has(doc)) return false
      const entry = docs[doc]
      // Skip docs already in any active/terminal state
      if (entry && HANDLED_STATUSES.has(entry.status)) return false
      // All dependencies must have finished generating
      return deps.every(d => doneSet.has(d))
    })
    .map(([doc]) => ({ id: doc, label: DOC_LABELS[doc] ?? doc }))
}

export function NextDocSuggestion() {
  const docs         = useDocumentStore(s => s.docs)
  const selectedDocs = useDocumentStore(s => s.selectedDocs)

  const [dismissed,     setDismissed]     = useState(false)
  const [prevDoneCount, setPrevDoneCount] = useState(0)
  const [flash,         setFlash]         = useState(false)
  const timerRef = useRef<ReturnType<typeof setTimeout> | null>(null)

  const doneCount = Object.values(docs).filter(d => DONE_STATUSES.has(d.status)).length
  const suggested = computeAvailable(docs, selectedDocs)

  useEffect(() => {
    if (doneCount > prevDoneCount) {
      setPrevDoneCount(doneCount)
      setDismissed(false)
      setFlash(true)
      if (timerRef.current) clearTimeout(timerRef.current)
      timerRef.current = setTimeout(() => setFlash(false), 1400)
    }
  }, [doneCount, prevDoneCount])

  if (suggested.length === 0 || dismissed) return null

  return (
    <div
      className="mx-3 mb-2 rounded-xl border overflow-hidden transition-all duration-500"
      style={{
        backgroundColor: flash ? '#0f2a4a' : '#0a1930',
        borderColor:     flash ? '#2563eb' : '#1e3a6e',
        boxShadow:       flash ? '0 0 0 2px #2563eb33' : 'none',
      }}
    >
      <div className="flex items-center justify-between px-3 py-2 border-b" style={{ borderColor: '#1a2744' }}>
        <div className="flex items-center gap-2">
          <Rocket size={12} className="text-blue-400" />
          <span className="text-xs font-semibold text-blue-300">Ready to generate next</span>
        </div>
        <button onClick={() => setDismissed(true)} className="text-gray-600 hover:text-gray-400 transition-colors">
          <X size={12} />
        </button>
      </div>
      <div className="px-3 py-2 space-y-1.5">
        {suggested.map(doc => (
          <div key={doc.id} className="flex items-start gap-2">
            <ChevronRight size={12} className="text-blue-500 mt-0.5 flex-shrink-0" />
            <div>
              <span className="text-xs font-bold text-blue-400">{doc.id}</span>
              <span className="text-xs text-gray-500 ml-1.5">{doc.label}</span>
            </div>
          </div>
        ))}
        <p className="text-xs text-gray-600 leading-relaxed">
          Dependencies complete — these documents can now be generated.
        </p>
      </div>
    </div>
  )
}
