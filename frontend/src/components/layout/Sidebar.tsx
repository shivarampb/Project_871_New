/**
 * Sidebar — Document Generation Dashboard.
 * Shows all selected documents grouped by wave with rich status indicators.
 */
import { FileText, CheckCircle2, Clock, Loader2, XCircle, AlertCircle, CircleDot, SkipForward } from 'lucide-react'
import { DocId, DOC_TITLES } from '../../types/document'
import { useDocumentStore }  from '../../store/documentStore'
import { useSessionStore }   from '../../store/sessionStore'
import { useApproval }       from '../../hooks/useApproval'
import { NextDocSuggestion } from '../shared/NextDocSuggestion'
import client from '../../api/client'

interface Props {
  selectedDoc:    DocId | null
  onSelectDoc:    (docId: DocId) => void
  onOpenSettings?: () => void
}

const STATUS_CONFIG = {
  pending:           { color: '#475569', bg: '#1a2744', icon: <Clock    size={12} />, label: 'Pending'           },
  generating:        { color: '#60a5fa', bg: '#1e3a5f', icon: <Loader2  size={12} className="animate-spin" />, label: 'Generating' },
  awaiting_approval: { color: '#fbbf24', bg: '#451a03', icon: <AlertCircle size={12} />, label: 'Awaiting Approval' },
  approved:          { color: '#22c55e', bg: '#14532d', icon: <CheckCircle2 size={12} />, label: 'Approved'         },
  failed:            { color: '#ef4444', bg: '#450a0a', icon: <XCircle  size={12} />, label: 'Failed'            },
  invalidated:       { color: '#a855f7', bg: '#2e1065', icon: <CircleDot size={12} />, label: 'Invalidated'       },
  skipped:           { color: '#94a3b8', bg: '#1e293b', icon: <SkipForward size={12} />, label: 'Skipped' },
} as const

function DocCard({
  docId, isSelected, onSelect, onReopen, currentWave,
}: {
  docId:       DocId
  isSelected:  boolean
  onSelect:    (id: DocId) => void
  onReopen:    (id: DocId) => void
  currentWave: number
}) {
  const entry    = useDocumentStore(s => s.docs[docId])
  const status   = entry?.status ?? 'pending'
  const attempt  = entry?.attempt ?? 1
  const vCount   = entry?.versions?.length ?? 0
  const cfg      = STATUS_CONFIG[status as keyof typeof STATUS_CONFIG] ?? STATUS_CONFIG.pending
  const isActive = status === 'generating'

  return (
    <button
      onClick={() => onSelect(docId)}
      onDoubleClick={() => status === 'approved' && onReopen(docId)}
      className="w-full text-left rounded-xl border px-3 py-2.5 transition-all duration-200 group"
      style={{
        borderColor:     isSelected ? '#3b82f6' : (isActive ? '#1e3a5f' : '#1a2744'),
        backgroundColor: isSelected ? '#0f1e3a' : (isActive ? cfg.bg + '66' : '#080d1a'),
        boxShadow:       isSelected ? '0 0 16px #3b82f622' : isActive ? '0 0 12px ' + cfg.color + '18' : 'none',
      }}
    >
      <div className="flex items-center gap-2">
        <div className="w-5 h-5 rounded-full flex items-center justify-center flex-shrink-0"
          style={{ backgroundColor: cfg.bg, color: cfg.color }}>
          {cfg.icon}
        </div>
        <div className="flex-1 min-w-0">
          <div className="flex items-center gap-1.5">
            <span className="text-xs font-mono font-bold"
              style={{ color: isSelected ? '#60a5fa' : cfg.color }}>
              {docId}
            </span>
            {vCount > 0 && (
              <span className="text-xs font-mono px-1 rounded"
                style={{ backgroundColor: '#1a2744', color: '#60a5fa' }}>
                v{vCount}
              </span>
            )}
            {attempt > 1 && status === 'generating' && (
              <span className="text-xs text-yellow-500">#{attempt}</span>
            )}
          </div>
          <div className="text-xs text-gray-600 truncate leading-tight">
            {DOC_TITLES[docId] ?? docId}
          </div>
        </div>
        {status === 'approved' && (
          <CheckCircle2 size={13} className="text-green-500 flex-shrink-0" />
        )}
        {status === 'awaiting_approval' && (
          <span className="text-xs font-bold text-yellow-400 flex-shrink-0">REVIEW</span>
        )}
      </div>
      {isActive && (
        <div className="mt-1.5 h-0.5 rounded-full overflow-hidden" style={{ backgroundColor: '#1a2744' }}>
          <div className="h-full rounded-full animate-pulse" style={{ backgroundColor: cfg.color, width: '60%' }} />
        </div>
      )}
    </button>
  )
}

