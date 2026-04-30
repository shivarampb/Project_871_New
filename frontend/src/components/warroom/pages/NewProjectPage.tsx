/**
 * NewProjectPage -- WAR ROOM themed wizard page.
 * Wraps WizardFlow inside the WAR ROOM chrome.
 */
import { Rocket } from 'lucide-react'
import { WizardFlow } from '../../shared/WizardFlow'
import { DocId } from '../../../types/document'
import { useSessionStore } from '../../../store/sessionStore'

interface Props {
  onGenerate: (docs: DocId[]) => void
  generating?: boolean
}

export function NewProjectPage({ onGenerate, generating }: Props) {
  const { sessionId } = useSessionStore()
  return (
    <div className="flex flex-col h-full overflow-hidden" style={{ backgroundColor: 'transparent' }}>
      {/* Page header */}
      <div
        className="flex items-center gap-3 px-6 py-3 border-b flex-shrink-0"
        style={{ borderColor: '#1a2744', backgroundColor: 'rgba(5,15,40,0.55)' }}
      >
        <div
          className="w-8 h-8 rounded-xl flex items-center justify-center flex-shrink-0"
          style={{ background: 'linear-gradient(135deg,#1e3a8a,#4f46e5)' }}
        >
          <Rocket size={14} className="text-blue-200" />
        </div>
        <div>
          <h1 className="text-sm font-black text-white uppercase tracking-wider">
            New Certification Project
          </h1>
          <div className="text-xs" style={{ color: '#475569' }}>
            DO-178C / DO-254 Document Generation Wizard
          </div>
        </div>
        {!sessionId && (
          <div
            className="ml-auto text-xs flex items-center gap-1.5 px-3 py-1 rounded-full"
            style={{ backgroundColor: '#2a1a04', color: '#f59e0b', border: '1px solid #f59e0b33' }}
          >
            <span className="w-1.5 h-1.5 rounded-full bg-yellow-500 animate-pulse inline-block" />
            Session initialising...
          </div>
        )}
      </div>

      {/* Wizard content — scrollable */}
      <div className="flex-1 overflow-y-auto" style={{ backgroundColor: 'transparent' }}>
        <WizardFlow
          onGenerate={onGenerate}
          disabled={generating || !sessionId}
        />
      </div>
    </div>
  )
}
