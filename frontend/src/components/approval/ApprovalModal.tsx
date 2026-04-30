/**
 * ApprovalModal — Inline document review panel (no overlay).
 * Rendered inside the main content area when a document awaits approval.
 * AI pre-review has been removed; approval actions are: Edit / Skip / Reject / Send for Review / Approve.
 */
import { useState, useEffect } from 'react'
import { X, Check, XCircle, SkipForward, AlertTriangle, Eye } from 'lucide-react'
import { DOC_TITLES } from '../../types/document'
import { useDocumentStore } from '../../store/documentStore'
import { useSessionStore } from '../../store/sessionStore'
import { useApproval } from '../../hooks/useApproval'
import { StreamText } from '../shared/StreamText'
import { ManualEntryModal } from './ManualEntryModal'
import { logReviewEvent } from '../../api/review'

interface Props {
  docId: string
  onClose: () => void
}

export function ApprovalModal({ docId, onClose }: Props) {
  const [feedback,    setFeedback]   = useState('')
  const [showReject,  setShowReject] = useState(false)
  const [editContent, setEditContent] = useState('')
  const [isEditing,   setIsEditing]  = useState(false)
  const [showManual,  setShowManual] = useState(false)
  const [submitting,  setSubmitting] = useState(false)
  const [editComment, setEditComment] = useState('')

  const { approve, reject, skip, review } = useApproval()
  const { sessionId } = useSessionStore()
  const entry   = useDocumentStore(s => s.docs[docId])
  const content = useDocumentStore(s => s.getLatestContent(docId))
  const attempt = entry?.attempt ?? 1
  const isExhausted = attempt > 3

  const prevVersion = (attempt > 1 && entry?.versions?.length)
    ? entry.versions[entry.versions.length - 1]
    : null

  useEffect(() => { setEditContent(content) }, [content])

  const effectiveContent = isEditing ? editContent : content

  const handleToggleEdit = () => {
    if (!isEditing) setEditContent(content)
    setIsEditing(e => !e)
  }

  const handleApprove = async () => {
    setSubmitting(true)
    try {
      if (isEditing && sessionId && editComment.trim()) {
        await logReviewEvent(sessionId, {
          doc_id: docId, action: 'comment_added', reviewer: 'User',
          comment: `Edit note: ${editComment}`,
        })
      }
      await approve(docId, isEditing ? editContent : undefined)
      onClose()
    } finally {
      setSubmitting(false)
    }
  }

  const handleReject = async () => {
    if (!feedback.trim()) return
    setSubmitting(true)
    try {
      await reject(docId, feedback)
      setShowReject(false)
      setFeedback('')
      onClose()
    } finally {
      setSubmitting(false)
    }
  }

  const handleSkip = async () => {
    await skip(docId)
    onClose()
  }

  const handleReview = async () => {
    setSubmitting(true)
    try {
      await review(docId)
      if (sessionId) {
        await logReviewEvent(sessionId, {
          doc_id: docId, action: 'comment_added', reviewer: 'User',
          comment: 'Sent for further review (in_review)',
        })
      }
      onClose()
    } finally {
      setSubmitting(false)
    }
  }

  if (showManual) {
    return <ManualEntryModal docId={docId} onClose={() => setShowManual(false)} onDone={onClose} />
  }

  return (
    /* Inline panel — fills the main content area, no fixed overlay */
    <div className="flex flex-col h-full overflow-hidden" style={{ backgroundColor: '#060e1e' }}>

      {/* ── Header ─────────────────────────────────────────────────────────── */}
      <div
        className="flex items-center justify-between px-6 py-3 border-b flex-shrink-0"
        style={{ backgroundColor: '#07101f', borderColor: '#1a2744' }}
      >
        <div className="flex items-center gap-3">
          <div>
            <div className="text-sm font-bold" style={{ color: '#60a5fa' }}>
              {docId} — Review &amp; Approve
            </div>
            <div className="text-xs text-gray-400">{DOC_TITLES[docId]}</div>
          </div>
          {attempt > 1 && (
            <span className="px-2 py-0.5 bg-yellow-900 text-yellow-300 text-xs rounded-full">
              Attempt {attempt} of 3
            </span>
          )}
        </div>
        <div className="flex items-center gap-2">
          {isExhausted && (
            <button
              onClick={() => setShowManual(true)}
              className="px-3 py-1.5 text-xs rounded-lg transition-colors"
              style={{ backgroundColor: '#7c2d12', color: '#fdba74' }}
            >
              Manual Entry
            </button>
          )}
          <button onClick={onClose} className="text-gray-500 hover:text-white transition-colors">
            <X size={18} />
          </button>
        </div>
      </div>

      {/* Regen banner */}
      {attempt > 1 && prevVersion && (
        <div
          className="border-b px-6 py-2 text-xs flex items-center gap-2 flex-shrink-0"
          style={{ backgroundColor: '#422006', borderColor: '#92400e', color: '#fde68a' }}
        >
          <AlertTriangle size={12} />
          Showing regenerated version. Review changes carefully before approving.
        </div>
      )}

      {/* ── Document body ──────────────────────────────────────────────────── */}
      <div className="flex-1 overflow-y-auto p-6" style={{ backgroundColor: '#070d1c' }}>
        {isEditing && (
          <div
            className="mb-4 p-3 rounded-lg border"
            style={{ backgroundColor: '#0d1a30', borderColor: '#1e3a5f' }}
          >
            <label className="text-[10px] font-bold block mb-1.5" style={{ color: '#60a5fa' }}>
              Edit annotation (recorded in review report)
            </label>
            <input
              type="text"
              value={editComment}
              onChange={e => setEditComment(e.target.value)}
              placeholder="Briefly describe what you are changing…"
              className="w-full text-xs bg-transparent text-gray-200 focus:outline-none placeholder-gray-600"
            />
          </div>
        )}

        {attempt > 1 && prevVersion
          ? <DiffView oldContent={prevVersion.content} newContent={effectiveContent} />
          : isEditing
            ? (
              <textarea
                value={editContent}
                onChange={e => setEditContent(e.target.value)}
                className="w-full h-full min-h-[400px] rounded p-3 text-xs font-mono resize-none focus:outline-none"
                style={{ backgroundColor: '#0a1628', border: '1px solid #1e3a5f', color: '#e2e8f0' }}
              />
            )
            : <StreamText content={content} />
        }
      </div>

      {/* ── Reject feedback ─────────────────────────────────────────────────── */}
      {showReject && (
        <div
          className="border-t px-6 py-3 space-y-2 flex-shrink-0"
          style={{ backgroundColor: '#0a0f1e', borderColor: '#1a2744' }}
        >
          <label className="text-xs text-gray-400">
            Rejection feedback (required — recorded in review report)
          </label>
          <textarea
            value={feedback}
            onChange={e => setFeedback(e.target.value)}
            rows={3}
            placeholder="Describe what needs to be fixed…"
            className="w-full rounded px-3 py-2 text-sm text-white focus:outline-none resize-none"
            style={{ backgroundColor: '#0d1a30', border: '1px solid #1e3a5f' }}
          />
          <div className="flex gap-2 justify-end">
            <button
              onClick={() => setShowReject(false)}
              className="px-3 py-1.5 text-sm text-gray-400 hover:text-white"
            >
              Cancel
            </button>
            <button
              onClick={handleReject}
              disabled={!feedback.trim() || submitting}
              className="px-4 py-1.5 text-white text-sm rounded-lg disabled:opacity-50"
              style={{ backgroundColor: '#7f1d1d' }}
            >
              {submitting ? 'Submitting…' : 'Reject & Regenerate'}
            </button>
          </div>
        </div>
      )}

      {/* ── Action bar ──────────────────────────────────────────────────────── */}
      <div
        className="border-t px-6 py-3 flex items-center justify-between flex-shrink-0"
        style={{ backgroundColor: '#07101f', borderColor: '#1a2744' }}
      >
        <div className="flex items-center gap-2">
          <button
            onClick={handleToggleEdit}
            className="px-3 py-1.5 text-sm rounded-lg transition-colors"
            style={{
              backgroundColor: '#0d1a30',
              color: isEditing ? '#60a5fa' : '#94a3b8',
              border: isEditing ? '1px solid #1e3a5f' : '1px solid transparent',
            }}
          >
            {isEditing ? 'Preview' : 'Edit'}
          </button>
          <button
            onClick={handleSkip}
            className="flex items-center gap-1 px-3 py-1.5 text-sm rounded-lg"
            style={{ backgroundColor: '#0d1a30', color: '#94a3b8' }}
          >
            <SkipForward size={14} /> Skip
          </button>
        </div>

        <div className="flex items-center gap-3">
          <button
            onClick={() => setShowReject(true)}
            disabled={isExhausted || submitting}
            className="flex items-center gap-1.5 px-4 py-2 text-sm rounded-lg disabled:opacity-40 transition-colors"
            style={{ backgroundColor: '#450a0a', color: '#fca5a5' }}
          >
            <XCircle size={14} /> Reject
          </button>
          <button
            onClick={handleReview}
            disabled={submitting}
            className="flex items-center gap-1.5 px-4 py-2 text-sm rounded-lg disabled:opacity-40 transition-colors"
            style={{ backgroundColor: '#422006', color: '#fde68a' }}
            title="Send for further review without approving or rejecting"
          >
            <Eye size={14} /> {submitting ? 'Saving…' : 'Send for Review'}
          </button>
          <button
            onClick={handleApprove}
            disabled={submitting}
            className="flex items-center gap-1.5 px-5 py-2 text-sm font-semibold text-white rounded-lg disabled:opacity-50 transition-colors"
            style={{ background: 'linear-gradient(135deg, #15803d, #166534)' }}
          >
            <Check size={14} /> {submitting ? 'Approving…' : 'Approve'}
          </button>
        </div>
      </div>
    </div>
  )
}

// ── Diff view ─────────────────────────────────────────────────────────────────
function DiffView({ oldContent, newContent }: { oldContent: string; newContent: string }) {
  const [DiffViewer, setDiffViewer] = useState<any>(null)
  useEffect(() => {
    import('react-diff-viewer-continued').then(m => setDiffViewer(() => m.default || m))
  }, [])
  if (!DiffViewer) return <div className="text-gray-400 text-sm p-4">Loading diff…</div>
  return (
    <DiffViewer
      oldValue={oldContent}
      newValue={newContent}
      splitView={true}
      useDarkTheme={true}
      styles={{ variables: { dark: { diffViewerBackground: '#0a1628' } } }}
    />
  )
}
