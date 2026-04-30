import { useCallback, useRef, useState } from 'react'
import { SSEEvent, MissingInputQuestion } from '../types/streaming'
import { useDocumentStore } from '../store/documentStore'
import { useSessionStore } from '../store/sessionStore'

export type StreamState = 'idle' | 'running' | 'paused' | 'complete'

export interface MissingInputsPayload {
  missing: string[]
  questions: MissingInputQuestion[]
  errors: Record<string, string>
}

export interface ClarificationPayload {
  docId: string
  missing: string[]
  questions: MissingInputQuestion[]
}

export function useSSEStream() {
  const abortRef    = useRef<AbortController | null>(null)
  const lastArgsRef = useRef<{ sessionId: string; selectedDocs: string[]; projectInfo: object } | null>(null)

  // Holds the externally-provided approval handler (e.g. handleRequestReview from App.tsx)
  // so the placeholder check always runs before enqueueing approval.
  const approvalHandlerRef = useRef<((docId: string) => void) | null>(null)
  const setApprovalHandler = useCallback((handler: (docId: string) => void) => {
    approvalHandlerRef.current = handler
  }, [])

  const [streamState,    setStreamState]    = useState<StreamState>('idle')
  const [missingInputs,  setMissingInputs]  = useState<MissingInputsPayload | null>(null)
  const [clarification,  setClarification]  = useState<ClarificationPayload | null>(null)

  const {
    setStatus, appendChunk, enqueueApproval, setAttempt, setError, clearBuffer,
  } = useDocumentStore()
  const { setCurrentWave } = useSessionStore()

  const clearMissingInputs  = useCallback(() => setMissingInputs(null), [])
  const clearClarification  = useCallback(() => setClarification(null), [])

  const handleEvent = useCallback((evt: SSEEvent) => {
    const docId = evt.doc_id ?? ''

    switch (evt.type) {
      // ── Pre-generation missing inputs gate ──────────────────────────────
      case 'missing_inputs':
        setMissingInputs({
          missing:   evt.missing   ?? [],
          questions: evt.questions ?? [],
          errors:    evt.errors    ?? {},
        })
        setStreamState('paused')
        break

      // ── Mid-generation clarification (stream keeps running on backend) ──
      case 'clarification_needed':
        setClarification({
          docId:     docId,
          missing:   evt.missing   ?? [],
          questions: evt.questions ?? [],
        })
        // Stream is NOT paused on frontend — backend is awaiting the event
        break

      // ── Normal generation events ─────────────────────────────────────────
      case 'doc_start':
        setStatus(docId, 'generating')
        clearBuffer(docId)
        if (evt.attempt) setAttempt(docId, evt.attempt)
        break
      case 'chunk':
        appendChunk(docId, evt.text ?? '')
        break
      case 'doc_done':
        break
      case 'approval_required':
        setStatus(docId, 'awaiting_approval')
        // Route through the external handler (handleRequestReview in App.tsx) so
        // the placeholder check always runs before showing the approval modal.
        if (approvalHandlerRef.current) {
          approvalHandlerRef.current(docId)
        } else {
          enqueueApproval(docId)
        }
        break
      case 'doc_approved':
        setStatus(docId, 'approved')
        break
      case 'doc_rejected':
        setStatus(docId, 'generating')
        clearBuffer(docId)
        if (evt.attempt) setAttempt(docId, evt.attempt)
        break
      case 'doc_failed':
        setError(docId, evt.error ?? 'Unknown error')
        break
      case 'wave_start':
        setCurrentWave(evt.wave ?? 0)
        break
      case 'doc_invalidated':
        setStatus(docId, 'invalidated')
        break
      case 'session_complete':
        setStreamState('complete')
        break
      case 'session_resumed':
        for (const approvedId of (evt.already_approved ?? [])) {
          setStatus(approvedId, 'approved')
        }
        break
    }
  }, [setStatus, appendChunk, enqueueApproval, setAttempt, setError, clearBuffer, setCurrentWave])

  const startStream = useCallback(async (
    sessionId: string,
    selectedDocs: string[],
    projectInfo: object,
  ) => {
    abortRef.current?.abort()
    abortRef.current = new AbortController()
    const signal = abortRef.current.signal

    lastArgsRef.current = { sessionId, selectedDocs, projectInfo }
    setStreamState('running')
    setMissingInputs(null)
    setClarification(null)

    try {
      const resp = await fetch('/api/session/' + sessionId + '/generate', {
        method:  'POST',
        headers: { 'Content-Type': 'application/json' },
        body:    JSON.stringify({ selected_docs: selectedDocs, project_info: projectInfo }),
        signal,
      })
      if (!resp.ok || !resp.body) { setStreamState('paused'); return }

      const reader  = resp.body.getReader()
      const decoder = new TextDecoder()
      let buf = ''

      while (true) {
        const { done, value } = await reader.read()
        if (done) break
        buf += decoder.decode(value, { stream: true })
        const lines = buf.split('\n')
        buf = lines.pop() ?? ''
        for (const line of lines) {
          if (line.startsWith('data: ')) {
            try { handleEvent(JSON.parse(line.slice(6))) } catch { /* ignore */ }
          }
        }
      }
      setStreamState(prev => prev === 'complete' ? 'complete' : 'paused')
    } catch (e: any) {
      if (e?.name !== 'AbortError') {
        console.error('SSE stream error:', e)
        setStreamState('paused')
      }
    }
  }, [handleEvent])

  const connect = useCallback(
    (sessionId: string, selectedDocs: string[], projectInfo: object) =>
      startStream(sessionId, selectedDocs, projectInfo),
    [startStream],
  )


  const retry = useCallback(() => {
    const a = lastArgsRef.current
    if (a) startStream(a.sessionId, a.selectedDocs, a.projectInfo)
  }, [startStream])

  const retryWithUpdatedInfo = useCallback((updatedProjectInfo: object) => {
    const a = lastArgsRef.current
    if (a) startStream(a.sessionId, a.selectedDocs, updatedProjectInfo)
  }, [startStream])

  const disconnect = useCallback(() => {
    abortRef.current?.abort()
    abortRef.current = null
    setStreamState('idle')
  }, [])

  return {
    connect, retry, retryWithUpdatedInfo, disconnect,
    streamState, missingInputs, clearMissingInputs,
    clarification, clearClarification,
    setApprovalHandler,
  }
}
