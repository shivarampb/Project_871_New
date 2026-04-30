/**
 * PlaceholderFillerModal — Conversational step-by-step UI that asks the user
 * to fill in each placeholder one at a time, showing the surrounding section
 * as context for each question.
 *
 * Detected patterns: [Project Specific - To Be Completed], [REQUIREMENTS],
 * [TBD], [TO BE COMPLETED], [INSERT...], [FILL...], [SPECIFY...], [Enter...], etc.
 */
import { useState, useEffect, useRef } from 'react'
import { Send, Bot, User, CheckCircle, SkipForward } from 'lucide-react'

// All placeholder patterns the bot collects from the user
const PLACEHOLDER_PATTERNS: RegExp[] = [
  /\[Project Specific\s*[–\-]\s*To Be Completed\]/gi,
  /\[REQUIREMENTS?\]/gi,
  /\[TO BE COMPLETED\]/gi,
  /\[TBD\]/gi,
  /\[INSERT[^\]]*\]/gi,
  /\[FILL[^\]]*\]/gi,
  /\[SPECIFY[^\]]*\]/gi,
  /\[YOUR[^\]]{1,40}\]/gi,
  /\[Project Specific[^\]]*\]/gi,
  /\[Enter[^\]]{1,60}\]/gi,
]

function buildMatcher(): RegExp {
  const src = PLACEHOLDER_PATTERNS.map(r => r.source).join('|')
  return new RegExp(src, 'gi')
}

interface PlaceholderEntry {
  index: number
  original: string
  sectionContext: string
}

