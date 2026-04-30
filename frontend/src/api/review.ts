import client from './client'

export interface AIFinding {
  severity: 'critical' | 'major' | 'minor' | 'info'
  section: string
  issue: string
  suggestion: string
}

export interface AIReviewResult {
  doc_id: string
  standard: string
  findings: AIFinding[]
  summary: { critical: number; major: number; minor: number; info: number }
}

export interface ReviewSummary {
  session_id: string
  project_name: string
  generated_at: string
  stats: { total: number; approved: number; rejected: number; pending: number }
  documents: Array<{
    doc_id: string
    doc_title: string
    standard: string
    final_status: string
    generated_at: string | null
    approved_at: string | null
    approved_version: number | null
    ai_findings: { critical: number; major: number; minor: number; total: number }
    user_edits: number
    rejections: number
    events: Array<{ timestamp: string; action: string; reviewer: string; comment: string; version: number }>
  }>
}

/** Trigger AI pre-review for a document awaiting approval */
export const runAIReview = (
  sessionId: string,
  docId: string,
  content?: string,
): Promise<AIReviewResult> =>
  client
    .post(`/session/${sessionId}/doc/${docId}/ai-review`, { content: content ?? null })
    .then(r => r.data)

/** Log a review event (e.g. user edited content) */
export const logReviewEvent = (
  sessionId: string,
  payload: {
    doc_id: string
    action: string
    reviewer?: string
    comment?: string
    version?: number
    doc_title?: string
    standard?: string
  },
): Promise<{ ok: boolean }> =>
  client.post(`/session/${sessionId}/review-event`, payload).then(r => r.data)

/** Fetch the live review report summary as JSON */
export const getReviewReport = (sessionId: string): Promise<ReviewSummary> =>
  client.get(`/session/${sessionId}/review-report`).then(r => r.data)

/** Download the review report as an Excel file */
export const downloadReviewReport = async (sessionId: string, projectName?: string): Promise<void> => {
  const resp = await client.get(`/session/${sessionId}/review-report/download`, {
    responseType: 'blob',
  })
  const blob = new Blob([resp.data], {
    type: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
  })
  const url  = URL.createObjectURL(blob)
  const a    = document.createElement('a')
  a.href     = url
  a.download = `Review_Report_${projectName || 'project'}_${sessionId.slice(0, 8)}.xlsx`
  a.click()
  URL.revokeObjectURL(url)
}
