/**
 * TraceabilityMapPage — Requirements traceability matrix visualization.
 */
import { useState } from 'react'
import { GitBranch, CheckCircle2, XCircle, AlertCircle } from 'lucide-react'

interface TraceItem {
  reqId: string
  reqText: string
  docRef: string
  testRef: string
  status: 'traced' | 'partial' | 'missing'
  coverage: number
}

const TRACE_DATA: TraceItem[] = [
  { reqId: 'SRS-001', reqText: 'System shall initialize within 500ms', docRef: 'SDS-3.1, SCS-2.4', testRef: 'SVP-TC-001', status: 'traced',   coverage: 100 },
  { reqId: 'SRS-002', reqText: 'Navigation accuracy ±0.1 nautical miles', docRef: 'SDS-4.2',       testRef: 'SVP-TC-012', status: 'traced',   coverage: 100 },
  { reqId: 'SRS-003', reqText: 'System shall fail-safe on power loss',   docRef: 'SDS-5.1',        testRef: 'SVP-TC-024', status: 'partial',  coverage: 60  },
  { reqId: 'SRS-004', reqText: 'Data refresh rate ≥ 10Hz',              docRef: 'SDS-3.3, SCS-1.2',testRef: 'SVP-TC-007', status: 'traced',   coverage: 100 },
  { reqId: 'SRS-005', reqText: 'ARINC 429 bus compatibility required',  docRef: 'SDS-6.1',         testRef: '—',          status: 'missing',  coverage: 0   },
  { reqId: 'SRS-006', reqText: 'Display resolution ≥ 1920×1080',        docRef: 'SDS-7.2',         testRef: 'SVP-TC-031', status: 'traced',   coverage: 100 },
  { reqId: 'SRS-007', reqText: 'Redundant power supply for DAL-A',      docRef: '—',               testRef: '—',          status: 'missing',  coverage: 0   },
  { reqId: 'SRS-008', reqText: 'Memory usage ≤ 80% under load',        docRef: 'SDS-8.1',          testRef: 'SVP-TC-045', status: 'partial',  coverage: 75  },
  { reqId: 'SRS-009', reqText: 'Software partitioning per DO-178C §2.5',docRef: 'SDS-2.3, SCS-3.1',testRef: 'SVP-TC-003', status: 'traced',   coverage: 100 },
  { reqId: 'SRS-010', reqText: 'Exception handling coverage 100%',      docRef: 'SDS-9.1',         testRef: 'SVP-TC-022', status: 'traced',   coverage: 100 },
]

const STATUS_CONFIG = {
  traced:   { color: '#00d97e', icon: <CheckCircle2 size={11}/>, label: 'Fully Traced' },
  partial:  { color: '#f59e0b', icon: <AlertCircle size={11}/>,  label: 'Partially Traced' },
  missing:  { color: '#ef4444', icon: <XCircle size={11}/>,      label: 'Not Traced' },
}

