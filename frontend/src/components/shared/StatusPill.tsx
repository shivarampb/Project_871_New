import { DocStatus } from '../../types/document'

const colors: Record<DocStatus, string> = {
  pending:           'bg-gray-700 text-gray-300',
  generating:        'bg-blue-900 text-blue-300 animate-pulse',
  awaiting_approval: 'bg-yellow-900 text-yellow-300',
  approved:          'bg-green-900 text-green-300',
  rejected:          'bg-red-900 text-red-300',
  failed:            'bg-red-800 text-red-200',
  invalidated:       'bg-orange-900 text-orange-300',
  skipped:           'bg-gray-600 text-gray-400',
  in_review:         'bg-yellow-800 text-yellow-200',
}

const labels: Record<DocStatus, string> = {
  pending:           'Pending',
  generating:        'Generating…',
  awaiting_approval: 'Review',
  approved:          'Approved',
  rejected:          'Rejected',
  failed:            'Failed',
  invalidated:       'Invalidated',
  skipped:           'Skipped',
  in_review:         'In Review',
}

export function StatusPill({ status }: { status: DocStatus }) {
  const cls = 'inline-flex items-center px-2 py-0.5 rounded-full text-xs font-medium ' + colors[status]
  return (
    <span className={cls}>
      {labels[status]}
    </span>
  )
}
