/**
 * AIChatPage — AI Certification Assistant powered by the real backend.
 * Streams responses from POST /api/ai-assistant/chat (SSE) with full
 * DO-178C / DO-254 knowledge.
 */
import { useState, useRef, useEffect, useCallback } from 'react'
import { Send, Bot, User, Zap, StopCircle, RefreshCw } from 'lucide-react'

interface Message {
  id: number
  role: 'user' | 'assistant'
  text: string
  time: string
  streaming?: boolean
}

interface ChatHistoryItem {
  role: 'user' | 'assistant'
  content: string
}

const INITIAL_MESSAGES: Message[] = [
  {
    id: 1,
    role: 'assistant',
    text: "Hello! I'm your DO-178C / DO-254 AI Certification Assistant — powered by a live LLM with deep avionics certification knowledge.\n\nI can help you with:\n• Interpreting DO-178C and DO-254 objectives and requirements\n• Explaining DAL levels (A–E) and their specific obligations\n• Traceability requirements and gap analysis\n• Document content guidance (PSAC, SVP, SDP, PHAC, HAS, etc.)\n• Structural coverage — MC/DC, decision, statement\n• FAA AC 20-115D / EASA AMC 20-115D compliance\n• CEMILAC / DGCA certification processes\n• Tool qualification (DO-330 TQL levels)\n• SOI audit preparation\n\nHow can I assist your certification program today?",
    time: '',
  },
]

const SUGGESTED = [
  'What are the DAL-A software planning objectives?',
  'Explain MC/DC structural coverage for DO-178C',
  'What documents are required for DO-254 hardware?',
  'How do I resolve a traceability gap in SVP?',
  'What is the difference between DAL-A and DAL-B?',
  'Explain Tool Qualification Levels (TQL) in DO-330',
]

const API_BASE = '/api'

function getTime() {
  const n = new Date()
  return `${String(n.getHours()).padStart(2,'0')}:${String(n.getMinutes()).padStart(2,'0')}`
}

let msgId = 10

