/**
 * TemplatesPage — Full template library for DO-178C and DO-254 documents.
 * Features: Upload Template modal, Preview modal, Download (Word/PDF),
 * and a complete set of templates for every document type.
 */
import { useState, useRef } from 'react'
import { createPortal } from 'react-dom'
import {
  FileStack, Download, Eye, Plus, X, Upload,
  FileText, CheckCircle2, Loader2, ChevronRight,
} from 'lucide-react'
import { downloadAsWord, downloadAsPDF } from '../../../utils/docDownload'

import { Template, TEMPLATES } from '../../../data/templates'


// ─────────────────── Upload Modal ─────────────────────────────────────────────

interface UploadedTemplate {
  name: string; file: File; standard: string; docType: string
}

function UploadModal({ onClose, onUpload }: { onClose: () => void; onUpload: (t: UploadedTemplate) => void }) {
  const [file, setFile]         = useState<File|null>(null)
  const [name, setName]         = useState('')
  const [standard, setStandard] = useState('DO-178C')
  const [docType, setDocType]   = useState('PSAC')
  const [dragging, setDragging] = useState(false)
  const fileRef = useRef<HTMLInputElement>(null)

  const DOC_OPTIONS = standard === 'DO-178C'
    ? ['PSAC','SDP','SVP','SQAP','SCMP','SRS','SDS','SCS','SAS','SECI','SCI','IVVR']
    : ['PHAC','HDP','HVVP','HCMP','HQAP','HRS','HDS','HArS','HAS','HECI','HCI']

  const handleFile = (f: File) => {
    setFile(f)
    if (!name) setName(f.name.replace(/\.[^/.]+$/, ''))
  }

  const handleDrop = (e: React.DragEvent) => {
    e.preventDefault(); setDragging(false)
    const f = e.dataTransfer.files[0]
    if (f) handleFile(f)
  }

  const handleSubmit = () => {
    if (!file || !name) return
    onUpload({ name, file, standard, docType })
    onClose()
  }

  return createPortal(
    <div className="fixed inset-0 z-50 flex items-center justify-center" style={{backgroundColor:'#00000077'}}>
      <div className="rounded-2xl border shadow-2xl" style={{width:480,backgroundColor:'#0d1424',borderColor:'#1a2744'}} onClick={e=>e.stopPropagation()}>
        {/* Header */}
        <div className="flex items-center justify-between px-5 py-4 border-b" style={{borderColor:'#1a2744'}}>
          <div className="flex items-center gap-2">
            <Upload size={16} style={{color:'#60a5fa'}}/>
            <span className="text-sm font-black text-white">Upload Template</span>
          </div>
          <button onClick={onClose} style={{color:'#64748b'}} onMouseEnter={e=>(e.currentTarget as HTMLElement).style.color='#fff'} onMouseLeave={e=>(e.currentTarget as HTMLElement).style.color='#64748b'}><X size={15}/></button>
        </div>

        <div className="p-5 space-y-4">
          {/* Drop zone */}
          <div
            className="rounded-xl border-2 border-dashed flex flex-col items-center justify-center gap-3 py-8 cursor-pointer transition-all"
            style={{borderColor:dragging?'#2563eb':'#1a2744',backgroundColor:dragging?'#1e3a8a11':'transparent'}}
            onDragOver={e=>{e.preventDefault();setDragging(true)}}
            onDragLeave={()=>setDragging(false)}
            onDrop={handleDrop}
            onClick={()=>fileRef.current?.click()}
          >
            <Upload size={24} style={{color:dragging?'#60a5fa':'#334155'}}/>
            {file ? (
              <div className="text-center">
                <div className="text-sm font-bold text-white">{file.name}</div>
                <div className="text-xs text-gray-500">{(file.size/1024).toFixed(1)} KB</div>
              </div>
            ) : (
              <div className="text-center">
                <div className="text-sm font-bold text-white">Drop your template here</div>
                <div className="text-xs text-gray-500">.docx, .doc, .pdf, .md supported</div>
              </div>
            )}
            <input ref={fileRef} type="file" accept=".docx,.doc,.pdf,.md,.txt" className="hidden"
              onChange={e=>{ if (e.target.files?.[0]) handleFile(e.target.files[0]) }}/>
          </div>

          {/* Name */}
          <div>
            <label className="block text-xs font-bold text-gray-400 mb-1">Template Name *</label>
            <input value={name} onChange={e=>setName(e.target.value)} placeholder="e.g. PSAC Template — DAL-A"
              className="w-full px-3 py-2 rounded-lg border text-xs text-white placeholder-gray-600 outline-none"
              style={{backgroundColor:'#070c1a',borderColor:'#1a2744'}}
              onFocus={e=>(e.target as HTMLElement).style.borderColor='#2563eb'}
              onBlur={e=>(e.target as HTMLElement).style.borderColor='#1a2744'}/>
          </div>

          {/* Standard + Doc type row */}
          <div className="flex gap-3">
            <div className="flex-1">
              <label className="block text-xs font-bold text-gray-400 mb-1">Standard</label>
              <select value={standard} onChange={e=>{setStandard(e.target.value);setDocType(e.target.value==='DO-178C'?'PSAC':'PHAC')}}
                className="w-full px-3 py-2 rounded-lg border text-xs text-white outline-none"
                style={{backgroundColor:'#070c1a',borderColor:'#1a2744'}}>
                <option>DO-178C</option>
                <option>DO-254</option>
              </select>
            </div>
            <div className="flex-1">
              <label className="block text-xs font-bold text-gray-400 mb-1">Document Type</label>
              <select value={docType} onChange={e=>setDocType(e.target.value)}
                className="w-full px-3 py-2 rounded-lg border text-xs text-white outline-none"
                style={{backgroundColor:'#070c1a',borderColor:'#1a2744'}}>
                {DOC_OPTIONS.map(d=><option key={d}>{d}</option>)}
              </select>
            </div>
          </div>
        </div>

        {/* Footer */}
        <div className="flex justify-end gap-2 px-5 py-4 border-t" style={{borderColor:'#1a2744'}}>
          <button onClick={onClose} className="px-4 py-2 rounded-xl text-xs font-bold transition-all" style={{backgroundColor:'#0d1424',color:'#64748b',border:'1px solid #1a2744'}}
            onMouseEnter={e=>(e.currentTarget as HTMLElement).style.borderColor='#2563eb'} onMouseLeave={e=>(e.currentTarget as HTMLElement).style.borderColor='#1a2744'}>
            Cancel
          </button>
          <button onClick={handleSubmit} disabled={!file || !name}
            className="px-4 py-2 rounded-xl text-xs font-bold transition-all disabled:opacity-40"
            style={{background:'linear-gradient(135deg,#1e3a8a,#4f46e5)',color:'#fff'}}>
            <Upload size={11} className="inline mr-1.5"/>Upload Template
          </button>
        </div>
      </div>
    </div>,
    document.body
  )
}

