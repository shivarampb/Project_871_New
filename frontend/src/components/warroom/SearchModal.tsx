/**
 * SearchModal — Global search triggered by CTRL+K.
 */
import { useState, useEffect, useRef } from 'react'
import type { LucideIcon } from 'lucide-react'
import { Search, X, FileText, GitBranch, ChevronRight } from 'lucide-react'
import { PageId } from './WarRoomSidebar'

interface SearchResult {
  id: string
  title: string
  category: string
  page: PageId
  icon: LucideIcon
}

const SEARCH_INDEX: SearchResult[] = [
  { id: 'psac',    title: 'PSAC — Plan for Software Aspects of Certification', category: 'Document',     page: 'document-library', icon: FileText },
  { id: 'svp',     title: 'SVP — Software Verification Plan',                  category: 'Document',     page: 'document-library', icon: FileText },
  { id: 'sdp',     title: 'SDP — Software Development Plan',                   category: 'Document',     page: 'document-library', icon: FileText },
  { id: 'sqap',    title: 'SQAP — Software Quality Assurance Plan',             category: 'Document',     page: 'document-library', icon: FileText },
  { id: 'trace',   title: 'Traceability Map — Current Coverage',                category: 'Intelligence', page: 'traceability-map', icon: GitBranch },
]

interface Props {
  open: boolean
  onClose: () => void
  onNavigate: (page: PageId) => void
}

export function SearchModal({ open, onClose, onNavigate }: Props) {
  const [query, setQuery] = useState('')
  const inputRef = useRef<HTMLInputElement>(null)

  useEffect(() => {
    if (open) {
      setQuery('')
      setTimeout(() => inputRef.current?.focus(), 50)
    }
  }, [open])

  useEffect(() => {
    const handler = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose()
    }
    window.addEventListener('keydown', handler)
    return () => window.removeEventListener('keydown', handler)
  }, [onClose])

  if (!open) return null

  const results = query.trim()
    ? SEARCH_INDEX.filter(r => r.title.toLowerCase().includes(query.toLowerCase()) || r.category.toLowerCase().includes(query.toLowerCase()))
    : SEARCH_INDEX.slice(0, 6)

  return (
    <div
      className="fixed inset-0 z-50 flex items-start justify-center pt-24"
      style={{ backgroundColor: '#00000088', backdropFilter: 'blur(4px)' }}
      onClick={onClose}
    >
      <div
        className="w-full max-w-xl rounded-2xl border shadow-2xl overflow-hidden"
        style={{ backgroundColor: '#0d1424', borderColor: '#2563eb44' }}
        onClick={e => e.stopPropagation()}
      >
        {/* Search input */}
        <div className="flex items-center gap-3 px-4 py-3 border-b" style={{ borderColor: '#1a2744' }}>
          <Search size={14} style={{ color: '#64748b' }}/>
          <input
            ref={inputRef}
            value={query}
            onChange={e => setQuery(e.target.value)}
            placeholder="Search documents, threats, tools..."
            className="flex-1 bg-transparent text-sm text-white placeholder-gray-600 outline-none"
          />
          <button onClick={onClose} style={{ color: '#64748b' }} className="hover:text-white transition-colors">
            <X size={14}/>
          </button>
        </div>

        {/* Results */}
        <div className="py-1 max-h-80 overflow-y-auto">
          {results.length === 0 ? (
            <div className="px-4 py-8 text-center text-xs text-gray-600">No results found for "{query}"</div>
          ) : (
            results.map(r => {
              const Icon = r.icon
              return (
                <button
                  key={r.id}
                  onClick={() => { onNavigate(r.page); onClose() }}
                  className="w-full flex items-center gap-3 px-4 py-2.5 text-left transition-all"
                  onMouseEnter={e => (e.currentTarget as HTMLElement).style.backgroundColor = '#0f1830'}
                  onMouseLeave={e => (e.currentTarget as HTMLElement).style.backgroundColor = 'transparent'}
                >
                  <Icon size={13} style={{ color: '#64748b' }}/>
                  <div className="flex-1 min-w-0">
                    <div className="text-xs text-white truncate">{r.title}</div>
                    <div className="text-xs text-gray-600">{r.category}</div>
                  </div>
                  <ChevronRight size={10} style={{ color: '#64748b' }}/>
                </button>
              )
            })
          )}
        </div>

        <div className="px-4 py-2 border-t" style={{ borderColor: '#1a2744', backgroundColor: '#070c1a' }}>
          <div className="flex items-center gap-3 text-xs text-gray-600">
            <span><kbd className="px-1 py-0.5 rounded border text-gray-500" style={{ borderColor: '#1a2744', fontSize: 9 }}>↑↓</kbd> navigate</span>
            <span><kbd className="px-1 py-0.5 rounded border text-gray-500" style={{ borderColor: '#1a2744', fontSize: 9 }}>↵</kbd> open</span>
            <span><kbd className="px-1 py-0.5 rounded border text-gray-500" style={{ borderColor: '#1a2744', fontSize: 9 }}>ESC</kbd> close</span>
          </div>
        </div>
      </div>
    </div>
  )
}
