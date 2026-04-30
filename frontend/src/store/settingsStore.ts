import { create } from 'zustand'

interface SettingsStore {
  provider: string
  fallbackChain: string[]
  isOpen: boolean
  setProvider: (p: string) => void
  setFallbackChain: (chain: string[]) => void
  setOpen: (open: boolean) => void
}

export const useSettingsStore = create<SettingsStore>(set => ({
  provider: 'glm',
  fallbackChain: ['anthropic', 'openai', 'gemini', 'glm', 'ollama'],
  isOpen: false,
  setProvider: (p) => set({ provider: p }),
  setFallbackChain: (chain) => set({ fallbackChain: chain }),
  setOpen: (open) => set({ isOpen: open }),
}))
