/**
 * ProjectDetailPage -- project detail with full document map + clickable document viewer.
 */
import { useState, useCallback } from 'react'
import { ArrowLeft, CheckCircle2, Clock, AlertTriangle, FileText, Lock, Eye, Play, CheckCheck } from 'lucide-react'
import { DocViewer } from './DocViewer'
import { useGeneratedProjectsStore } from '../../../store/generatedProjectsStore'
import { DOC_TITLES } from '../../../types/document'

type DocStatus = 'approved' | 'in-review' | 'pending' | 'at-risk' | 'locked'

interface ProjectDoc {
  id: string
  title: string
  status: DocStatus
  version: string
  lastUpdated: string
  assignee: string
  compliance: number
  notes?: string
}

interface ProjectData {
  id: string
  name: string
  standard: string
  dal: string
  status: string
  progress: number
  aircraft: string
  org: string
  certAuthority: string
  startDate: string
  targetDate: string
  description: string
  docs: ProjectDoc[]
}

const STATUS_CFG: Record<DocStatus, { color: string; bg: string; label: string; icon: React.ReactNode }> = {
  approved:    { color: '#00d97e', bg: '#062a14', label: 'Approved',   icon: <CheckCircle2 size={11}/> },
  'in-review': { color: '#f59e0b', bg: '#2a1a04', label: 'In Review',  icon: <Clock size={11}/> },
  pending:     { color: '#60a5fa', bg: '#0d1e3a', label: 'Pending',    icon: <Clock size={11}/> },
  'at-risk':   { color: '#ef4444', bg: '#2a0404', label: 'At Risk',    icon: <AlertTriangle size={11}/> },
  locked:      { color: '#a78bfa', bg: '#1a0d3a', label: 'Locked',     icon: <Lock size={11}/> },
}

