/**
 * ReportsPage — Live DO-178C / DO-254 Review Reports
 * Fetches actual review data from the backend and supports Excel download.
 */
import { useState, useEffect, useCallback } from 'react'
import {
  BarChart3, RefreshCw, FileSpreadsheet,
  CheckCircle2, XCircle, Clock, Bot, Edit3,
  ChevronDown, ChevronUp, AlertTriangle, ShieldAlert, AlertCircle, Info,
} from 'lucide-react'
import { useSessionStore } from '../../../store/sessionStore'
import { getReviewReport, downloadReviewReport, type ReviewSummary } from '../../../api/review'

// ── Helpers ───────────────────────────────────────────────────────────────────
const STATUS_META: Record<string, { color: string; bg: string; icon: React.ReactNode }> = {
  'Approved':                { color: '#4ade80', bg: '#14532d33', icon: <CheckCircle2 size={11}/> },
  'Rejected – Regenerating': { color: '#f87171', bg: '#45090a33', icon: <XCircle      size={11}/> },
  'Skipped':                 { color: '#94a3b8', bg: '#1e293b33', icon: <Clock        size={11}/> },
  'Pending Review':          { color: '#fbbf24', bg: '#78350f33', icon: <Clock        size={11}/> },
  'Reopened':                { color: '#38bdf8', bg: '#0c4a6e33', icon: <RefreshCw    size={11}/> },
}

const SEV_COLORS: Record<string, string> = {
  critical: '#f87171', major: '#fb923c', minor: '#60a5fa', info: '#a78bfa',
}

const ACTION_LABELS: Record<string, { label: string; color: string }> = {
  generated:     { label: 'Generated',    color: '#60a5fa' },
  ai_reviewed:   { label: 'AI Reviewed',  color: '#a78bfa' },
  edited:        { label: 'User Edited',  color: '#fbbf24' },
  approved:      { label: 'Approved',     color: '#4ade80' },
  rejected:      { label: 'Rejected',     color: '#f87171' },
  skipped:       { label: 'Skipped',      color: '#94a3b8' },
  reopened:      { label: 'Reopened',     color: '#38bdf8' },
  manual_entry:  { label: 'Manual Entry', color: '#fb923c' },
  comment_added: { label: 'Comment',      color: '#2dd4bf' },
}

function formatTs(ts: string | null | undefined): string {
  if (!ts) return '—'
  return ts.slice(0, 16).replace('T', ' ')
}

// ── Stat tile ─────────────────────────────────────────────────────────────────
function StatTile({ label, value, color }: { label: string; value: number; color: string }) {
  return (
    <div
      className="flex flex-col items-center justify-center px-6 py-4 rounded-xl border"
      style={{ borderColor: '#1a2744', backgroundColor: '#060e1e' }}
    >
      <div className="text-3xl font-black mb-0.5" style={{ color }}>{value}</div>
      <div className="text-[10px] uppercase font-bold text-gray-500">{label}</div>
    </div>
  )
}