export function TraceabilityMapPage() {
  const [filter, setFilter] = useState<'all' | 'traced' | 'partial' | 'missing'>('all')

  const filtered = filter === 'all' ? TRACE_DATA : TRACE_DATA.filter(t => t.status === filter)
  const stats = {
    traced:  TRACE_DATA.filter(t => t.status === 'traced').length,
    partial: TRACE_DATA.filter(t => t.status === 'partial').length,
    missing: TRACE_DATA.filter(t => t.status === 'missing').length,
  }
  const coverage = Math.round(TRACE_DATA.reduce((acc, t) => acc + t.coverage, 0) / TRACE_DATA.length)

  return (
    <div className="flex flex-col h-full overflow-hidden" style={{ backgroundColor: 'transparent' }}>
      <div className="flex items-center gap-3 px-6 py-4 border-b flex-shrink-0" style={{ borderColor: '#1a2744' }}>
        <GitBranch size={18} style={{ color: '#60a5fa' }}/>
        <div>
          <h1 className="text-base font-black text-white">Traceability Map</h1>
          <div className="text-xs text-gray-500">Requirements ↔ Design ↔ Test coverage matrix</div>
        </div>
      </div>

      <div className="flex-1 overflow-auto px-6 py-4">
        {/* Stats row */}
        <div className="grid grid-cols-4 gap-3 mb-4">
          <div className="rounded-xl border p-3 text-center" style={{ backgroundColor: '#061510', borderColor: '#00d97e33' }}>
            <div className="text-xl font-black" style={{ color: '#00d97e' }}>{coverage}%</div>
            <div className="text-xs text-gray-500 mt-0.5">Overall Coverage</div>
          </div>
          {(['traced','partial','missing'] as const).map(s => (
            <div key={s} className="rounded-xl border p-3 text-center" style={{ backgroundColor: '#0d1424', borderColor: '#1a2744' }}>
              <div className="text-xl font-black" style={{ color: STATUS_CONFIG[s].color }}>{stats[s]}</div>
              <div className="text-xs text-gray-500 mt-0.5">{STATUS_CONFIG[s].label}</div>
            </div>
          ))}
        </div>

        {/* Filter */}
        <div className="flex gap-2 mb-3">
          {(['all','traced','partial','missing'] as const).map(f => (
            <button key={f} onClick={() => setFilter(f)}
              className="px-3 py-1 rounded-lg text-xs font-bold capitalize transition-all"
              style={{ backgroundColor: filter === f ? '#1e3a8a' : '#0d1424', color: filter === f ? '#93c5fd' : '#64748b', border: '1px solid ' + (filter === f ? '#2563eb' : '#1a2744') }}
            >{f === 'all' ? 'All' : STATUS_CONFIG[f].label}</button>
          ))}
        </div>

        {/* Traceability table */}
        <div className="rounded-2xl border overflow-hidden" style={{ borderColor: '#1a2744' }}>
          <table className="w-full text-xs">
            <thead>
              <tr style={{ backgroundColor: '#0d1a30' }}>
                {['REQ ID', 'REQUIREMENT', 'DESIGN REF', 'TEST REF', 'STATUS', 'COVERAGE'].map(h => (
                  <th key={h} className="text-left px-4 py-2.5 font-bold text-gray-500 uppercase border-b" style={{ borderColor: '#1a2744', fontSize: 9 }}>{h}</th>
                ))}
              </tr>
            </thead>
            <tbody>
              {filtered.map(item => {
                const sc = STATUS_CONFIG[item.status]
                return (
                  <tr key={item.reqId} className="border-b transition-colors"
                    style={{ borderColor: '#1a2744' }}
                    onMouseEnter={e => (e.currentTarget as HTMLElement).style.backgroundColor = '#0d1a2a'}
                    onMouseLeave={e => (e.currentTarget as HTMLElement).style.backgroundColor = 'transparent'}
                  >
                    <td className="px-4 py-3 font-mono font-bold" style={{ color: '#60a5fa' }}>{item.reqId}</td>
                    <td className="px-4 py-3 text-gray-300" style={{ maxWidth: 200 }}><div className="truncate">{item.reqText}</div></td>
                    <td className="px-4 py-3 font-mono text-gray-500">{item.docRef}</td>
                    <td className="px-4 py-3 font-mono text-gray-500">{item.testRef}</td>
                    <td className="px-4 py-3">
                      <div className="flex items-center gap-1.5" style={{ color: sc.color }}>
                        {sc.icon}
                        <span style={{ fontSize: 9 }}>{sc.label}</span>
                      </div>
                    </td>
                    <td className="px-4 py-3">
                      <div className="flex items-center gap-2">
                        <div className="w-16 h-1.5 rounded-full overflow-hidden" style={{ backgroundColor: '#1a2744' }}>
                          <div className="h-full rounded-full" style={{ width: `${item.coverage}%`, backgroundColor: sc.color }}/>
                        </div>
                        <span className="font-mono font-bold" style={{ color: sc.color }}>{item.coverage}%</span>
                      </div>
                    </td>
                  </tr>
                )
              })}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  )
}
