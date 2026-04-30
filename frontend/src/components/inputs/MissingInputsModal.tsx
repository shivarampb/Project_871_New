/**
 * MissingInputsModal — collects required project fields before generation starts.
 * Triggered when the backend SSE stream emits a 'missing_inputs' event.
 */
import { useState, useCallback } from 'react'
import { AlertTriangle, CheckCircle2, ChevronRight, Loader2, X } from 'lucide-react'
import { MissingInputQuestion } from '../../types/streaming'
import { submitInputs } from '../../api/documents'

interface Props {
  sessionId: string
  selectedDocs: string[]
  questions: MissingInputQuestion[]
  errors: Record<string, string>
  onSubmitted: (updatedProjectInfo: Record<string, string>) => void
  onClose: () => void
}

const DAL_OPTIONS = [
  { value: 'A', label: 'DAL-A', sub: 'Catastrophic', color: '#ef4444' },
  { value: 'B', label: 'DAL-B', sub: 'Hazardous',    color: '#f97316' },
  { value: 'C', label: 'DAL-C', sub: 'Major',         color: '#eab308' },
  { value: 'D', label: 'DAL-D', sub: 'Minor',         color: '#22c55e' },
  { value: 'E', label: 'DAL-E', sub: 'No Effect',     color: '#6b7280' },
]

