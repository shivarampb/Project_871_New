export interface MissingInputQuestion {
  field: string
  label: string
  question: string
  hint: string
  required: boolean
  choices?: string[]
}

export interface SSEEvent {
  type:
    | 'doc_start' | 'chunk' | 'doc_done'
    | 'approval_required' | 'doc_approved' | 'doc_rejected'
    | 'doc_failed' | 'wave_start' | 'session_complete'
    | 'session_resumed' | 'doc_invalidated' | 'error'
    | 'missing_inputs'
    | 'clarification_needed'
  doc_id?: string
  text?: string
  wave?: number
  attempt?: number
  max_attempts?: number
  next_blocked?: string[]
  error?: string
  has_partial?: boolean
  docs?: string[]
  already_approved?: string[]
  version?: number
  reason?: string
  // missing_inputs / clarification_needed
  missing?: string[]
  questions?: MissingInputQuestion[]
  errors?: Record<string, string>
}
