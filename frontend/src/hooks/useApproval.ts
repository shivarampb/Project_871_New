import { useCallback } from 'react'
import { approveDoc, rejectDoc, reopenDoc, manualEntry, skipDoc } from '../api/approval'
import { useDocumentStore } from '../store/documentStore'
import { useSessionStore } from '../store/sessionStore'

export function useApproval() {
  const { sessionId } = useSessionStore()
  const { setStatus, dequeueApproval, addVersion, getLatestContent } = useDocumentStore()

  const approve = useCallback(async (docId: string, content?: string) => {
    if (!sessionId) return
    // Use stream buffer as local version content when no manual edit was made
    const localContent = content ?? getLatestContent(docId)
    const result = await approveDoc(sessionId, docId, content)
    setStatus(docId, 'approved')
    if (result.version) {
      addVersion(docId, {
        version: result.version,
        content: localContent,
        approved_at: new Date().toISOString(),
      })
    }
    dequeueApproval()
    return result
  }, [sessionId, setStatus, addVersion, dequeueApproval, getLatestContent])

  const reject = useCallback(async (docId: string, feedback: string) => {
    if (!sessionId) return
    const result = await rejectDoc(sessionId, docId, feedback)
    setStatus(docId, 'generating')
    dequeueApproval()
    return result
  }, [sessionId, setStatus, dequeueApproval])

  const reopen = useCallback(async (docId: string) => {
    if (!sessionId) return
    const result = await reopenDoc(sessionId, docId)
    // Mark invalidated docs
    for (const d of (result.invalidated ?? [])) {
      setStatus(d, 'invalidated')
    }
    return result
  }, [sessionId, setStatus])

  const submitManual = useCallback(async (docId: string, content: string, force = false) => {
    if (!sessionId) return
    return await manualEntry(sessionId, docId, content, force)
  }, [sessionId])

  const skip = useCallback(async (docId: string) => {
    if (!sessionId) return
    await skipDoc(sessionId, docId)
    setStatus(docId, 'skipped')
  }, [sessionId, setStatus])

  const review = useCallback(async (docId: string) => {
    // Mark as in_review — sends to review queue without regenerating
    setStatus(docId, 'in_review')
    dequeueApproval()
  }, [setStatus, dequeueApproval])

  return { approve, reject, reopen, submitManual, skip, review }
}
