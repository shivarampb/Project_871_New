/**
 * DashboardMain — Full-image background, all panels glass-transparent.
 */
import React from 'react'
import {
  Activity, CheckCircle2, Clock, AlertTriangle,
  FileText, Zap, Shield, GitBranch, Radio,
  Satellite, Plane,
} from 'lucide-react'
import { useGeneratedProjectsStore } from '../../store/generatedProjectsStore'

const C = {
  cyan:   '#00d4ff',
  teal:   '#00ffcc',
  purple: '#8b5cf6',
  blue:   '#3b82f6',
  green:  '#22c55e',
  amber:  '#f59e0b',
  red:    '#ef4444',
}

const glass = (accent: string): React.CSSProperties => ({
  background:           'rgba(5, 15, 30, 0.35)',
  border:               `1px solid ${accent}44`,
  borderRadius:         14,
  backdropFilter:       'blur(10px)',
  WebkitBackdropFilter: 'blur(10px)',
  overflow:             'hidden',
  boxShadow:            `0 4px 24px rgba(0,0,0,0.4), 0 0 0 1px ${accent}22`,
})

function PulseDot({ color }: { color: string }) {
  return (
    <span style={{
      display: 'inline-block', width: 7, height: 7, borderRadius: '50%',
      backgroundColor: color, boxShadow: `0 0 8px ${color}`,
      animation: 'hdpulse 2s infinite', flexShrink: 0,
    }}/>
  )
}

function ProgressBar({ value, color }: { value: number; color: string }) {
  return (
    <div style={{ height: 4, borderRadius: 2, background: 'rgba(255,255,255,0.08)', overflow: 'hidden' }}>
      <div style={{
        height: '100%', width: `${value}%`, borderRadius: 2,
        background: `linear-gradient(90deg,${color}88,${color})`,
        boxShadow: `0 0 8px ${color}88`,
      }}/>
    </div>
  )
}

function Brackets({ color }: { color: string }) {
  const s = 10, t = 2
  const b = (pos: React.CSSProperties): React.CSSProperties => ({
    position: 'absolute', width: s, height: s, ...pos,
  })
  return (
    <>
      <div style={{ ...b({ top: 0, left: 0 }),     borderTop: `${t}px solid ${color}`, borderLeft:  `${t}px solid ${color}`, borderTopLeftRadius: 4 }}/>
      <div style={{ ...b({ top: 0, right: 0 }),    borderTop: `${t}px solid ${color}`, borderRight: `${t}px solid ${color}`, borderTopRightRadius: 4 }}/>
      <div style={{ ...b({ bottom: 0, left: 0 }),  borderBottom: `${t}px solid ${color}`, borderLeft:  `${t}px solid ${color}`, borderBottomLeftRadius: 4 }}/>
      <div style={{ ...b({ bottom: 0, right: 0 }), borderBottom: `${t}px solid ${color}`, borderRight: `${t}px solid ${color}`, borderBottomRightRadius: 4 }}/>
    </>
  )
}