function extractPlaceholders(content: string): PlaceholderEntry[] {
  const matcher = buildMatcher()
  const results: PlaceholderEntry[] = []
  let m: RegExpExecArray | null
  while ((m = matcher.exec(content)) !== null) {
    const pos = m.index
    const original = m[0]
    const lookback = content.slice(Math.max(0, pos - 250), pos)
    const headingMatch = lookback.match(/#{1,4}\s+(.+)$|^\*\*(.+?)\*\*/m)
    const lastLine = lookback.split('\n').filter(l => l.trim()).pop() ?? ''
    const sectionContext = (headingMatch?.[1] ?? headingMatch?.[2] ?? lastLine).trim()
    results.push({ index: pos, original, sectionContext })
  }
  return results
}

function applyFills(content: string, placeholders: PlaceholderEntry[], values: string[]): string {
  const sorted = placeholders
    .map((p, i) => ({ ...p, value: values[i] ?? p.original }))
    .sort((a, b) => b.index - a.index)
  let result = content
  for (const { index, original, value } of sorted) {
    result = result.slice(0, index) + value + result.slice(index + original.length)
  }
  return result
}

interface Message {
  role: 'bot' | 'user'
  text: string
}

interface Props {
  content: string
  onFilled: (updatedContent: string) => void
  onSkip: () => void
}

export function PlaceholderFillerModal({ content, onFilled, onSkip }: Props) {
  const placeholders = extractPlaceholders(content)
  const total = placeholders.length

  const [step,     setStep]     = useState(0)
  const [values,   setValues]   = useState<string[]>(Array(total).fill(''))
  const [input,    setInput]    = useState('')
  const [messages, setMessages] = useState<Message[]>([])
  const [done,     setDone]     = useState(false)
  const inputRef  = useRef<HTMLInputElement>(null)
  const bottomRef = useRef<HTMLDivElement>(null)

  useEffect(() => {
    if (total === 0) { onSkip(); return }
    setMessages([
      {
        role: 'bot',
        text: `This document has ${total} project-specific placeholder${total > 1 ? 's' : ''} that need your input. I'll ask you about each one. Let's start.`,
      },
      botQuestion(0),
    ])
    setTimeout(() => inputRef.current?.focus(), 100)
  }, []) // eslint-disable-line react-hooks/exhaustive-deps

  function botQuestion(idx: number): Message {
    const ph = placeholders[idx]
    const ctx = ph.sectionContext
      ? `In the section "${ph.sectionContext}", there is a placeholder that needs to be filled.`
      : `Placeholder ${idx + 1} of ${total} needs to be filled.`
    return {
      role: 'bot',
      text: `${ctx}\n\nWhat should replace "${ph.original}" here? (${idx + 1}/${total})`,
    }
  }

  const scrollToBottom = () => {
    setTimeout(() => bottomRef.current?.scrollIntoView({ behavior: 'smooth' }), 50)
  }

  const handleSend = () => {
    const val = input.trim()
    if (!val) return

    const newValues = [...values]
    newValues[step] = val
    setValues(newValues)

    const newMessages: Message[] = [
      ...messages,
      { role: 'user', text: val },
    ]

    const nextStep = step + 1
    if (nextStep >= total) {
      newMessages.push({
        role: 'bot',
        text: `All ${total} placeholder${total > 1 ? 's' : ''} filled in. Applying changes to the document...`,
      })
      setMessages(newMessages)
      setDone(true)
      setInput('')
      scrollToBottom()
      setTimeout(() => {
        const updated = applyFills(content, placeholders, newValues)
        onFilled(updated)
      }, 800)
    } else {
      newMessages.push(botQuestion(nextStep))
      setStep(nextStep)
      setMessages(newMessages)
      setInput('')
      scrollToBottom()
      setTimeout(() => inputRef.current?.focus(), 80)
    }
  }

  if (total === 0) return null

  return (
    <div
      className="fixed inset-0 z-[60] flex items-center justify-center p-4"
      style={{ backgroundColor: 'rgba(0,0,0,0.82)' }}
    >
      <div
        className="w-full max-w-xl flex flex-col rounded-2xl border shadow-2xl"
        style={{ backgroundColor: '#0b1120', borderColor: '#1e3a6e', height: '520px' }}
      >
        {/* Header */}
        <div
          className="flex items-center gap-3 px-5 py-3.5 border-b flex-shrink-0"
          style={{ borderColor: '#1a2744' }}
        >
          <div
            className="w-8 h-8 rounded-xl flex items-center justify-center flex-shrink-0"
            style={{ background: 'linear-gradient(135deg,#1e3a6e,#2563eb)' }}
          >
            <Bot size={15} className="text-white" />
          </div>
          <div className="flex-1">
            <div className="text-sm font-bold text-white">Project Detail Assistant</div>
            <div className="text-xs text-gray-500">
              {'Filling '}
              {total}
              {' placeholder'}
              {total > 1 ? 's' : ''}
              {' — step '}
              {Math.min(step + 1, total)}
              {' of '}
              {total}
            </div>
          </div>
          {/* Progress dots */}
          <div className="flex gap-1">
            {Array.from({ length: Math.min(total, 20) }).map((_, i) => (
              <div
                key={i}
                className="w-1.5 h-1.5 rounded-full transition-colors duration-300"
                style={{
                  backgroundColor: i < step ? '#22c55e' : i === step ? '#2563eb' : '#1a2744',
                }}
              />
            ))}
          </div>
        </div>

        {/* Chat messages */}
        <div className="flex-1 overflow-y-auto px-4 py-4 space-y-3 min-h-0">
          {messages.map((msg, i) => (
            <div
              key={i}
              className={`flex gap-2.5 ${msg.role === 'user' ? 'flex-row-reverse' : ''}`}
            >
              <div
                className="w-6 h-6 rounded-full flex items-center justify-center flex-shrink-0 mt-0.5"
                style={{ backgroundColor: msg.role === 'bot' ? '#1e3a6e' : '#14532d' }}
              >
                {msg.role === 'bot'
                  ? <Bot size={11} className="text-blue-300" />
                  : <User size={11} className="text-green-300" />}
              </div>
              <div
                className="max-w-[80%] px-3 py-2 text-xs leading-relaxed whitespace-pre-wrap"
                style={{
                  backgroundColor: msg.role === 'bot' ? '#0f1e3a' : '#0d2218',
                  color: msg.role === 'bot' ? '#cbd5e1' : '#86efac',
                  borderRadius: msg.role === 'bot' ? '4px 14px 14px 14px' : '14px 4px 14px 14px',
                  border: msg.role === 'bot' ? '1px solid #1a2744' : '1px solid #14532d',
                }}
              >
                {msg.text}
              </div>
            </div>
          ))}
          <div ref={bottomRef} />
        </div>

        {/* Input row */}
        <div className="px-4 py-3 border-t flex-shrink-0" style={{ borderColor: '#1a2744' }}>
          {done ? (
            <div className="flex items-center gap-2 text-green-400 text-sm">
              <CheckCircle size={14} /> Applying changes...
            </div>
          ) : (
            <div className="flex gap-2">
              <input
                ref={inputRef}
                type="text"
                value={input}
                onChange={e => setInput(e.target.value)}
                onKeyDown={e => e.key === 'Enter' && handleSend()}
                placeholder="Type your answer and press Enter..."
                className="flex-1 text-sm text-white rounded-lg px-3 py-2 border focus:outline-none transition-colors"
                style={{ backgroundColor: '#060c18', borderColor: '#1a2744' }}
                onFocus={e => (e.currentTarget.style.borderColor = '#2563eb')}
                onBlur={e => (e.currentTarget.style.borderColor = '#1a2744')}
              />
              <button
                onClick={handleSend}
                disabled={!input.trim()}
                className="px-3 py-2 rounded-lg text-white transition-colors disabled:opacity-40"
                style={{ background: 'linear-gradient(135deg,#1d4ed8,#2563eb)' }}
              >
                <Send size={14} />
              </button>
              <button
                onClick={onSkip}
                className="px-3 py-2 rounded-lg text-gray-500 hover:text-gray-300 transition-colors text-xs"
                title="Skip placeholder filling -- approve as-is"
              >
                <SkipForward size={14} />
              </button>
            </div>
          )}
        </div>
      </div>
    </div>
  )
}
