import { useState, useRef, useEffect } from 'react'
import { createPortal } from 'react-dom'
import {
  BookOpen, Search, Download, Eye, CheckCircle2, Clock,
  AlertCircle, FileText, X, Loader2, FolderOpen,
} from 'lucide-react'
import { DOC_TITLES } from '../../../types/document'
import { DocViewer } from './DocViewer'
import { downloadAsWord, downloadAsPDF } from '../../../utils/docDownload'
import { useGeneratedProjectsStore } from '../../../store/generatedProjectsStore'
import { STATIC_PROJECTS_DATA } from '../../../data/staticProjectsData'

type DocStatus = 'approved' | 'pending' | 'in-review'

interface ProjectRef {
  id: string
  name: string
  standard: string
  dal: string
  aircraft: string
  org: string
  certAuthority: string
  isGenerated: boolean
}

interface DocEntry {
  id: string
  title: string
  standard: string
  status: DocStatus
  project: ProjectRef
}

const STATUS_CONFIG = {
  approved:    { color: '#00d97e', icon: <CheckCircle2 size={10}/>, label: 'Approved'  },
  'in-review': { color: '#f59e0b', icon: <Clock size={10}/>,        label: 'In Review' },
  pending:     { color: '#64748b', icon: <AlertCircle size={10}/>,  label: 'Pending'   },
}

function getDocStatus(approvedDocs: string[], reviewedDocs: string[], docId: string): DocStatus {
  if (approvedDocs.includes(docId)) return 'approved'
  if (reviewedDocs.includes(docId)) return 'in-review'
  return 'pending'
}

function buildDownloadDoc(entry: DocEntry) {
  return {
    docId: entry.id,
    title: entry.title,
    version: 'v1.0',
    project: entry.project.name,
    aircraft: entry.project.aircraft || 'Aircraft TBD',
    dal: entry.project.dal,
    standard: entry.standard,
    org: entry.project.org || 'Data Patterns (India) Limited',
    authority: entry.project.certAuthority || 'CEMILAC',
    sections: [
      { heading: '1. Document Purpose', content: `This ${entry.title} provides the framework and guidelines for ${entry.id} compliance activities under ${entry.standard}.` },
      { heading: '2. Scope', content: 'Applies to all software and hardware development activities subject to this document standard.' },
      { heading: '3. Project Information', content: [`Project: ${entry.project.name}`, `DAL: ${entry.project.dal}`, `Standard: ${entry.standard}`, `Authority: ${entry.project.certAuthority || 'CEMILAC'}`] },
    ],
  }
}

function DownloadMenu({ entry, onClose }: { entry: DocEntry; onClose: () => void }) {
  const ref = useRef<HTMLDivElement>(null)
  const [loadingWord, setLoadingWord] = useState(false)
  const [loadingPdf,  setLoadingPdf]  = useState(false)

  useEffect(() => {
    const h = (e: MouseEvent) => { if (ref.current && !ref.current.contains(e.target as Node)) onClose() }
    document.addEventListener('mousedown', h)
    return () => document.removeEventListener('mousedown', h)
  }, [onClose])

  const ddoc = buildDownloadDoc(entry)
  const handleWord = async () => { setLoadingWord(true); try { await downloadAsWord(ddoc) } finally { setLoadingWord(false); onClose() } }
  const handlePdf  = async () => { setLoadingPdf(true);  try { await downloadAsPDF(ddoc)  } finally { setLoadingPdf(false);  onClose() } }

  return (
    <div ref={ref} className="absolute right-0 top-6 z-30 rounded-xl border shadow-2xl overflow-hidden"
      style={{ width: 170, backgroundColor: '#0d1424', borderColor: '#1a2744' }}>
      <div className="px-3 py-1.5 border-b flex items-center justify-between" style={{ borderColor: '#1a2744' }}>
        <span className="text-xs font-bold text-white">Download As</span>
        <button onClick={onClose}><X size={10} style={{ color: '#475569' }}/></button>
      </div>
      {[
        { label: 'Word (.docx)', color: '#60a5fa', loading: loadingWord, fn: handleWord },
        { label: 'PDF',          color: '#ef4444', loading: loadingPdf,  fn: handlePdf  },
      ].map(btn => (
        <button key={btn.label} onClick={btn.fn} disabled={loadingWord || loadingPdf}
          className="w-full flex items-center gap-2 px-3 py-2.5 text-xs text-left disabled:opacity-60"
          style={{ color: '#94a3b8' }}
          onMouseEnter={e => { (e.currentTarget as HTMLElement).style.backgroundColor = '#1a2744'; (e.currentTarget as HTMLElement).style.color = '#fff' }}
          onMouseLeave={e => { (e.currentTarget as HTMLElement).style.backgroundColor = 'transparent'; (e.currentTarget as HTMLElement).style.color = '#94a3b8' }}>
          {btn.loading
            ? <Loader2 size={11} className="animate-spin" style={{ color: btn.color }}/>
            : <FileText size={11} style={{ color: btn.color }}/>}
          {btn.label}
        </button>
      ))}
    </div>
  )
}