export const PROJECT_DATA: Record<string, ProjectData> = {
  P001: {
    id: 'P001', name: 'Flight Management System v4.2', standard: 'DO-178C', dal: 'DAL-A',
    status: 'active', progress: 78, aircraft: 'Commercial Airliner A320-NEO',
    org: 'Data Patterns (India) Limited', certAuthority: 'DGCA / EASA',
    startDate: 'Jan 2024', targetDate: 'Aug 2025',
    description: 'Full-lifecycle DO-178C certification for the next-generation Flight Management System. Covers route planning, navigation, performance computation, and FMCS integration at DAL-A.',
    docs: [
      { id: 'PSAC',  title: 'Plan for Software Aspects of Certification',  status: 'approved',   version: 'v3.2', lastUpdated: '2 days ago',  assignee: 'R. Sharma',  compliance: 100 },
      { id: 'SDP',   title: 'Software Development Plan',                    status: 'approved',   version: 'v2.1', lastUpdated: '5 days ago',  assignee: 'K. Patel',   compliance: 100 },
      { id: 'SVP',   title: 'Software Verification Plan',                   status: 'in-review',  version: 'v1.8', lastUpdated: '2 hours ago', assignee: 'A. Kumar',   compliance: 87, notes: 'Peer review in progress -- section 6.3 needs update' },
      { id: 'SQAP',  title: 'Software Quality Assurance Plan',              status: 'approved',   version: 'v2.0', lastUpdated: '1 week ago',  assignee: 'M. Singh',   compliance: 100 },
      { id: 'SCMP',  title: 'Software Configuration Management Plan',       status: 'approved',   version: 'v1.5', lastUpdated: '1 week ago',  assignee: 'V. Nair',    compliance: 100 },
      { id: 'SRS',   title: 'Software Requirements Specification',          status: 'approved',   version: 'v4.0', lastUpdated: '3 days ago',  assignee: 'R. Sharma',  compliance: 98 },
      { id: 'SDS',   title: 'Software Design Specification',                status: 'in-review',  version: 'v2.3', lastUpdated: '1 hour ago',  assignee: 'A. Kumar',   compliance: 91, notes: 'Architecture review ongoing -- partition isolation TBD' },
      { id: 'SCS',   title: 'Software Construction Specification',          status: 'pending',    version: '--',   lastUpdated: '--',          assignee: 'K. Patel',   compliance: 0 },
      { id: 'SAS',   title: 'Software Accomplishment Summary',              status: 'pending',    version: '--',   lastUpdated: '--',          assignee: 'R. Sharma',  compliance: 0 },
      { id: 'SECI',  title: 'Software End Item Configuration Index',        status: 'pending',    version: '--',   lastUpdated: '--',          assignee: 'V. Nair',    compliance: 0 },
      { id: 'SCI',   title: 'Software Configuration Index',                 status: 'pending',    version: '--',   lastUpdated: '--',          assignee: 'M. Singh',   compliance: 0 },
      { id: 'IVVR',  title: 'Integration, Verification, Validation Report', status: 'pending',    version: '--',   lastUpdated: '--',          assignee: 'A. Kumar',   compliance: 0 },
    ],
  },
  P002: {
    id: 'P002', name: 'Autopilot Control Module', standard: 'DO-178C', dal: 'DAL-B',
    status: 'review', progress: 92, aircraft: 'Regional Jet ERJ-175',
    org: 'Data Patterns (India) Limited', certAuthority: 'ANAC / FAA',
    startDate: 'Mar 2023', targetDate: 'Jun 2025',
    description: 'Autopilot engage/disengage control software for regional jet platform. Includes lateral and vertical mode logic, flight director coupling, and autothrottle interface at DAL-B.',
    docs: [
      { id: 'PSAC',  title: 'Plan for Software Aspects of Certification',  status: 'approved',   version: 'v4.0', lastUpdated: '2 months ago', assignee: 'P. Gupta',  compliance: 100 },
      { id: 'SDP',   title: 'Software Development Plan',                    status: 'approved',   version: 'v3.1', lastUpdated: '2 months ago', assignee: 'S. Rao',    compliance: 100 },
      { id: 'SVP',   title: 'Software Verification Plan',                   status: 'approved',   version: 'v3.0', lastUpdated: '1 month ago',  assignee: 'T. Reddy',  compliance: 100 },
      { id: 'SQAP',  title: 'Software Quality Assurance Plan',              status: 'approved',   version: 'v2.2', lastUpdated: '1 month ago',  assignee: 'P. Gupta',  compliance: 100 },
      { id: 'SCMP',  title: 'Software Configuration Management Plan',       status: 'approved',   version: 'v2.0', lastUpdated: '1 month ago',  assignee: 'S. Rao',    compliance: 100 },
      { id: 'SRS',   title: 'Software Requirements Specification',          status: 'approved',   version: 'v5.1', lastUpdated: '3 weeks ago',  assignee: 'T. Reddy',  compliance: 99 },
      { id: 'SDS',   title: 'Software Design Specification',                status: 'approved',   version: 'v4.0', lastUpdated: '3 weeks ago',  assignee: 'S. Rao',    compliance: 99 },
      { id: 'SCS',   title: 'Software Construction Specification',          status: 'approved',   version: 'v2.0', lastUpdated: '1 month ago',  assignee: 'T. Reddy',  compliance: 100 },
      { id: 'SAS',   title: 'Software Accomplishment Summary',              status: 'in-review',  version: 'v1.0', lastUpdated: '2 days ago',   assignee: 'P. Gupta',  compliance: 88, notes: 'Awaiting IVVR closure before finalisation' },
      { id: 'SECI',  title: 'Software End Item Configuration Index',        status: 'in-review',  version: 'v1.0', lastUpdated: '3 days ago',   assignee: 'S. Rao',    compliance: 90, notes: 'Pending final build checksums' },
      { id: 'SCI',   title: 'Software Configuration Index',                 status: 'in-review',  version: 'v2.1', lastUpdated: '1 day ago',    assignee: 'T. Reddy',  compliance: 92, notes: 'Final items list under DER review' },
      { id: 'IVVR',  title: 'Integration, Verification, Validation Report', status: 'in-review',  version: 'v2.0', lastUpdated: '1 day ago',    assignee: 'P. Gupta',  compliance: 94, notes: 'Final DER review -- minor findings to close' },
    ],
  },
  P003: {
    id: 'P003', name: 'TCAS II Integration', standard: 'DO-254', dal: 'DAL-B',
    status: 'at-risk', progress: 45, aircraft: 'Business Jet Gulfstream G700',
    org: 'Data Patterns (India) Limited', certAuthority: 'FAA',
    startDate: 'Jul 2024', targetDate: 'Dec 2025',
    description: 'Traffic Collision Avoidance System hardware integration. Custom FPGA design for transponder control, threat detection logic, and advisory display interface per DO-254 DAL-B.',
    docs: [
      { id: 'PHAC',  title: 'Plan for Hardware Aspects of Certification',   status: 'approved',  version: 'v1.2', lastUpdated: '3 weeks ago', assignee: 'D. Mehta',  compliance: 100 },
      { id: 'HDP',   title: 'Hardware Development Plan',                    status: 'in-review', version: 'v1.1', lastUpdated: '3 days ago',  assignee: 'R. Iyer',   compliance: 72, notes: 'CRITICAL: Tool qualification evidence missing for synthesis tool' },
      { id: 'HVVP',  title: 'Hardware Verification & Validation Plan',      status: 'at-risk',   version: 'v0.9', lastUpdated: '1 week ago',  assignee: 'D. Mehta',  compliance: 41, notes: 'CRITICAL: Functional simulation coverage below 70% threshold' },
      { id: 'HCMP',  title: 'Hardware Configuration Management Plan',       status: 'pending',   version: '--',   lastUpdated: '--',          assignee: 'R. Iyer',   compliance: 0 },
      { id: 'HQAP',  title: 'Hardware Quality Assurance Plan',              status: 'in-review', version: 'v0.8', lastUpdated: '5 days ago',  assignee: 'D. Mehta',  compliance: 65, notes: 'First issue -- QA review comments pending' },
      { id: 'HRS',   title: 'Hardware Requirements Specification',          status: 'approved',  version: 'v1.0', lastUpdated: '1 month ago', assignee: 'R. Iyer',   compliance: 100 },
      { id: 'HDS',   title: 'Hardware Design Specification',                status: 'in-review', version: 'v0.5', lastUpdated: '4 days ago',  assignee: 'D. Mehta',  compliance: 55, notes: 'Block diagram review -- partition boundary concerns' },
      { id: 'HAS',   title: 'Hardware Accomplishment Summary',              status: 'pending',   version: '--',   lastUpdated: '--',          assignee: 'D. Mehta',  compliance: 0 },
      { id: 'HECI',  title: 'Hardware End Item Configuration Index',        status: 'pending',   version: '--',   lastUpdated: '--',          assignee: 'R. Iyer',   compliance: 0 },
      { id: 'HCI',   title: 'Hardware Configuration Index',                 status: 'pending',   version: '--',   lastUpdated: '--',          assignee: 'D. Mehta',  compliance: 0 },
    ],
  },
  P004: {
    id: 'P004', name: 'Ground Proximity Warning System', standard: 'DO-178C', dal: 'DAL-C',
    status: 'complete', progress: 100, aircraft: 'Turboprop ATR-72',
    org: 'Data Patterns (India) Limited', certAuthority: 'DGCA',
    startDate: 'Jan 2023', targetDate: 'Mar 2025',
    description: 'GPWS software providing terrain awareness and visual/aural warnings. Successfully certified under DO-178C DAL-C. All artifacts delivered and final DGCA Type Certificate received.',
    docs: [
      { id: 'PSAC',  title: 'Plan for Software Aspects of Certification',  status: 'locked', version: 'v2.1', lastUpdated: '3 months ago', assignee: 'N. Joshi',  compliance: 100 },
      { id: 'SDP',   title: 'Software Development Plan',                    status: 'locked', version: 'v2.0', lastUpdated: '3 months ago', assignee: 'B. Pillai', compliance: 100 },
      { id: 'SVP',   title: 'Software Verification Plan',                   status: 'locked', version: 'v2.0', lastUpdated: '3 months ago', assignee: 'N. Joshi',  compliance: 100 },
      { id: 'SQAP',  title: 'Software Quality Assurance Plan',              status: 'locked', version: 'v1.5', lastUpdated: '3 months ago', assignee: 'B. Pillai', compliance: 100 },
      { id: 'SCMP',  title: 'Software Configuration Management Plan',       status: 'locked', version: 'v1.2', lastUpdated: '3 months ago', assignee: 'N. Joshi',  compliance: 100 },
      { id: 'SRS',   title: 'Software Requirements Specification',          status: 'locked', version: 'v3.0', lastUpdated: '4 months ago', assignee: 'B. Pillai', compliance: 100 },
      { id: 'SDS',   title: 'Software Design Specification',                status: 'locked', version: 'v2.5', lastUpdated: '4 months ago', assignee: 'N. Joshi',  compliance: 100 },
      { id: 'SCS',   title: 'Software Construction Specification',          status: 'locked', version: 'v1.5', lastUpdated: '4 months ago', assignee: 'B. Pillai', compliance: 100 },
      { id: 'SAS',   title: 'Software Accomplishment Summary',              status: 'locked', version: 'v1.0', lastUpdated: '5 months ago', assignee: 'N. Joshi',  compliance: 100 },
      { id: 'SECI',  title: 'Software End Item Configuration Index',        status: 'locked', version: 'v1.0', lastUpdated: '5 months ago', assignee: 'B. Pillai', compliance: 100 },
      { id: 'SCI',   title: 'Software Configuration Index',                 status: 'locked', version: 'v2.1', lastUpdated: '5 months ago', assignee: 'N. Joshi',  compliance: 100 },
      { id: 'IVVR',  title: 'Integration, Verification, Validation Report', status: 'locked', version: 'v1.0', lastUpdated: '5 months ago', assignee: 'B. Pillai', compliance: 100 },
    ],
  },
  P005: {
    id: 'P005', name: 'Navigation Display Software', standard: 'DO-178C', dal: 'DAL-B',
    status: 'active', progress: 62, aircraft: 'Military Transport C-295',
    org: 'Data Patterns (India) Limited', certAuthority: 'CEMILAC',
    startDate: 'Oct 2024', targetDate: 'Feb 2026',
    description: 'Primary Flight Display and Navigation Display software for military transport aircraft. Displays navigation data, terrain, weather, and traffic on multi-function displays.',
    docs: [
      { id: 'PSAC',  title: 'Plan for Software Aspects of Certification',  status: 'approved',  version: 'v1.5', lastUpdated: '1 month ago', assignee: 'C. Varma',  compliance: 100 },
      { id: 'SDP',   title: 'Software Development Plan',                    status: 'approved',  version: 'v1.3', lastUpdated: '1 month ago', assignee: 'H. Mishra', compliance: 100 },
      { id: 'SVP',   title: 'Software Verification Plan',                   status: 'in-review', version: 'v1.1', lastUpdated: '3 days ago',  assignee: 'C. Varma',  compliance: 79, notes: 'Independence review ongoing -- DER comment response pending' },
      { id: 'SQAP',  title: 'Software Quality Assurance Plan',              status: 'approved',  version: 'v1.0', lastUpdated: '6 weeks ago', assignee: 'H. Mishra', compliance: 100 },
      { id: 'SCMP',  title: 'Software Configuration Management Plan',       status: 'approved',  version: 'v1.0', lastUpdated: '6 weeks ago', assignee: 'C. Varma',  compliance: 100 },
      { id: 'SRS',   title: 'Software Requirements Specification',          status: 'in-review', version: 'v2.0', lastUpdated: '1 day ago',   assignee: 'H. Mishra', compliance: 83, notes: '8 traceability gaps identified -- under resolution' },
      { id: 'SDS',   title: 'Software Design Specification',                status: 'pending',   version: '--',   lastUpdated: '--',          assignee: 'C. Varma',  compliance: 0 },
      { id: 'SCS',   title: 'Software Construction Specification',          status: 'pending',   version: '--',   lastUpdated: '--',          assignee: 'H. Mishra', compliance: 0 },
      { id: 'SAS',   title: 'Software Accomplishment Summary',              status: 'pending',   version: '--',   lastUpdated: '--',          assignee: 'H. Mishra', compliance: 0 },
      { id: 'SECI',  title: 'Software End Item Configuration Index',        status: 'pending',   version: '--',   lastUpdated: '--',          assignee: 'C. Varma',  compliance: 0 },
      { id: 'SCI',   title: 'Software Configuration Index',                 status: 'pending',   version: '--',   lastUpdated: '--',          assignee: 'H. Mishra', compliance: 0 },
      { id: 'IVVR',  title: 'Integration, Verification, Validation Report', status: 'pending',   version: '--',   lastUpdated: '--',          assignee: 'C. Varma',  compliance: 0 },
    ],
  },
}

