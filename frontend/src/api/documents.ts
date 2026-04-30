import client from './client'
import { saveAs } from 'file-saver'

export const createSession = () =>
  client.post('/session/create').then(r => r.data as { session_id: string })

export const getSessionStatus = (sessionId: string) =>
  client.get(`/session/${sessionId}/status`).then(r => r.data)

export const uploadDocs = (sessionId: string, files: Record<string, File>) => {
  const fd = new FormData()
  fd.append('session_id', sessionId)
  if (files.SyRS) fd.append('syrs', files.SyRS)
  if (files.SRD)  fd.append('srd',  files.SRD)
  if (files.SDD)  fd.append('sdd',  files.SDD)
  if (files.SSA)  fd.append('ssa',  files.SSA)
  return client.post('/upload-docs', fd).then(r => r.data)
}

export const setProjectInfo = (sessionId: string, info: object) =>
  client.post(`/session/${sessionId}/set-project-info`, info).then(r => r.data)

export const getGenerationPlan = (docs: string[], dal: string) =>
  client.get('/generation-plan', { params: { docs: docs.join(','), dal } }).then(r => r.data)

export const exportDocx = async (sessionId: string, docId: string, projectName: string) => {
  const resp = await client.post(
    `/session/${sessionId}/export/${docId}/docx-pandoc`,
    {},
    { responseType: 'blob', timeout: 60000 }
  )
  saveAs(resp.data, docId + '_' + projectName.replace(/\s+/g, '_') + '.docx')
}

export const exportPdf = async (sessionId: string, docId: string, projectName: string) => {
  const resp = await client.post(
    `/session/${sessionId}/export/${docId}/pdf`,
    {},
    { responseType: 'blob', timeout: 90000 }
  )
  saveAs(resp.data, docId + '_' + projectName.replace(/\s+/g, '_') + '.pdf')
}

export const exportAll = async (sessionId: string, projectName: string) => {
  const resp = await client.post(
    `/session/${sessionId}/export-all`,
    {},
    { responseType: 'blob' }
  )
  saveAs(resp.data, `${projectName}_DO178C_docs.zip`)
}

export const checkPandoc = () =>
  client.get('/export/pandoc-available').then(r => r.data as { available: boolean })

export const getDocVersions = (sessionId: string, docId: string) =>
  client.get(`/session/${sessionId}/doc/${docId}/versions`).then(r => r.data)

export const getBufferedContent = (sessionId: string, docId: string) =>
  client.get(`/session/${sessionId}/doc/${docId}/buffered`).then(r => r.data)

export const getDocInfo = () =>
  client.get('/doc-info').then(r => r.data)

export const preflightCheck = async (
  sessionId: string,
  selectedDocs: string[],
  projectInfo: object,
) => {
  const resp = await client.post(
    '/session/' + sessionId + '/preflight',
    { selected_docs: selectedDocs, project_info: projectInfo },
  )
  return resp.data as {
    ok: boolean
    missing: string[]
    questions: import('../types/streaming').MissingInputQuestion[]
    errors: Record<string, string>
  }
}

export const submitInputs = async (
  sessionId: string,
  answers: Record<string, string>,
  selectedDocs?: string[],
) => {
  const resp = await client.post(
    '/session/' + sessionId + '/submit-inputs',
    { answers, selected_docs: selectedDocs ?? [] },
  )
  return resp.data as {
    ok: boolean
    project_info: Record<string, string>
    remaining_missing: string[]
    errors?: Record<string, string>
  }
}

export const validateInputs = async (
  sessionId: string,
  projectInfo: Record<string, string>,
) => {
  const resp = await client.post(
    '/session/' + sessionId + '/validate-inputs',
    { project_info: projectInfo },
  )
  return resp.data as { valid: boolean; errors: Record<string, string> }
}

export const provideClarification = async (
  sessionId: string,
  docId: string,
  answers: Record<string, string>,
) => {
  const resp = await client.post(
    `/session/${sessionId}/provide-clarification`,
    { doc_id: docId, answers },
  )
  return resp.data as { ok: boolean; project_info: Record<string, string> }
}
