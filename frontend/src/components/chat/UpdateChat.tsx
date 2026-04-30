/**
 * UpdateChat — Guided wizard for post-approval document updates.
 *
 * Key design:
 *  • Batch multiple changes before generating — ONE approval = ONE version.
 *  • Section-aware step 2: shows actual section content so user knows what they're editing.
 *  • Table-detected sections get a structured table helper UI.
 *  • All queued changes are sent together in a single backend call (fast-path: per-section LLM).
 */
import { useState, useRef, useCallback, useEffect, useMemo } from 'react'
import {
  X, RefreshCw, ChevronRight, ChevronLeft,
  CheckCircle, Loader2, ListTree, PenLine, Send,
  Plus, Trash2, Table2, FileText, Eye,
} from 'lucide-react'
import { useSessionStore } from '../../store/sessionStore'

// ─── Types ───────────────────────────────────────────────────────────────────

interface Section {
  id: string
  title: string
  level: number
  content: string   // actual markdown content of this section
  hasTable: boolean
  tableHeaders: string[]
  tableRows: string[][]
}

interface PendingChange {
  uid: string
  section: string       // section title (or "Entire document")
  whatToChange: string
  extraContext: string
}

interface Props {
  docId: string
  currentContent: string
  onNewContent: (content: string) => void
  onClose: () => void
}

// ─── Markdown helpers ─────────────────────────────────────────────────────────

