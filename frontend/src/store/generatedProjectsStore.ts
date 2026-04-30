/**
 * generatedProjectsStore -- tracks projects created via the New Project wizard.
 */
import { create } from 'zustand'
import { ProjectInfo } from '../types/project'

export interface GeneratedProject {
  id: string
  name: string
  standard: string
  dal: string
  status: 'active' | 'generating' | 'complete'
  progress: number
  docs: string[]
  approvedDocs: string[]
  reviewedDocs: string[]
  aircraft: string
  org: string
  certAuthority: string
  createdAt: string
  lastUpdated: string
}

interface Store {
  projects: GeneratedProject[]
  currentProjectId: string | null
  addProject: (info: ProjectInfo, docIds: string[]) => string
  markDocApproved: (projectId: string, docId: string) => void
  markDocReviewed: (projectId: string, docId: string) => void
  syncLiveProgress: (projectId: string, docs: Record<string, { status: string }>) => void
  setCurrentProjectId: (id: string | null) => void
}

let counter = 100

export const useGeneratedProjectsStore = create<Store>((set, _get) => ({
  projects: [],
  currentProjectId: null,

  addProject: (info, docIds) => {
    const num = ++counter
    const id = 'P' + String(num).padStart(3, '0')
    const isHW = docIds.some(d => ['PHAC','HDP','HVVP','HCMP','HQAP','HRS','HDS','HArS','HAS','HECI','HCI'].includes(d))
    const proj: GeneratedProject = {
      id,
      name: info.project_name || ('New ' + (isHW ? 'DO-254' : 'DO-178C') + ' Project'),
      standard: isHW ? 'DO-254' : 'DO-178C',
      dal: 'DAL-' + (info.dal_level || 'A'),
      status: 'generating',
      progress: 0,
      docs: docIds,
      approvedDocs: [],
      reviewedDocs: [],
      aircraft: info.aircraft_type || 'Aircraft TBD',
      org: info.dev_org || 'Data Patterns (India) Limited',
      certAuthority: info.cert_authority || 'CEMILAC',
      createdAt: 'Just now',
      lastUpdated: 'Just now',
    }
    set(s => ({ projects: [proj, ...s.projects] }))
    return id
  },

  markDocApproved: (projectId, docId) => {
    set(s => ({
      projects: s.projects.map(p => {
        if (p.id !== projectId) return p
        const approved = Array.from(new Set([...p.approvedDocs, docId]))
        const progress = Math.round((approved.length / p.docs.length) * 100)
        return {
          ...p,
          approvedDocs: approved,
          progress,
          status: progress === 100 ? 'complete' : 'active',
          lastUpdated: 'Just now',
        }
      }),
    }))
  },

  markDocReviewed: (projectId, docId) => {
    set(s => ({
      projects: s.projects.map(p => {
        if (p.id !== projectId) return p
        const reviewed = Array.from(new Set([...(p.reviewedDocs ?? []), docId]))
        return { ...p, reviewedDocs: reviewed, lastUpdated: 'Just now' }
      }),
    }))
  },

  syncLiveProgress: (projectId, docs) => {
    set(s => ({
      projects: s.projects.map(p => {
        if (p.id !== projectId) return p
        const total = p.docs.length
        if (total === 0) return p
        let score = 0
        p.docs.forEach(dId => {
          const st = docs[dId] ? docs[dId].status : 'pending'
          if (st === 'approved' || st === 'skipped' || st === 'in_review') score += 1.0
          else if (st === 'awaiting_approval') score += 0.7
          else if (st === 'generating') score += 0.3
        })
        const liveProgress = Math.round((score / total) * 100)
        if (liveProgress <= p.progress && p.status !== 'generating') return p
        const isComplete = p.approvedDocs.length === total
        return {
          ...p,
          progress: liveProgress,
          status: isComplete ? 'complete' : 'generating',
          lastUpdated: 'Just now',
        }
      }),
    }))
  },

  setCurrentProjectId: (id) => set({ currentProjectId: id }),
}))