export function Sidebar({ selectedDoc, onSelectDoc, onOpenSettings }: Props) {
  const { reopen }      = useApproval()
  const docs            = useDocumentStore(s => s.docs)
  const selectedDocs    = useDocumentStore(s => s.selectedDocs)
  const { currentWave } = useSessionStore()

  const approved = Object.values(docs).filter(d => d.status === 'approved').length
  const total    = selectedDocs.length
  const active   = Object.values(docs).filter(d => d.status === 'generating').length
  const pending  = Object.values(docs).filter(d => d.status === 'pending').length

  const hasActivity = total > 0

  return (
    <aside className="w-60 flex-shrink-0 flex flex-col border-r h-screen"
      style={{ backgroundColor: '#0b1120', borderColor: '#1a2744' }}>

      {/* Header */}
      <div className="px-4 py-4 border-b" style={{ borderColor: '#1a2744' }}>
        <div className="flex items-center gap-2 mb-3">
          <FileText size={16} className="text-blue-400" />
          <div>
            <div className="text-xs font-bold text-blue-400">Document Dashboard</div>
            <div className="text-xs text-gray-600">DO-178C / DO-254</div>
          </div>
        </div>

        {hasActivity && (
          <>
            <div className="flex justify-between text-xs mb-1">
              <span className="text-gray-500">Progress</span>
              <span className="font-mono text-gray-400">{approved}/{total}</span>
            </div>
            <div className="h-1.5 rounded-full overflow-hidden" style={{ backgroundColor: '#1a2744' }}>
              <div
                className="h-full rounded-full transition-all duration-700"
                style={{
                  width: total > 0 ? (approved / total * 100) + '%' : '0%',
                  background: 'linear-gradient(90deg, #2563eb, #22c55e)',
                }}
              />
            </div>
            <div className="flex gap-2 mt-2">
              {approved > 0 && (
                <span className="text-xs px-1.5 py-0.5 rounded-md font-mono"
                  style={{ backgroundColor: '#14532d', color: '#22c55e' }}>
                  {'\u2713'} {approved}
                </span>
              )}
              {active > 0 && (
                <span className="text-xs px-1.5 py-0.5 rounded-md font-mono"
                  style={{ backgroundColor: '#1e3a5f', color: '#60a5fa' }}>
                  {'\u25b6'} {active}
                </span>
              )}
              {pending > 0 && (
                <span className="text-xs px-1.5 py-0.5 rounded-md font-mono"
                  style={{ backgroundColor: '#1a2744', color: '#475569' }}>
                  {'\u25cb'} {pending}
                </span>
              )}
              {currentWave > 0 && (
                <span className="ml-auto text-xs text-gray-600 font-mono">W{currentWave}</span>
              )}
            </div>
          </>
        )}
      </div>

      {/* Next doc suggestion — appears after each approval when deps unlock new docs */}
      {hasActivity && <NextDocSuggestion />}

      {/* Document list */}
      <div className="flex-1 overflow-y-auto py-2 px-2 space-y-1">
        {!hasActivity ? (
          <div className="px-3 py-8 flex flex-col items-center text-center text-gray-600">
            <FileText size={28} className="mb-2 opacity-30" />
            <p className="text-xs leading-relaxed">
              Select documents in the wizard, then click{' '}
              <span className="text-gray-400 font-medium">Generate</span>.
            </p>
          </div>
        ) : (
          selectedDocs.map(docId => (
            <DocCard
              key={docId}
              docId={docId}
              isSelected={selectedDoc === docId}
              onSelect={onSelectDoc}
              onReopen={reopen}
              currentWave={currentWave}
            />
          ))
        )}
      </div>

      {/* Legend */}
      {hasActivity && (
        <div className="px-3 py-2 border-t" style={{ borderColor: '#1a2744' }}>
          <div className="grid grid-cols-2 gap-x-3 gap-y-0.5">
            {Object.entries(STATUS_CONFIG).slice(0, 4).map(([k, v]) => (
              <div key={k} className="flex items-center gap-1.5">
                <div className="w-3 h-3 rounded-full"
                  style={{ backgroundColor: v.bg, border: '1px solid ' + v.color }} />
                <span className="text-xs text-gray-700">{v.label}</span>
              </div>
            ))}
          </div>
        </div>
      )}


    </aside>
  )
}
