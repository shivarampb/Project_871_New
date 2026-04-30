/**
 * SectionChat — Section-by-section Q&A wizard step.
 * Fetches missing-field questions from backend, asks them one-by-one
 * in a conversational chat UI, collects answers into projectInfo.
 *
 * Two answer storage modes (from backend `store_as_context` flag):
 *   false → store directly in project_info[field]   (shared fields like dal_level, project_name)
 *   true  → append "[Label]: answer" to additional_context  (doc-specific fields)
 */
import { useState, useEffect, useRef, useCallback } from 'react'
import {
  Bot, User, Send, SkipForward, CheckCircle2, Loader2,
  ChevronRight, AlertCircle,
} from 'lucide-react'
import { useProjectStore } from '../../store/projectStore'
import { useSessionStore }  from '../../store/sessionStore'
import { DocId } from '../../types/document'

interface Question {
  doc_id:           string
  section:          string
  field:            string
  question:         string
  label:            string
  optional:         boolean
  store_as_context: boolean   // if true → append to additional_context
}

interface Message {
  role:    'bot' | 'user'
  text:    string
  field?:  string
  section?: string
}

interface TemplateQuestion {
  token:    string
  label:    string
  question: string
  optional: boolean
}

interface Props {
  selectedDocs:      DocId[]
  onDone:            () => void
  accentColor:       string
  templateQuestions?: TemplateQuestion[]
}

