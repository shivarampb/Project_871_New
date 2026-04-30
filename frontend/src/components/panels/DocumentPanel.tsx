/**
 * DocumentPanel — Document viewer with version history, export, update chat,
 * Review button for awaiting_approval, and Retry for failed documents.
 * Supports PageUp / PageDown / Ctrl+Home / Ctrl+End keyboard navigation.
 */
import { useState, useCallback, useRef, useEffect } from 'react'
import {
  Copy, CheckCircle, Archive, FileText, History,
  RefreshCw, ChevronDown, ChevronUp, FileDown, AlertCircle,
  Loader2, Eye, RotateCcw, Download,
} from 'lucide-react'
import { DocId, DOC_TITLES } from '../../types/document'
import { useDocumentStore }  from '../../store/documentStore'
import { useSessionStore }   from '../../store/sessionStore'
import { useProjectStore }   from '../../store/projectStore'
import { StreamText }        from '../shared/StreamText'
import { StatusPill }        from '../shared/StatusPill'
import { UpdateChat }        from '../chat/UpdateChat'
import { exportDocx, exportPdf, exportAll } from '../../api/documents'
import { downloadAsWord, downloadAsPDF } from '../../utils/docDownload'

interface Props {
  docId: DocId | null
  onRequestReview?: (docId: DocId) => void
  onRetry?: (docId: DocId) => void
}