// ─────────────────── Preview Modal ────────────────────────────────────────────

function PreviewModal({ template, onClose }: { template: Template; onClose: () => void }) {
  const [activeSection, setActiveSection] = useState(0)
  const [loadingWord, setLoadingWord]     = useState(false)
  const [loadingPdf,  setLoadingPdf]      = useState(false)

  const ddoc = {
    docId: template.docId, title: template.name, version: template.version,
    project: `[PROJECT_NAME] — ${template.standard} Template`,
    aircraft: '[AIRCRAFT_TYPE]', dal: '[DAL_LEVEL]',
    standard: template.standard, org: '[DEV_ORG]', authority: '[CERT_AUTHORITY]',
    sections: template.sections,
  }

  const handleWord = async () => {
    setLoadingWord(true)
    try { await downloadAsWord(ddoc) } finally { setLoadingWord(false) }
  }
  const handlePdf = async () => {
    setLoadingPdf(true)
    try { await downloadAsPDF(ddoc) } finally { setLoadingPdf(false) }
  }

  return createPortal(
    <div className="fixed inset-0 z-50 flex items-stretch justify-end" style={{backgroundColor:'#00000066'}} onClick={onClose}>
      <div className="flex flex-col h-full border-l shadow-2xl" style={{width:'min(760px,90vw)',backgroundColor:'#070c1a',borderColor:'#1a2744'}} onClick={e=>e.stopPropagation()}>
        {/* Header */}
        <div className="flex items-start gap-3 px-5 py-4 border-b flex-shrink-0" style={{borderColor:'#1a2744',backgroundColor:'#0a1020'}}>
          <div className="w-9 h-9 rounded-xl flex items-center justify-center flex-shrink-0" style={{background:'linear-gradient(135deg,#1e3a8a,#4f46e5)'}}>
            <FileText size={15} className="text-blue-200"/>
          </div>
          <div className="flex-1 min-w-0">
            <div className="flex items-center gap-2 mb-0.5 flex-wrap">
              <span className="text-xs font-mono font-black" style={{color:'#60a5fa'}}>{template.id}</span>
              <span className="text-xs px-2 py-0.5 rounded font-bold" style={{backgroundColor:'#1e3a8a22',color:'#60a5fa',border:'1px solid #2563eb44',fontSize:9}}>{template.standard}</span>
              <span className="text-xs text-gray-600 font-mono">{template.version}</span>
            </div>
            <div className="text-sm font-bold text-white leading-tight">{template.name}</div>
            <div className="text-xs mt-0.5" style={{color:'#475569'}}>Template Preview — placeholder fields shown as [FIELD_NAME]</div>
          </div>
          <div className="flex items-center gap-1 flex-shrink-0">
            <button onClick={handleWord} disabled={loadingWord||loadingPdf}
              className="flex items-center gap-1 px-2 py-1.5 rounded-lg text-xs font-bold transition-all disabled:opacity-50"
              style={{backgroundColor:'#1e3a8a22',color:'#60a5fa',border:'1px solid #1e3a8a44'}}
              title="Download Word">
              {loadingWord?<Loader2 size={11} className="animate-spin"/>:<Download size={11}/>} Word
            </button>
            <button onClick={handlePdf} disabled={loadingWord||loadingPdf}
              className="flex items-center gap-1 px-2 py-1.5 rounded-lg text-xs font-bold transition-all disabled:opacity-50"
              style={{backgroundColor:'#ef444411',color:'#f87171',border:'1px solid #ef444433'}}
              title="Download PDF">
              {loadingPdf?<Loader2 size={11} className="animate-spin"/>:<Download size={11}/>} PDF
            </button>
            <button onClick={onClose} className="p-1.5 rounded-lg ml-1" style={{color:'#64748b',backgroundColor:'#0d1424'}}
              onMouseEnter={e=>(e.currentTarget as HTMLElement).style.color='#fff'} onMouseLeave={e=>(e.currentTarget as HTMLElement).style.color='#64748b'}><X size={14}/></button>
          </div>
        </div>

        <div className="flex flex-1 overflow-hidden min-h-0">
          {/* Section TOC */}
          <div className="flex-shrink-0 border-r overflow-y-auto py-3" style={{width:190,borderColor:'#1a2744',backgroundColor:'#080d1a'}}>
            <div className="px-3 pb-2 text-xs font-bold uppercase tracking-widest" style={{color:'#334155',fontSize:9}}>Sections</div>
            {template.sections.map((s,i)=>(
              <button key={i} onClick={()=>setActiveSection(i)}
                className="w-full text-left px-3 py-2 text-xs transition-all flex items-center gap-2"
                style={{color:activeSection===i?'#93c5fd':'#475569',backgroundColor:activeSection===i?'#1e3a8a22':'transparent',borderLeft:activeSection===i?'2px solid #2563eb':'2px solid transparent'}}>
                <ChevronRight size={9} style={{opacity:activeSection===i?1:0,flexShrink:0}}/>
                <span className="leading-tight">{s.heading}</span>
              </button>
            ))}
          </div>

          {/* Content */}
          <div className="flex-1 overflow-y-auto px-7 py-6 min-w-0">
            <div className="mb-6 pb-5 border-b" style={{borderColor:'#1a2744'}}>
              <div className="text-xs font-mono mb-2" style={{color:'#2563eb'}}>{template.standard} Template · {template.docId} · {template.version}</div>
              <h1 className="text-lg font-black text-white mb-1">{template.name}</h1>
              <div className="text-xs" style={{color:'#475569'}}>Placeholder fields marked as <span className="font-mono px-1 rounded" style={{backgroundColor:'#1e3a8a22',color:'#60a5fa'}}>[FIELD_NAME]</span> — replace with actual project values before use.</div>
            </div>

            <h2 className="text-base font-black text-white mb-3">{template.sections[activeSection].heading}</h2>
            {Array.isArray(template.sections[activeSection].content) ? (
              <ul className="space-y-2">
                {(template.sections[activeSection].content as string[]).map((line,i)=>(
                  <li key={i} className="flex items-start gap-2 text-sm" style={{color:'#94a3b8',lineHeight:1.7}}>
                    <span className="mt-2 w-1 h-1 rounded-full flex-shrink-0" style={{backgroundColor:'#2563eb',marginTop:9}}/>
                    <span className="font-mono text-xs" style={{color:'#94a3b8'}}>{line}</span>
                  </li>
                ))}
              </ul>
            ) : (
              <div className="text-sm leading-relaxed whitespace-pre-line font-mono text-xs" style={{color:'#94a3b8'}}>
                {template.sections[activeSection].content as string}
              </div>
            )}

            <div className="flex justify-between mt-8 pt-4 border-t" style={{borderColor:'#1a2744'}}>
              <button onClick={()=>setActiveSection(i=>Math.max(0,i-1))} disabled={activeSection===0}
                className="flex items-center gap-1.5 text-xs transition-colors disabled:opacity-30" style={{color:'#60a5fa'}}>
                ← Previous
              </button>
              <span className="text-xs" style={{color:'#334155'}}>{activeSection+1} / {template.sections.length}</span>
              <button onClick={()=>setActiveSection(i=>Math.min(template.sections.length-1,i+1))} disabled={activeSection===template.sections.length-1}
                className="flex items-center gap-1.5 text-xs transition-colors disabled:opacity-30" style={{color:'#60a5fa'}}>
                Next →
              </button>
            </div>
          </div>
        </div>
      </div>
    </div>,
    document.body
  )
}

