/**
 * WarRoomDashboard -- Root layout for the DO-178C/DO-254 WAR ROOM.
 * Combines topbar, sidebar, and page content.
 * Handles new-project flow internally so the whole app stays themed.
 */
import { useState } from 'react'
import { WarRoomTopbar }          from './WarRoomTopbar'
import { DashboardMain }          from './DashboardMain'
import { WarRoomSidebar, PageId } from './WarRoomSidebar'
import { SearchModal }            from './SearchModal'
import { DocId }                  from '../../types/document'
export type { PageId }

// Pages
import { ProjectsPage }          from './pages/ProjectsPage'
import { DocumentLibraryPage }   from './pages/DocumentLibraryPage'
import { TemplatesPage }         from './pages/TemplatesPage'
import { TraceabilityMapPage }   from './pages/TraceabilityMapPage'
import { ConfigMgmtPage }        from './pages/ConfigMgmtPage'
import { AIChatPage }            from './pages/AIChatPage'
import { NewProjectPage }        from './pages/NewProjectPage'

interface Props {
  onOpenSettings: () => void
  onGenerate: (docs: DocId[]) => void
  generating?: boolean
  activePage?: PageId
  onNavigate?: (page: PageId) => void
}

export function WarRoomDashboard({ onOpenSettings, onGenerate, generating, activePage: externalPage, onNavigate: externalNavigate }: Props) {
  const [internalPage, setInternalPage] = useState<PageId>('dashboard')
  const [searchOpen, setSearchOpen] = useState(false)

  const activePage = externalPage ?? internalPage
  const setActivePage = (p: PageId) => {
    setInternalPage(p)
    externalNavigate?.(p)
  }

  const handleNewProject = () => setActivePage('new-project')

  return (
    <div
      className="flex flex-col h-screen overflow-hidden"
      style={{
        backgroundColor: '#070c1a',
        backgroundImage: 'url("/dashboard-hero.jpeg")',
        backgroundSize: '100% auto',
        backgroundRepeat: 'no-repeat',
        backgroundPosition: 'top center',
        backgroundAttachment: 'fixed',
        color: '#e2e8f0',
      }}
    >
      {/* Topbar */}
      <WarRoomTopbar
        onOpenSettings={onOpenSettings}
        onOpenSearch={() => setSearchOpen(true)}
      />

      {/* Body */}
      <div className="flex flex-1 overflow-hidden min-h-0">
        {/* Sidebar */}
        <WarRoomSidebar activePage={activePage} onNavigate={setActivePage} />

        {/* Page content */}
        <main className="flex-1 overflow-hidden min-h-0 min-w-0">
          {activePage === 'new-project'         && <NewProjectPage onGenerate={onGenerate} generating={generating} />}
          {activePage === 'dashboard'           && <DashboardMain />}
          {activePage === 'projects'            && <ProjectsPage onNewProject={handleNewProject} />}
          {activePage === 'document-library'    && <DocumentLibraryPage />}
          {activePage === 'templates'           && <TemplatesPage />}
          {activePage === 'traceability-map'    && <TraceabilityMapPage />}
          {activePage === 'config-mgmt'         && <ConfigMgmtPage />}
          {activePage === 'ai-assistant'        && <AIChatPage />}
        </main>
      </div>

      {/* Global search modal */}
      <SearchModal
        open={searchOpen}
        onClose={() => setSearchOpen(false)}
        onNavigate={page => { setActivePage(page as PageId); setSearchOpen(false) }}
      />
    </div>
  )
}
