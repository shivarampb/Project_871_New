import { useState } from 'react'
import { FolderOpen, Plus, ChevronRight, CheckCircle2, Clock, AlertTriangle, Lock, Zap } from 'lucide-react'
import { ProjectDetailPage } from './ProjectDetailPage'
import { useGeneratedProjectsStore } from '../../../store/generatedProjectsStore'

interface Project {
  id: string; name: string; standard: string; dal: string
  status: 'active' | 'review' | 'complete' | 'at-risk' | 'generating'
  progress: number; docs: number; totalDocs: number; lastUpdated: string
}

const STATIC_PROJECTS: Project[] = [
  { id:'P001', name:'Flight Management System v4.2',   standard:'DO-178C', dal:'DAL-A', status:'active',   progress:78,  docs:7,  totalDocs:12, lastUpdated:'2 hours ago' },
  { id:'P002', name:'Autopilot Control Module',        standard:'DO-178C', dal:'DAL-B', status:'review',   progress:92,  docs:11, totalDocs:13, lastUpdated:'4 hours ago' },
  { id:'P003', name:'TCAS II Integration',             standard:'DO-254',  dal:'DAL-B', status:'at-risk',  progress:45,  docs:3,  totalDocs:8,  lastUpdated:'1 day ago'   },
  { id:'P004', name:'Ground Proximity Warning System', standard:'DO-178C', dal:'DAL-C', status:'complete', progress:100, docs:12, totalDocs:12, lastUpdated:'3 days ago'  },
  { id:'P005', name:'Navigation Display Software',     standard:'DO-178C', dal:'DAL-B', status:'active',   progress:62,  docs:5,  totalDocs:10, lastUpdated:'6 hours ago' },
]

const STATUS_CONFIG: Record<string, { color: string; label: string; icon: React.ReactNode }> = {
  active:     { color:'#00d97e', label:'Active',      icon:<div className="w-2 h-2 rounded-full bg-emerald-500 animate-pulse"/> },
  review:     { color:'#f59e0b', label:'In Review',   icon:<Clock size={10} style={{color:'#f59e0b'}}/> },
  complete:   { color:'#a78bfa', label:'Complete',    icon:<Lock size={10} style={{color:'#a78bfa'}}/> },
  'at-risk':  { color:'#ef4444', label:'At Risk',     icon:<AlertTriangle size={10} style={{color:'#ef4444'}}/> },
  generating: { color:'#60a5fa', label:'Generating',  icon:<Zap size={10} style={{color:'#60a5fa'}}/> },
}