// ── Expandable doc row ────────────────────────────────────────────────────────
function DocRow({ doc }: { doc: ReviewSummary['documents'][0] }) {
  const [open, setOpen] = useState(false)
  const sm      = STATUS_META[doc.final_status] ?? STATUS_META['Pending Review']
  const hasCrit = doc.ai_findings.critical > 0
  const hasMaj  = doc.ai_findings.major    > 0

  return (
    <>
      <tr
        className="border-b cursor-pointer transition-colors"
        style={{ borderColor: '#1a2744' }}
        onClick={() => setOpen(o => !o)}
        onMouseEnter={e => (e.currentTarget as HTMLElement).style.backgroundColor = '#0d1a2a'}
        onMouseLeave={e => (e.currentTarget as HTMLElement).style.backgroundColor = 'transparent'}
      >
        {/* DOC ID */}
        <td className="px-4 py-3">
          <div className="flex items-center gap-1.5">
            {open ? <ChevronUp size={10} style={{ color:'#64748b' }}/> : <ChevronDown size={10} style={{ color:'#64748b' }}/>}
            <span className="font-mono font-bold text-xs" style={{ color:'#60a5fa' }}>{doc.doc_id}</span>
          </div>
        </td>
        {/* TITLE */}
        <td className="px-4 py-3 text-gray-300 text-xs">{doc.doc_title}</td>
        {/* STANDARD */}
        <td className="px-4 py-3">
          <span className="px-2 py-0.5 rounded text-[9px] font-bold"
            style={{ backgroundColor:'#1e3a5f33', color:'#93c5fd' }}>{doc.standard}</span>
        </td>
        {/* GENERATED */}
        <td className="px-4 py-3 text-gray-500 text-xs">{formatTs(doc.generated_at)}</td>
        {/* AI FINDINGS */}
        <td className="px-4 py-3">
          {doc.ai_findings.total > 0 ? (
            <div className="flex items-center gap-2 flex-wrap">
              {hasCrit && <span className="flex items-center gap-0.5 text-[9px] font-bold" style={{ color:SEV_COLORS.critical }}><ShieldAlert size={9}/>{doc.ai_findings.critical} crit</span>}
              {hasMaj  && <span className="flex items-center gap-0.5 text-[9px] font-bold" style={{ color:SEV_COLORS.major   }}><AlertCircle  size={9}/>{doc.ai_findings.major} major</span>}
              {!hasCrit && !hasMaj && <span className="text-[9px]" style={{ color:'#4ade80' }}>✓ {doc.ai_findings.total} minor/info</span>}
            </div>
          ) : <span className="text-[9px] text-gray-600">No review yet</span>}
        </td>
        {/* USER EDITS */}
        <td className="px-4 py-3">
          {doc.user_edits > 0
            ? <span className="flex items-center gap-1 text-xs font-bold" style={{ color:'#fbbf24' }}><Edit3 size={10}/>{doc.user_edits}</span>
            : <span className="text-xs text-gray-600">0</span>}
        </td>
        {/* REJECTIONS */}
        <td className="px-4 py-3">
          {doc.rejections > 0
            ? <span className="text-xs font-bold" style={{ color:'#f87171' }}>{doc.rejections}</span>
            : <span className="text-xs text-gray-600">0</span>}
        </td>
        {/* STATUS */}
        <td className="px-4 py-3">
          <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[9px] font-bold"
            style={{ backgroundColor:sm.bg, color:sm.color }}>
            {sm.icon}{doc.final_status}
          </span>
        </td>
        {/* VERSION */}
        <td className="px-4 py-3 text-xs text-gray-500">
          {doc.approved_version != null ? `v${doc.approved_version}` : '—'}
        </td>
      </tr>

      {/* Expanded event log */}
      {open && (
        <tr style={{ backgroundColor:'#04091a' }}>
          <td colSpan={9} className="px-6 py-3">
            <div className="text-[9px] font-bold uppercase text-gray-600 mb-2">Review Action History</div>
            <div className="space-y-1">
              {doc.events.length === 0
                ? <div className="text-xs text-gray-600">No events recorded yet.</div>
                : doc.events.map((evt, i) => {
                    const meta = ACTION_LABELS[evt.action] ?? { label: evt.action, color:'#94a3b8' }
                    return (
                      <div key={i} className="flex items-start gap-3 text-[10px]">
                        <span className="text-gray-600 font-mono flex-shrink-0 w-32">{formatTs(evt.timestamp)}</span>
                        <span className="px-1.5 py-0.5 rounded text-[9px] font-bold flex-shrink-0"
                          style={{ backgroundColor: meta.color + '22', color: meta.color }}>{meta.label}</span>
                        <span className="text-gray-500 flex-shrink-0">{evt.reviewer}</span>
                        {evt.comment && evt.comment !== '—' && (
                          <span className="text-gray-400 italic truncate max-w-md">{evt.comment}</span>
                        )}
                      </div>
                    )
                  })
              }
            </div>
          </td>
        </tr>
      )}
    </>
  )
}