// ─────────────────── Main Page ────────────────────────────────────────────────

export function TemplatesPage() {
  const [showUpload,   setShowUpload]   = useState(false)
  const [previewTpl,   setPreviewTpl]   = useState<Template|null>(null)
  const [stdFilter,    setStdFilter]    = useState<'ALL'|'DO-178C'|'DO-254'>('ALL')
  const [search,       setSearch]       = useState('')
  const [uploadedTpls, setUploadedTpls] = useState<Array<Template & {uploaded:true}>>([])
  const [loadingUse,   setLoadingUse]   = useState<string|null>(null)

  const allTemplates = [
    ...uploadedTpls,
    ...TEMPLATES,
  ]

  const filtered = allTemplates.filter(t => {
    const ms  = t.name.toLowerCase().includes(search.toLowerCase()) || t.docId.toLowerCase().includes(search.toLowerCase())
    const mst = stdFilter==='ALL' || t.standard===stdFilter
    return ms && mst
  })

  const handleUpload = (uploaded: { name: string; file: File; standard: string; docType: string }) => {
    const newTpl: Template & {uploaded:true} = {
      id: `TPL-USR-${Date.now()}`,
      name: uploaded.name,
      standard: uploaded.standard,
      docId: uploaded.docType,
      version: 'v1.0',
      uses: 0,
      uploaded: true,
      sections: [
        { heading: '1. Uploaded Template', content: `File: ${uploaded.file.name} (${(uploaded.file.size/1024).toFixed(1)} KB)\nDocument Type: ${uploaded.docType}\nStandard: ${uploaded.standard}\n\nThis template was uploaded by the user. Use the Preview button to review its structure.` },
      ],
    }
    setUploadedTpls(prev => [newTpl, ...prev])
  }

  const handleUseTemplate = async (tpl: Template) => {
    setLoadingUse(tpl.id)
    const ddoc = {
      docId: tpl.docId, title: tpl.name, version: tpl.version,
      project: '[PROJECT_NAME]', aircraft: '[AIRCRAFT_TYPE]', dal: '[DAL_LEVEL]',
      standard: tpl.standard, org: '[DEV_ORG]', authority: '[CERT_AUTHORITY]',
      sections: tpl.sections,
    }
    try { await downloadAsWord(ddoc) } finally { setLoadingUse(null) }
  }

  return (
    <div className="flex flex-col h-full overflow-hidden" style={{backgroundColor:'#070c1a'}}>
      {/* Header */}
      <div className="flex items-center justify-between px-6 py-4 border-b flex-shrink-0" style={{borderColor:'#1a2744'}}>
        <div className="flex items-center gap-3">
          <FileStack size={18} style={{color:'#60a5fa'}}/>
          <div>
            <h1 className="text-base font-black text-white">Templates</h1>
            <div className="text-xs text-gray-500">DO-178C / DO-254 document templates · {allTemplates.length} available</div>
          </div>
        </div>
        <button
          onClick={()=>setShowUpload(true)}
          className="flex items-center gap-2 px-4 py-2 rounded-xl text-xs font-bold transition-all"
          style={{background:'linear-gradient(135deg,#1e3a8a,#4f46e5)',color:'#fff'}}
          onMouseEnter={e=>(e.currentTarget as HTMLElement).style.opacity='0.85'}
          onMouseLeave={e=>(e.currentTarget as HTMLElement).style.opacity='1'}
        >
          <Plus size={12}/> UPLOAD TEMPLATE
        </button>
      </div>

      {/* Filter bar */}
      <div className="flex items-center gap-3 px-6 py-3 border-b flex-shrink-0" style={{borderColor:'#1a2744'}}>
        <div className="flex items-center gap-2 flex-1 px-3 py-1.5 rounded-lg border" style={{maxWidth:260,borderColor:'#1a2744',backgroundColor:'#0d1424'}}>
          <FileStack size={11} style={{color:'#64748b'}}/>
          <input value={search} onChange={e=>setSearch(e.target.value)} placeholder="Search templates..."
            className="flex-1 bg-transparent text-xs text-white placeholder-gray-600 outline-none"/>
        </div>
        <div className="flex gap-1">
          {(['ALL','DO-178C','DO-254'] as const).map(f=>(
            <button key={f} onClick={()=>setStdFilter(f)}
              className="px-2.5 py-1 rounded-lg text-xs font-bold transition-all"
              style={{backgroundColor:stdFilter===f?'#1e3a8a':'#0d1424',color:stdFilter===f?'#93c5fd':'#64748b',border:'1px solid '+(stdFilter===f?'#2563eb':'#1a2744')}}>
              {f}
            </button>
          ))}
        </div>
        <div className="ml-auto flex items-center gap-1 text-xs" style={{color:'#334155'}}>
          <span className="w-2 h-2 rounded-full inline-block" style={{backgroundColor:'#2563eb'}}/>
          {filtered.filter(t=>t.standard==='DO-178C').length} DO-178C
          <span className="w-2 h-2 rounded-full inline-block ml-2" style={{backgroundColor:'#a78bfa'}}/>
          {filtered.filter(t=>t.standard==='DO-254').length} DO-254
        </div>
      </div>

      {/* Template grid */}
      <div className="flex-1 overflow-y-auto px-6 py-4">
        <div className="grid grid-cols-2 gap-3">
          {filtered.map(t => {
            const isUploaded = 'uploaded' in t
            return (
              <div key={t.id}
                className="rounded-2xl border p-4 transition-all"
                style={{backgroundColor:'#0d1424',borderColor:isUploaded?'#2563eb33':'#1a2744'}}
                onMouseEnter={e=>(e.currentTarget as HTMLElement).style.borderColor='#2563eb44'}
                onMouseLeave={e=>(e.currentTarget as HTMLElement).style.borderColor=isUploaded?'#2563eb33':'#1a2744'}
              >
                <div className="flex items-start justify-between gap-2 mb-3">
                  <div className="flex-1 min-w-0">
                    <div className="flex items-center gap-2 mb-1 flex-wrap">
                      <span className="text-xs font-mono text-gray-600">{t.id}</span>
                      <span className="text-xs font-bold px-1.5 py-0.5 rounded" style={{backgroundColor:t.standard==='DO-178C'?'#1e3a8a22':'#1a0d3a22',color:t.standard==='DO-178C'?'#60a5fa':'#a78bfa',fontSize:9}}>{t.standard}</span>
                      <span className="text-xs font-mono font-bold px-1.5 py-0.5 rounded" style={{backgroundColor:'#0d1a30',color:'#334155',fontSize:9}}>{t.docId}</span>
                      {isUploaded && <span className="text-xs font-bold px-1.5 py-0.5 rounded" style={{backgroundColor:'#00d97e11',color:'#00d97e',fontSize:9}}>UPLOADED</span>}
                    </div>
                    <div className="text-sm font-bold text-white leading-snug">{t.name}</div>
                  </div>
                  <div className="text-right flex-shrink-0">
                    <div className="text-xs font-mono font-bold" style={{color:'#a78bfa'}}>{t.version}</div>
                    <div className="text-xs text-gray-600 mt-0.5">{t.uses} uses</div>
                  </div>
                </div>

                {/* Section count preview */}
                <div className="flex items-center gap-1.5 mb-3">
                  {t.sections.slice(0,5).map((_,i)=>(
                    <div key={i} className="h-1 rounded-full flex-1" style={{backgroundColor:'#1e3a8a',maxWidth:32}}/>
                  ))}
                  {t.sections.length > 5 && <span className="text-xs" style={{color:'#334155'}}>+{t.sections.length-5}</span>}
                  <span className="text-xs ml-auto" style={{color:'#334155'}}>{t.sections.length} sections</span>
                </div>

                <div className="flex gap-2">
                  <button onClick={()=>setPreviewTpl(t)}
                    className="flex-1 flex items-center justify-center gap-1.5 py-1.5 rounded-lg border text-xs transition-all"
                    style={{borderColor:'#1a2744',color:'#64748b'}}
                    onMouseEnter={e=>{(e.currentTarget as HTMLElement).style.backgroundColor='#1a2744';(e.currentTarget as HTMLElement).style.color='#fff'}}
                    onMouseLeave={e=>{(e.currentTarget as HTMLElement).style.backgroundColor='transparent';(e.currentTarget as HTMLElement).style.color='#64748b'}}>
                    <Eye size={11}/> Preview
                  </button>
                  <button onClick={()=>handleUseTemplate(t)} disabled={loadingUse===t.id}
                    className="flex-1 flex items-center justify-center gap-1.5 py-1.5 rounded-lg border text-xs transition-all disabled:opacity-50"
                    style={{borderColor:'#2563eb44',color:'#60a5fa',backgroundColor:'#1e3a8a11'}}
                    onMouseEnter={e=>(e.currentTarget as HTMLElement).style.backgroundColor='#1e3a8a33'}
                    onMouseLeave={e=>(e.currentTarget as HTMLElement).style.backgroundColor='#1e3a8a11'}>
                    {loadingUse===t.id ? <Loader2 size={11} className="animate-spin"/> : <Download size={11}/>}
                    {loadingUse===t.id ? 'Downloading…' : 'Use Template'}
                  </button>
                </div>
              </div>
            )
          })}
        </div>
      </div>

      {/* Modals */}
      {showUpload && <UploadModal onClose={()=>setShowUpload(false)} onUpload={handleUpload}/>}
      {previewTpl && <PreviewModal template={previewTpl} onClose={()=>setPreviewTpl(null)}/>}
    </div>
  )
}