function parseSections(markdown: string): Section[] {
  const lines   = markdown.split('\n')
  const result: Section[] = []
  const counter = [0, 0, 0]

  // First pass: collect heading positions
  const headings: { lineIdx: number; level: number; title: string }[] = []
  for (let i = 0; i < lines.length; i++) {
    const m = lines[i].match(/^(#{1,3})\s+(.+)$/)
    if (m) headings.push({ lineIdx: i, level: m[1].length, title: m[2].trim() })
  }

  for (let hi = 0; hi < headings.length; hi++) {
    const { lineIdx, level, title } = headings[hi]
    counter[level - 1]++
    for (let i = level; i < 3; i++) counter[i] = 0
    const id = counter.slice(0, level).join('.')

    // Collect section content (up to next same-or-higher heading)
    const nextIdx = headings.slice(hi + 1).find(h => h.level <= level)?.lineIdx ?? lines.length
    const sectionLines = lines.slice(lineIdx, nextIdx)
    const content = sectionLines.join('\n')

    // Detect table
    const tableLines = sectionLines.filter(l => l.trim().startsWith('|'))
    let hasTable = false
    let tableHeaders: string[] = []
    let tableRows: string[][] = []
    if (tableLines.length >= 2) {
      hasTable = true
      tableHeaders = tableLines[0].split('|').map(c => c.trim()).filter(Boolean)
      tableRows = tableLines
        .slice(2) // skip separator row
        .map(l => l.split('|').map(c => c.trim()).filter(Boolean))
        .filter(r => r.length > 0)
    }

    result.push({ id, title, level, content, hasTable, tableHeaders, tableRows })
  }
  return result
}

// ─── Step bar ────────────────────────────────────────────────────────────────

const STEPS = [
  { icon: ListTree, label: 'Select section' },
  { icon: PenLine,  label: 'Describe change' },
  { icon: Send,     label: 'Review & Generate' },
]

function StepBar({ current }: { current: number }) {
  return (
    <div style={{ display:'flex', alignItems:'center', padding:'10px 16px 6px' }}>
      {STEPS.map((s, i) => {
        const Icon   = s.icon
        const active = i === current
        const done   = i < current
        const color  = done ? '#22c55e' : active ? '#60a5fa' : '#475569'
        return (
          <div key={i} style={{ display:'flex', alignItems:'center', flex: i < STEPS.length - 1 ? 1 : 'none' }}>
            <div style={{ display:'flex', flexDirection:'column', alignItems:'center', gap:3, minWidth:56 }}>
              <div style={{
                width:28, height:28, borderRadius:'50%', display:'flex', alignItems:'center', justifyContent:'center',
                backgroundColor: done ? '#14532d' : active ? '#1e3a5f' : '#0f172a',
                border:`1.5px solid ${color}`, transition:'all 0.2s',
              }}>
                {done ? <CheckCircle size={13} color="#22c55e"/> : <Icon size={13} color={color}/>}
              </div>
              <span style={{ fontSize:9, color, fontWeight: active ? 700 : 400, whiteSpace:'nowrap' }}>{s.label}</span>
            </div>
            {i < STEPS.length - 1 && (
              <div style={{
                flex:1, height:1.5, margin:'0 4px', marginBottom:16,
                backgroundColor: done ? '#22c55e55' : '#1e293b', transition:'background 0.3s',
              }}/>
            )}
          </div>
        )
      })}
    </div>
  )
}

// ─── Pending change chip ──────────────────────────────────────────────────────

function ChangeChip({ change, onRemove }: { change: PendingChange; onRemove: () => void }) {
  return (
    <div style={{
      display:'flex', alignItems:'flex-start', gap:8, padding:'7px 10px',
      borderRadius:8, border:'1px solid #1e3a5f', backgroundColor:'#0a1428',
      fontSize:11,
    }}>
      <div style={{ flex:1, minWidth:0 }}>
        <div style={{ color:'#60a5fa', fontWeight:600, marginBottom:2 }}>{change.section}</div>
        <div style={{ color:'#94a3b8', whiteSpace:'nowrap', overflow:'hidden', textOverflow:'ellipsis' }}>
          {change.whatToChange}
        </div>
      </div>
      <button onClick={onRemove} style={{ flexShrink:0, background:'none', border:'none', cursor:'pointer', color:'#475569', padding:2 }}>
        <Trash2 size={11}/>
      </button>
    </div>
  )
}

// ─── Table preview ────────────────────────────────────────────────────────────

function TablePreview({ headers, rows }: { headers: string[]; rows: string[][] }) {
  return (
    <div style={{ overflowX:'auto', marginBottom:10 }}>
      <table style={{ width:'100%', borderCollapse:'collapse', fontSize:10.5 }}>
        <thead>
          <tr>
            {headers.map((h,i) => (
              <th key={i} style={{
                padding:'5px 8px', textAlign:'left', fontWeight:600,
                color:'#60a5fa', borderBottom:'1px solid #1e3a5f', whiteSpace:'nowrap',
              }}>{h}</th>
            ))}
          </tr>
        </thead>
        <tbody>
          {rows.slice(0,6).map((row,ri) => (
            <tr key={ri} style={{ borderBottom:'1px solid #0f1a2e' }}>
              {headers.map((_,ci) => (
                <td key={ci} style={{ padding:'4px 8px', color:'#94a3b8', fontSize:10 }}>
                  {row[ci] ?? ''}
                </td>
              ))}
            </tr>
          ))}
          {rows.length > 6 && (
            <tr>
              <td colSpan={headers.length} style={{ padding:'4px 8px', color:'#334155', fontSize:10, fontStyle:'italic' }}>
                +{rows.length - 6} more rows…
              </td>
            </tr>
          )}
        </tbody>
      </table>
    </div>
  )
}

// ─── Main component ───────────────────────────────────────────────────────────

let uidCounter = 0
const uid = () => `chg_${++uidCounter}`

export function UpdateChat({ docId, currentContent, onNewContent, onClose }: Props) {
  const { sessionId }   = useSessionStore()
  const [step, setStep] = useState<0 | 1 | 2>(0)

  // Parsed sections from document
  const sections = useMemo(() => parseSections(currentContent), [currentContent])

  // Step 0 — selected section (single-select)
  const [selectedSec, setSelectedSec] = useState<Section | null>(null)

  // Step 1 — change description
  const [whatToChange,  setWhatToChange]  = useState('')
  const [extraContext,  setExtraContext]  = useState('')
  const [showPreview,   setShowPreview]   = useState(true)

  // Queued changes (batch)
  const [pendingChanges, setPendingChanges] = useState<PendingChange[]>([])

  // Generation
  const [streaming,  setStreaming]  = useState(false)
  const [newContent, setNewContent] = useState<string | null>(null)
  const [error,      setError]      = useState('')
  const abortRef = useRef<AbortController | null>(null)
  const textRef  = useRef<HTMLTextAreaElement>(null)
  const ctxRef   = useRef<HTMLTextAreaElement>(null)

  useEffect(() => {
    if (step === 1) setTimeout(() => textRef.current?.focus(), 80)
  }, [step, selectedSec])

  // ── Helpers ────────────────────────────────────────────────────────────────

  const goToStep1 = (sec: Section) => {
    setSelectedSec(sec)
    setWhatToChange('')
    setExtraContext('')
    setStep(1)
  }

  const addChange = () => {
    if (!whatToChange.trim()) return
    const chg: PendingChange = {
      uid: uid(),
      section:      selectedSec?.title ?? 'Entire document',
      whatToChange: whatToChange.trim(),
      extraContext:  extraContext.trim(),
    }
    setPendingChanges(prev => [...prev, chg])
    setSelectedSec(null)
    setWhatToChange('')
    setExtraContext('')
    setStep(0)
  }

  const removeChange = (id: string) =>
    setPendingChanges(prev => prev.filter(c => c.uid !== id))

  const currentChange: PendingChange | null = whatToChange.trim()
    ? {
        uid: 'current',
        section:      selectedSec?.title ?? 'Entire document',
        whatToChange: whatToChange.trim(),
        extraContext:  extraContext.trim(),
      }
    : null

  const allChanges = currentChange
    ? [...pendingChanges, currentChange]
    : pendingChanges

  // ── Generate ───────────────────────────────────────────────────────────────

  const handleGenerate = useCallback(async () => {
    if (!sessionId || streaming || allChanges.length === 0) return
    setError('')
    setStreaming(true)
    setNewContent(null)
    abortRef.current?.abort()
    abortRef.current = new AbortController()

    const changes = allChanges.map(c => ({
      section:        c.section,
      what_to_change: c.whatToChange,
      extra_context:  c.extraContext,
    }))

    try {
      const resp = await fetch(`/api/session/${sessionId}/update-document`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          doc_id:          docId,
          current_content: currentContent,
          changes,
        }),
        signal: abortRef.current.signal,
      })
      if (!resp.ok || !resp.body) throw new Error(`Server error ${resp.status}`)

      const reader  = resp.body.getReader()
      const decoder = new TextDecoder()
      let buffer = '', accum = ''

      while (true) {
        const { done, value } = await reader.read()
        if (done) break
        buffer += decoder.decode(value, { stream: true })
        const lines = buffer.split('\n'); buffer = lines.pop() ?? ''
        for (const line of lines) {
          if (!line.startsWith('data: ')) continue
          try {
            const evt = JSON.parse(line.slice(6))
            if (evt.type === 'chunk')  { accum += evt.text }
            else if (evt.type === 'done')  { setNewContent(accum) }
            else if (evt.type === 'error') { setError(evt.error ?? 'Generation failed') }
          } catch { /* skip */ }
        }
      }
    } catch (e: unknown) {
      const err = e as { name?: string; message?: string }
      if (err?.name !== 'AbortError') setError(err.message ?? 'Network error')
    } finally {
      setStreaming(false)
    }
  }, [sessionId, streaming, allChanges, docId, currentContent])

  // ─── Styles ────────────────────────────────────────────────────────────────

  const inputStyle: React.CSSProperties = {
    width:'100%', boxSizing:'border-box',
    backgroundColor:'#0a1428', border:'1px solid #1e3a5f',
    borderRadius:10, padding:'10px 12px', fontSize:12.5, color:'#e2e8f0',
    outline:'none', resize:'none', lineHeight:1.6, fontFamily:'inherit',
  }

  // ─── Render ────────────────────────────────────────────────────────────────

  return (
    <div style={{ display:'flex', flexDirection:'column', height:'100%', minHeight:0 }}>

      {/* Header */}
      <div style={{
        flexShrink:0, borderBottom:'1px solid #1a2744', backgroundColor:'#080e1e',
        padding:'10px 16px', display:'flex', alignItems:'center', justifyContent:'space-between',
      }}>
        <div style={{ display:'flex', alignItems:'center', gap:8 }}>
          <RefreshCw size={14} color="#60a5fa"/>
          <span style={{ color:'#fff', fontWeight:700, fontSize:13 }}>Update {docId}</span>
          {allChanges.length > 0 && (
            <span style={{
              padding:'1px 7px', borderRadius:99, fontSize:10, fontWeight:700,
              backgroundColor:'#7c3aed', color:'#fff',
            }}>{allChanges.length} change{allChanges.length > 1 ? 's' : ''} queued</span>
          )}
        </div>
        <button onClick={onClose} style={{ color:'#64748b', background:'none', border:'none', cursor:'pointer', padding:4 }}>
          <X size={16}/>
        </button>
      </div>

      {/* Step bar */}
      <StepBar current={step}/>

      {/* Pending changes list (always visible when populated) */}
      {pendingChanges.length > 0 && (
        <div style={{ flexShrink:0, padding:'0 16px 8px', display:'flex', flexDirection:'column', gap:4 }}>
          <div style={{ fontSize:9, color:'#475569', fontWeight:700, letterSpacing:'0.08em', marginBottom:2 }}>
            QUEUED CHANGES
          </div>
          {pendingChanges.map(c => (
            <ChangeChip key={c.uid} change={c} onRemove={() => removeChange(c.uid)}/>
          ))}
        </div>
      )}

      {/* Content area */}
      <div style={{ flex:1, overflowY:'auto', padding:'6px 16px 10px', minHeight:0 }}>

        {/* ── STEP 0: Section selector ── */}
        {step === 0 && (
          <div>
            <p style={{ color:'#94a3b8', fontSize:12, margin:'0 0 10px' }}>
              Pick the section you want to update.
              {pendingChanges.length > 0 && (
                <span style={{ color:'#60a5fa' }}> Add more changes or go to Review.</span>
              )}
            </p>

            {/* "Entire document" option */}
            <button
              onClick={() => goToStep1({ id:'0', title:'Entire document', level:0, content:currentContent, hasTable:false, tableHeaders:[], tableRows:[] })}
              style={{
                display:'flex', alignItems:'center', gap:10, width:'100%', marginBottom:6,
                padding:'8px 12px', borderRadius:8, border:'1px solid #334155',
                backgroundColor:'#0a1428', cursor:'pointer', textAlign:'left',
              }}>
              <FileText size={12} color="#475569"/>
              <span style={{ color:'#64748b', fontSize:11.5, fontStyle:'italic' }}>Entire document</span>
            </button>

            {sections.length === 0 ? (
              <div style={{ color:'#475569', fontSize:12, textAlign:'center', padding:24 }}>
                No sections found — the entire document will be updated.
              </div>
            ) : (
              <div style={{ display:'flex', flexDirection:'column', gap:3 }}>
                {sections.map(sec => (
                  <button key={sec.id} onClick={() => goToStep1(sec)}
                    style={{
                      display:'flex', alignItems:'center', gap:10,
                      padding:`${sec.level === 1 ? 9 : 7}px 12px`,
                      paddingLeft:`${8 + (sec.level - 1) * 18}px`,
                      borderRadius:8, border:'1px solid #1e293b',
                      backgroundColor:'#0a1428', cursor:'pointer', textAlign:'left',
                      transition:'all 0.15s',
                    }}
                    onMouseEnter={e => { (e.currentTarget as HTMLElement).style.backgroundColor = '#0f1e38'; (e.currentTarget as HTMLElement).style.borderColor = '#2563eb55' }}
                    onMouseLeave={e => { (e.currentTarget as HTMLElement).style.backgroundColor = '#0a1428'; (e.currentTarget as HTMLElement).style.borderColor = '#1e293b' }}>
                    {sec.hasTable
                      ? <Table2 size={11} color="#f59e0b"/>
                      : <FileText size={11} color="#475569"/>}
                    <span style={{ flex:1, color:'#cbd5e1', fontSize: sec.level === 1 ? 12.5 : 11.5, fontWeight: sec.level === 1 ? 600 : 400 }}>
                      <span style={{ color:'#475569', marginRight:6 }}>{sec.id}</span>
                      {sec.title}
                    </span>
                    {sec.hasTable && (
                      <span style={{ fontSize:9, color:'#f59e0b', backgroundColor:'#f59e0b11', padding:'1px 5px', borderRadius:4, fontWeight:600 }}>TABLE</span>
                    )}
                    <ChevronRight size={11} color="#334155"/>
                  </button>
                ))}
              </div>
            )}
          </div>
        )}

        {/* ── STEP 1: Describe change (section-aware) ── */}
        {step === 1 && selectedSec && (
          <div>
            {/* Section header */}
            <div style={{
              display:'flex', alignItems:'center', justifyContent:'space-between',
              marginBottom:8, padding:'6px 10px', borderRadius:8,
              backgroundColor: selectedSec.hasTable ? '#1a130a' : '#0a1428',
              border:`1px solid ${selectedSec.hasTable ? '#f59e0b33' : '#1e3a5f'}`,
            }}>
              <div style={{ display:'flex', alignItems:'center', gap:6 }}>
                {selectedSec.hasTable
                  ? <Table2 size={12} color="#f59e0b"/>
                  : <FileText size={12} color="#60a5fa"/>}
                <span style={{ fontSize:12, fontWeight:700, color:'#e2e8f0' }}>{selectedSec.title}</span>
                {selectedSec.hasTable && (
                  <span style={{ fontSize:9, color:'#f59e0b', backgroundColor:'#f59e0b11', padding:'1px 5px', borderRadius:4, fontWeight:600 }}>TABLE</span>
                )}
              </div>
              <button
                onClick={() => setShowPreview(p => !p)}
                style={{ display:'flex', alignItems:'center', gap:4, background:'none', border:'none', cursor:'pointer', color:'#475569', fontSize:10 }}>
                <Eye size={10}/> {showPreview ? 'Hide' : 'Show'} preview
              </button>
            </div>

            {/* Section content preview */}
            {showPreview && (
              <div style={{ marginBottom:10 }}>
                {selectedSec.hasTable ? (
                  <>
                    <div style={{ fontSize:10.5, color:'#64748b', marginBottom:6, fontWeight:600 }}>
                      TABLE STRUCTURE ({selectedSec.tableHeaders.length} columns, {selectedSec.tableRows.length} rows):
                    </div>
                    <TablePreview headers={selectedSec.tableHeaders} rows={selectedSec.tableRows}/>
                  </>
                ) : (
                  <div style={{
                    padding:'8px 10px', borderRadius:8, backgroundColor:'#050c1a',
                    border:'1px solid #1e293b', fontSize:11, color:'#64748b',
                    maxHeight:120, overflowY:'auto', whiteSpace:'pre-wrap', lineHeight:1.6,
                    fontFamily:'monospace',
                  }}>
                    {selectedSec.content.slice(0, 500)}{selectedSec.content.length > 500 ? '\n…' : ''}
                  </div>
                )}
              </div>
            )}

            {/* Context-aware prompt */}
            <p style={{ color:'#94a3b8', fontSize:12, margin:'0 0 4px', fontWeight:600 }}>
              What do you want to change?
            </p>
            {selectedSec.hasTable ? (
              <p style={{ color:'#64748b', fontSize:11, margin:'0 0 8px', lineHeight:1.5 }}>
                Describe the table change precisely. Examples:
                <br/>
                <span style={{ color:'#f59e0b' }}>
                  "Update the Version column of the IDE row to VxWorks 7.0"
                  <br/>"Add a new row: Tool=LDRA, Version=9.7.0, Purpose=Coverage Analysis, TCL=TQL-4"
                  <br/>"Rename the 'DO-330 TCL' column header to 'Tool Qualification Level'"
                </span>
              </p>
            ) : (
              <p style={{ color:'#64748b', fontSize:11, margin:'0 0 8px' }}>
                Be specific — e.g. "Update the RTOS version to VxWorks 7.0" or "Add MISRA-C compliance details".
              </p>
            )}
            <textarea
              ref={textRef}
              value={whatToChange}
              onChange={e => setWhatToChange(e.target.value)}
              placeholder={selectedSec.hasTable
                ? 'Describe the table change (row, column, new value)…'
                : 'Describe exactly what needs to change…'}
              rows={4}
              style={inputStyle}
            />

            {/* Extra context (collapsible) */}
            <details style={{ marginTop:8 }}>
              <summary style={{ fontSize:11, color:'#475569', cursor:'pointer', userSelect:'none' }}>
                + Additional context (optional)
              </summary>
              <textarea
                ref={ctxRef}
                value={extraContext}
                onChange={e => setExtraContext(e.target.value)}
                placeholder="Reference values, version numbers, constraints, standards to follow…"
                rows={3}
                style={{ ...inputStyle, marginTop:6 }}
              />
            </details>
          </div>
        )}

        {/* ── STEP 2: Review all changes ── */}
        {step === 2 && (
          <div>
            <p style={{ color:'#94a3b8', fontSize:12, margin:'0 0 10px' }}>
              Review all queued changes. Click <strong>Generate</strong> to apply them all at once — a single review & approval will follow.
            </p>

            {allChanges.length === 0 ? (
              <div style={{ color:'#475569', fontSize:12, textAlign:'center', padding:24 }}>
                No changes queued. Go back and add at least one change.
              </div>
            ) : (
              <div style={{ display:'flex', flexDirection:'column', gap:8 }}>
                {allChanges.map((c, i) => (
                  <div key={c.uid} style={{
                    padding:'10px 12px', borderRadius:10,
                    backgroundColor:'#050c1a', border:'1px solid #1e3a5f',
                  }}>
                    <div style={{ display:'flex', alignItems:'center', gap:6, marginBottom:4 }}>
                      <span style={{
                        width:18, height:18, borderRadius:'50%', fontSize:9, fontWeight:700,
                        display:'flex', alignItems:'center', justifyContent:'center',
                        backgroundColor:'#1e3a5f', color:'#60a5fa', flexShrink:0,
                      }}>{i + 1}</span>
                      <span style={{ color:'#60a5fa', fontSize:11, fontWeight:700 }}>{c.section}</span>
                    </div>
                    <div style={{ color:'#94a3b8', fontSize:11.5, marginLeft:24 }}>{c.whatToChange}</div>
                    {c.extraContext && (
                      <div style={{ color:'#475569', fontSize:10.5, marginLeft:24, marginTop:3, fontStyle:'italic' }}>
                        Context: {c.extraContext}
                      </div>
                    )}
                  </div>
                ))}
              </div>
            )}

            {error && (
              <div style={{ marginTop:10, color:'#f87171', fontSize:12 }}>⚠ {error}</div>
            )}
          </div>
        )}

      </div>

      {/* Apply button */}
      {newContent && (
        <div style={{ flexShrink:0, padding:'8px 16px', borderTop:'1px solid #1a2744' }}>
          <button onClick={() => onNewContent(newContent)}
            style={{
              width:'100%', display:'flex', alignItems:'center', justifyContent:'center',
              gap:8, padding:'9px 0', borderRadius:12, border:'none', cursor:'pointer',
              background:'linear-gradient(135deg,#16a34a,#15803d)', color:'#fff',
              fontWeight:700, fontSize:12, boxShadow:'0 4px 16px #16a34a44',
            }}>
            <CheckCircle size={13}/>
            Apply Changes — Review &amp; Approve
          </button>
        </div>
      )}

      {/* Footer navigation */}
      <div style={{
        flexShrink:0, padding:'10px 16px', borderTop:'1px solid #1a2744',
        backgroundColor:'#060b18', display:'flex', justifyContent:'space-between', alignItems:'center', gap:8,
      }}>
        {/* Back */}
        <button
          onClick={() => setStep(step === 0 ? 0 : (step - 1) as 0 | 1)}
          disabled={step === 0}
          style={{
            display:'flex', alignItems:'center', gap:6,
            padding:'7px 12px', borderRadius:8, border:'1px solid #1e293b',
            backgroundColor: step === 0 ? 'transparent' : '#0f1625',
            color: step === 0 ? '#334155' : '#94a3b8',
            cursor: step === 0 ? 'not-allowed' : 'pointer',
            fontSize:12, fontWeight:500,
          }}>
          <ChevronLeft size={13}/> Back
        </button>

        <div style={{ display:'flex', gap:6 }}>
          {/* Step-specific actions */}
          {step === 0 && pendingChanges.length > 0 && (
            <button
              onClick={() => setStep(2)}
              style={{
                display:'flex', alignItems:'center', gap:6,
                padding:'7px 14px', borderRadius:8, border:'1px solid #2563eb',
                backgroundColor:'#1e3a5f33', color:'#60a5fa',
                cursor:'pointer', fontSize:12, fontWeight:600,
              }}>
              Review ({pendingChanges.length}) <ChevronRight size={13}/>
            </button>
          )}

          {step === 1 && (
            <>
              {/* Add another change */}
              <button
                onClick={addChange}
                disabled={!whatToChange.trim()}
                style={{
                  display:'flex', alignItems:'center', gap:6,
                  padding:'7px 12px', borderRadius:8,
                  border:'1px solid #1e293b',
                  backgroundColor: whatToChange.trim() ? '#0f1e38' : 'transparent',
                  color: whatToChange.trim() ? '#93c5fd' : '#334155',
                  cursor: whatToChange.trim() ? 'pointer' : 'not-allowed',
                  fontSize:11, fontWeight:600,
                }}>
                <Plus size={11}/> Add another
              </button>

              {/* Go to review / generate directly */}
              <button
                onClick={() => {
                  if (whatToChange.trim()) setStep(2)
                }}
                disabled={!whatToChange.trim()}
                style={{
                  display:'flex', alignItems:'center', gap:6,
                  padding:'7px 14px', borderRadius:8, border:'none',
                  backgroundColor: whatToChange.trim() ? '#2563eb' : '#1e293b',
                  color: whatToChange.trim() ? '#fff' : '#475569',
                  cursor: whatToChange.trim() ? 'pointer' : 'not-allowed',
                  fontSize:12, fontWeight:600,
                }}>
                Review <ChevronRight size={13}/>
              </button>
            </>
          )}

          {step === 2 && (
            <button
              onClick={handleGenerate}
              disabled={allChanges.length === 0 || streaming || !!newContent}
              style={{
                display:'flex', alignItems:'center', gap:7,
                padding:'7px 18px', borderRadius:8, border:'none',
                backgroundColor: allChanges.length > 0 && !streaming && !newContent ? '#7c3aed' : '#1e293b',
                color: allChanges.length > 0 && !streaming && !newContent ? '#fff' : '#475569',
                cursor: allChanges.length > 0 && !streaming && !newContent ? 'pointer' : 'not-allowed',
                fontSize:12, fontWeight:700,
              }}>
              {streaming
                ? <><Loader2 size={13} style={{ animation:'spin 1s linear infinite' }}/> Generating…</>
                : newContent
                ? <><CheckCircle size={13}/> Done</>
                : <><RefreshCw size={13}/> Generate all ({allChanges.length})</>}
            </button>
          )}
        </div>
      </div>
    </div>
  )
}
