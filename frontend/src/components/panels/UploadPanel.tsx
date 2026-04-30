import { useState, useRef } from 'react'
import { Upload, FileText, CheckCircle, Loader, ChevronDown, ChevronUp } from 'lucide-react'
import { uploadDocs, setProjectInfo as apiSetProjectInfo } from '../../api/documents'
import { useProjectStore } from '../../store/projectStore'
import { useSessionStore } from '../../store/sessionStore'

const INPUT_DOCS = ['SyRS', 'SRD', 'SDD', 'SSA']
const DAL_LEVELS = ['A', 'B', 'C', 'D']

export function UploadPanel() {
  const [files, setFiles] = useState<Record<string, File>>({})
  const [uploading, setUploading] = useState(false)
  const [result, setResult] = useState<any>(null)
  const [showProjectForm, setShowProjectForm] = useState(false)
  const { projectInfo, setProjectInfo, setUploadedDocs } = useProjectStore()
  const { sessionId } = useSessionStore()

  const handleFile = (key: string, file: File | null) => {
    if (file) setFiles(f => ({ ...f, [key]: file }))
  }

  const handleUpload = async () => {
    if (!sessionId || Object.keys(files).length === 0) return
    setUploading(true)
    try {
      const r = await uploadDocs(sessionId, files)
      setResult(r)
      if (r.extracted) setProjectInfo(r.extracted)
      setUploadedDocs(r.uploaded ?? [])
      setShowProjectForm(true)
    } finally {
      setUploading(false)
    }
  }

  const handleSaveProjectInfo = async () => {
    if (!sessionId) return
    await apiSetProjectInfo(sessionId, projectInfo)
  }

  const field = (label: string, key: keyof typeof projectInfo, type = 'text') => (
    <div key={key}>
      <label className="block text-xs text-gray-400 mb-1">{label}</label>
      <input
        type={type}
        value={(projectInfo as any)[key] ?? ''}
        onChange={e => setProjectInfo({ [key]: e.target.value } as any)}
        className="w-full bg-navy-900 border border-navy-700 rounded px-2 py-1.5 text-xs text-white focus:outline-none focus:border-blue-500"
      />
    </div>
  )

  return (
    <div className="space-y-4">
      <div className="text-sm font-semibold text-accent">Upload Input Documents</div>
      <div className="text-xs text-gray-400">
        Upload SyRS, SRD, SDD, and/or SSA files. Project metadata will be auto-extracted.
      </div>

      <div className="grid grid-cols-2 gap-3">
        {INPUT_DOCS.map(key => (
          <FileDropZone key={key} label={key} onFile={f => handleFile(key, f)} selected={files[key]} />
        ))}
      </div>

      <button
        onClick={handleUpload}
        disabled={uploading || Object.keys(files).length === 0 || !sessionId}
        className="w-full flex items-center justify-center gap-2 px-4 py-2.5 bg-blue-600 hover:bg-blue-500 text-white text-sm font-medium rounded-lg disabled:opacity-40 transition-colors"
      >
        {uploading ? <Loader size={14} className="animate-spin"/> : <Upload size={14}/>}
        {uploading ? 'Uploading & Extracting…' : 'Upload & Extract Metadata'}
      </button>

      {result && (
        <div className="bg-green-900/20 border border-green-800 rounded-lg p-3 space-y-1">
          <div className="flex items-center gap-2 text-green-300 text-xs font-medium">
            <CheckCircle size={12}/> Uploaded: {result.uploaded?.join(', ')}
          </div>
        </div>
      )}

      {/* Project info form — always visible, collapsed by default unless we just uploaded */}
      <div className="border border-navy-700 rounded-lg overflow-hidden">
        <button
          onClick={() => setShowProjectForm(v => !v)}
          className="w-full flex items-center justify-between px-4 py-3 bg-navy-700 hover:bg-navy-600 text-sm text-white"
        >
          <span className="font-medium">Project Information</span>
          {showProjectForm ? <ChevronUp size={14}/> : <ChevronDown size={14}/>}
        </button>

        {showProjectForm && (
          <div className="p-4 space-y-3 bg-navy-800">
            <div className="grid grid-cols-2 gap-3">
              {field('Project Name', 'project_name')}
              {field('Aircraft Type', 'aircraft_type')}
              <div>
                <label className="block text-xs text-gray-400 mb-1">DAL Level</label>
                <select
                  value={projectInfo.dal_level}
                  onChange={e => setProjectInfo({ dal_level: e.target.value as any })}
                  className="w-full bg-navy-900 border border-navy-700 rounded px-2 py-1.5 text-xs text-white focus:outline-none focus:border-blue-500"
                >
                  {DAL_LEVELS.map(d => <option key={d} value={d}>DAL-{d}</option>)}
                </select>
              </div>
              {field('Developer Org', 'dev_org')}
              {field('Cert Authority', 'cert_authority')}
              {field('Version', 'version')}
              {field('Software PM', 'spm_name')}
              {field('SQA Name', 'sqa_name')}
              {field('DER Name', 'der_name')}
              {field('Programming Language', 'programming_language')}
              {field('RTOS', 'rtos')}
              {field('Compiler', 'compiler')}
              {field('Processor', 'processor')}
              {field('Hardware Ref', 'hardware_ref')}
            </div>
            <div>
              <label className="block text-xs text-gray-400 mb-1">Description</label>
              <textarea
                value={projectInfo.description}
                onChange={e => setProjectInfo({ description: e.target.value })}
                rows={2}
                className="w-full bg-navy-900 border border-navy-700 rounded px-2 py-1.5 text-xs text-white focus:outline-none focus:border-blue-500 resize-none"
              />
            </div>
            <button
              onClick={handleSaveProjectInfo}
              disabled={!sessionId}
              className="w-full px-4 py-2 bg-blue-600 hover:bg-blue-500 text-white text-xs font-medium rounded-lg disabled:opacity-40"
            >
              Save Project Info
            </button>
          </div>
        )}
      </div>
    </div>
  )
}

function FileDropZone({ label, onFile, selected }: { label: string; onFile: (f: File) => void; selected?: File }) {
  const ref = useRef<HTMLInputElement>(null)
  return (
    <div
      onClick={() => ref.current?.click()}
      className="border-2 border-dashed border-navy-700 hover:border-blue-500 rounded-lg p-3 cursor-pointer transition-colors text-center"
    >
      <input ref={ref} type="file" accept=".docx,.pdf,.txt,.md" className="hidden" onChange={e => e.target.files?.[0] && onFile(e.target.files[0])} />
      {selected ? (
        <div className="flex items-center gap-2 justify-center">
          <FileText size={14} className="text-green-400"/>
          <span className="text-xs text-green-300 truncate max-w-[100px]">{selected.name}</span>
        </div>
      ) : (
        <div className="text-gray-500 text-xs">
          <Upload size={16} className="mx-auto mb-1"/>
          {label}
        </div>
      )}
    </div>
  )
}