export function DocumentPanel({ docId, onRequestReview, onRetry }: Props) {
  const [copied,      setCopied]      = useState(false)
  const [exporting,   setExporting]   = useState<string | null>(null)
  const [showHistory, setShowHistory] = useState(false)
  const [showUpdate,  setShowUpdate]  = useState(false)
  const [exportError, setExportError] = useState('')
  const [scrollPct,   setScrollPct]   = useState(0)
  const [dlOpen,      setDlOpen]      = useState(false)

  const scrollRef = useRef<HTMLDivElement>(null)

  const { sessionId }   = useSessionStore()
  const { projectInfo } = useProjectStore()
  const {
    appendChunk, clearBuffer, setStatus, enqueueApproval,
  } = useDocumentStore()

  const content       = useDocumentStore(s => docId ? s.getLatestContent(docId) : '')
  const status        = useDocumentStore(s => docId ? (s.docs[docId]?.status ?? 'pending') : 'pending')
  const errorMsg      = useDocumentStore(s => docId ? (s.docs[docId]?.error ?? '') : '')
  const versions      = useDocumentStore(s => docId ? (s.docs[docId]?.versions ?? []) : [])
  const approvedCount = useDocumentStore(s => Object.values(s.docs).filter(d => d.status === 'approved').length)

  const projName = projectInfo.project_name || 'project'

  // ── Keyboard navigation (PageUp / PageDown / Ctrl+Home / Ctrl+End) ──────────
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      // Don't steal keys from inputs or textareas
      const tag = (e.target as HTMLElement)?.tagName
      if (tag === 'INPUT' || tag === 'TEXTAREA' || tag === 'SELECT') return
      const el = scrollRef.current
      if (!el) return

      const pageSize = el.clientHeight * 0.85

      if (e.key === 'PageDown') {
        e.preventDefault()
        el.scrollBy({ top: pageSize, behavior: 'smooth' })
      } else if (e.key === 'PageUp') {
        e.preventDefault()
        el.scrollBy({ top: -pageSize, behavior: 'smooth' })
      } else if (e.key === 'Home' && e.ctrlKey) {
        e.preventDefault()
        el.scrollTo({ top: 0, behavior: 'smooth' })
      } else if (e.key === 'End' && e.ctrlKey) {
        e.preventDefault()
        el.scrollTo({ top: el.scrollHeight, behavior: 'smooth' })
      }
    }

    window.addEventListener('keydown', handleKeyDown)
    return () => window.removeEventListener('keydown', handleKeyDown)
  }, [])

  // ── Scroll-progress tracker ──────────────────────────────────────────────────
  const handleScroll = useCallback(() => {
    const el = scrollRef.current
    if (!el) return
    const max = el.scrollHeight - el.clientHeight
    setScrollPct(max > 0 ? (el.scrollTop / max) * 100 : 0)
  }, [])

  // Reset progress bar when doc changes
  useEffect(() => {
    setScrollPct(0)
    if (scrollRef.current) scrollRef.current.scrollTop = 0
  }, [docId])

  const handleCopy = () => {
    navigator.clipboard.writeText(content)
    setCopied(true)
    setTimeout(() => setCopied(false), 2000)
  }

  const doExport = async (type: 'docx' | 'pdf' | 'all') => {
    if (!sessionId || !docId) return
    setExporting(type)
    setExportError('')
    setDlOpen(false)
    try {
      if      (type === 'docx') await exportDocx(sessionId, docId, projName)
      else if (type === 'pdf')  await exportPdf(sessionId, docId, projName)
      else                      await exportAll(sessionId, projName)
    } catch {
      // Session export failed — fall back to content-based pandoc export
      if (!content) { setExportError('No content to export'); setExporting(null); return }
      const meta = {
        docId, title: DOC_TITLES[docId] ?? docId,
        version: 'v1.0', project: projName, aircraft: '', dal: '', standard: '', org: '', authority: '',
        sections: [{ heading: 'Content', content }],
      }
      try {
        if (type === 'pdf')  await downloadAsPDF(meta)
        else                 await downloadAsWord(meta)
      } catch (e2: any) {
        setExportError(e2?.message ?? 'Export failed')
      }
    } finally {
      setExporting(null)
    }
  }

  const handleNewContent = useCallback((updated: string) => {
    if (!docId) return
    clearBuffer(docId)
    for (let i = 0; i < updated.length; i += 512) appendChunk(docId, updated.slice(i, i + 512))
    setStatus(docId, 'awaiting_approval')
    enqueueApproval(docId)
    setShowUpdate(false)
  }, [docId, clearBuffer, appendChunk, setStatus, enqueueApproval])

  const handleReview = () => {
    if (!docId) return
    if (onRequestReview) onRequestReview(docId)
    else enqueueApproval(docId)
  }

  const handleRetry = () => {
    if (!docId) return
    if (onRetry) onRetry(docId)
  }

  // Version history strip
  const historyPanel = (
    <div className="border-t" style={{ borderColor: '#1a2744', backgroundColor: '#080d1a' }}>
      <button
        onClick={() => setShowHistory(v => !v)}
        className="w-full flex items-center gap-2 px-4 py-2 text-xs text-gray-400 hover:text-white transition-colors"
      >
        <History size={13} />
        Version History ({versions.length})
        {showHistory ? <ChevronUp size={12} className="ml-auto" /> : <ChevronDown size={12} className="ml-auto" />}
      </button>
      {showHistory && (
        <div className="px-4 pb-3 space-y-1.5 max-h-36 overflow-y-auto">
          {versions.length === 0 ? (
            <p className="text-xs text-gray-600">No approved versions yet.</p>
          ) : versions.map((v, i) => (
            <div key={i} className="flex items-center justify-between px-3 py-1.5 rounded-lg text-xs border"
              style={{ borderColor: '#1a2744', backgroundColor: '#060c18' }}>
              <div className="flex items-center gap-2">
                <span className="font-mono font-bold text-blue-400">v{v.version}</span>
                <span className="text-gray-500">
                  {v.approved_at
                    ? new Date(v.approved_at).toLocaleDateString(undefined, { month: 'short', day: 'numeric', hour: '2-digit', minute: '2-digit' })
                    : 'Unknown date'}
                </span>
              </div>
              <span className="text-gray-600">{v.content?.length?.toLocaleString() ?? 0} chars</span>
            </div>
          ))}
        </div>
      )}
    </div>
  )

  return (
    <div className="flex-1 flex flex-col overflow-hidden">

      {/* Toolbar */}
      <div className="flex items-center justify-between px-4 py-2 border-b flex-shrink-0"
        style={{ backgroundColor: '#0b1120', borderColor: '#1a2744' }}>
        <div className="flex items-center gap-3 min-w-0">
          {docId ? (
            <>
              <span className="text-sm font-bold text-blue-400 shrink-0">{docId}</span>
              <StatusPill status={status} />
              <span className="text-xs text-gray-400 truncate hidden sm:block">{DOC_TITLES[docId] ?? docId}</span>
            </>
          ) : (
            <span className="text-sm text-gray-500">No document selected</span>
          )}
        </div>

        <div className="flex items-center gap-1.5 flex-shrink-0">
          {/* Keyboard hint — shown when there's content to scroll */}
          {content && (
            <span className="hidden lg:flex items-center gap-1 text-xs text-gray-700 mr-1 select-none"
              title="Keyboard shortcuts: PageUp / PageDown to scroll, Ctrl+Home / Ctrl+End to jump">
              PgUp&nbsp;/&nbsp;PgDn
            </span>
          )}

          {/* Export all approved */}
          {approvedCount > 0 && (
            <button onClick={() => doExport('all')} disabled={!!exporting}
              className="flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg text-xs text-gray-300 disabled:opacity-50"
              style={{ backgroundColor: '#1a2744' }}
              title={`Export all ${approvedCount} approved docs`}>
              {exporting === 'all' ? <Loader2 size={11} className="animate-spin" /> : <Archive size={11} />}
              All ({approvedCount})
            </button>
          )}

          {/* RETRY — failed */}
          {status === 'failed' && docId && onRetry && (
            <button onClick={handleRetry}
              className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-semibold text-white transition-colors"
              style={{ background: 'linear-gradient(135deg,#7f1d1d,#dc2626)', border: '1px solid #ef444466' }}>
              <RotateCcw size={11} /> Retry Generation
            </button>
          )}

          {/* REVIEW — awaiting approval OR sent for review */}
          {(status === 'awaiting_approval' || status === 'in_review') && docId && (
            <button onClick={handleReview}
              className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-semibold"
              style={{
                backgroundColor: status === 'in_review' ? '#1e3a5f' : '#451a03',
                color: status === 'in_review' ? '#60a5fa' : '#fbbf24',
                border: `1px solid ${status === 'in_review' ? '#2563eb55' : '#78350f'}`,
                animation: status === 'awaiting_approval' ? 'pulse 2s infinite' : 'none',
              }}>
              <Eye size={11} />
              {status === 'in_review' ? 'Open Approval' : 'Review & Approve'}
            </button>
          )}

          {/* Approved actions */}
          {status === 'approved' && docId && (
            <>
              <button onClick={handleCopy}
                className="flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg text-xs text-gray-300"
                style={{ backgroundColor: '#1a2744' }}>
                {copied ? <CheckCircle size={11} className="text-green-400" /> : <Copy size={11} />}
                {copied ? 'Copied' : 'Copy'}
              </button>
              <button onClick={() => setShowUpdate(v => !v)}
                className="flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg text-xs transition-colors"
                style={{
                  backgroundColor: showUpdate ? '#1e3a5f' : '#1a2744',
                  color:           showUpdate ? '#60a5fa' : '#9ca3af',
                  border:          showUpdate ? '1px solid #3b82f633' : '1px solid transparent',
                }}>
                <RefreshCw size={11} /> Update
              </button>
              <button onClick={() => doExport('docx')} disabled={!!exporting}
                className="flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg text-xs text-white disabled:opacity-50"
                style={{ backgroundColor: '#1d4ed8' }}>
                {exporting === 'docx' ? <Loader2 size={11} className="animate-spin" /> : <FileText size={11} />}
                DOCX
              </button>
              <button onClick={() => doExport('pdf')} disabled={!!exporting}
                className="flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg text-xs text-white disabled:opacity-50"
                style={{ backgroundColor: '#dc2626' }} title="Requires pandoc on server">
                {exporting === 'pdf' ? <Loader2 size={11} className="animate-spin" /> : <FileDown size={11} />}
                PDF
              </button>
            </>
          )}
        </div>
      </div>

      {/* Export error */}
      {exportError && (
        <div className="flex items-center gap-2 px-4 py-1.5 text-xs text-red-300 bg-red-900/20 border-b border-red-800/30 flex-shrink-0">
          <AlertCircle size={12} /> {exportError}
          <button onClick={() => setExportError('')} className="ml-auto text-red-400 hover:text-red-200">&#xD7;</button>
        </div>
      )}

      {/* Content area */}
      <div className="flex-1 flex overflow-hidden min-h-0">
        <div className={`flex flex-col overflow-hidden transition-all duration-300 ${showUpdate ? 'flex-[0_0_58%]' : 'flex-1'}`}>

          {/* Scroll-progress bar — thin strip on right edge */}
          <div className="flex-1 flex overflow-hidden min-h-0 relative">
            <div
              ref={scrollRef}
              onScroll={handleScroll}
              className="flex-1 overflow-y-auto p-4"
            >
              {!docId ? (
                <div className="flex flex-col items-center justify-center h-full gap-3 text-gray-600">
                  <FileText size={36} className="opacity-30" />
                  <p className="text-sm text-center">Select a document from the dashboard to preview it.</p>
                </div>
              ) : status === 'failed' ? (
                <div className="flex flex-col items-center justify-center h-full gap-4">
                  <div className="w-12 h-12 rounded-full flex items-center justify-center" style={{ backgroundColor: '#450a0a' }}>
                    <AlertCircle size={22} className="text-red-400" />
                  </div>
                  <div className="text-center space-y-1">
                    <p className="text-sm font-semibold text-red-400">Generation failed</p>
                    {errorMsg && <p className="text-xs text-gray-500 max-w-sm">{errorMsg}</p>}
                  </div>
                  {onRetry && (
                    <button onClick={handleRetry}
                      className="flex items-center gap-2 px-5 py-2.5 rounded-xl text-sm font-semibold text-white transition-colors"
                      style={{ background: 'linear-gradient(135deg,#7f1d1d,#dc2626)' }}>
                      <RotateCcw size={14} /> Retry Generation
                    </button>
                  )}
                </div>
              ) : content ? (
                <StreamText content={content} />
              ) : (
                <div className="flex flex-col items-center justify-center h-full gap-2 text-gray-600">
                  {status === 'generating' ? (
                    <><Loader2 size={24} className="animate-spin text-blue-500" /><p className="text-sm">Generating&hellip;</p></>
                  ) : status === 'pending' ? (
                    <>
                      <FileText size={28} className="opacity-20" />
                      <p className="text-sm">Not yet generated</p>
                      <p className="text-xs text-gray-700 text-center max-w-xs">
                        This document will be generated automatically once its dependencies are complete.
                      </p>
                    </>
                  ) : (
                    <p className="text-sm">No content available</p>
                  )}
                </div>
              )}
            </div>

            {/* Scroll progress indicator */}
            {content && (
              <div
                className="absolute right-0 top-0 w-1 h-full pointer-events-none"
                style={{ backgroundColor: '#0d1525' }}
              >
                {/* Filled track from top to thumb */}
                <div
                  className="w-full transition-all duration-100"
                  style={{
                    position:        'absolute',
                    top:             0,
                    height:          `${scrollPct}%`,
                    backgroundColor: '#2563eb33',
                  }}
                />
                {/* Thumb */}
                <div
                  className="w-full rounded-full transition-all duration-100"
                  style={{
                    position:        'absolute',
                    top:             `${Math.min(scrollPct, 94)}%`,
                    height:          '6%',
                    minHeight:       '16px',
                    backgroundColor: '#3b82f6',
                    opacity:         scrollPct > 1 && scrollPct < 99 ? 0.85 : 0,
                  }}
                />
              </div>
            )}
          </div>

          {docId && versions.length > 0 && historyPanel}
        </div>

        {showUpdate && docId && (
          <div className="flex-[0_0_42%] border-l flex flex-col min-h-0 overflow-hidden"
            style={{ backgroundColor: '#080d1a', borderColor: '#1a2744' }}>
            <UpdateChat
              docId={docId}
              currentContent={content}
              onNewContent={handleNewContent}
              onClose={() => setShowUpdate(false)}
            />
          </div>
        )}
      </div>
    </div>
  )
}
