import { create } from 'zustand'
import { ProjectInfo, defaultProjectInfo } from '../types/project'

interface ProjectStore {
  projectInfo: ProjectInfo
  inputFiles: Record<string, File>
  uploadedDocs: string[]
  setProjectInfo: (info: Partial<ProjectInfo>) => void
  setInputFiles: (files: Record<string, File>) => void
  setUploadedDocs: (docs: string[]) => void
  reset: () => void
}

export const useProjectStore = create<ProjectStore>(set => ({
  projectInfo: defaultProjectInfo(),
  inputFiles: {},
  uploadedDocs: [],
  setProjectInfo: (info) => set(s => ({ projectInfo: { ...s.projectInfo, ...info } })),
  setInputFiles: (files) => set({ inputFiles: files }),
  setUploadedDocs: (docs) => set({ uploadedDocs: docs }),
  reset: () => set({ projectInfo: defaultProjectInfo(), inputFiles: {}, uploadedDocs: [] }),
}))
