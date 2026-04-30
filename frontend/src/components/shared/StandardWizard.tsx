import { useState } from 'react'
import { ChevronRight, Cpu, Code2, RotateCcw } from 'lucide-react'
import {
  DocId,
  Standard,
  STAGE1_DOCS, STAGE4_DOCS,
  HW_STAGE1_DOCS, HW_STAGE4_DOCS,
  DOC_TITLES,
} from '../../types/document'
import { useDocumentStore } from '../../store/documentStore'

type StageChoice = 'stage1' | 'stage4' | 'both'

interface Props {
  onSelectionReady?: (docs: DocId[]) => void
}

function docGroups(standard: Standard, stage: StageChoice): { label: string; docs: DocId[] }[] {
  if (standard === 'DO-178C') {
    if (stage === 'stage1') return [{ label: 'Stage 1 — Planning & Development', docs: STAGE1_DOCS }]
    if (stage === 'stage4') return [{ label: 'Stage 4 — Completion', docs: STAGE4_DOCS }]
    return [
      { label: 'Stage 1 — Planning & Development', docs: STAGE1_DOCS },
      { label: 'Stage 4 — Completion', docs: STAGE4_DOCS },
    ]
  } else {
    if (stage === 'stage1') return [{ label: 'Stage 1 — Planning & Design', docs: HW_STAGE1_DOCS }]
    if (stage === 'stage4') return [{ label: 'Stage 4 — Completion', docs: HW_STAGE4_DOCS }]
    return [
      { label: 'Stage 1 — Planning & Design', docs: HW_STAGE1_DOCS },
      { label: 'Stage 4 — Completion', docs: HW_STAGE4_DOCS },
    ]
  }
}

export function StandardWizard({ onSelectionReady }: Props) {
  const { selectedDocs, setSelectedDocs } = useDocumentStore()
  const [standard, setStandard] = useState<Standard | null>(null)
  const [stage, setStage] = useState<StageChoice | null>(null)

  const applyPreset = (std: Standard, stg: StageChoice) => {
    const groups = docGroups(std, stg)
    const presetDocs = groups.flatMap(g => g.docs)
    setSelectedDocs(presetDocs)
    onSelectionReady?.(presetDocs)
  }

  const handleStandardSelect = (std: Standard) => {
    setStandard(std)
    setStage(null)
    setSelectedDocs([])
  }

  const handleStageSelect = (stg: StageChoice) => {
    setStage(stg)
    if (standard) applyPreset(standard, stg)
  }

  const handleReset = () => {
    setStandard(null)
    setStage(null)
    setSelectedDocs([])
  }

  const toggleDoc = (docId: DocId) => {
    if (selectedDocs.includes(docId)) {
      setSelectedDocs(selectedDocs.filter(d => d !== docId))
    } else {
      setSelectedDocs([...selectedDocs, docId])
    }
  }

  const groups = standard && stage ? docGroups(standard, stage) : []

  return (
    <div className="space-y-5">
      {/* Step 1 — Standard */}
      <div>
        <div className="flex items-center gap-2 mb-3">
          <span className="w-5 h-5 rounded-full bg-blue-600 text-white text-xs flex items-center justify-center font-bold">1</span>
          <span className="text-sm font-semibold text-white">Select Standard</span>
          {standard && (
            <button onClick={handleReset} className="ml-auto text-xs text-gray-500 hover:text-gray-300 flex items-center gap-1">
              <RotateCcw size={10}/> Reset
            </button>
          )}
        </div>
        <div className="grid grid-cols-2 gap-3">
          {(['DO-178C', 'DO-254'] as Standard[]).map(std => (
            <button
              key={std}
              onClick={() => handleStandardSelect(std)}
              className={`flex flex-col items-start p-4 rounded-lg border transition-all text-left ${
                standard === std
                  ? 'border-blue-500 bg-blue-600/20 text-white'
                  : 'border-navy-600 bg-navy-700 text-gray-300 hover:border-navy-500 hover:bg-navy-600'
              }`}
            >
              <div className="flex items-center gap-2 mb-1">
                {std === 'DO-178C' ? <Code2 size={16}/> : <Cpu size={16}/>}
                <span className="font-semibold text-sm">{std}</span>
              </div>
              <span className="text-xs text-gray-400">
                {std === 'DO-178C'
                  ? 'Airborne Software Certification'
                  : 'Airborne Electronic Hardware Certification'}
              </span>
            </button>
          ))}
        </div>
      </div>

      {/* Step 2 — Stage */}
      {standard && (
        <div>
          <div className="flex items-center gap-2 mb-3">
            <span className="w-5 h-5 rounded-full bg-blue-600 text-white text-xs flex items-center justify-center font-bold">2</span>
            <span className="text-sm font-semibold text-white">Select Stage</span>
          </div>
          <div className="grid grid-cols-3 gap-2">
            {([
              { id: 'stage1' as StageChoice, label: 'Stage 1', desc: 'Planning & Development' },
              { id: 'stage4' as StageChoice, label: 'Stage 4', desc: 'Completion' },
              { id: 'both' as StageChoice, label: 'Both Stages', desc: 'Full lifecycle' },
            ]).map(opt => (
              <button
                key={opt.id}
                onClick={() => handleStageSelect(opt.id)}
                className={`flex flex-col p-3 rounded-lg border transition-all text-left ${
                  stage === opt.id
                    ? 'border-blue-500 bg-blue-600/20 text-white'
                    : 'border-navy-600 bg-navy-700 text-gray-300 hover:border-navy-500 hover:bg-navy-600'
                }`}
              >
                <span className="font-semibold text-xs">{opt.label}</span>
                <span className="text-xs text-gray-400 mt-0.5">{opt.desc}</span>
              </button>
            ))}
          </div>
        </div>
      )}

      {/* Step 3 — Doc selection (pre-filled, still toggleable) */}
      {standard && stage && groups.length > 0 && (
        <div>
          <div className="flex items-center gap-2 mb-3">
            <span className="w-5 h-5 rounded-full bg-blue-600 text-white text-xs flex items-center justify-center font-bold">3</span>
            <span className="text-sm font-semibold text-white">Documents</span>
            <ChevronRight size={12} className="text-gray-500"/>
            <span className="text-xs text-gray-400">{selectedDocs.length} selected</span>
            <div className="ml-auto flex gap-3">
              <button
                onClick={() => setSelectedDocs(groups.flatMap(g => g.docs))}
                className="text-xs text-blue-400 hover:text-blue-300"
              >
                Select all
              </button>
              <button
                onClick={() => setSelectedDocs([])}
                className="text-xs text-gray-500 hover:text-gray-300"
              >
                Clear
              </button>
            </div>
          </div>
          <div className="space-y-3">
            {groups.map(group => (
              <div key={group.label}>
                <div className="text-xs text-gray-500 uppercase tracking-wider mb-2">{group.label}</div>
                <div className="grid grid-cols-2 gap-1.5">
                  {group.docs.map(docId => {
                    const sel = selectedDocs.includes(docId)
                    return (
                      <button
                        key={docId}
                        onClick={() => toggleDoc(docId)}
                        className={`flex items-center gap-2 px-3 py-2 rounded text-left transition-colors ${
                          sel ? 'bg-blue-600 text-white' : 'bg-navy-700 text-gray-300 hover:bg-navy-600'
                        }`}
                      >
                        <span className="font-mono text-xs font-bold w-12 shrink-0">{docId}</span>
                        <span className="text-xs text-gray-300 truncate">{DOC_TITLES[docId]?.split(' ').slice(0, 3).join(' ')}</span>
                      </button>
                    )
                  })}
                </div>
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  )
}
