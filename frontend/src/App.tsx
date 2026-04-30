import { useState, useEffect, useCallback, useRef } from 'react'
import { ArrowLeft, RefreshCw, AlertCircle, Loader, CheckCircle2, FolderOpen, WifiOff } from 'lucide-react'

import { WarRoomDashboard }     from './components/warroom/WarRoomDashboard'
import { WarRoomTopbar }        from './components/warroom/WarRoomTopbar'
import { Sidebar }              from './components/layout/Sidebar'
import { SettingsPanel }        from './components/panels/SettingsPanel'
import { DocumentPanel }        from './components/panels/DocumentPanel'
import { ApprovalModal }           from './components/approval/ApprovalModal'
import { PlaceholderFillerModal }  from './components/approval/PlaceholderFillerModal'
import { MissingInputsModal }      from './components/inputs/MissingInputsModal'
import { ClarificationModal }      from './components/inputs/ClarificationModal'

import { DocId }                from './types/document'
import { useDocumentStore }     from './store/documentStore'
import { useSessionStore }      from './store/sessionStore'
import { useProjectStore }      from './store/projectStore'
import { useSSEStream }         from './hooks/useSSEStream'
import { createSession }        from './api/documents'
import { useGeneratedProjectsStore } from './store/generatedProjectsStore'
import type { PageId }          from './components/warroom/WarRoomSidebar'

type View = 'warroom' | 'generating'

// ── Backend-offline banner ────────────────────────────────────────────────────
function BackendOfflineBanner({ onRetry, retrying }: { onRetry: () => void; retrying: boolean }) {
  return (
    <div style={{
      position: 'fixed', top: 0, left: 0, right: 0, zIndex: 9999,
      display: 'flex', alignItems: 'center', gap: 10,
      padding: '10px 20px',
      backgroundColor: '#1a0a0a',
      borderBottom: '1px solid #7f1d1d',
      boxShadow: '0 2px 16px #ef444433',
    }}>
      <WifiOff size={15} color='#f87171' style={{ flexShrink: 0 }} />
      <div style={{ flex: 1 }}>
        <span style={{ color: '#f87171', fontWeight: 700, fontSize: 13 }}>Backend server not reachable</span>
        <span style={{ color: '#94a3b8', fontSize: 12, marginLeft: 10 }}>
          Start the backend: <code style={{ backgroundColor: '#0f172a', color: '#fbbf24', padding: '1px 6px', borderRadius: 4, fontSize: 11 }}>
            cd backend &amp;&amp; python main.py
          </code>
        </span>
      </div>
      <button
        onClick={onRetry}
        disabled={retrying}
        style={{
          display: 'flex', alignItems: 'center', gap: 6,
          padding: '6px 14px', borderRadius: 8, border: '1px solid #7f1d1d',
          backgroundColor: retrying ? '#0f172a' : '#450a0a',
          color: retrying ? '#64748b' : '#fca5a5',
          cursor: retrying ? 'not-allowed' : 'pointer',
          fontSize: 12, fontWeight: 600, whiteSpace: 'nowrap',
        }}>
        <RefreshCw size={11} style={retrying ? { animation: 'spin 1s linear infinite' } : {}} />
        {retrying ? 'Connecting…' : 'Retry'}
      </button>
    </div>
  )
}