export function DocumentLibraryPage() {
  const { projects: generatedProjects } = useGeneratedProjectsStore()
  const [search,     setSearch]     = useState('')
  const [stdFilter,  setStdFilter]  = useState<'ALL' | 'DO-178C' | 'DO-254'>('ALL')
  const [statFilter, setStatFilter] = useState<'ALL' | DocStatus>('ALL')
  const [projFilter, setProjFilter] = useState<string>('ALL')
  const [viewEntry,  setViewEntry]  = useState<DocEntry | null>(null)
  const [downloadId, setDownloadId] = useState<string | null>(null)

  // Generated project entries
  const genEntries: DocEntry[] = generatedProjects.flatMap(proj => {
    const ref: ProjectRef = {
      id: proj.id, name: proj.name, standard: proj.standard, dal: proj.dal,
      aircraft: proj.aircraft || 'Aircraft TBD',
      org: proj.org || 'Data Patterns (India) Limited',
      certAuthority: proj.certAuthority || 'CEMILAC',
      isGenerated: true,
    }
    return proj.docs.map(docId => ({
      id:       docId,
      title:    DOC_TITLES[docId] || docId,
      standard: proj.standard,
      status:   getDocStatus(proj.approvedDocs, proj.reviewedDocs ?? [], docId),
      project:  ref,
    }))
  })

  // Static demo project entries
  const staticEntries: DocEntry[] = STATIC_PROJECTS_DATA.flatMap(sp => {
    const ref: ProjectRef = {
      id: sp.id, name: sp.name, standard: sp.standard, dal: sp.dal,
      aircraft: sp.aircraft, org: sp.org, certAuthority: sp.certAuthority,
      isGenerated: false,
    }
    return sp.docIds.map(docId => ({
      id:       docId,
      title:    DOC_TITLES[docId] || docId,
      standard: sp.standard,
      status:   getDocStatus(sp.approvedDocIds, sp.reviewedDocIds, docId),
      project:  ref,
    }))
  })

  const allEntries: DocEntry[] = [...genEntries, ...staticEntries]
  const totalProjects = generatedProjects.length + STATIC_PROJECTS_DATA.length
  const approvedCount = allEntries.filter(e => e.status === 'approved').length

  // All project refs for dropdown
  const allProjectRefs: ProjectRef[] = [
    ...generatedProjects.map(p => ({
      id: p.id, name: p.name, standard: p.standard, dal: p.dal,
      aircraft: p.aircraft || '', org: p.org || '', certAuthority: p.certAuthority || '',
      isGenerated: true,
    })),
    ...STATIC_PROJECTS_DATA.map(sp => ({
      id: sp.id, name: sp.name, standard: sp.standard, dal: sp.dal,
      aircraft: sp.aircraft, org: sp.org, certAuthority: sp.certAuthority,
      isGenerated: false,
    })),
  ]

  const filtered = allEntries.filter(e => {
    const ms   = e.title.toLowerCase().includes(search.toLowerCase()) || e.id.toLowerCase().includes(search.toLowerCase()) || e.project.name.toLowerCase().includes(search.toLowerCase())
    const mstd = stdFilter  === 'ALL' || e.standard   === stdFilter
    const mst  = statFilter === 'ALL' || e.status     === statFilter
    const mprj = projFilter === 'ALL' || e.project.id === projFilter
    return ms && mstd && mst && mprj
  })

  return (
    <div className="flex flex-col h-full overflow-hidden" style={{ backgroundColor: 'transparent' }}>

      {/* Header */}
      <div className="flex items-center gap-3 px-6 py-4 border-b flex-shrink-0"
        style={{ borderColor: '#1a2744', backgroundColor: 'rgba(5,15,40,0.6)' }}>
        <BookOpen size={18} style={{ color: '#60a5fa' }}/>
        <div>
          <h1 className="text-base font-black text-white">Document Library</h1>
          <div className="text-xs text-gray-500">
            {allEntries.length} document{allEntries.length !== 1 ? 's' : ''} across {totalProjects} project{totalProjects !== 1 ? 's' : ''} &middot; {approvedCount} approved
          </div>
        </div>
      </div>

      {/* Filters */}
      <div className="flex items-center gap-2 px-6 py-3 border-b flex-shrink-0 flex-wrap"
        style={{ borderColor: '#1a2744', backgroundColor: 'rgba(5,15,40,0.35)' }}>

        {/* Search */}
        <div className="flex items-center gap-2 px-3 py-1.5 rounded-lg border"
          style={{ minWidth: 200, borderColor: '#1a2744', backgroundColor: '#0b1120' }}>
          <Search size={12} style={{ color: '#64748b' }}/>
          <input value={search} onChange={e => setSearch(e.target.value)}
            placeholder="Search docs or project..."
            className="flex-1 bg-transparent text-xs text-white placeholder-gray-600 outline-none"/>
        </div>

        {/* Project filter */}
        <select value={projFilter} onChange={e => setProjFilter(e.target.value)}
          className="text-xs px-2 py-1.5 rounded-lg border outline-none"
          style={{ backgroundColor: '#0b1120', borderColor: '#1a2744', color: '#94a3b8' }}>
          <option value="ALL">All Projects</option>
          {allProjectRefs.map(p => (
            <option key={p.id} value={p.id}>
              {p.isGenerated ? '[GEN] ' : ''}{p.name}
            </option>
          ))}
        </select>

        {/* Standard filter */}
        <div className="flex gap-1">
          {(['ALL', 'DO-178C', 'DO-254'] as const).map(f => (
            <button key={f} onClick={() => setStdFilter(f)}
              className="px-2.5 py-1 rounded-lg text-xs font-bold transition-all"
              style={{
                backgroundColor: stdFilter === f ? '#1e3a8a' : '#0b1120',
                color: stdFilter === f ? '#93c5fd' : '#64748b',
                border: '1px solid ' + (stdFilter === f ? '#2563eb' : '#1a2744'),
              }}>
              {f}
            </button>
          ))}
        </div>

        {/* Status filter */}
        <div className="flex gap-1">
          {(['ALL', 'approved', 'in-review', 'pending'] as const).map(f => (
            <button key={f} onClick={() => setStatFilter(f)}
              className="px-2.5 py-1 rounded-lg text-xs font-bold capitalize transition-all"
              style={{
                backgroundColor: statFilter === f ? '#1e3a8a' : '#0b1120',
                color: statFilter === f ? '#93c5fd' : '#64748b',
                border: '1px solid ' + (statFilter === f ? '#2563eb' : '#1a2744'),
              }}>
              {f === 'ALL' ? 'All Status' : f}
            </button>
          ))}
        </div>
      </div>

      {/* Table */}
      <div className="flex-1 overflow-auto">
        <table className="w-full text-xs">
          <thead style={{ position: 'sticky', top: 0, backgroundColor: 'rgba(5,15,40,0.85)', backdropFilter: 'blur(8px)', zIndex: 1 }}>
            <tr>
              {['PROJECT', 'DOC ID', 'TITLE', 'STANDARD', 'DAL', 'STATUS', 'ACTIONS'].map(col => (
                <th key={col} className="text-left px-4 py-2.5 font-bold uppercase tracking-wider border-b"
                  style={{ borderColor: '#1a2744', color: '#334155', fontSize: 9 }}>
                  {col}
                </th>
              ))}
            </tr>
          </thead>
          <tbody>
            {filtered.length === 0 ? (
              <tr>
                <td colSpan={7} className="px-4 py-8 text-center text-xs" style={{ color: '#334155' }}>
                  No documents match your filters
                </td>
              </tr>
            ) : filtered.map((entry, i) => {
              const sc  = STATUS_CONFIG[entry.status]
              const uid = entry.project.id + '_' + entry.id
              return (
                <tr key={uid + i} className="border-b transition-colors" style={{ borderColor: '#0d1424' }}
                  onMouseEnter={e => (e.currentTarget as HTMLElement).style.backgroundColor = 'rgba(13,26,42,0.6)'}
                  onMouseLeave={e => (e.currentTarget as HTMLElement).style.backgroundColor = 'transparent'}>

                  {/* Project */}
                  <td className="px-4 py-2.5" style={{ maxWidth: 160 }}>
                    <div className="flex items-center gap-1.5">
                      <FolderOpen size={10} style={{ color: '#60a5fa', flexShrink: 0 }}/>
                      <span className="truncate font-semibold" style={{ color: '#93c5fd', fontSize: 11 }}>
                        {entry.project.name}
                      </span>
                    </div>
                    <div className="flex items-center gap-1 mt-0.5">
                      <span style={{ color: '#334155', fontSize: 9 }}>{entry.project.dal}</span>
                      {entry.project.isGenerated && (
                        <span className="px-1 rounded font-bold" style={{ backgroundColor: '#1e3a8a33', color: '#60a5fa', fontSize: 8 }}>GEN</span>
                      )}
                    </div>
                  </td>

                  {/* Doc ID */}
                  <td className="px-4 py-2.5 font-mono font-bold" style={{ color: '#60a5fa' }}>{entry.id}</td>

                  {/* Title */}
                  <td className="px-4 py-2.5 text-gray-300" style={{ maxWidth: 200 }}>
                    <div className="truncate">{entry.title}</div>
                  </td>

                  {/* Standard */}
                  <td className="px-4 py-2.5">
                    <span className="px-2 py-0.5 rounded font-bold"
                      style={{ backgroundColor: '#1e3a8a22', color: '#60a5fa', fontSize: 9 }}>
                      {entry.standard}
                    </span>
                  </td>

                  {/* DAL */}
                  <td className="px-4 py-2.5 font-mono font-bold" style={{ color: '#f59e0b', fontSize: 11 }}>
                    {entry.project.dal}
                  </td>

                  {/* Status */}
                  <td className="px-4 py-2.5">
                    <div className="flex items-center gap-1.5" style={{ color: sc.color }}>
                      {sc.icon}
                      <span style={{ fontSize: 9 }}>{sc.label}</span>
                    </div>
                  </td>

                  {/* Actions */}
                  <td className="px-4 py-2.5">
                    <div className="flex gap-2 items-center relative">
                      <button title="View"
                        onClick={() => setViewEntry(entry)}
                        className="flex items-center gap-1 px-2 py-1 rounded-lg text-xs transition-all"
                        style={{ color: '#60a5fa', backgroundColor: '#1e3a8a11', border: '1px solid #1e3a8a33' }}
                        onMouseEnter={e => (e.currentTarget as HTMLElement).style.backgroundColor = '#1e3a8a33'}
                        onMouseLeave={e => (e.currentTarget as HTMLElement).style.backgroundColor = '#1e3a8a11'}>
                        <Eye size={11}/> View
                      </button>
                      <div className="relative">
                        <button title="Download"
                          onClick={() => setDownloadId(downloadId === uid ? null : uid)}
                          className="flex items-center gap-1 px-2 py-1 rounded-lg text-xs transition-all"
                          style={{ color: '#94a3b8', backgroundColor: '#0b1120', border: '1px solid #1a2744' }}
                          onMouseEnter={e => (e.currentTarget as HTMLElement).style.backgroundColor = '#1a2744'}
                          onMouseLeave={e => (e.currentTarget as HTMLElement).style.backgroundColor = '#0b1120'}>
                          <Download size={11}/> Download
                        </button>
                        {downloadId === uid && (
                          <DownloadMenu entry={entry} onClose={() => setDownloadId(null)}/>
                        )}
                      </div>
                    </div>
                  </td>

                </tr>
              )
            })}
          </tbody>
        </table>
      </div>

      {/* DocViewer portal */}
      {viewEntry && createPortal(
        <DocViewer
          docId={viewEntry.id} docTitle={viewEntry.title} version="v1.0"
          project={viewEntry.project.name} aircraft={viewEntry.project.aircraft || 'Aircraft TBD'}
          dal={viewEntry.project.dal} standard={viewEntry.standard}
          org={viewEntry.project.org || 'Data Patterns (India) Limited'}
          authority={viewEntry.project.certAuthority || 'CEMILAC'}
          status={STATUS_CONFIG[viewEntry.status].label}
          statusColor={STATUS_CONFIG[viewEntry.status].color}
          onClose={() => setViewEntry(null)}
        />,
        document.body
      )}
    </div>
  )
}