export function AIChatPage() {
  const [messages,  setMessages]  = useState<Message[]>(INITIAL_MESSAGES)
  const [input,     setInput]     = useState('')
  const [streaming, setStreaming] = useState(false)
  const [error,     setError]     = useState<string | null>(null)
  const scrollRef   = useRef<HTMLDivElement>(null)
  const abortRef    = useRef<AbortController | null>(null)
  const textareaRef = useRef<HTMLTextAreaElement>(null)

  useEffect(() => {
    if (scrollRef.current) {
      scrollRef.current.scrollTop = scrollRef.current.scrollHeight
    }
  }, [messages])

  const buildHistory = useCallback((msgs: Message[]): ChatHistoryItem[] =>
    msgs
      .filter(m => m.id !== 1)
      .map(m => ({ role: m.role, content: m.text })),
  [])

  const startStream = useCallback(async (userText: string, history: ChatHistoryItem[], targetId: number) => {
    const ctrl = new AbortController()
    abortRef.current = ctrl
    setStreaming(true)
    try {
      const res = await fetch(`${API_BASE}/ai-assistant/chat`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ message: userText, chat_history: history }),
        signal: ctrl.signal,
      })
      if (!res.ok || !res.body) throw new Error(`Server error ${res.status}`)
      const reader  = res.body.getReader()
      const decoder = new TextDecoder()
      let   buffer  = ''
      while (true) {
        const { done, value } = await reader.read()
        if (done) break
        buffer += decoder.decode(value, { stream: true })
        const lines = buffer.split('\n')
        buffer = lines.pop() ?? ''
        for (const line of lines) {
          if (!line.startsWith('data: ')) continue
          try {
            const payload = JSON.parse(line.slice(6))
            if (payload.type === 'chunk' && payload.text) {
              setMessages(prev => prev.map(m =>
                m.id === targetId ? { ...m, text: m.text + payload.text } : m
              ))
            } else if (payload.type === 'done') {
              setMessages(prev => prev.map(m =>
                m.id === targetId ? { ...m, streaming: false } : m
              ))
            } else if (payload.type === 'error') {
              throw new Error(payload.error || 'Unknown error')
            }
          } catch { /* skip malformed lines */ }
        }
      }
    } catch (err: unknown) {
      const e = err as { name?: string; message?: string }
      if (e?.name === 'AbortError') {
        setMessages(prev => prev.map(m =>
          m.id === targetId ? { ...m, streaming: false, text: m.text || '_(stopped)_' } : m
        ))
      } else {
        setError(e?.message || 'Connection error')
        setMessages(prev => prev.map(m =>
          m.id === targetId ? { ...m, streaming: false, text: m.text || 'Failed to get response. Check the backend connection.' } : m
        ))
      }
    } finally {
      setStreaming(false)
      abortRef.current = null
    }
  }, [])

  const send = useCallback((text: string) => {
    if (!text.trim() || streaming) return
    setError(null)
    const userMsg: Message = { id: ++msgId, role: 'user',      text: text.trim(), time: getTime() }
    const aiId             = ++msgId
    const aiMsg:   Message = { id: aiId,   role: 'assistant',  text: '',          time: getTime(), streaming: true }
    setMessages(prev => {
      const next = [...prev, userMsg, aiMsg]
      startStream(text.trim(), buildHistory(next.slice(0, -1)), aiId)
      return next
    })
    setInput('')
    if (textareaRef.current) textareaRef.current.style.height = 'auto'
  }, [streaming, startStream, buildHistory])

  const stop  = () => { abortRef.current?.abort() }
  const clear = () => { stop(); setMessages(INITIAL_MESSAGES); setError(null) }

  const handleInputChange = (e: React.ChangeEvent<HTMLTextAreaElement>) => {
    setInput(e.target.value)
    e.target.style.height = 'auto'
    e.target.style.height = Math.min(e.target.scrollHeight, 120) + 'px'
  }

  return (
    <div className="flex flex-col h-full overflow-hidden" style={{ backgroundColor: 'transparent' }}>

      {/* Header */}
      <div className="flex items-center justify-between px-6 py-4 border-b flex-shrink-0"
        style={{ borderColor: '#1a2744', backgroundColor: 'rgba(5,15,40,0.6)' }}>
        <div className="flex items-center gap-3">
          <div className="w-9 h-9 rounded-xl flex items-center justify-center"
            style={{ background: 'linear-gradient(135deg,#1e3a8a,#6366f1)' }}>
            <Bot size={16} className="text-blue-300"/>
          </div>
          <div>
            <h1 className="text-base font-black text-white">AI Certification Assistant</h1>
            <div className="flex items-center gap-1.5">
              <div className={`w-1.5 h-1.5 rounded-full ${streaming ? 'bg-yellow-400 animate-pulse' : 'bg-emerald-400'}`}/>
              <span className="text-xs text-gray-500">
                {streaming ? 'Generating response...' : 'DO-178C / DO-254 expert - online'}
              </span>
            </div>
          </div>
        </div>
        <button onClick={clear} title="Clear conversation"
          className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs transition-all"
          style={{ color: '#475569', backgroundColor: '#0d1424', border: '1px solid #1a2744' }}
          onMouseEnter={e => { (e.currentTarget as HTMLElement).style.color = '#94a3b8'; (e.currentTarget as HTMLElement).style.borderColor = '#2563eb' }}
          onMouseLeave={e => { (e.currentTarget as HTMLElement).style.color = '#475569'; (e.currentTarget as HTMLElement).style.borderColor = '#1a2744' }}>
          <RefreshCw size={11}/> Clear
        </button>
      </div>

      {/* Messages */}
      <div ref={scrollRef} className="flex-1 overflow-y-auto px-6 py-4 space-y-4">
        {messages.map(msg => (
          <div key={msg.id} className={`flex items-start gap-3 ${msg.role === 'user' ? 'flex-row-reverse' : ''}`}>
            <div className="w-8 h-8 rounded-xl flex items-center justify-center flex-shrink-0"
              style={{ background: msg.role === 'assistant' ? 'linear-gradient(135deg,#1e3a8a,#6366f1)' : 'linear-gradient(135deg,#374151,#1f2937)' }}>
              {msg.role === 'assistant' ? <Bot size={14} className="text-blue-300"/> : <User size={14} className="text-gray-300"/>}
            </div>
            <div className={`max-w-2xl ${msg.role === 'user' ? 'items-end' : 'items-start'} flex flex-col`}>
              <div className="rounded-2xl px-4 py-3 text-xs leading-relaxed"
                style={{
                  backgroundColor: msg.role === 'assistant' ? 'rgba(13,20,36,0.85)' : '#1e3a8a',
                  color: msg.role === 'assistant' ? '#d1d5db' : '#fff',
                  border: '1px solid ' + (msg.role === 'assistant' ? '#1a2744' : '#2563eb'),
                  backdropFilter: 'blur(4px)',
                }}>
                <pre className="whitespace-pre-wrap font-sans">
                  {msg.text}
                  {msg.streaming && (
                    <span className="inline-block w-1.5 h-3.5 ml-0.5 rounded-sm align-middle animate-pulse"
                      style={{ backgroundColor: '#6366f1' }}/>
                  )}
                </pre>
              </div>
              {msg.time && <span className="text-xs text-gray-600 mt-1 px-1">{msg.time}</span>}
            </div>
          </div>
        ))}

        {error && (
          <div className="flex items-center gap-2 px-4 py-2.5 rounded-xl text-xs"
            style={{ backgroundColor: '#2d1010', border: '1px solid #ef444433', color: '#ef4444' }}>
            {error}
          </div>
        )}
      </div>

      {/* Suggested prompts */}
      {messages.length < 3 && (
        <div className="px-6 py-2 flex gap-2 flex-wrap flex-shrink-0">
          {SUGGESTED.map(s => (
            <button key={s} onClick={() => send(s)} disabled={streaming}
              className="flex items-center gap-1.5 px-3 py-1.5 rounded-xl text-xs transition-all disabled:opacity-50"
              style={{ backgroundColor: '#0d1424', border: '1px solid #1a2744', color: '#60a5fa' }}
              onMouseEnter={e => { (e.currentTarget as HTMLElement).style.borderColor = '#2563eb'; (e.currentTarget as HTMLElement).style.backgroundColor = '#0f1830' }}
              onMouseLeave={e => { (e.currentTarget as HTMLElement).style.borderColor = '#1a2744'; (e.currentTarget as HTMLElement).style.backgroundColor = '#0d1424' }}>
              <Zap size={10}/>{s}
            </button>
          ))}
        </div>
      )}

      {/* Input */}
      <div className="px-6 py-4 border-t flex-shrink-0"
        style={{ borderColor: '#1a2744', backgroundColor: 'rgba(5,15,40,0.4)' }}>
        <div className="flex items-end gap-3 px-4 py-2.5 rounded-2xl border"
          style={{ backgroundColor: '#0d1424', borderColor: streaming ? '#2563eb55' : '#1a2744' }}>
          <textarea
            ref={textareaRef}
            rows={1}
            value={input}
            onChange={handleInputChange}
            onKeyDown={e => { if (e.key === 'Enter' && !e.shiftKey) { e.preventDefault(); send(input) } }}
            placeholder="Ask about DO-178C objectives, DO-254 hardware assurance, DAL requirements, traceability..."
            className="flex-1 bg-transparent text-sm text-white placeholder-gray-600 outline-none resize-none"
            style={{ lineHeight: '1.5', minHeight: 22, maxHeight: 120 }}
          />
          {streaming ? (
            <button onClick={stop} title="Stop generation"
              className="w-8 h-8 rounded-xl flex items-center justify-center transition-all flex-shrink-0"
              style={{ background: 'linear-gradient(135deg,#7c3aed,#4f46e5)', color: '#fff' }}>
              <StopCircle size={13}/>
            </button>
          ) : (
            <button onClick={() => send(input)} disabled={!input.trim()}
              className="w-8 h-8 rounded-xl flex items-center justify-center transition-all flex-shrink-0"
              style={{ background: input.trim() ? 'linear-gradient(135deg,#1e3a8a,#4f46e5)' : '#1a2744', color: '#fff', opacity: !input.trim() ? 0.5 : 1 }}>
              <Send size={13}/>
            </button>
          )}
        </div>
        <div className="text-xs text-gray-600 text-center mt-2">
          AI responses are for guidance only. Always verify against official DO-178C / DO-254 standards and consult your DER.
        </div>
      </div>

    </div>
  )
}
