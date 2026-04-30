import { ChevronRight, RotateCcw } from 'lucide-react'
import { DocId, DOC_TITLES, DocStatus } from '../../types/document'
import { StatusPill } from '../shared/StatusPill'
import { useDocumentStore } from '../../store/documentStore'

interface Props {
  docId: DocId
  onSelect: (docId: DocId) => void
  onReopen?: (docId: DocId) => void
  isSelected: boolean
}

export function DocCard({ docId, onSelect, onReopen, isSelected }: Props) {
  const entry = useDocumentStore(s => s.docs[docId])
  const status: DocStatus = entry?.status ?? 'pending'
  const attempt = entry?.attempt ?? 1

  return (
    <div
      className={`flex items-center justify-between px-3 py-2 rounded-lg cursor-pointer transition-colors
        ${isSelected ? 'bg-navy-700 border border-blue-500' : 'hover:bg-navy-700 border border-transparent'}`}
      onClick={() => onSelect(docId)}
    >
      <div className="flex-1 min-w-0">
        <div className="flex items-center gap-2">
          <span className="text-xs font-bold text-accent">{docId}</span>
          <StatusPill status={status} />
          {attempt > 1 && status !== 'approved' && (
            <span className="text-xs text-gray-500">v{attempt}</span>
          )}
        </div>
        <div className="text-xs text-gray-400 truncate mt-0.5">{DOC_TITLES[docId]}</div>
      </div>
      <div className="flex items-center gap-1 ml-2 flex-shrink-0">
        {status === 'approved' && onReopen && (
          <button
            onClick={e => { e.stopPropagation(); onReopen(docId) }}
            className="p-1 rounded hover:bg-navy-600 text-gray-400 hover:text-white"
            title="Re-open (will invalidate dependents)"
          >
            <RotateCcw size={12} />
          </button>
        )}
        <ChevronRight size={14} className="text-gray-500" />
      </div>
    </div>
  )
}