// ── Main page ─────────────────────────────────────────────────────────────────
export function ReportsPage() {
  const { sessionId } = useSessionStore()
  const [report,      setReport]      = useState<ReviewSummary | null>(null)
  const [loading,     setLoading]     = useState(false)
  const [downloading, setDownloading] = useState(false)
  const [error,       setError]       = useState('')
  const [lastFetched, setLastFetched] = useState<string | null>(null)

  const fetchReport = useCallback(async () => {
    if (!sessionId) { setError('No active session. Generate some documents first.'); return }
    setLoading(true); setError('')
    try {
      const data = await getReviewReport(sessionId)
      setReport(data)
      setLastFetched(new Date().toLocaleTimeString())
    } catch {
      setError('Could not fetch review report. Make sure the backend is running.')
    } finally {
      setLoading(false)
    }
  }, [sessionId])

  useEffect(() => { if (sessionId) fetchReport() }, [sessionId, fetchReport])

  const handleDownload = async () => {
    if (!sessionId) return
    setDownloading(true)
    try { await downloadReviewReport(sessionId, report?.project_name) }
    catch { setError('Excel download failed.') }
    finally { setDownloading(false) }
  }

  const stats = report?.stats ?? { total: 0, approved: 0, rejected: 0, pending: 0 }

  return (
    <div className="flex flex-col h-full overflow-hidden" style={{ backgroundColor: 'transparent' }}>

      {/* Header */}
      <div className="flex items-center justify-between px-6 py-4 border-b flex-shrink-0" style={{ borderColor:'#1a2744' }}>
        <div className="flex items-center gap-3">
          <BarChart3 size={18} style={{ color:'#60a5fa' }}/>
          <div>
            <h1 className="text-base font-black text-white">Review Reports</h1>
            <div className="text-xs text-gray-500">
              DO-178C / DO-254 document review audit trail
              {lastFetched && <span className="ml-2 text-gray-600">· Updated {lastFetched}</span>}
            </div>
          </div>
        </div>
        <div className="flex items-center gap-2">
          <button onClick={fetchReport} disabled={loading}
            className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-bold transition-all"
            style={{ backgroundColor:'#0d1a30', color:'#94a3b8', border:'1px solid #1a2744' }}>
            <RefreshCw size={11} className={loading ? 'animate-spin' : ''}/>
            {loading ? 'Loading…' : 'Refresh'}
          </button>
          <button onClick={handleDownload} disabled={!report || downloading || !sessionId}
            className="flex items-center gap-2 px-4 py-2 rounded-xl text-xs font-bold transition-all disabled:opacity-40"
            style={{ background:'linear-gradient(135deg,#15803d,#166534)', color:'#fff' }}>
            {downloading ? <RefreshCw size={12} className="animate-spin"/> : <FileSpreadsheet size={12}/>}
            {downloading ? 'Downloading…' : 'Download Excel'}
          </button>
        </div>
      </div>

      <div className="flex-1 overflow-y-auto px-6 py-5 space-y-5">

        {/* Error banner */}
        {error && (
          <div className="flex items-center gap-3 px-4 py-3 rounded-xl border text-sm"
            style={{ backgroundColor:'#450a0a33', borderColor:'#7f1d1d', color:'#fca5a5' }}>
            <AlertTriangle size={14}/>{error}
          </div>
        )}

        {/* No session */}
        {!sessionId && !error && (
          <div className="flex flex-col items-center justify-center py-16 rounded-xl border text-center"
            style={{ borderColor:'#1a2744', backgroundColor:'#060e1e' }}>
            <BarChart3 size={32} style={{ color:'#1e3a5f' }} className="mb-3"/>
            <div className="text-sm font-bold text-gray-400">No Active Session</div>
            <div className="text-xs text-gray-600 mt-1">Generate documents first to see the review report here.</div>
          </div>
        )}

        {report && (
          <>
            {/* KPI tiles */}
            <div className="grid grid-cols-4 gap-3">
              <StatTile label="Total Documents" value={stats.total}    color="#60a5fa"/>
              <StatTile label="Approved"        value={stats.approved} color="#4ade80"/>
              <StatTile label="Rejected/Regen"  value={stats.rejected} color="#f87171"/>
              <StatTile label="Pending Review"  value={stats.pending}  color="#fbbf24"/>
            </div>

            {/* Project info bar */}
            <div className="flex items-center justify-between px-4 py-2.5 rounded-lg border text-xs"
              style={{ backgroundColor:'#04091a', borderColor:'#1a2744' }}>
              <div className="flex items-center gap-4">
                <span className="text-gray-500">Project: <span className="text-white font-bold">{report.project_name || '—'}</span></span>
                <span className="text-gray-500">Session: <span className="text-gray-300 font-mono">{report.session_id.slice(0,12)}…</span></span>
              </div>
              <div className="flex items-center gap-1.5 text-gray-600"><Bot size={10}/> AI pre-review included</div>
            </div>

            {/* Document table */}
            {report.documents.length === 0 ? (
              <div className="flex flex-col items-center justify-center py-12 rounded-xl border"
                style={{ borderColor:'#1a2744', backgroundColor:'#060e1e' }}>
                <Clock size={24} style={{ color:'#1e3a5f' }} className="mb-2"/>
                <div className="text-sm text-gray-500">No documents reviewed yet.</div>
                <div className="text-xs text-gray-600 mt-1">Start generating documents to populate the review report.</div>
              </div>
            ) : (
              <div className="rounded-2xl border overflow-hidden" style={{ borderColor:'#1a2744' }}>
                <table className="w-full text-xs">
                  <thead>
                    <tr style={{ backgroundColor:'#0d1a30' }}>
                      {['DOC ID','DOCUMENT TITLE','STANDARD','GENERATED (UTC)','AI FINDINGS','USER EDITS','REJECTIONS','STATUS','VER.'].map(h => (
                        <th key={h} className="text-left px-4 py-3 font-bold text-gray-500 uppercase border-b"
                          style={{ borderColor:'#1a2744', fontSize:9 }}>{h}</th>
                      ))}
                    </tr>
                  </thead>
                  <tbody>
                    {report.documents.map(doc => <DocRow key={doc.doc_id} doc={doc}/>)}
                  </tbody>
                </table>
              </div>
            )}

            {/* Legend */}
            <div className="flex flex-wrap items-center gap-4 px-4 py-3 rounded-lg border text-[10px]"
              style={{ backgroundColor:'#04091a', borderColor:'#1a2744', color:'#64748b' }}>
              <span className="font-bold uppercase">AI Severity Legend:</span>
              <span className="flex items-center gap-1" style={{ color:SEV_COLORS.critical }}><ShieldAlert size={9}/> Critical — non-compliant / missing required section</span>
              <span className="flex items-center gap-1" style={{ color:SEV_COLORS.major   }}><AlertCircle  size={9}/> Major — incomplete / excessive placeholders</span>
              <span className="flex items-center gap-1" style={{ color:SEV_COLORS.minor   }}><AlertTriangle size={9}/> Minor — wording / format issues</span>
              <span className="flex items-center gap-1" style={{ color:SEV_COLORS.info    }}><Info size={9}/> Info — improvement suggestions</span>
            </div>

            {/* Excel note */}
            <div className="flex items-center gap-2 text-[10px] text-gray-600 pb-2">
              <FileSpreadsheet size={11}/>
              Excel download includes 3 sheets: Review Summary, Review Actions Log, and AI Pre-Review Findings —
              formatted to RTCA DO-178C §7 / DO-254 §9 audit standards.
            </div>
          </>
        )}
      </div>
    </div>
  )
}