interface Props {
  projectId: string
  onBack: () => void
  onNewProject?: () => void
}

interface ViewerState {
  docId: string
  docTitle: string
  version: string
  status: string
  statusColor: string
}

export function ProjectDetailPage({ projectId, onBack, onNewProject }: Props) {
  const [activeTab, setActiveTab]       = useState<'documents' | 'overview'>('documents')
  const [viewerDoc, setViewerDoc]       = useState<ViewerState | null>(null)
  const [localStatus, setLocalStatus]   = useState<Record<string, DocStatus>>({})
  const generatedProjects = useGeneratedProjectsStore(s => s.projects)
  const markDocApproved   = useGeneratedProjectsStore(s => s.markDocApproved)

  // Try static data first; fall back to generated project store
  const staticProject = PROJECT_DATA[projectId]
  const genProject = generatedProjects.find(p => p.id === projectId)

  const project: ProjectData | undefined = staticProject ?? (genProject ? {
    id: genProject.id,
    name: genProject.name,
    standard: genProject.standard,
    dal: genProject.dal,
    status: genProject.status,
    progress: genProject.progress,
    aircraft: genProject.aircraft,
    org: genProject.org,
    certAuthority: genProject.certAuthority,
    startDate: 'Just now',
    targetDate: 'TBD',
    description: `Generated ${genProject.standard} certification documentation package at ${genProject.dal}.`,
    docs: genProject.docs.map(docId => {
      const isApproved  = genProject.approvedDocs.includes(docId)
      const isReviewed  = (genProject.reviewedDocs ?? []).includes(docId)
      const docStatus: DocStatus = isApproved ? 'approved' : isReviewed ? 'in-review' : 'pending'
      return {
        id:          docId,
        title:       DOC_TITLES[docId] ?? docId,
        status:      docStatus,
        version:     isApproved ? 'v1.0' : isReviewed ? 'Draft' : '--',
        lastUpdated: isApproved || isReviewed ? 'Just now' : '--',
        assignee:    genProject.org.split(' ')[0] ?? '--',
        compliance:  isApproved ? 100 : isReviewed ? 75 : 0,
      }
    }),
  } : undefined)

  if (!project) return null

  const effectiveDocs = project.docs.map(d => ({ ...d, status: (localStatus[d.id] ?? d.status) as DocStatus }))
  const approved = effectiveDocs.filter(d => d.status === 'approved' || d.status === 'locked').length
  const atRisk   = effectiveDocs.filter(d => d.status === 'at-risk').length
  const inReview = effectiveDocs.filter(d => d.status === 'in-review').length
  const pending  = effectiveDocs.filter(d => d.status === 'pending').length

  const overallColor =
    project.status === 'complete'  ? '#a78bfa' :
    project.status === 'at-risk'   ? '#ef4444' :
    project.status === 'review'    ? '#f59e0b' : '#00d97e'

  const openViewer = (doc: ProjectDoc) => {
    const effectiveStatus = localStatus[doc.id] ?? doc.status
    const cfg = STATUS_CFG[effectiveStatus]
    setViewerDoc({ docId: doc.id, docTitle: doc.title, version: doc.version === '--' ? 'Draft' : doc.version, status: cfg.label, statusColor: cfg.color })
  }

  const approveDoc = useCallback((docId: string) => {
    setLocalStatus(prev => ({ ...prev, [docId]: 'approved' }))
    if (genProject) {
      markDocApproved(projectId, docId)
    }
  }, [genProject, markDocApproved, projectId])

  return (
    <div className="flex flex-col h-full overflow-hidden" style={{ backgroundColor: '#070c1a' }}>

      {/* Header */}
      <div className="flex items-center gap-3 px-6 py-3 border-b flex-shrink-0" style={{ borderColor: '#1a2744', backgroundColor: '#0a1020' }}>
        <button onClick={onBack}
          className="flex items-center gap-1.5 text-xs transition-colors px-2 py-1 rounded-lg"
          style={{ color: '#64748b', backgroundColor: '#0d1424' }}
          onMouseEnter={e => (e.currentTarget as HTMLElement).style.color = '#fff'}
          onMouseLeave={e => (e.currentTarget as HTMLElement).style.color = '#64748b'}
        >
          <ArrowLeft size={12}/> Projects
        </button>
        <div className="h-4 w-px" style={{ backgroundColor: '#1a2744' }}/>
        <span className="text-xs font-mono text-gray-600">{project.id}</span>
        <span className="text-xs font-bold px-2 py-0.5 rounded" style={{ backgroundColor: '#1e3a8a22', color: '#60a5fa', fontSize: 9 }}>{project.standard}</span>
        <span className="text-xs font-bold px-2 py-0.5 rounded" style={{ backgroundColor: '#1a0d3a22', color: '#a78bfa', fontSize: 9 }}>{project.dal}</span>
        <div className="flex-1 text-sm font-black text-white truncate">{project.name}</div>
        <div className="flex items-center gap-1.5 px-3 py-1.5 rounded-xl border flex-shrink-0"
          style={{ borderColor: overallColor+'44', backgroundColor: overallColor+'11' }}>
          <div className="w-1.5 h-1.5 rounded-full animate-pulse" style={{ backgroundColor: overallColor }}/>
          <span className="text-xs font-bold" style={{ color: overallColor }}>{project.progress}% COMPLETE</span>
        </div>
      </div>

      {/* Stats strip */}
      <div className="flex gap-2 px-6 py-2 border-b flex-shrink-0 overflow-x-auto" style={{ borderColor: '#1a2744' }}>
        {[
          { label: 'Total',     value: project.docs.length,                         color: '#60a5fa' },
          { label: 'Approved',  value: approved,                                     color: '#00d97e' },
          { label: 'In Review', value: inReview,                                     color: '#f59e0b' },
          { label: 'At Risk',   value: atRisk,                                       color: '#ef4444' },
          { label: 'Pending',   value: pending,                                      color: '#475569' },
          { label: 'Aircraft',  value: project.aircraft.split(' ').slice(0,2).join(' '), color: '#a78bfa' },
          { label: 'Authority', value: project.certAuthority,                        color: '#38bdf8' },
        ].map(s => (
          <div key={s.label} className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg border flex-shrink-0 text-xs"
            style={{ borderColor: '#1a2744', backgroundColor: '#0d1424' }}>
            <span style={{ color: '#475569' }}>{s.label}</span>
            <span className="font-bold" style={{ color: s.color }}>{s.value}</span>
          </div>
        ))}
      </div>

      {/* Tabs */}
      <div className="flex gap-1 px-6 pt-2 border-b flex-shrink-0" style={{ borderColor: '#1a2744' }}>
        {(['documents','overview'] as const).map(tab => (
          <button key={tab} onClick={() => setActiveTab(tab)}
            className="px-4 py-2 text-xs font-bold uppercase tracking-wider transition-all"
            style={{
              color: activeTab === tab ? '#60a5fa' : '#475569',
              borderBottom: activeTab === tab ? '2px solid #2563eb' : '2px solid transparent',
              backgroundColor: 'transparent',
            }}>
            {tab === 'documents' ? `Documents (${project.docs.length})` : 'Project Overview'}
          </button>
        ))}
      </div>

      {/* Content */}
      <div className="flex-1 overflow-y-auto px-6 py-4">

        {/* DOCUMENTS TAB */}
        {activeTab === 'documents' && (
          <div className="space-y-2">
            {/* Progress bar */}
            <div className="flex items-center gap-3 mb-4 p-3 rounded-xl border" style={{ borderColor: '#1a2744', backgroundColor: '#0d1424' }}>
              <div className="flex-1">
                <div className="flex justify-between text-xs mb-1.5">
                  <span className="text-gray-500">Overall Compliance Progress</span>
                  <span className="font-mono font-bold" style={{ color: overallColor }}>{project.progress}%</span>
                </div>
                <div className="h-2 rounded-full overflow-hidden" style={{ backgroundColor: '#1a2744' }}>
                  <div className="h-full rounded-full transition-all"
                    style={{ width: `${project.progress}%`, background: `linear-gradient(90deg,#2563eb,${overallColor})` }}/>
                </div>
              </div>
            </div>

            {/* Column headers */}
            <div className="flex items-center gap-3 px-4 pb-1 text-xs font-bold uppercase tracking-wider" style={{ color: '#334155', fontSize: 9 }}>
              <div style={{ width: 32 }}/>
              <div style={{ width: 52 }}>ID</div>
              <div className="flex-1">Document Title</div>
              <div style={{ width: 80 }}>Compliance</div>
              <div style={{ width: 80 }}>Version / Owner</div>
              <div style={{ width: 90 }}>Status</div>
              <div style={{ width: 80 }}/>
            </div>

            {project.docs.map(doc => {
              const effectiveStatus = (localStatus[doc.id] ?? doc.status) as DocStatus
              const cfg        = STATUS_CFG[effectiveStatus]
              const canView    = effectiveStatus !== 'pending'
              const canApprove = effectiveStatus === 'in-review' || effectiveStatus === 'at-risk'
              return (
                <div key={doc.id}
                  className="flex items-center gap-3 px-4 py-3 rounded-xl border transition-all"
                  style={{ borderColor: '#1a2744', backgroundColor: '#0d1424' }}
                  onMouseEnter={e => (e.currentTarget as HTMLElement).style.borderColor = cfg.color+'44'}
                  onMouseLeave={e => (e.currentTarget as HTMLElement).style.borderColor = '#1a2744'}
                >
                  {/* Doc icon */}
                  <div className="w-8 h-8 rounded-lg flex items-center justify-center flex-shrink-0"
                    style={{ backgroundColor: cfg.bg, border: `1px solid ${cfg.color}44` }}>
                    <FileText size={13} style={{ color: cfg.color }}/>
                  </div>

                  {/* ID */}
                  <div style={{ width: 52, flexShrink: 0 }}>
                    <span className="text-xs font-mono font-black" style={{ color: cfg.color }}>{doc.id}</span>
                  </div>

                  {/* Title + notes */}
                  <div className="flex-1 min-w-0">
                    <div className="text-xs text-white font-medium truncate">{doc.title}</div>
                    {effectiveStatus === 'pending' ? (
                      <div className="text-xs mt-0.5 truncate" style={{ color: '#3b82f688', fontSize: 10 }}>
                        Not yet generated -- click to generate
                      </div>
                    ) : doc.notes ? (
                      <div className="text-xs mt-0.5 truncate" style={{ color: effectiveStatus === 'at-risk' ? '#ef444499' : '#64748b', fontSize: 10 }}>
                        {effectiveStatus === 'at-risk' && '! '}{doc.notes}
                      </div>
                    ) : null}
                  </div>

                  {/* Compliance bar */}
                  <div style={{ width: 80, flexShrink: 0 }}>
                    {doc.compliance > 0 ? (
                      <>
                        <div className="flex justify-between mb-0.5" style={{ fontSize: 9 }}>
                          <span style={{ color: '#475569' }}>Compliance</span>
                          <span style={{ color: cfg.color }}>{doc.compliance}%</span>
                        </div>
                        <div className="h-1 rounded-full overflow-hidden" style={{ backgroundColor: '#1a2744' }}>
                          <div className="h-full rounded-full" style={{ width: `${doc.compliance}%`, backgroundColor: cfg.color }}/>
                        </div>
                      </>
                    ) : (
                      <span style={{ color: '#334155', fontSize: 10 }}>--</span>
                    )}
                  </div>

                  {/* Version / assignee */}
                  <div style={{ width: 80, flexShrink: 0 }} className="text-right">
                    <div className="font-mono" style={{ color: '#475569', fontSize: 9 }}>{doc.version}</div>
                    <div style={{ color: '#334155', fontSize: 9 }}>{doc.assignee}</div>
                  </div>

                  {/* Status badge */}
                  <div className="flex items-center gap-1 px-2.5 py-1 rounded-lg border flex-shrink-0"
                    style={{ width: 90, borderColor: cfg.color+'33', backgroundColor: cfg.bg }}>
                    <span style={{ color: cfg.color }}>{cfg.icon}</span>
                    <span className="text-xs font-bold" style={{ color: cfg.color, fontSize: 9 }}>{cfg.label}</span>
                  </div>

                  {/* View / Approve / Generate buttons */}
                  <div className="flex items-center gap-1 flex-shrink-0" style={{ width: 80 }}>
                    {canView && (
                      <button
                        onClick={() => openViewer(doc)}
                        className="flex items-center justify-center w-8 h-8 rounded-lg transition-all"
                        style={{ backgroundColor: '#0a1628', border: '1px solid #1a2744', color: '#475569' }}
                        onMouseEnter={e => { (e.currentTarget as HTMLElement).style.backgroundColor = '#1e3a8a'; (e.currentTarget as HTMLElement).style.color = '#93c5fd'; (e.currentTarget as HTMLElement).style.borderColor = '#2563eb' }}
                        onMouseLeave={e => { (e.currentTarget as HTMLElement).style.backgroundColor = '#0a1628'; (e.currentTarget as HTMLElement).style.color = '#475569'; (e.currentTarget as HTMLElement).style.borderColor = '#1a2744' }}
                        title="View document"
                      >
                        <Eye size={12}/>
                      </button>
                    )}
                    {canApprove && (
                      <button
                        onClick={() => approveDoc(doc.id)}
                        className="flex items-center justify-center w-8 h-8 rounded-lg transition-all"
                        style={{ backgroundColor: '#062a14', border: '1px solid #00d97e44', color: '#00d97e' }}
                        onMouseEnter={e => { (e.currentTarget as HTMLElement).style.backgroundColor = '#00d97e'; (e.currentTarget as HTMLElement).style.color = '#fff'; (e.currentTarget as HTMLElement).style.borderColor = '#00d97e' }}
                        onMouseLeave={e => { (e.currentTarget as HTMLElement).style.backgroundColor = '#062a14'; (e.currentTarget as HTMLElement).style.color = '#00d97e'; (e.currentTarget as HTMLElement).style.borderColor = '#00d97e44' }}
                        title="Approve document"
                      >
                        <CheckCheck size={12}/>
                      </button>
                    )}
                    {!canView && effectiveStatus === 'pending' && (
                      <button
                        onClick={() => onNewProject?.()}
                        className="flex items-center justify-center w-8 h-8 rounded-lg transition-all"
                        style={{ backgroundColor: '#0d1e38', border: '1px solid #1e3a8a44', color: '#3b82f6' }}
                        onMouseEnter={e => { (e.currentTarget as HTMLElement).style.backgroundColor = '#1e3a8a'; (e.currentTarget as HTMLElement).style.color = '#fff'; (e.currentTarget as HTMLElement).style.borderColor = '#3b82f6' }}
                        onMouseLeave={e => { (e.currentTarget as HTMLElement).style.backgroundColor = '#0d1e38'; (e.currentTarget as HTMLElement).style.color = '#3b82f6'; (e.currentTarget as HTMLElement).style.borderColor = '#1e3a8a44' }}
                        title="Generate this document"
                      >
                        <Play size={11} fill="currentColor"/>
                      </button>
                    )}
                  </div>
                </div>
              )
            })}
          </div>
        )}

        {/* OVERVIEW TAB */}
        {activeTab === 'overview' && (
          <div className="grid gap-4" style={{ gridTemplateColumns: '1fr 1fr' }}>
            {[
              { label: 'Project Name',           value: project.name,          color: '#60a5fa' },
              { label: 'Certification Standard', value: project.standard,      color: '#a78bfa' },
              { label: 'Design Assurance Level', value: project.dal,           color: '#00d97e' },
              { label: 'Certifying Authority',   value: project.certAuthority, color: '#f59e0b' },
              { label: 'Start Date',             value: project.startDate,     color: '#38bdf8' },
              { label: 'Target Date',            value: project.targetDate,    color: '#38bdf8' },
              { label: 'Aircraft Platform',      value: project.aircraft,      color: '#60a5fa' },
              { label: 'Organisation',           value: project.org,           color: '#64748b' },
            ].map(item => (
              <div key={item.label} className="flex items-start gap-3 p-4 rounded-xl border" style={{ borderColor: '#1a2744', backgroundColor: '#0d1424' }}>
                <div className="w-2 h-2 rounded-full mt-1.5 flex-shrink-0" style={{ backgroundColor: item.color }}/>
                <div>
                  <div className="text-xs mb-0.5" style={{ color: '#475569', fontSize: 10 }}>{item.label}</div>
                  <div className="text-sm font-bold text-white">{item.value}</div>
                </div>
              </div>
            ))}
            <div className="col-span-2 p-4 rounded-xl border" style={{ borderColor: '#1a2744', backgroundColor: '#0d1424' }}>
              <div className="text-xs font-bold mb-2 uppercase tracking-wider" style={{ color: '#334155', fontSize: 9 }}>Project Description</div>
              <p className="text-sm leading-relaxed" style={{ color: '#94a3b8' }}>{project.description}</p>
            </div>
          </div>
        )}
      </div>

      {/* Document viewer slide-in */}
      {viewerDoc && (
        <DocViewer
          {...viewerDoc}
          project={project.name}
          aircraft={project.aircraft}
          dal={project.dal}
          standard={project.standard}
          org={project.org}
          authority={project.certAuthority}
          onClose={() => setViewerDoc(null)}
        />
      )}
    </div>
  )
}