export function MissingInputsModal({
  sessionId, selectedDocs, questions, errors: serverErrors, onSubmitted, onClose,
}: Props) {
  const [answers,     setAnswers]     = useState<Record<string, string>>({})
  const [fieldErrors, setFieldErrors] = useState<Record<string, string>>(serverErrors)
  const [submitting,  setSubmitting]  = useState(false)
  const [step,        setStep]        = useState(0)

  const currentQ   = questions[step]
  const totalSteps = questions.length
  const isLast     = step === totalSteps - 1

  const setValue = useCallback((field: string, value: string) => {
    setAnswers(prev => ({ ...prev, [field]: value }))
    setFieldErrors(prev => { const n = { ...prev }; delete n[field]; return n })
  }, [])

  /** Per-field validation rules — returns an error message or '' if OK */
  const validateField = (field: string, value: string): string => {
    const v = value.trim()
    if (!v) return 'This field is required.'
    switch (field) {
      case 'dal_level':
        if (!/^[A-Ea-e]$/.test(v)) return 'DAL level must be A, B, C, D, or E.'
        break
      case 'project_name':
        if (v.length < 3) return 'Project name must be at least 3 characters.'
        if (v.length > 120) return 'Project name is too long (max 120 chars).'
        break
      case 'software_version':
      case 'version':
        if (!/^\d+\.\d+(\.\d+)?([a-zA-Z0-9._-]*)$/.test(v))
          return 'Version must follow format like 1.0 or 1.2.3'
        break
      case 'cert_date':
      case 'approval_date':
      case 'date': {
        const d = new Date(v)
        if (isNaN(d.getTime())) return 'Enter a valid date (e.g. 2025-06-01 or June 1, 2025).'
        break
      }
      case 'description':
        if (v.length < 10) return 'Please provide a description of at least 10 characters.'
        break
    }
    return ''
  }

  const canAdvance = () => {
    if (!currentQ) return false
    if (!currentQ.required) return true
    const val = (answers[currentQ.field] ?? '').trim()
    if (!val) return false
    return validateField(currentQ.field, val) === ''
  }

  const handleNext = () => {
    if (!currentQ) return
    const val = (answers[currentQ.field] ?? '').trim()
    // Required check
    if (currentQ.required && !val) {
      setFieldErrors(prev => ({ ...prev, [currentQ.field]: 'This field is required.' }))
      return
    }
    // Format validation
    if (val) {
      const err = validateField(currentQ.field, val)
      if (err) {
        setFieldErrors(prev => ({ ...prev, [currentQ.field]: err }))
        return
      }
    }
    if (!isLast) { setStep(s => s + 1); return }
    handleSubmit()
  }

  const handleSubmit = async () => {
    setSubmitting(true)
    try {
      const result = await submitInputs(sessionId, answers, selectedDocs)
      if (!result.ok && result.errors && Object.keys(result.errors).length > 0) {
        setFieldErrors(result.errors)
        const errField = Object.keys(result.errors)[0]
        const idx = questions.findIndex(q => q.field === errField)
        if (idx >= 0) setStep(idx)
        setSubmitting(false)
        return
      }
      onSubmitted(result.project_info)
    } catch {
      setFieldErrors({ _general: 'Failed to save inputs. Please try again.' })
      setSubmitting(false)
    }
  }

  if (!currentQ) return null

  const progressPct = Math.round(((step + 1) / totalSteps) * 100)

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center"
      style={{ backgroundColor: '#00000088' }}>
      <div className="relative flex flex-col rounded-2xl border shadow-2xl"
        style={{ width: 520, maxHeight: '90vh', backgroundColor: '#070c1a', borderColor: '#1a2744' }}>

        {/* Header */}
        <div className="flex items-start gap-3 px-6 pt-5 pb-4 border-b flex-shrink-0"
          style={{ borderColor: '#1a2744' }}>
          <div className="w-9 h-9 rounded-xl flex items-center justify-center flex-shrink-0"
            style={{ background: 'linear-gradient(135deg,#92400e,#d97706)' }}>
            <AlertTriangle size={16} className="text-amber-200" />
          </div>
          <div className="flex-1 min-w-0">
            <h2 className="text-sm font-bold text-white">Additional Information Required</h2>
            <p className="text-xs mt-0.5" style={{ color: '#64748b' }}>
              {totalSteps} field{totalSteps !== 1 ? 's' : ''} needed before generation can start
            </p>
          </div>
          <button onClick={onClose} className="p-1.5 rounded-lg transition-colors"
            style={{ color: '#475569' }}
            onMouseEnter={e => (e.currentTarget as HTMLElement).style.color = '#fff'}
            onMouseLeave={e => (e.currentTarget as HTMLElement).style.color = '#475569'}>
            <X size={14} />
          </button>
        </div>

        {/* Progress bar */}
        <div className="h-0.5 w-full flex-shrink-0" style={{ backgroundColor: '#1a2744' }}>
          <div className="h-full transition-all duration-300" style={{
            width: progressPct + '%',
            background: 'linear-gradient(90deg,#1d4ed8,#4f46e5)',
          }} />
        </div>

        {/* Step dots */}
        <div className="flex items-center gap-1.5 px-6 pt-4 pb-2 flex-shrink-0">
          {questions.map((_, i) => (
            <button key={i} onClick={() => setStep(i)}
              className="rounded-full transition-all"
              style={{
                width:           i === step ? 20 : 8,
                height:          8,
                backgroundColor: i < step ? '#2563eb' : i === step ? '#60a5fa' : '#1a2744',
              }} />
          ))}
          <span className="ml-auto text-xs" style={{ color: '#475569' }}>
            {step + 1} / {totalSteps}
          </span>
        </div>

        {/* Question body */}
        <div className="flex-1 overflow-y-auto px-6 py-4">
          <div className="text-xs font-bold uppercase tracking-widest mb-3"
            style={{ color: '#2563eb', fontSize: 9 }}>
            {currentQ.required ? 'Required' : 'Optional'}
          </div>

          <div className="flex items-center gap-2 mb-2">
            <span className="text-sm font-bold text-white">{currentQ.label}</span>
            {!currentQ.required && (
              <span className="text-xs px-1.5 py-0.5 rounded"
                style={{ backgroundColor: '#1a2744', color: '#475569' }}>optional</span>
            )}
          </div>

          <p className="text-xs mb-4 leading-relaxed whitespace-pre-line" style={{ color: '#94a3b8' }}>
            {currentQ.question}
          </p>

          {/* DAL pill selector */}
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
                    <span className="text-center leading-tight" style={{ fontSize: 9 }}>{opt.sub}</span>
                  </button>
                )
              })}
            </div>

          /* Choice pills (non-DAL) */
          ) : currentQ.choices ? (
            <div className="flex flex-wrap gap-2">
              {currentQ.choices.map(c => {
                const sel = answers[currentQ.field] === c
                return (
                  <button key={c} onClick={() => setValue(currentQ.field, c)}
                    className="px-3 py-1.5 rounded-lg border text-xs font-semibold transition-all"
                    style={{
                      borderColor:     sel ? '#2563eb' : '#1a2744',
                      backgroundColor: sel ? '#1d4ed8' : '#0b1120',
                      color:           sel ? '#fff' : '#64748b',
                    }}>
                    {c}
                  </button>
                )
              })}
            </div>

          /* Text / textarea */
          ) : (
            <textarea
              autoFocus
              rows={currentQ.field === 'description' ? 4 : 2}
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
              onFocus={e => {
                if (!fieldErrors[currentQ.field])
                  (e.target as HTMLElement).style.borderColor = '#2563eb'
              }}
              onBlur={e => {
                if (!fieldErrors[currentQ.field])
                  (e.target as HTMLElement).style.borderColor = '#1a2744'
              }}
            />
          )}

          {fieldErrors[currentQ.field] && (
            <p className="mt-2 text-xs" style={{ color: '#ef4444' }}>
              {fieldErrors[currentQ.field]}
            </p>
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
                className="text-xs transition-colors"
                style={{ color: '#475569' }}
                onMouseEnter={e => (e.currentTarget as HTMLElement).style.color = '#94a3b8'}
                onMouseLeave={e => (e.currentTarget as HTMLElement).style.color = '#475569'}>
                Skip
              </button>
            )}
            <button onClick={handleNext} disabled={submitting}
              className="flex items-center gap-1.5 px-4 py-2 rounded-xl text-xs font-bold text-white transition-all disabled:opacity-60"
              style={{ background: 'linear-gradient(135deg,#1d4ed8,#4f46e5)', border: '1px solid #4f46e5' }}>
              {submitting
                ? <><Loader2 size={12} className="animate-spin" /> Saving…</>
                : isLast
                  ? <><CheckCircle2 size={12} /> Start Generation</>
                  : <>Next <ChevronRight size={12} /></>
              }
            </button>
          </div>
        </div>
      </div>
    </div>
  )
}
