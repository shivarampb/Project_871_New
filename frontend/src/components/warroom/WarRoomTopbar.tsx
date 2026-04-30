/**
 * WarRoomTopbar — WAR ROOM command center header.
 * Live UTC clock, search (CTRL+K), system status, alerts, user avatar.
 */
import { Settings, Search } from 'lucide-react'
import { useEffect, useState, useCallback } from 'react'

interface Props {
  onOpenSettings: () => void
  onOpenSearch: () => void
}

export function WarRoomTopbar({ onOpenSettings, onOpenSearch }: Props) {
  const [time, setTime] = useState(() => new Date())
  const [runtimeSecs, setRuntimeSecs] = useState(0) // counts from 0 when app loads

  useEffect(() => {
    const interval = setInterval(() => {
      setTime(new Date())
      setRuntimeSecs(s => s + 1)
    }, 1000)
    return () => clearInterval(interval)
  }, [])

  const formatRuntime = (secs: number) => {
    const h = Math.floor(secs / 3600)
    const m = Math.floor((secs % 3600) / 60)
    const s = secs % 60
    return `${String(h).padStart(2, '0')}:${String(m).padStart(2, '0')}:${String(s).padStart(2, '0')}`
  }

  const handleKeyDown = useCallback((e: KeyboardEvent) => {
    if ((e.ctrlKey || e.metaKey) && e.key === 'k') {
      e.preventDefault()
      onOpenSearch()
    }
  }, [onOpenSearch])

  useEffect(() => {
    window.addEventListener('keydown', handleKeyDown)
    return () => window.removeEventListener('keydown', handleKeyDown)
  }, [handleKeyDown])

  return (
    <header
      className="flex-shrink-0 flex items-center justify-between px-4 border-b z-50"
      style={{ height: 52, backgroundColor: 'rgba(5,12,30,0.96)', borderColor: '#1a2744', backdropFilter: 'blur(12px)', WebkitBackdropFilter: 'blur(12px)' }}
    >
      {/* Left — Logo */}
      <div className="flex items-center gap-3 flex-shrink-0">
        <div
          className="w-9 h-9 rounded-xl flex items-center justify-center flex-shrink-0"
          style={{ background: 'linear-gradient(135deg,#1e3a8a,#6366f1)', border: '1px solid #4f46e5' }}
        >
          <svg width="18" height="18" viewBox="0 0 24 24" fill="none">
            <path d="M21 16v-2l-8-5V3.5c0-.83-.67-1.5-1.5-1.5S10 2.67 10 3.5V9l-8 5v2l8-2.5V19l-2 1.5V22l3.5-1 3.5 1v-1.5L13 19v-5.5l8 2.5z" fill="#a5b4fc"/>
          </svg>
        </div>
        <div className="leading-tight">
          <div className="text-xs font-black text-white tracking-widest uppercase" style={{ fontSize: 11 }}>DO-178C / DO-254</div>
          <div className="font-black tracking-widest uppercase" style={{ color: '#60a5fa', fontSize: 14, lineHeight: 1.1 }}>CERT HUB</div>
          <div className="text-gray-500 tracking-wide" style={{ fontSize: 9 }}>AI CERTIFICATION COMMAND CENTER</div>
        </div>
      </div>

      {/* Center — Search */}
      <div className="flex-1 max-w-xl mx-6">
        <button
          onClick={onOpenSearch}
          className="w-full flex items-center gap-3 px-4 rounded-xl border text-left transition-all"
          style={{ height: 36, backgroundColor: '#0d1424', borderColor: '#1a2744', color: '#64748b' }}
          onMouseEnter={e => { (e.currentTarget as HTMLElement).style.borderColor = '#2563eb'; (e.currentTarget as HTMLElement).style.backgroundColor = '#0f1830' }}
          onMouseLeave={e => { (e.currentTarget as HTMLElement).style.borderColor = '#1a2744'; (e.currentTarget as HTMLElement).style.backgroundColor = '#0d1424' }}
        >
          <Search size={13} />
          <span className="text-sm flex-1">Ask AI Certification Assistant...</span>
          <kbd className="text-xs px-1.5 py-0.5 rounded border" style={{ backgroundColor: '#1a2744', borderColor: '#2a3a5e', color: '#64748b', fontSize: 10 }}>CTRL + K</kbd>
        </button>
      </div>

      {/* Right — Status + Controls */}
      <div className="flex items-center gap-3 flex-shrink-0">
        {/* App Runtime */}
        <div className="flex items-center gap-2 px-3 py-1.5 rounded-lg border" style={{ borderColor: '#0d2a1a', backgroundColor: '#061510' }}>
          <div className="w-2 h-2 rounded-full bg-emerald-500 animate-pulse" />
          <div>
            <div className="text-xs text-gray-500 uppercase tracking-wider leading-none" style={{ fontSize: 9 }}>App Runtime</div>
            <div className="font-mono font-bold text-emerald-400 leading-tight" style={{ fontSize: 12 }}>{formatRuntime(runtimeSecs)}</div>
          </div>
        </div>

        {/* System Status */}
        <div className="flex items-center gap-2 px-3 py-1.5 rounded-lg border" style={{ borderColor: '#0d2a1a', backgroundColor: '#061510' }}>
          <svg width="16" height="10" viewBox="0 0 48 30">
            <polyline points="0,15 8,15 12,5 16,25 20,10 24,20 28,12 32,18 36,15 48,15" fill="none" stroke="#00d97e" strokeWidth="2.5" strokeLinejoin="round"/>
          </svg>
          <div>
            <div className="text-xs text-gray-500 uppercase tracking-wider leading-none" style={{ fontSize: 9 }}>System Status</div>
            <div className="font-bold text-emerald-400 leading-tight uppercase" style={{ fontSize: 12 }}>OPERATIONAL</div>
          </div>
        </div>

        {/* Settings */}
        <button
          onClick={onOpenSettings}
          className="w-9 h-9 rounded-xl flex items-center justify-center border transition-all"
          style={{ backgroundColor: '#0d1424', borderColor: '#1a2744', color: '#94a3b8' }}
          onMouseEnter={e => { (e.currentTarget as HTMLElement).style.backgroundColor = '#1a2744' }}
          onMouseLeave={e => { (e.currentTarget as HTMLElement).style.backgroundColor = '#0d1424' }}
          title="Settings"
        >
          <Settings size={14} />
        </button>

        {/* User Avatar */}
        <div
          className="w-9 h-9 rounded-xl flex items-center justify-center text-white text-xs font-black cursor-pointer"
          style={{ background: 'linear-gradient(135deg,#6366f1,#2563eb)' }}
          title="Vijay Shiva"
        >
          VS
        </div>
      </div>
    </header>
  )
}
