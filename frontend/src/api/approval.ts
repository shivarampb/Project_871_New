import client from './client'

export const approveDoc = (sessionId: string, docId: string, content?: string) =>
  client.post(`/session/${sessionId}/approve/${docId}`, { content: content ?? null }).then(r => r.data)

export const rejectDoc = (sessionId: string, docId: string, feedback: string) =>
  client.post(`/session/${sessionId}/reject/${docId}`, { feedback }).then(r => r.data)

export const reopenDoc = (sessionId: string, docId: string) =>
  client.post(`/session/${sessionId}/reopen/${docId}`).then(r => r.data)

export const manualEntry = (sessionId: string, docId: string, content: string, forceAccept = false) =>
  client.post(`/session/${sessionId}/manual-entry/${docId}`, { content, force_accept: forceAccept }).then(r => r.data)

export const skipDoc = (sessionId: string, docId: string) =>
  client.post(`/session/${sessionId}/skip/${docId}`).then(r => r.data)
