import { useState } from 'react'
import { X, AlertCircle } from 'lucide-react'
import { DOC_TITLES } from '../../types/document'
import { useApproval } from '../../hooks/useApproval'

interface Props { docId: string; onClose: () => void; onDone: () => void }

export function ManualEntryModal({ docId, onClose, onDone }: Props) {
  const [content, setContent] = useState('')
  const [issues, setIssues] = useState<string[]>([])
  const [submitting, setSubmitting] = useState(false)
  const { submitManual } = useApproval()

  const handleSubmit = async (force = false) => {
    setSubmitting(true)
    try {
      const r = await submitManual(docId, content, force)
      if (r?.valid === false && !force) {
        setIssues(r.issues ?? [])
      } else {
        onDone()
      }
    } finally {
      setSubmitting(false)
    }
  }

  return (
    <div className="fixed inset-0 bg-black/70 z-50 flex items-center justify-center p-4">
      <div className="bg-navy-800 rounded-xl w-full max-w-3xl border border-navy-700 shadow-2xl flex flex-col" style={{ maxHeight: '90vh' }}>
        <div className="flex items-center justify-between px-5 py-4 border-b border-navy-700 flex-shrink-0">
          <div>
            <div className="font-semibold text-white">Manual Entry — {docId}</div>
            <div className="text-xs text-gray-400">{DOC_TITLES[docId]}</div>
          </div>
          <button onClick={onClose} className="text-gray-400 hover:text-white"><X size={18}/></button>
        </div>

        {issues.length > 0 && (
          <div className="mx-5 mt-4 bg-orange-900/30 border border-orange-800 rounded-lg p-3 space-y-1 flex-shrink-0">
            <div className="flex items-center gap-2 text-orange-300 text-sm font-medium">
              <AlertCircle size={14}/> Validation Issues
            </div>
            {issues.map((issue, i) => (
              <div key={i} className="text-xs text-orange-200">• {issue}</div>
            ))}
          </div>
        )}

        <div className="flex-1 overflow-hidden p-5">
          <label className="block text-xs text-gray-400 mb-2">
            Paste your document content (Markdown format)
          </label>
          <textarea
            value={content}
            onChange={e => setContent(e.target.value)}
            className="w-full h-64 bg-navy-900 border border-navy-700 rounded p-3 text-xs text-gray-300 font-mono resize-none focus:outline-none focus:border-blue-500"
            placeholder="# 1. Purpose&#10;&#10;This document..."
          />
        </div>

        <div className="flex gap-3 px-5 py-4 border-t border-navy-700 flex-shrink-0">
          <button onClick={onClose} className="px-4 py-2 text-sm text-gray-400 hover:text-white">Cancel</button>
          {issues.length > 0 && (
            <button
              onClick={() => handleSubmit(true)}
              className="px-4 py-2 bg-orange-800 hover:bg-orange-700 text-orange-200 text-sm rounded-lg"
            >
              Force Accept Anyway
            </button>
          )}
          <button
            onClick={() => handleSubmit(false)}
            disabled={!content.trim() || submitting}
            className="ml-auto px-5 py-2 bg-green-700 hover:bg-green-600 text-white text-sm font-semibold rounded-lg disabled:opacity-50"
          >
            {submitting ? 'Validating…' : 'Submit'}
          </button>
        </div>
      </div>
    </div>
  )
}