export function SectionChat({ selectedDocs, onDone, accentColor }: Props) {
  const { projectInfo, setProjectInfo } = useProjectStore()
  const { sessionId }                   = useSessionStore()

  const [questions, setQuestions]   = useState<Question[]>([])
  const [qIndex, setQIndex]         = useState(0)
  const [messages, setMessages]     = useState<Message[]>([])
  const [input, setInput]           = useState('')
  const [loading, setLoading]       = useState(true)
  const [error, setError]           = useState('')
  const [finished, setFinished]     = useState(false)

  const bottomRef    = useRef<HTMLDivElement>(null)
  const inputRef     = useRef<HTMLInputElement>(null)
  const hasFetched   = useRef(false)
  const questionsRef = useRef<Question[]>([])

  // Keep a live ref to the current additional_context so stale closures
  // always append onto the latest value
  const additionalContextRef = useRef<string>(projectInfo.additional_context ?? '')

  // ── Helpers ────────────────────────────────────────────────────────────────
  const addBotMessageRef = useRef<(text: string, field?: string, section?: string) => void>()
  const askQuestionFn = useCallback((qs: Question[], idx: number) => {
    if (idx >= qs.length) {
      addBotMessageRef.current?.('All set! I have all the information needed to generate your documents accurately.')
      setFinished(true)
      return
    }
    const q = qs[idx]
    const docTag = q.doc_id ? `[${q.doc_id}] ` : ''
    addBotMessageRef.current?.(
      `**${docTag}${q.section}**\n\n${q.question}${q.optional ? '\n\n*(optional — press Enter to skip)*' : ''}`,
      q.field,
      q.section,
    )
    inputRef.current?.focus()
  }, [])

  useEffect(() => {
    addBotMessageRef.current = (text, field, section) =>
      setMessages(prev => [...prev, { role: 'bot', text, field, section }])
  })

  // ── Fetch questions on mount ───────────────────────────────────────────────
  useEffect(() => {
    if (hasFetched.current) return
    hasFetched.current = true

    const fetchQuestions = async () => {
      try {
        const resp = await fetch(`/api/session/${sessionId}/questions`, {
          method:  'POST',
          headers: { 'Content-Type': 'application/json' },
          body:    JSON.stringify({ doc_ids: selectedDocs, project_info: projectInfo }),
        })
        if (!resp.ok) throw new Error('Failed to load questions')
        const data = await resp.json()
        const qs: Question[] = data.questions ?? []
        questionsRef.current = qs
        setQuestions(qs)

        if (qs.length === 0) {
          addBotMessageRef.current?.('All project information is already set. Ready to generate!')
          setFinished(true)
        } else {
          addBotMessageRef.current?.(
            `I have **${qs.length} question${qs.length === 1 ? '' : 's'}** about your project to ensure the documents are accurate and complete.\n\nLet's go through them — you can skip any optional ones.`
          )
          setTimeout(() => askQuestionFn(qs, 0), 400)
        }
      } catch (e: any) {
        setError(e.message)
      } finally {
        setLoading(false)
      }
    }
    fetchQuestions()
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [])

  useEffect(() => {
    bottomRef.current?.scrollIntoView({ behavior: 'smooth' })
  }, [messages])

  // ── Submit answer ──────────────────────────────────────────────────────────
  const handleSubmit = (skipCurrent = false) => {
    if (finished) return
    const currentQ = questionsRef.current[qIndex]
    if (!currentQ) return

    const answer = input.trim()

    if (!answer && !skipCurrent && !currentQ.optional) {
      setMessages(prev => [...prev, { role: 'bot', text: 'This field is required. Please provide an answer, or click Skip.' }])
      return
    }

    const displayAnswer = skipCurrent || !answer ? '*(skipped)*' : answer
    setMessages(prev => [...prev, { role: 'user', text: displayAnswer }])

    if (answer && !skipCurrent) {
      if (currentQ.store_as_context) {
        // Doc-specific field: append "[Label]: answer" to additional_context
        const newLine = `[${currentQ.label}]: ${answer}`
        const existing = additionalContextRef.current
        const updated = existing ? `${existing}\n${newLine}` : newLine
        additionalContextRef.current = updated
        setProjectInfo({ additional_context: updated })
        if (sessionId) {
          fetch(`/api/session/${sessionId}/set-project-info`, {
            method:  'POST',
            headers: { 'Content-Type': 'application/json' },
            body:    JSON.stringify({ additional_context: updated }),
          }).catch(() => {})
        }
      } else {
        // Shared field: store directly
        setProjectInfo({ [currentQ.field]: answer })
        if (sessionId) {
          fetch(`/api/session/${sessionId}/set-project-info`, {
            method:  'POST',
            headers: { 'Content-Type': 'application/json' },
            body:    JSON.stringify({ [currentQ.field]: answer }),
          }).catch(() => {})
        }
      }
    }

    setInput('')
    const nextIdx = qIndex + 1
    setQIndex(nextIdx)

    if (!skipCurrent && answer) {
      setTimeout(() => {
        setMessages(prev => [...prev, { role: 'bot', text: 'Got it ✓' }])
        setTimeout(() => askQuestionFn(questionsRef.current, nextIdx), 300)
      }, 150)
    } else {
      setTimeout(() => askQuestionFn(questionsRef.current, nextIdx), 300)
    }
  }

  const handleKeyDown = (e: React.KeyboardEvent) => {
    if (e.key === 'Enter' && !e.shiftKey) {
      e.preventDefault()
      handleSubmit()
    }
  }

  const progress = questions.length > 0
    ? Math.min(100, Math.round((qIndex / questions.length) * 100))
    : 100

  // ── Render message ─────────────────────────────────────────────────────────
  function renderMessage(msg: Message, i: number) {
    const isBot = msg.role === 'bot'
    return (
      <div key={i} className={`flex gap-3 ${isBot ? '' : 'flex-row-reverse'}`}>
        <div className={`w-7 h-7 rounded-full flex items-center justify-center flex-shrink-0 mt-0.5
          ${isBot ? 'bg-blue-900/50 border border-blue-700/50' : 'bg-navy-700/50 border border-navy-600/50'}`}>
          {isBot
            ? <Bot  size={14} className="text-blue-400" />
            : <User size={14} className="text-gray-400" />}
        </div>
        <div className={`max-w-[78%] px-4 py-2.5 rounded-2xl text-sm leading-relaxed
          ${isBot
            ? 'rounded-tl-sm bg-[#0f1e3a] border border-[#1a2f5a] text-gray-200'
            : 'rounded-tr-sm text-white'}`}
          style={!isBot ? { backgroundColor: `${accentColor}22`, borderColor: `${accentColor}44`, border: '1px solid' } : {}}>
          {msg.text.split('**').map((part, j) =>
            j % 2 === 1
              ? <strong key={j} style={{ color: accentColor }}>{part}</strong>
              : <span key={j}>{part}</span>
          )}
        </div>
      </div>
    )
  }

  return (
    <div className="w-full max-w-lg mx-auto flex flex-col gap-4">

      {/* Header */}
      <div>
        <div className="flex items-center gap-2 mb-1">
          <Bot size={16} style={{ color: accentColor }} />
          <span className="text-sm font-bold text-white">Project Information Assistant</span>
          {!finished && questions.length > 0 && (
            <span className="ml-auto text-xs text-gray-500 font-mono">
              {Math.min(qIndex + 1, questions.length)}/{questions.length}
            </span>
          )}
        </div>
        {questions.length > 0 && (
          <div className="h-1.5 rounded-full overflow-hidden" style={{ backgroundColor: '#1a2744' }}>
            <div
              className="h-full rounded-full transition-all duration-500"
              style={{ width: `${progress}%`, backgroundColor: accentColor }}
            />
          </div>
        )}
      </div>

      {loading && (
        <div className="flex items-center gap-2 text-gray-400 text-sm py-4">
          <Loader2 size={16} className="animate-spin" style={{ color: accentColor }} />
          Analysing selected documents…
        </div>
      )}

      {error && (
        <div className="flex items-center gap-2 text-red-400 text-xs px-3 py-2 rounded-xl bg-red-900/20 border border-red-700/30">
          <AlertCircle size={13} /> {error}
        </div>
      )}

      {!loading && (
        <div className="rounded-2xl border overflow-hidden flex flex-col"
          style={{ borderColor: '#1a2744', backgroundColor: '#080d1a', minHeight: 260, maxHeight: 400 }}>
          <div className="flex-1 overflow-y-auto p-4 space-y-3">
            {messages.map(renderMessage)}
            <div ref={bottomRef} />
          </div>
        </div>
      )}

      {!loading && !finished && (
        <div className="flex gap-2">
          <input
            ref={inputRef}
            value={input}
            onChange={e => setInput(e.target.value)}
            onKeyDown={handleKeyDown}
            placeholder="Type your answer…"
            className="flex-1 bg-[#0b1120] border rounded-xl px-4 py-2.5 text-sm text-white placeholder-gray-600 focus:outline-none transition-colors"
            style={{ borderColor: input ? `${accentColor}66` : '#1a2744' }}
          />
          <button
            onClick={() => handleSubmit(false)}
            className="w-10 h-10 rounded-xl flex items-center justify-center transition-all"
            style={{ backgroundColor: accentColor, boxShadow: `0 4px 16px ${accentColor}44` }}
          >
            <Send size={15} className="text-white" />
          </button>
          {questions[qIndex]?.optional && (
            <button
              onClick={() => handleSubmit(true)}
              className="w-10 h-10 rounded-xl flex items-center justify-center border transition-colors hover:border-gray-500"
              style={{ borderColor: '#1a2744', backgroundColor: '#0b1120' }}
              title="Skip this question"
            >
              <SkipForward size={14} className="text-gray-500" />
            </button>
          )}
        </div>
      )}

      {finished && !loading && (
        <button
          onClick={onDone}
          className="w-full flex items-center justify-center gap-2.5 py-3.5 rounded-2xl text-sm font-bold text-white transition-all duration-200 hover:scale-[1.02]"
          style={{
            backgroundColor: accentColor,
          }}
        >
          <CheckCircle2 size={16} />
          Continue to Review
        </button>
      )}
    </div>
  )
}
