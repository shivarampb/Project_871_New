/**
 * ConfigMgmtPage — Software Configuration Management.
 */
import { useState } from 'react'
import { Settings2, Lock, Unlock, GitCommit, Tag } from 'lucide-react'

const BASELINES = [
  { id: 'BL-003', name: 'Pre-Cert Baseline',     date: '2024-01-24', locked: true,  items: 23, hash: 'a3f7b2c1' },
  { id: 'BL-002', name: 'CDR Baseline',          date: '2024-01-10', locked: true,  items: 19, hash: '9e4d1a5f' },
  { id: 'BL-001', name: 'PDR Baseline',          date: '2023-12-15', locked: true,  items: 12, hash: '2b8c7d3e' },
]

const CHANGES = [
  { id: 'CR-021', doc: 'SDP',  description: 'Updated lifecycle model section 3.2',   status: 'approved',  date: '2024-01-24' },
  { id: 'CR-020', doc: 'SVP',  description: 'Added regression test criteria',          status: 'pending',   date: '2024-01-23' },
  { id: 'CR-019', doc: 'PSAC', description: 'Revised certification basis reference',  status: 'approved',  date: '2024-01-20' },
  { id: 'CR-018', doc: 'SQAP', description: 'Quality gate thresholds updated',         status: 'rejected',  date: '2024-01-18' },
]

const CR_COLORS: Record<string, string> = {
  approved: '#00d97e', pending: '#f59e0b', rejected: '#ef4444',
}

export function ConfigMgmtPage() {
  const [activeTab, setActiveTab] = useState<'baselines' | 'changes'>('baselines')

  return (
    <div className="flex flex-col h-full overflow-hidden" style={{ backgroundColor: 'transparent' }}>
      <div className="flex items-center gap-3 px-6 py-4 border-b flex-shrink-0" style={{ borderColor: '#1a2744' }}>
        <Settings2 size={18} style={{ color: '#60a5fa' }}/>
        <div>
          <h1 className="text-base font-black text-white">Configuration Management</h1>
          <div className="text-xs text-gray-500">Software configuration baselines and change requests</div>
        </div>
      </div>

      {/* Tabs */}
      <div className="flex gap-1 px-6 py-2 border-b flex-shrink-0" style={{ borderColor: '#1a2744' }}>
        {(['baselines','changes'] as const).map(tab => (
          <button
            key={tab}
            onClick={() => setActiveTab(tab)}
            className="px-4 py-1.5 rounded-lg text-xs font-bold capitalize transition-all"
            style={{ backgroundColor: activeTab === tab ? '#1e3a8a' : '#0d1424', color: activeTab === tab ? '#93c5fd' : '#64748b', border: '1px solid ' + (activeTab === tab ? '#2563eb' : '#1a2744') }}
          >{tab === 'baselines' ? 'Baselines' : 'Change Requests'}</button>
        ))}
      </div>

      <div className="flex-1 overflow-y-auto px-6 py-4">
        {activeTab === 'baselines' ? (
          <div className="space-y-3">
            {BASELINES.map(bl => (
              <div key={bl.id} className="rounded-2xl border p-4" style={{ backgroundColor: '#0d1424', borderColor: '#1a2744' }}>
                <div className="flex items-start justify-between">
                  <div>
                    <div className="flex items-center gap-2 mb-1">
                      <GitCommit size={13} style={{ color: '#60a5fa' }}/>
                      <span className="font-mono font-black text-white">{bl.id}</span>
                      {bl.locked ? (
                        <Lock size={11} style={{ color: '#00d97e' }}/>
                      ) : (
                        <Unlock size={11} style={{ color: '#f59e0b' }}/>
                      )}
                    </div>
                    <div className="text-sm font-bold text-white mb-1">{bl.name}</div>
                    <div className="flex items-center gap-3 text-xs text-gray-500">
                      <span>{bl.date}</span>
                      <span>{bl.items} items</span>
                      <span className="font-mono">{bl.hash}</span>
                    </div>
                  </div>
                  <div className="flex gap-2">
                    <button
                      className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg border text-xs transition-all"
                      style={{ borderColor: '#1a2744', color: '#64748b' }}
                      onMouseEnter={e => { (e.currentTarget as HTMLElement).style.backgroundColor = '#1a2744'; (e.currentTarget as HTMLElement).style.color = '#fff' }}
                      onMouseLeave={e => { (e.currentTarget as HTMLElement).style.backgroundColor = 'transparent'; (e.currentTarget as HTMLElement).style.color = '#64748b' }}
                    >
                      <Tag size={10}/> Compare
                    </button>
                  </div>
                </div>
              </div>
            ))}
          </div>
        ) : (
          <div className="rounded-2xl border overflow-hidden" style={{ borderColor: '#1a2744' }}>
            <table className="w-full text-xs">
              <thead>
                <tr style={{ backgroundColor: '#0d1a30' }}>
                  {['CR ID', 'DOCUMENT', 'DESCRIPTION', 'DATE', 'STATUS'].map(h => (
                    <th key={h} className="text-left px-4 py-2.5 font-bold text-gray-500 uppercase border-b" style={{ borderColor: '#1a2744', fontSize: 9 }}>{h}</th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {CHANGES.map(c => (
                  <tr key={c.id} className="border-b transition-colors" style={{ borderColor: '#1a2744' }}
                    onMouseEnter={e => (e.currentTarget as HTMLElement).style.backgroundColor = '#0d1a2a'}
                    onMouseLeave={e => (e.currentTarget as HTMLElement).style.backgroundColor = 'transparent'}
                  >
                    <td className="px-4 py-3 font-mono font-bold" style={{ color: '#60a5fa' }}>{c.id}</td>
                    <td className="px-4 py-3">
                      <span className="px-2 py-0.5 rounded font-bold font-mono" style={{ backgroundColor: '#1e3a8a22', color: '#93c5fd', fontSize: 9 }}>{c.doc}</span>
                    </td>
                    <td className="px-4 py-3 text-gray-300">{c.description}</td>
                    <td className="px-4 py-3 text-gray-500">{c.date}</td>
                    <td className="px-4 py-3">
                      <span className="px-2 py-0.5 rounded font-bold uppercase" style={{ backgroundColor: CR_COLORS[c.status] + '22', color: CR_COLORS[c.status], fontSize: 9 }}>{c.status}</span>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </div>
  )
}