export default function App() {
  const [view,           setView]           = useState<View>('warroom')
  const [activePage,     setActivePage]     = useState<PageId>('projects')
  const [showSettings,   setShowSettings]   = useState(false)
  const [selectedDoc,    setSelectedDoc]    = useState<DocId | null>(null)
  const [generating,     setGenerating]     = useState(false)
  const [error,          setError]          = useState('')
  const [backendOnline,  setBackendOnline]  = useState<boolean | null>(null) // null = checking
  const [retryingConn,   setRetryingConn]   = useState(false)

  // Stash the pending doc IDs so MissingInputsModal can retry after answering
  const pendingDocIds = useRef<DocId[]>([])

  // Placeholder filler: show before approval modal if doc has unfilled tokens
  const [placeholderDocId, setPlaceholderDocId] = useState<DocId | null>(null)

  const { sessionId, setSessionId }  = useSessionStore()
  const { projectInfo }              = useProjectStore()
  const { selectedDocs, approvalQueue, dequeueApproval, enqueueApproval, reset, docs, getLatestContent } = useDocumentStore()
  const awaitingApproval = approvalQueue[0] ?? null

  /** Detect unfilled placeholder tokens in a document's content */
  const PLACEHOLDER_RE = /\[(?:REQUIREMENTS?|TO BE COMPLETED|TBD|Project Specific[^\]]*|INSERT[^\]]*|FILL[^\]]*|SPECIFY[^\]]*|YOUR[^\]]{1,40}|Enter[^\]]{1,60})\]/i
  const hasPlaceholders = (docId: string) => {
    const content = getLatestContent(docId)
    return PLACEHOLDER_RE.test(content)
  }

  const {
    connect, retry, retryWithUpdatedInfo, streamState,
    missingInputs, clearMissingInputs,
    clarification, clearClarification,
    setApprovalHandler,
  } = useSSEStream()

  const {
    addProject, markDocApproved, markDocReviewed, syncLiveProgress, setCurrentProjectId, currentProjectId,
  } = useGeneratedProjectsStore()
  const trackedDocs       = useRef<Set<string>>(new Set())
  const trackedReviewDocs = useRef<Set<string>>(new Set())

  // ── Session creation with backend-online detection ────────────────────────
  const initSession = useCallback(async (isRetry = false) => {
    if (isRetry) setRetryingConn(true)
    try {
      const r = await createSession()
      setSessionId(r.session_id)
      setBackendOnline(true)
    } catch {
      setBackendOnline(false)
    } finally {
      if (isRetry) setRetryingConn(false)
    }
  }, [setSessionId])

  useEffect(() => {
    initSession()
  }, [initSession])

  // Auto-retry connection every 10 s while backend is offline
  useEffect(() => {
    if (backendOnline === false) {
      const t = setTimeout(() => initSession(), 10_000)
      return () => clearTimeout(t)
    }
  }, [backendOnline, initSession])

  // Track document approvals/reviews → update project progress (live)
  useEffect(() => {
    if (!currentProjectId) return
    Object.entries(docs).forEach(([docId, doc]) => {
      if ((doc.status === 'approved' || doc.status === 'skipped') && !trackedDocs.current.has(docId)) {
        trackedDocs.current.add(docId)
        markDocApproved(currentProjectId, docId)
      }
      if (doc.status === 'in_review' && !trackedReviewDocs.current.has(docId)) {
        trackedReviewDocs.current.add(docId)
        markDocReviewed(currentProjectId, docId)
      }
    })
    syncLiveProgress(currentProjectId, docs)
  }, [docs, currentProjectId, markDocApproved, markDocReviewed, syncLiveProgress])

  const handleGenerate = useCallback(async (docIds: DocId[]) => {
    if (!sessionId) { setError('Session not ready — please refresh.'); return }
    setError('')
    setGenerating(true)
    setView('generating')
    setSelectedDoc(null)
    trackedDocs.current       = new Set()
    trackedReviewDocs.current = new Set()
    pendingDocIds.current     = docIds

    const pid = addProject(projectInfo, docIds)
    setCurrentProjectId(pid)
    setActivePage('projects')

    try {
      connect(sessionId, docIds, projectInfo)
    } catch (e: any) {
      setError(e.message ?? 'Generation failed')
    } finally {
      setGenerating(false)
    }
  }, [sessionId, projectInfo, connect, addProject, setCurrentProjectId])

  // Called by MissingInputsModal after the user fills in all required fields
  const handleMissingInputsSubmitted = useCallback((updatedProjectInfo: Record<string, string>) => {
    clearMissingInputs()
    retryWithUpdatedInfo(updatedProjectInfo)
  }, [clearMissingInputs, retryWithUpdatedInfo])

  // Auto-select the currently generating document so chunks show in the panel
  useEffect(() => {
    if (view !== 'generating') return
    const generating = Object.entries(docs).find(([, d]) => d.status === 'generating')
    if (generating && !selectedDoc) {
      setSelectedDoc(generating[0] as DocId)
    }
  }, [docs, view, selectedDoc])

  const handleBackToWarRoom = () => {
    reset()
    setView('warroom')
    setActivePage('projects')
    setSelectedDoc(null)
    setCurrentProjectId(null)
    trackedDocs.current       = new Set()
    trackedReviewDocs.current = new Set()
    initSession()
  }

  const handleRequestReview = useCallback((docId: DocId) => {
    if (hasPlaceholders(docId)) {
      setPlaceholderDocId(docId)   // show placeholder filler first
    } else {
      enqueueApproval(docId)
    }
  }, [enqueueApproval, docs]) // eslint-disable-line react-hooks/exhaustive-deps

  // Wire handleRequestReview into the SSE hook so every approval_required event
  // (whether triggered by SSE or manual button) goes through the placeholder check.
  useEffect(() => {
    setApprovalHandler(handleRequestReview as (docId: string) => void)
  }, [setApprovalHandler, handleRequestReview])
  const handleRetry = useCallback((docId: DocId) => {
    if (!sessionId) return
    setError('')
    connect(sessionId, [docId], projectInfo)
  }, [sessionId, projectInfo, connect])

  // ── Backend offline overlay ───────────────────────────────────────────────
  const showOfflineBanner = backendOnline === false

  if (view === 'warroom') {
    return (
      <>
        {showOfflineBanner && (
          <BackendOfflineBanner onRetry={() => initSession(true)} retrying={retryingConn} />
        )}
        <div style={showOfflineBanner ? { marginTop: 44, pointerEvents: 'none', opacity: 0.4, userSelect: 'none' } : {}}>
          <WarRoomDashboard
            onOpenSettings={() => setShowSettings(true)}
            onGenerate={handleGenerate}
            generating={generating}
            activePage={activePage}
            onNavigate={setActivePage}
          />
        </div>
        {showSettings && <SettingsPanel onClose={() => setShowSettings(false)} />}

        {/* Mid-generation clarification in warroom view */}
        {clarification && sessionId && (
          <ClarificationModal
            sessionId={sessionId}
            docId={clarification.docId}
            questions={clarification.questions}
            onSubmitted={clearClarification}
            onClose={clearClarification}
          />
        )}
      </>
    )
  }

  const streamPaused = streamState === 'paused' && !missingInputs

  return (
    <div className="flex flex-col h-screen overflow-hidden" style={{ backgroundColor: '#070c1a', color: '#e2e8f0' }}>
      {showOfflineBanner && (
        <BackendOfflineBanner onRetry={() => initSession(true)} retrying={retryingConn} />
      )}
      <WarRoomTopbar onOpenSettings={() => setShowSettings(true)} onOpenSearch={() => {}} />
      <div className="flex flex-1 overflow-hidden min-h-0">
        <Sidebar selectedDoc={selectedDoc} onSelectDoc={setSelectedDoc} onOpenSettings={() => setShowSettings(true)} />
        <main className="flex-1 flex flex-col overflow-hidden">

          {/* Generation header */}
          {(() => {
            const doneCount = Object.values(docs).filter(d =>
              d.status === 'approved' || d.status === 'skipped' || d.status === 'in_review'
            ).length
            const allDone = selectedDocs.length > 0 && doneCount === selectedDocs.length
            return allDone ? (
              <div className="flex items-center gap-3 px-4 py-2.5 border-b flex-shrink-0"
                style={{ borderColor: '#00d97e44', backgroundColor: '#061510' }}>
                <CheckCircle2 size={16} className="text-emerald-400 flex-shrink-0" />
                <span className="text-sm font-bold text-emerald-400">
                  All {selectedDocs.length} document{selectedDocs.length !== 1 ? 's' : ''} complete!
                </span>
                <div className="flex items-center gap-2 ml-auto">
                  <button onClick={handleBackToWarRoom}
                    className="flex items-center gap-1.5 px-3 py-1.5 rounded-xl text-xs font-bold text-white transition-all"
                    style={{ background: 'linear-gradient(135deg,#1e3a8a,#4f46e5)', border: '1px solid #4f46e5' }}>
                    <FolderOpen size={12} /> Go to Projects
                  </button>
                  <button onClick={handleBackToWarRoom}
                    className="flex items-center gap-1.5 text-xs text-gray-400 hover:text-white transition-colors px-2 py-1.5">
                    <ArrowLeft size={12} /> CERT HUB
                  </button>
                </div>
              </div>
            ) : (
              <div className="flex items-center gap-3 px-4 py-2.5 border-b flex-shrink-0"
                style={{ borderColor: '#1a2744', backgroundColor: '#0a1020' }}>
                <button onClick={handleBackToWarRoom}
                  className="flex items-center gap-1.5 text-xs text-gray-400 hover:text-white transition-colors">
                  <ArrowLeft size={13} /> Back to CERT HUB
                </button>
                <div className="h-4 w-px" style={{ backgroundColor: '#1a2744' }} />
                <span className="text-xs text-gray-500">
                  {selectedDocs.length} document{selectedDocs.length !== 1 ? 's' : ''} queued
                </span>
                {missingInputs && (
                  <div className="ml-auto flex items-center gap-2">
                    <span className="text-xs text-amber-400">
                      Waiting for {missingInputs.missing.length} required field{missingInputs.missing.length !== 1 ? 's' : ''}
                    </span>
                  </div>
                )}
                {streamPaused && (
                  <div className="ml-auto flex items-center gap-2">
                    <span className="text-xs text-yellow-400">Generation paused</span>
                    <button onClick={retry}
                      className="flex items-center gap-1.5 px-3 py-1 rounded-lg text-xs font-semibold text-white"
                      style={{ background: 'linear-gradient(135deg,#b45309,#d97706)' }}>
                      <RefreshCw size={11} /> Retry
                    </button>
                  </div>
                )}
                {!streamPaused && !missingInputs && generating && (
                  <div className="ml-auto flex items-center gap-1.5 text-blue-400 text-xs">
                    <Loader size={12} className="animate-spin" /> Generating...
                  </div>
                )}
                {error && (
                  <div className="ml-auto flex items-center gap-1.5 text-red-400 text-xs">
                    <AlertCircle size={12} /> {error}
                  </div>
                )}
              </div>
            )
          })()}

          <div className="flex-1 overflow-hidden flex flex-col min-h-0">
            {/* Inline approval — replaces DocumentPanel when a doc awaits approval */}
            {awaitingApproval
              ? <ApprovalModal docId={awaitingApproval} onClose={dequeueApproval} />
              : <DocumentPanel docId={selectedDoc} onRequestReview={handleRequestReview} onRetry={handleRetry} />
            }
          </div>
        </main>
      </div>

      {showSettings && <SettingsPanel onClose={() => setShowSettings(false)} />}

      {/* Placeholder filler — shown before approval when doc has unfilled tokens */}
      {placeholderDocId && (() => {
        const rawContent = getLatestContent(placeholderDocId)
        return (
          <PlaceholderFillerModal
            content={rawContent}
            onFilled={(updatedContent) => {
              // Patch the document store buffer with filled content
              const store = useDocumentStore.getState()
              store.clearBuffer(placeholderDocId)
              for (let i = 0; i < updatedContent.length; i += 512)
                store.appendChunk(placeholderDocId, updatedContent.slice(i, i + 512))
              setPlaceholderDocId(null)
              enqueueApproval(placeholderDocId)
            }}
            onSkip={() => { setPlaceholderDocId(null); enqueueApproval(placeholderDocId) }}
          />
        )
      })()}

      {/* ApprovalModal is now rendered inline in the main panel above, not as an overlay */}

      {/* Missing Inputs Modal — shown when backend signals required fields are absent */}
      {missingInputs && sessionId && (
        <MissingInputsModal
          sessionId={sessionId}
          selectedDocs={pendingDocIds.current}
          questions={missingInputs.questions}
          errors={missingInputs.errors}
          onSubmitted={handleMissingInputsSubmitted}
          onClose={clearMissingInputs}
        />
      )}

      {/* Mid-generation clarification — backend is paused waiting for this */}      {clarification && sessionId && (
        <ClarificationModal
          sessionId={sessionId}
          docId={clarification.docId}
          questions={clarification.questions}
          onSubmitted={clearClarification}
          onClose={clearClarification}
        />
      )}
    </div>
  )
}
