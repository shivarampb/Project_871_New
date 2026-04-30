/**
 * WarRoomSidebar — Command Navigation sidebar for the WAR ROOM.
 */
import type { LucideIcon } from 'lucide-react'
import {
  LayoutDashboard, FolderOpen, BookOpen, FileStack,
  GitBranch, Settings2,
  MessageSquare, ChevronRight, Bot,
} from 'lucide-react'

export type PageId =
  | 'dashboard'
  | 'projects'
  | 'document-library'
  | 'templates'
  | 'traceability-map'
  | 'config-mgmt'
  | 'ai-assistant'
  | 'new-project'

interface Props {
  activePage: PageId
  onNavigate: (page: PageId) => void
}

const NAV_SECTIONS = [
  {
    title: 'NAVIGATION',
    items: [
      { id: 'projects' as PageId,          icon: FolderOpen, label: 'Projects' },
      { id: 'document-library' as PageId,  icon: BookOpen,   label: 'Document Library' },
      { id: 'templates' as PageId,         icon: FileStack,  label: 'Templates' },
      { id: 'traceability-map' as PageId,  icon: GitBranch,  label: 'Traceability Map' },
      { id: 'config-mgmt' as PageId,       icon: Settings2,  label: 'Configuration Mgmt' },
    ],
  },
]

function NavItem({
  item,
  isActive,
  onClick,
}: {
  item: { id: PageId; icon: LucideIcon; label: string; badge?: string }
  isActive: boolean
  onClick: () => void
}) {
  const Icon = item.icon
  return (
    <button
      onClick={onClick}
      className="w-full flex items-center gap-2.5 px-3 py-2 rounded-xl text-left transition-all duration-150"
      style={{
        backgroundColor: isActive ? '#1e3a8a22' : 'transparent',
        borderLeft: isActive ? '2px solid #2563eb' : '2px solid transparent',
        color: isActive ? '#93c5fd' : '#64748b',
      }}
      onMouseEnter={e => {
        if (!isActive) {
          (e.currentTarget as HTMLElement).style.backgroundColor = '#0f1830'
          ;(e.currentTarget as HTMLElement).style.color = '#94a3b8'
        }
      }}
      onMouseLeave={e => {
        if (!isActive) {
          (e.currentTarget as HTMLElement).style.backgroundColor = 'transparent'
          ;(e.currentTarget as HTMLElement).style.color = '#64748b'
        }
      }}
    >
      <Icon size={13} />
      <span className="text-xs flex-1 truncate">{item.label}</span>
      {item.badge && (
        <span
          className="text-xs font-bold px-1.5 py-0.5 rounded-md"
          style={{ backgroundColor: '#1e3a8a', color: '#60a5fa', fontSize: 9 }}
        >{item.badge}</span>
      )}
      {isActive && <ChevronRight size={10} style={{ color: '#2563eb' }} />}
    </button>
  )
}

export function WarRoomSidebar({ activePage, onNavigate }: Props) {
  return (
    <aside
      className="flex-shrink-0 flex flex-col border-r h-full overflow-hidden"
      style={{ width: 200, backgroundColor: 'rgba(5,12,30,0.96)', backdropFilter: 'blur(12px)', WebkitBackdropFilter: 'blur(12px)', borderColor: '#1a2744' }}
    >
      {/* Command Navigation Header */}
      <div className="px-4 py-3 border-b flex-shrink-0" style={{ borderColor: '#1a2744' }}>
        <div className="text-xs font-bold tracking-widest uppercase" style={{ color: '#60a5fa', fontSize: 10 }}>
          Cert Hub Navigation
        </div>
      </div>


      {/* Dashboard link */}
      <div className="px-2 pt-2 flex-shrink-0">
        <button
          onClick={() => onNavigate('dashboard')}
          className="w-full flex items-center gap-2.5 px-3 py-2 rounded-xl text-left transition-all"
          style={{
            background: activePage === 'dashboard' ? 'linear-gradient(135deg,#0c2340,#1e3a8a)' : 'transparent',
            border: activePage === 'dashboard' ? '1px solid #00d4ff44' : '1px solid transparent',
            color: activePage === 'dashboard' ? '#00d4ff' : '#64748b',
          }}
          onMouseEnter={e => { if (activePage !== 'dashboard') { (e.currentTarget as HTMLElement).style.backgroundColor = '#0f1830'; (e.currentTarget as HTMLElement).style.color = '#94a3b8' } }}
          onMouseLeave={e => { if (activePage !== 'dashboard') { (e.currentTarget as HTMLElement).style.backgroundColor = 'transparent'; (e.currentTarget as HTMLElement).style.color = '#64748b' } }}
        >
          <LayoutDashboard size={13} />
          <div className="flex-1">
            <div className="text-xs font-bold">Dashboard</div>
            <div className="text-xs opacity-60 leading-tight" style={{ fontSize: 10 }}>Mission Overview</div>
          </div>
          {activePage === 'dashboard' && <div className="w-1.5 h-1.5 rounded-full animate-pulse" style={{ backgroundColor: '#00d4ff' }} />}
        </button>
      </div>
      {/* Scrollable nav sections */}
      <div className="flex-1 overflow-y-auto px-2 py-2 space-y-3 min-h-0">
        {NAV_SECTIONS.map(section => (
          <div key={section.title}>
            <div className="space-y-0.5">
              {section.items.map(item => (
                <NavItem
                  key={item.id}
                  item={item}
                  isActive={activePage === item.id}
                  onClick={() => onNavigate(item.id)}
                />
              ))}
            </div>
          </div>
        ))}
      </div>

      {/* AI Assistant */}
      <div className="px-2 pb-2 flex-shrink-0 border-t pt-2" style={{ borderColor: '#1a2744' }}>
        <div
          className="rounded-xl border p-3"
          style={{ borderColor: '#1e3a8a', backgroundColor: '#0a1628' }}
        >
          <div className="flex items-center gap-2 mb-1">
            <div
              className="w-7 h-7 rounded-lg flex items-center justify-center"
              style={{ background: 'linear-gradient(135deg,#1e3a8a,#6366f1)' }}
            >
              <Bot size={13} className="text-blue-300" />
            </div>
            <div>
              <div className="text-xs font-bold" style={{ color: '#93c5fd' }}>AI ASSISTANT</div>
              <div className="text-xs" style={{ color: '#475569', fontSize: 10 }}>Your certification co-pilot</div>
            </div>
          </div>
          <button
            onClick={() => onNavigate('ai-assistant')}
            className="w-full flex items-center justify-center gap-1.5 py-1.5 rounded-lg text-xs font-bold transition-all"
            style={{ background: 'linear-gradient(135deg,#1e3a8a,#4f46e5)', color: '#fff' }}
            onMouseEnter={e => (e.currentTarget as HTMLElement).style.opacity = '0.85'}
            onMouseLeave={e => (e.currentTarget as HTMLElement).style.opacity = '1'}
          >
            <MessageSquare size={11} />
            CHAT WITH AI
            <ChevronRight size={10} />
          </button>
        </div>
      </div>
    </aside>
  )
}
