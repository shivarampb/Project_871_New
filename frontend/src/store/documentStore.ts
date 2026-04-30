import { create } from 'zustand'
import { DocId, DocStatus, DocumentVersion } from '../types/document'

interface DocEntry {
  status: DocStatus
  streamBuffer: string        // accumulated SSE chunks (not yet approved)
  versions: DocumentVersion[] // all approved versions
  attempt: number
  error?: string
}

interface DocumentStore {
  docs: Record<string, DocEntry>
  approvalQueue: string[]     // FIFO queue of doc_ids awaiting user approval
  selectedDocs: DocId[]

  setStatus: (docId: string, status: DocStatus) => void
  appendChunk: (docId: string, chunk: string) => void
  clearBuffer: (docId: string) => void
  addVersion: (docId: string, version: DocumentVersion) => void
  enqueueApproval: (docId: string) => void   // add to back of queue
  dequeueApproval: () => void                // pop from front after user acts
  setAwaitingApproval: (docId: string | null) => void  // compat: null=dequeue, str=enqueue
  setSelectedDocs: (docs: DocId[]) => void
  setAttempt: (docId: string, attempt: number) => void
  setError: (docId: string, error: string) => void
  getLatestContent: (docId: string) => string
  reset: () => void
}

const emptyEntry = (): DocEntry => ({
  status: 'pending',
  streamBuffer: '',
  versions: [],
  attempt: 1,
})

export const useDocumentStore = create<DocumentStore>((set, get) => ({
  docs: {},
  approvalQueue: [],
  selectedDocs: [],

  setStatus: (docId, status) =>
    set(s => ({
      docs: { ...s.docs, [docId]: { ...(s.docs[docId] ?? emptyEntry()), status } }
    })),

  appendChunk: (docId, chunk) =>
    set(s => {
      const entry = s.docs[docId] ?? emptyEntry()
      return {
        docs: { ...s.docs, [docId]: { ...entry, streamBuffer: entry.streamBuffer + chunk } }
      }
    }),

  clearBuffer: (docId) =>
    set(s => ({
      docs: { ...s.docs, [docId]: { ...(s.docs[docId] ?? emptyEntry()), streamBuffer: '' } }
    })),

  addVersion: (docId, version) =>
    set(s => {
      const entry = s.docs[docId] ?? emptyEntry()
      return {
        docs: { ...s.docs, [docId]: { ...entry, versions: [...entry.versions, version] } }
      }
    }),

  enqueueApproval: (docId) =>
    set(s => {
      // Don't enqueue duplicates
      if (s.approvalQueue.includes(docId)) return s
      return { approvalQueue: [...s.approvalQueue, docId] }
    }),

  dequeueApproval: () =>
    set(s => ({ approvalQueue: s.approvalQueue.slice(1) })),

  // Backwards-compat shim used by useApproval and useSSEStream
  setAwaitingApproval: (docId) => {
    if (docId === null) {
      get().dequeueApproval()
    } else {
      get().enqueueApproval(docId)
    }
  },

  setSelectedDocs: (docs) => set({ selectedDocs: docs }),

  setAttempt: (docId, attempt) =>
    set(s => ({
      docs: { ...s.docs, [docId]: { ...(s.docs[docId] ?? emptyEntry()), attempt } }
    })),

  setError: (docId, error) =>
    set(s => ({
      docs: { ...s.docs, [docId]: { ...(s.docs[docId] ?? emptyEntry()), error, status: 'failed' } }
    })),

  getLatestContent: (docId) => {
    const entry = get().docs[docId]
    if (!entry) return ''
    // Prefer the stream buffer (awaiting approval) over approved versions
    if (entry.streamBuffer) return entry.streamBuffer
    if (entry.versions.length > 0) {
      return entry.versions[entry.versions.length - 1].content
    }
    return ''
  },

  reset: () => set({ docs: {}, approvalQueue: [], selectedDocs: [] }),
}))
