/**
 * staticProjectsData.ts
 * Shared definition of the five built-in demo projects used by both
 * ProjectsPage and DocumentLibraryPage.
 */
import {
  ALL_178C_DOCS,
  HW_PLANNING_DOCS,
  STAGE1_DOCS,
  STAGE4_DOCS,
} from '../types/document'

export interface StaticProjectData {
  id: string
  name: string
  standard: 'DO-178C' | 'DO-254'
  dal: string
  status: 'active' | 'review' | 'complete' | 'at-risk'
  progress: number
  docIds: string[]        // all doc IDs for this project
  approvedDocIds: string[] // subset that is "approved"
  reviewedDocIds: string[] // subset that is "in-review"
  lastUpdated: string
  aircraft: string
  org: string
  certAuthority: string
}

// Assign realistic doc sets to each static project
const P001_DOCS = [...ALL_178C_DOCS]                        // 12 docs, DAL-A FMS
const P001_APPROVED = P001_DOCS.slice(0, 7)
const P001_REVIEWED  = P001_DOCS.slice(7, 9)

const P002_DOCS = [...ALL_178C_DOCS]                        // 12 docs, DAL-B Autopilot
const P002_APPROVED = P002_DOCS.slice(0, 11)
const P002_REVIEWED  = P002_DOCS.slice(11, 12)

const P003_DOCS = [...HW_PLANNING_DOCS]                     // 8 docs, DO-254 TCAS
const P003_APPROVED = P003_DOCS.slice(0, 3)
const P003_REVIEWED  = P003_DOCS.slice(3, 4)

const P004_DOCS = [...ALL_178C_DOCS]                        // 12 docs, DAL-C GPWS (complete)
const P004_APPROVED = [...P004_DOCS]
const P004_REVIEWED: string[]  = []

const P005_DOCS = [...STAGE1_DOCS, STAGE4_DOCS[0], STAGE4_DOCS[1]] // 10 docs, DAL-B Nav Display
const P005_APPROVED = P005_DOCS.slice(0, 5)
const P005_REVIEWED  = P005_DOCS.slice(5, 6)

export const STATIC_PROJECTS_DATA: StaticProjectData[] = [
  {
    id: 'P001',
    name: 'Flight Management System v4.2',
    standard: 'DO-178C',
    dal: 'DAL-A',
    status: 'active',
    progress: 78,
    docIds: P001_DOCS,
    approvedDocIds: P001_APPROVED,
    reviewedDocIds: P001_REVIEWED,
    lastUpdated: '2 hours ago',
    aircraft: 'Airbus A320',
    org: 'Data Patterns (India) Limited',
    certAuthority: 'CEMILAC',
  },
  {
    id: 'P002',
    name: 'Autopilot Control Module',
    standard: 'DO-178C',
    dal: 'DAL-B',
    status: 'review',
    progress: 92,
    docIds: P002_DOCS,
    approvedDocIds: P002_APPROVED,
    reviewedDocIds: P002_REVIEWED,
    lastUpdated: '4 hours ago',
    aircraft: 'Boeing 737 MAX',
    org: 'Data Patterns (India) Limited',
    certAuthority: 'CEMILAC',
  },
  {
    id: 'P003',
    name: 'TCAS II Integration',
    standard: 'DO-254',
    dal: 'DAL-B',
    status: 'at-risk',
    progress: 45,
    docIds: P003_DOCS,
    approvedDocIds: P003_APPROVED,
    reviewedDocIds: P003_REVIEWED,
    lastUpdated: '1 day ago',
    aircraft: 'Boeing 777',
    org: 'Data Patterns (India) Limited',
    certAuthority: 'CEMILAC',
  },
  {
    id: 'P004',
    name: 'Ground Proximity Warning System',
    standard: 'DO-178C',
    dal: 'DAL-C',
    status: 'complete',
    progress: 100,
    docIds: P004_DOCS,
    approvedDocIds: P004_APPROVED,
    reviewedDocIds: P004_REVIEWED,
    lastUpdated: '3 days ago',
    aircraft: 'Embraer E190',
    org: 'Data Patterns (India) Limited',
    certAuthority: 'CEMILAC',
  },
  {
    id: 'P005',
    name: 'Navigation Display Software',
    standard: 'DO-178C',
    dal: 'DAL-B',
    status: 'active',
    progress: 62,
    docIds: P005_DOCS,
    approvedDocIds: P005_APPROVED,
    reviewedDocIds: P005_REVIEWED,
    lastUpdated: '6 hours ago',
    aircraft: 'Airbus A380',
    org: 'Data Patterns (India) Limited',
    certAuthority: 'CEMILAC',
  },
]
