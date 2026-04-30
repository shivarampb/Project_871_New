import { create } from 'zustand'

interface SessionStore {
  sessionId: string | null
  currentWave: number
  setSessionId: (id: string) => void
  setCurrentWave: (w: number) => void
  reset: () => void
}

export const useSessionStore = create<SessionStore>(set => ({
  sessionId: null,
  currentWave: 0,
  setSessionId: (id) => set({ sessionId: id }),
  setCurrentWave: (w) => set({ currentWave: w }),
  reset: () => set({ sessionId: null, currentWave: 0 }),
}))
