/**
 * ClarificationModal — appears mid-generation when the agent needs more info
 * for a specific document. Unlike MissingInputsModal it does NOT restart the
 * stream — the backend is simply awaiting user answers via a separate POST.
 */
import { useState, useCallback } from 'react'
import { Zap, ChevronRight, Loader2, CheckCircle2, X } from 'lucide-react'
import { MissingInputQuestion } from '../../types/streaming'
import { provideClarification } from '../../api/documents'

interface Props {
  sessionId: string
  docId: string
  questions: MissingInputQuestion[]
  onSubmitted: () => void
  onClose: () => void
}

const DAL_OPTIONS = [
  { value: 'A', label: 'DAL-A', sub: 'Catastrophic', color: '#ef4444' },
  { value: 'B', label: 'DAL-B', sub: 'Hazardous',    color: '#f97316' },
  { value: 'C', label: 'DAL-C', sub: 'Major',         color: '#eab308' },
  { value: 'D', label: 'DAL-D', sub: 'Minor',         color: '#22c55e' },
  { value: 'E', label: 'DAL-E', sub: 'No Effect',     color: '#6b7280' },
]

export function ClarificationModal({ sessionId, docId, questions, onSubmitted, onClose }: Props) {
  const [answers,     setAnswers]     = useState<Record<string, string>>({})
  const [fieldErrors, setFieldErrors] = useState<Record<string, string>>({})
  const [submitting,  setSubmitting]  = useState(false)
  const [step,        setStep]        = useState(0)

  const currentQ   = questions[step]
  const totalSteps = questions.length
  const isLast     = step === totalSteps - 1

  const setValue = useCallback((field: string, value: string) => {
    setAnswers(prev => ({ ...prev, [field]: value }))
    setFieldErrors(prev => { const n = { ...prev }; delete n[field]; return n })
  }, [])

  const canAdvance = () => {
    if (!currentQ) return false
    if (!currentQ.required) return true
    return (answers[currentQ.field] ?? '').trim().length > 0
  }

  const handleNext = () => {
    if (!canAdvance()) {
      setFieldErrors(prev => ({ ...prev, [currentQ.field]: 'This field is required.' }))
      return
    }
    if (!isLast) { setStep(s => s + 1); return }
    handleSubmit()
  }

  const handleSubmit = async () => {
    setSubmitting(true)
    try {
      await provideClarification(sessionId, docId, answers)
      onSubmitted()
    } catch {
      setFieldErrors({ _general: 'Failed to send — please try again.' })
      setSubmitting(false)
    }
  }

  if (!currentQ) return null

  const pct = Math.round(((step + 1) / totalSteps) * 100)

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center"
      style={{ backgroundColor: '#00000077' }}>
      <div className="relative flex flex-col rounded-2xl border shadow-2xl"
        style={{ width: 500, maxHeight: '85vh', backgroundColor: '#070c1a', borderColor: '#1e3a8a' }}>

        {/* Animated top border */}
        <div style={{ height: 2, background: 'linear-gradient(90deg,#00d4ff,#8b5cf6,#00d4ff)', backgroundSize: '200% 100%', animation: 'gradshift 2s linear infinite', borderRadius: '14px 14px 0 0' }}/>
        <style>{`@keyframes gradshift { 0%{background-position:0%} 100%{background-position:200%} }`}</style>

        {/* Header */}
        <div className="flex items-start gap-3 px-6 pt-4 pb-3 border-b flex-shrink-0"
          style={{ borderColor: '#1a2744' }}>
          <div className="w-9 h-9 rounded-xl flex items-center justify-center flex-shrink-0"
            style={{ background: 'linear-gradient(135deg,#1e3a8a,#00d4ff33)', border: '1px solid #00d4ff44' }}>
            <Zap size={16} color="#00d4ff" />
          </div>
          <div className="flex-1 min-w-0">
            <h2 className="text-sm font-bold text-white">Quick Info Needed — {docId}</h2>
            <p className="text-xs mt-0.5" style={{ color: '#64748b' }}>
              Generation is paused. Provide {totalSteps} detail{totalSteps !== 1 ? 's' : ''} to continue writing this document.
            </p>
          </div>
          <button onClick={onClose} className="p-1.5 rounded-lg"
            style={{ color: '#475569' }}
            onMouseEnter={e => (e.currentTarget as HTMLElement).style.color = '#fff'}
            onMouseLeave={e => (e.currentTarget as HTMLElement).style.color = '#475569'}>
            <X size={14} />
          </button>
        </div>

        {/* Progress bar */}
        <div className="h-0.5 w-full flex-shrink-0" style={{ backgroundColor: '#0d1a30' }}>
          <div className="h-full transition-all duration-300"
            style={{ width: pct + '%', background: 'linear-gradient(90deg,#00d4ff,#8b5cf6)' }}/>
        </div>

        {/* Step dots */}
        <div className="flex items-center gap-1.5 px-6 pt-3 pb-1 flex-shrink-0">
          {questions.map((_, i) => (
            <button key={i} onClick={() => i < step && setStep(i)}
              style={{
                width:           i === step ? 20 : 7,
                height:          7,
                borderRadius:    4,
                backgroundColor: i < step ? '#00d4ff' : i === step ? '#8b5cf6' : '#1a2744',
                transition:      'all 0.2s',
              }}/>
          ))}
          <span className="ml-auto text-xs font-mono" style={{ color: '#334155' }}>{step + 1}/{totalSteps}</span>
        </div>

        {/* Question */}
        <div className="flex-1 overflow-y-auto px-6 py-4">
          <div className="text-xs font-bold uppercase tracking-widest mb-2"
            style={{ color: '#00d4ff', fontSize: 9 }}>
            {currentQ.required ? 'Required for generation' : 'Optional'}
          </div>

          <div className="text-sm font-bold text-white mb-1">{currentQ.label}</div>
          <p className="text-xs mb-4 leading-relaxed" style={{ color: '#94a3b8' }}>
            {currentQ.question}
          </p>

          {/* DAL pills */}
          {currentQ.field === 'dal_level' ? (
            <div className="grid grid-cols-5 gap-2">
              {DAL_OPTIONS.map(opt => {
                const sel = (answers['dal_level'] ?? '').toUpperCase() === opt.value
                return (
                  <button key={opt.value} onClick={() => setValue('dal_level', opt.value)}
                    className="flex flex-col items-center gap-1 py-3 rounded-xl border transition-all"
                    style={{
                      borderColor:     sel ? opt.color : '#1a2744',
                      backgroundColor: sel ? opt.color + '22' : '#0b1120',
                      color:           sel ? opt.color : '#475569',
                    }}>
                    <span className="text-sm font-black">{opt.label}</span>
                    <span style={{ fontSize: 9 }}>{opt.sub}</span>
                  </button>
                )
              })}
            </div>
          ) : currentQ.choices ? (
            <div className="flex flex-wrap gap-2">
              {currentQ.choices.map(c => {
                const sel = answers[currentQ.field] === c
                return (
                  <button key={c} onClick={() => setValue(currentQ.field, c)}
                    className="px-3 py-1.5 rounded-lg border text-xs font-semibold transition-all"
                    style={{
                      borderColor:     sel ? '#00d4ff' : '#1a2744',
                      backgroundColor: sel ? '#00d4ff22' : '#0b1120',
                      color:           sel ? '#00d4ff' : '#64748b',
                    }}>
                    {c}
                  </button>
                )
              })}
            </div>
          ) : (
            <textarea
              autoFocus
              rows={currentQ.field === 'description' ? 3 : 2}
              value={answers[currentQ.field] ?? ''}
              onChange={e => setValue(currentQ.field, e.target.value)}
              onKeyDown={e => {
                if (e.key === 'Enter' && !e.shiftKey && currentQ.field !== 'description') {
                  e.preventDefault(); handleNext()
                }
              }}
              placeholder={currentQ.hint}
              className="w-full rounded-xl px-3 py-2.5 text-sm text-white resize-none outline-none transition-all"
              style={{
                backgroundColor: '#0b1120',
                border: fieldErrors[currentQ.field] ? '1px solid #ef4444' : '1px solid #1a2744',
              }}
              onFocus={e => { if (!fieldErrors[currentQ.field]) (e.target as HTMLElement).style.borderColor = '#00d4ff' }}
              onBlur={e  => { if (!fieldErrors[currentQ.field]) (e.target as HTMLElement).style.borderColor = '#1a2744' }}
            />
          )}

          {fieldErrors[currentQ.field] && (
            <p className="mt-2 text-xs" style={{ color: '#ef4444' }}>{fieldErrors[currentQ.field]}</p>
          )}
          {fieldErrors._general && (
            <p className="mt-3 text-xs px-3 py-2 rounded-lg"
              style={{ backgroundColor: '#450a0a', color: '#fca5a5' }}>
              {fieldErrors._general}
            </p>
          )}
          {currentQ.hint && !fieldErrors[currentQ.field] && (
            <p className="mt-2 text-xs" style={{ color: '#334155' }}>e.g. {currentQ.hint}</p>
          )}
        </div>

        {/* Footer */}
        <div className="flex items-center justify-between px-6 pb-5 pt-3 border-t flex-shrink-0"
          style={{ borderColor: '#1a2744' }}>
          <button onClick={() => step > 0 && setStep(s => s - 1)}
            disabled={step === 0}
            className="text-xs transition-colors disabled:opacity-30"
            style={{ color: '#475569' }}
            onMouseEnter={e => { if (step > 0) (e.currentTarget as HTMLElement).style.color = '#fff' }}
            onMouseLeave={e => (e.currentTarget as HTMLElement).style.color = '#475569'}>
            ← Back
          </button>
          <div className="flex items-center gap-2">
            {!currentQ.required && !isLast && (
              <button onClick={() => setStep(s => s + 1)}
                className="text-xs" style={{ color: '#475569' }}
                onMouseEnter={e => (e.currentTarget as HTMLElement).style.color = '#94a3b8'}
                onMouseLeave={e => (e.currentTarget as HTMLElement).style.color = '#475569'}>
                Skip
              </button>
            )}
            <button onClick={handleNext} disabled={submitting}
              className="flex items-center gap-1.5 px-4 py-2 rounded-xl text-xs font-bold text-white transition-all disabled:opacity-60"
              style={{ background: 'linear-gradient(135deg,#1d4ed8,#00d4ff44)', border: '1px solid #00d4ff55' }}>
              {submitting
                ? <><Loader2 size={12} className="animate-spin"/> Sending…</>
                : isLast
                  ? <><CheckCircle2 size={12}/> Resume Generation</>
                  : <>Next <ChevronRight size={12}/></>
              }
            </button>
          </div>
        </div>
      </div>
    </div>
  )
}
