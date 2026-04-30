import { Zap, Wifi, WifiOff } from 'lucide-react'
import { useEffect, useState } from 'react'
import { getStatus } from '../../api/settings'
import { useSessionStore } from '../../store/sessionStore'

interface Props {
  onOpenSettings: () => void
}

export function Topbar({ onOpenSettings }: Props) {
  const { sessionId } = useSessionStore()
  const [connected, setConnected] = useState<boolean | null>(null)
  const [provider, setProvider] = useState('')

  useEffect(() => {
    getStatus()
      .then(r => { setConnected(r.configured); setProvider(r.provider) })
      .catch(() => setConnected(false))
  }, [])

  return (
    <header className="h-12 bg-navy-800 border-b border-navy-700 flex items-center justify-between px-4 flex-shrink-0">
      <div className="flex items-center gap-3">
        <Zap size={16} className="text-accent" />
        <span className="text-sm font-semibold text-white">DO-178C / DO-254 Document Generator</span>
        {sessionId && (
          <span className="text-xs text-gray-500 font-mono">
            session: {sessionId.slice(0, 8)}…
          </span>
        )}
      </div>
      <div className="flex items-center gap-3">
        <div className={`flex items-center gap-1.5 px-2 py-1 rounded-full text-xs ${
          connected === true ? 'bg-green-900 text-green-300' :
          connected === false ? 'bg-red-900 text-red-300' :
          'bg-gray-700 text-gray-400'
        }`}>
          {connected ? <Wifi size={12} /> : <WifiOff size={12} />}
          {provider || 'not configured'}
        </div>
        <button
          onClick={onOpenSettings}
          className="text-xs text-gray-400 hover:text-white transition-colors"
        >
          Settings
        </button>
      </div>
    </header>
  )
}