export function ProjectsPage({ onNewProject }: { onNewProject?: () => void }) {
  const [search, setSearch] = useState('')
  const [filter, setFilter] = useState('all')
  const [selectedId, setSelectedId] = useState<string | null>(null)
  const generatedProjects = useGeneratedProjectsStore(s => s.projects)

  if (selectedId) return <ProjectDetailPage projectId={selectedId} onBack={() => setSelectedId(null)} onNewProject={onNewProject} />

  // Merge generated + static
  const genAsProject: Project[] = generatedProjects.map(gp => ({
    id: gp.id, name: gp.name, standard: gp.standard, dal: gp.dal,
    status: gp.status as any,
    progress: gp.progress, docs: gp.approvedDocs.length, totalDocs: gp.docs.length,
    lastUpdated: gp.lastUpdated,
  }))
  const allProjects = [...genAsProject, ...STATIC_PROJECTS]

  const filtered = allProjects.filter(p => {
    const ms = p.name.toLowerCase().includes(search.toLowerCase()) || p.standard.toLowerCase().includes(search.toLowerCase())
    const mf = filter === 'all' || p.status === filter
    return ms && mf
  })

  return (
    <div className="flex flex-col h-full overflow-hidden" style={{ backgroundColor: 'transparent' }}>
      <div className="flex items-center justify-between px-6 py-4 border-b flex-shrink-0" style={{ borderColor:'#1a2744', backgroundColor:'rgba(5,15,40,0.97)' }}>
        <div className="flex items-center gap-3">
          <FolderOpen size={18} style={{color:'#60a5fa'}}/>
          <div>
            <h1 className="text-base font-black text-white">Projects</h1>
            <div className="text-xs text-gray-500">{allProjects.length} certification projects</div>
          </div>
        </div>
        <button onClick={onNewProject}
          className="flex items-center gap-2 px-4 py-2 rounded-xl text-xs font-bold transition-all"
          style={{ background:'linear-gradient(135deg,#1e3a8a,#4f46e5)', color:'#fff' }}
          onMouseEnter={e=>(e.currentTarget as HTMLElement).style.opacity='0.85'}
          onMouseLeave={e=>(e.currentTarget as HTMLElement).style.opacity='1'}
        ><Plus size={12}/> NEW PROJECT</button>
      </div>

      {/* Summary strip */}
      <div className="flex gap-2 px-6 py-2 border-b flex-shrink-0 flex-wrap" style={{ borderColor:'#1a2744' }}>
        {(['active','review','at-risk','complete','generating'] as const).map(s => {
          const cnt = allProjects.filter(p=>p.status===s).length
          if (cnt === 0) return null
          const cfg = STATUS_CONFIG[s]
          return (
            <div key={s} className="flex items-center gap-1.5 px-3 py-1 rounded-lg border text-xs" style={{borderColor:cfg.color+'33',backgroundColor:cfg.color+'0d'}}>
              <div className="w-1.5 h-1.5 rounded-full" style={{backgroundColor:cfg.color}}/>
              <span className="font-bold" style={{color:cfg.color}}>{cnt}</span>
              <span style={{color:'#64748b'}}>{cfg.label}</span>
            </div>
          )
        })}
      </div>

      <div className="flex items-center gap-3 px-6 py-3 border-b flex-shrink-0 flex-wrap" style={{ borderColor:'#1a2744' }}>
        <input value={search} onChange={e=>setSearch(e.target.value)} placeholder="Search projects..."
          className="flex-1 px-3 py-1.5 rounded-lg border text-xs text-white placeholder-gray-600 outline-none"
          style={{ backgroundColor:'#0d1424', borderColor:'#1a2744', maxWidth:300 }}
          onFocus={e=>(e.target as HTMLElement).style.borderColor='#2563eb'}
          onBlur={e=>(e.target as HTMLElement).style.borderColor='#1a2744'}
        />
        <div className="flex gap-1 flex-wrap">
          {['all','active','generating','review','at-risk','complete'].map(f=>(
            <button key={f} onClick={()=>setFilter(f)}
              className="px-3 py-1.5 rounded-lg text-xs font-bold capitalize transition-all"
              style={{ backgroundColor:filter===f?'#1e3a8a':'#0d1424', color:filter===f?'#93c5fd':'#64748b', border:'1px solid '+(filter===f?'#2563eb':'#1a2744') }}
            >{f}</button>
          ))}
        </div>
      </div>

      <div className="flex-1 overflow-y-auto px-6 py-4 space-y-3">
        {filtered.map(project => {
          const sc = STATUS_CONFIG[project.status] || STATUS_CONFIG.active
          const isGenerated = generatedProjects.some(g => g.id === project.id)
          return (
            <div key={project.id}
              className="rounded-2xl border p-4 transition-all cursor-pointer"
              style={{ backgroundColor:'#0d1424', borderColor: isGenerated ? '#2563eb33' : '#1a2744' }}
              onMouseEnter={e=>(e.currentTarget as HTMLElement).style.borderColor='#2563eb44'}
              onMouseLeave={e=>(e.currentTarget as HTMLElement).style.borderColor= isGenerated ? '#2563eb33' : '#1a2744'}
              onClick={()=>setSelectedId(project.id)}
            >
              <div className="flex items-start justify-between gap-4">
                <div className="flex-1 min-w-0">
                  <div className="flex items-center gap-2 mb-1">
                    <span className="text-xs font-mono text-gray-600">{project.id}</span>
                    {isGenerated && <span className="text-xs font-bold px-1.5 py-0.5 rounded" style={{backgroundColor:'#1e3a8a33',color:'#60a5fa',fontSize:9}}>GENERATED</span>}
                    <span className="text-xs font-bold px-2 py-0.5 rounded-md" style={{backgroundColor:'#1e3a8a22',color:'#60a5fa',fontSize:9}}>{project.standard}</span>
                    <span className="text-xs font-bold px-2 py-0.5 rounded-md" style={{backgroundColor:'#1a0d3a22',color:'#a78bfa',fontSize:9}}>{project.dal}</span>
                  </div>
                  <div className="text-sm font-bold text-white mb-2">{project.name}</div>
                  <div className="flex items-center gap-2">
                    <div className="flex-1 h-1.5 rounded-full overflow-hidden" style={{backgroundColor:'#1a2744'}}>
                      <div className="h-full rounded-full transition-all"
                        style={{ width:`${project.progress}%`, background: project.progress===100?'#a78bfa': project.status==='at-risk'?'#ef4444': project.status==='generating'?'linear-gradient(90deg,#1e3a8a,#60a5fa)':'linear-gradient(90deg,#2563eb,#6366f1)' }}
                      />
                    </div>
                    <span className="text-xs font-mono font-bold text-white">{project.progress}%</span>
                  </div>
                  {isGenerated && project.status === 'generating' && (
                    <div className="text-xs mt-1" style={{color:'#60a5fa',fontSize:10}}>
                      {project.docs}/{project.totalDocs} documents approved
                    </div>
                  )}
                </div>
                <div className="flex flex-col items-end gap-2 flex-shrink-0">
                  <div className="flex items-center gap-1.5 px-2.5 py-1 rounded-lg border" style={{borderColor:sc.color+'33',backgroundColor:sc.color+'11'}}>
                    {sc.icon}
                    <span className="text-xs font-bold" style={{color:sc.color,fontSize:9}}>{sc.label}</span>
                  </div>
                  <div className="text-xs text-gray-600 text-right">
                    <div>{project.docs}/{project.totalDocs} docs</div>
                    <div>{project.lastUpdated}</div>
                  </div>
                </div>
              </div>
              <div className="flex items-center justify-end mt-2">
                <button className="flex items-center gap-1 text-xs" style={{color:'#60a5fa'}}
                  onMouseEnter={e=>(e.currentTarget as HTMLElement).style.color='#93c5fd'}
                  onMouseLeave={e=>(e.currentTarget as HTMLElement).style.color='#60a5fa'}
                >Open Project <ChevronRight size={10}/></button>
              </div>
            </div>
          )
        })}
      </div>
    </div>
  )
}