export function DashboardMain() {
  const { projects } = useGeneratedProjectsStore()
  const projectList  = projects

  const totalDocs    = projectList.reduce((s, p) => s + p.docs.length, 0)
  const approvedDocs = projectList.reduce((s, p) => s + p.approvedDocs.length, 0)
  const activeProjs  = projectList.filter(p => p.status === 'generating').length
  const doneProjs    = projectList.filter(p => p.status === 'complete').length
  const recentProjects = projectList.slice(0, 5)

  const stats = [
    { icon: Plane,        label: 'Active Projects',  value: String(activeProjs),  sub: 'In generation',         color: C.cyan   },
    { icon: FileText,     label: 'Documents Ready',  value: String(approvedDocs), sub: `of ${totalDocs} total`,  color: C.teal   },
    { icon: CheckCircle2, label: 'Certified',        value: String(doneProjs),    sub: 'Complete projects',       color: C.green  },
    { icon: Shield,       label: 'Compliance',
      value: approvedDocs && totalDocs ? `${Math.round(approvedDocs/totalDocs*100)}%` : 'N/A',
      sub: 'DO-178C / DO-254', color: C.purple },
  ]

  const pipeline = [
    { label: 'PSAC / PHAC', pct: 92, color: C.cyan   },
    { label: 'SDP / HDP',   pct: 78, color: C.blue   },
    { label: 'SRS / HRS',   pct: 65, color: C.teal   },
    { label: 'SDS / HDS',   pct: 41, color: C.purple },
    { label: 'SVP / HVVP',  pct: 28, color: C.amber  },
  ]

  const systemStatus = [
    { label: 'LLM Pipeline',    ok: true },
    { label: 'Document Engine', ok: true },
    { label: 'SSE Stream',      ok: true },
    { label: 'Export Service',  ok: true },
    { label: 'Session Store',   ok: true },
  ]

  const activity = [
    { icon: Zap,           text: 'PSAC generated for Flight Control SW', time: '2m ago',  color: C.cyan   },
    { icon: CheckCircle2,  text: 'SDP approved — DAL-B compliance met',  time: '14m ago', color: C.green  },
    { icon: Radio,         text: 'New session initialised',              time: '22m ago', color: C.blue   },
    { icon: GitBranch,     text: 'Traceability map updated',             time: '1h ago',  color: C.purple },
    { icon: AlertTriangle, text: 'Retry on SRS agent (timeout)',         time: '2h ago',  color: C.amber  },
  ]

  return (
    <div style={{
      height: '100%',
      overflowY: 'auto',
      position: 'relative',
      color: '#e2e8f0',
      backgroundColor: 'transparent',
    }}>
      <style>{`
        @keyframes hdpulse {
          0%,100% { opacity:1; box-shadow:0 0 6px currentColor }
          50%      { opacity:0.4; box-shadow:0 0 16px currentColor }
        }
      `}</style>

      {/* Dark gradient overlay so text stays readable over image */}
      <div style={{
        position: 'fixed',
        inset: 0,
        background: 'linear-gradient(180deg, rgba(7,12,26,0.25) 0%, rgba(7,12,26,0.55) 50%, rgba(7,12,26,0.88) 100%)',
        pointerEvents: 'none',
        zIndex: 0,
      }}/>

      {/* All content sits above gradient */}
      <div style={{ position: 'relative', zIndex: 1 }}>

        {/* HUD strip */}
        <div style={{
          display: 'flex', alignItems: 'center', justifyContent: 'space-between',
          padding: '10px 22px',
          borderBottom: `1px solid ${C.cyan}33`,
          background: 'rgba(0,0,0,0.25)',
          backdropFilter: 'blur(6px)',
          WebkitBackdropFilter: 'blur(6px)',
        }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
            <PulseDot color={C.teal}/>
            <span style={{ fontSize: 10, color: C.teal, fontFamily: 'monospace', letterSpacing: 2, fontWeight: 700 }}>
              CERT HUB — DO-178C / DO-254 COMMAND CENTER
            </span>
          </div>
          <div style={{ display: 'flex', gap: 20 }}>
            {['ALT: FL350', 'MACH: 0.82', 'SYS: NOMINAL'].map(t => (
              <span key={t} style={{ fontSize: 9, color: 'rgba(255,255,255,0.5)', fontFamily: 'monospace', letterSpacing: 1 }}>{t}</span>
            ))}
          </div>
          <div style={{ fontSize: 9, color: 'rgba(255,255,255,0.35)', fontFamily: 'monospace' }}>
            {new Date().toUTCString().slice(0, 25)} UTC
          </div>
        </div>

        {/* Spacer — lets image show at top */}
        <div style={{ height: 180 }}/>

        {/* Stat cards */}
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(4,1fr)', gap: 12, padding: '0 20px 20px' }}>
          {stats.map(s => (
            <div key={s.label} style={{ ...glass(s.color), position: 'relative', padding: '14px 16px' }}>
              <Brackets color={s.color}/>
              <div style={{ display: 'flex', alignItems: 'flex-start', gap: 10 }}>
                <div style={{
                  width: 34, height: 34, borderRadius: 8, flexShrink: 0,
                  display: 'flex', alignItems: 'center', justifyContent: 'center',
                  background: `${s.color}18`, border: `1px solid ${s.color}55`,
                  boxShadow: `0 0 10px ${s.color}33`,
                }}>
                  <s.icon size={16} color={s.color}/>
                </div>
                <div>
                  <div style={{ fontSize: 9, color: 'rgba(255,255,255,0.45)', fontWeight: 700,
                    textTransform: 'uppercase', letterSpacing: 1.5, marginBottom: 3 }}>{s.label}</div>
                  <div style={{ fontSize: 22, fontWeight: 900, color: s.color,
                    lineHeight: 1, fontFamily: 'monospace', textShadow: `0 0 14px ${s.color}` }}>{s.value}</div>
                  <div style={{ fontSize: 10, color: 'rgba(255,255,255,0.3)', marginTop: 3 }}>{s.sub}</div>
                </div>
              </div>
            </div>
          ))}
        </div>

        {/* Main panels */}
        <div style={{ display: 'grid', gridTemplateColumns: '1fr 300px 220px', gap: 12, padding: '0 20px 24px' }}>

          {/* Active Missions */}
          <div style={{ ...glass(C.cyan), position: 'relative' }}>
            <Brackets color={C.cyan}/>
            <div style={{ padding: '12px 16px', borderBottom: `1px solid ${C.cyan}22`,
              display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
              <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                <Satellite size={13} color={C.cyan}/>
                <span style={{ fontSize: 12, fontWeight: 700, color: C.cyan, letterSpacing: 1 }}>ACTIVE MISSIONS</span>
              </div>
              <span style={{ fontSize: 10, color: 'rgba(255,255,255,0.3)', fontFamily: 'monospace' }}>
                {projectList.length} PROJECT{projectList.length !== 1 ? 'S' : ''}
              </span>
            </div>

            {recentProjects.length === 0 ? (
              <div style={{ padding: 32, textAlign: 'center', color: 'rgba(255,255,255,0.2)' }}>
                <Plane size={32} style={{ margin: '0 auto 12px', display: 'block', opacity: 0.3 }}/>
                <div style={{ fontSize: 12 }}>No projects yet</div>
                <div style={{ fontSize: 11, marginTop: 4, opacity: 0.5 }}>Start a generation from the Cert Hub</div>
              </div>
            ) : recentProjects.map((proj, i) => {
              const pct = proj.docs.length > 0 ? Math.round((proj.approvedDocs.length / proj.docs.length) * 100) : 0
              const sc  = proj.status === 'complete' ? C.green : proj.status === 'generating' ? C.cyan : C.amber
              return (
                <div key={proj.id} style={{ padding: '12px 16px',
                  borderBottom: i < recentProjects.length - 1 ? `1px solid rgba(255,255,255,0.06)` : 'none' }}>
                  <div style={{ display: 'flex', alignItems: 'center', gap: 10, marginBottom: 8 }}>
                    <PulseDot color={sc}/>
                    <div style={{ flex: 1, minWidth: 0 }}>
                      <div style={{ fontSize: 12, fontWeight: 600, color: '#fff',
                        overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
                        {proj.name || 'Unnamed Project'}
                      </div>
                      <div style={{ fontSize: 10, color: 'rgba(255,255,255,0.35)', marginTop: 2 }}>
                        {proj.dal} · {proj.docs.length} doc{proj.docs.length !== 1 ? 's' : ''}
                      </div>
                    </div>
                    <span style={{
                      fontSize: 9, fontWeight: 700, padding: '2px 8px', borderRadius: 20,
                      background: `${sc}18`, color: sc, border: `1px solid ${sc}44`,
                      textTransform: 'uppercase', letterSpacing: 1,
                    }}>
                      {proj.status === 'complete' ? 'DONE' : proj.status === 'generating' ? 'LIVE' : 'READY'}
                    </span>
                  </div>
                  <ProgressBar value={pct} color={sc}/>
                  <div style={{ fontSize: 9, color: 'rgba(255,255,255,0.25)', marginTop: 4 }}>
                    {proj.approvedDocs.length} / {proj.docs.length} documents complete
                  </div>
                </div>
              )
            })}
          </div>

          {/* Document Pipeline */}
          <div style={{ ...glass(C.purple), position: 'relative', display: 'flex', flexDirection: 'column' }}>
            <Brackets color={C.purple}/>
            <div style={{ padding: '12px 16px', borderBottom: `1px solid ${C.purple}22` }}>
              <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                <Activity size={13} color={C.purple}/>
                <span style={{ fontSize: 12, fontWeight: 700, color: C.purple, letterSpacing: 1 }}>DOCUMENT PIPELINE</span>
              </div>
            </div>
            <div style={{ padding: '14px 16px', display: 'flex', flexDirection: 'column', gap: 14 }}>
              {pipeline.map(p => (
                <div key={p.label}>
                  <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: 5 }}>
                    <span style={{ fontSize: 11, color: 'rgba(255,255,255,0.6)', fontFamily: 'monospace' }}>{p.label}</span>
                    <span style={{ fontSize: 11, color: p.color, fontFamily: 'monospace', fontWeight: 700 }}>{p.pct}%</span>
                  </div>
                  <ProgressBar value={p.pct} color={p.color}/>
                </div>
              ))}
            </div>
            <div style={{ padding: '12px 16px', borderTop: `1px solid rgba(255,255,255,0.06)`, textAlign: 'center', marginTop: 'auto' }}>
              <div style={{ fontSize: 9, color: 'rgba(255,255,255,0.3)', marginBottom: 10,
                textTransform: 'uppercase', letterSpacing: 1 }}>Objective Coverage</div>
              <svg viewBox="0 0 120 120" style={{ width: 90, height: 90, margin: '0 auto', display: 'block' }}>
                <circle cx="60" cy="60" r="50" fill="none" stroke="rgba(255,255,255,0.06)" strokeWidth="8"/>
                <circle cx="60" cy="60" r="50" fill="none" stroke={C.cyan} strokeWidth="8"
                  strokeDasharray={`${2*Math.PI*50*0.72} ${2*Math.PI*50}`}
                  strokeLinecap="round" transform="rotate(-90 60 60)"
                  style={{ filter: `drop-shadow(0 0 4px ${C.cyan})` }}/>
                <circle cx="60" cy="60" r="36" fill="none" stroke="rgba(255,255,255,0.06)" strokeWidth="6"/>
                <circle cx="60" cy="60" r="36" fill="none" stroke={C.purple} strokeWidth="6"
                  strokeDasharray={`${2*Math.PI*36*0.58} ${2*Math.PI*36}`}
                  strokeLinecap="round" transform="rotate(-90 60 60)"
                  style={{ filter: `drop-shadow(0 0 4px ${C.purple})` }}/>
                <text x="60" y="56" textAnchor="middle" fill={C.cyan} fontSize="14" fontWeight="800" fontFamily="monospace">72%</text>
                <text x="60" y="70" textAnchor="middle" fill="rgba(255,255,255,0.3)" fontSize="7" fontFamily="monospace">DO-178C</text>
              </svg>
            </div>
          </div>

          {/* Right column */}
          <div style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>

            {/* System Status */}
            <div style={{ ...glass(C.teal), position: 'relative' }}>
              <Brackets color={C.teal}/>
              <div style={{ padding: '10px 14px', borderBottom: `1px solid ${C.teal}22` }}>
                <div style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
                  <Radio size={12} color={C.teal}/>
                  <span style={{ fontSize: 11, fontWeight: 700, color: C.teal, letterSpacing: 1 }}>SYSTEM STATUS</span>
                </div>
              </div>
              <div style={{ padding: '10px 14px', display: 'flex', flexDirection: 'column', gap: 8 }}>
                {systemStatus.map(s => (
                  <div key={s.label} style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
                    <span style={{ fontSize: 10, color: 'rgba(255,255,255,0.5)' }}>{s.label}</span>
                    <div style={{ display: 'flex', alignItems: 'center', gap: 5 }}>
                      <PulseDot color={s.ok ? C.green : C.red}/>
                      <span style={{ fontSize: 9, color: s.ok ? C.green : C.red, fontFamily: 'monospace' }}>
                        {s.ok ? 'OK' : 'ERR'}
                      </span>
                    </div>
                  </div>
                ))}
              </div>
            </div>

            {/* Recent Events */}
            <div style={{ ...glass(C.blue), position: 'relative', flex: 1 }}>
              <Brackets color={C.blue}/>
              <div style={{ padding: '10px 14px', borderBottom: `1px solid ${C.blue}22` }}>
                <div style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
                  <Clock size={12} color={C.blue}/>
                  <span style={{ fontSize: 11, fontWeight: 700, color: C.blue, letterSpacing: 1 }}>RECENT EVENTS</span>
                </div>
              </div>
              <div style={{ padding: '10px 14px', display: 'flex', flexDirection: 'column', gap: 10 }}>
                {activity.map((a, i) => {
                  const Icon = a.icon
                  return (
                    <div key={i} style={{ display: 'flex', gap: 8, alignItems: 'flex-start' }}>
                      <div style={{
                        width: 22, height: 22, borderRadius: 6, flexShrink: 0,
                        display: 'flex', alignItems: 'center', justifyContent: 'center',
                        background: `${a.color}18`,
                      }}>
                        <Icon size={10} color={a.color}/>
                      </div>
                      <div style={{ flex: 1, minWidth: 0 }}>
                        <div style={{ fontSize: 10, color: 'rgba(255,255,255,0.6)', lineHeight: 1.4 }}>{a.text}</div>
                        <div style={{ fontSize: 9, color: 'rgba(255,255,255,0.25)', marginTop: 2 }}>{a.time}</div>
                      </div>
                    </div>
                  )
                })}
              </div>
            </div>

          </div>
        </div>
      </div>
    </div>
  )
}
