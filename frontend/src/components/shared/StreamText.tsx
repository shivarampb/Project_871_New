import React, { useMemo } from 'react'

interface Props {
  content: string
  className?: string
}

/**
 * Renders DO-178C markdown output with:
 * - Proper heading hierarchy (h1–h3)
 * - Markdown tables → HTML tables
 * - Bold / italic
 * - Bullet / numbered lists
 * - [Project Specific…] placeholder highlighting
 */
export function StreamText({ content, className = '' }: Props) {
  const html = useMemo(() => renderMarkdown(content), [content])
  return (
    <div
      className={`markdown-preview text-sm text-gray-300 ${className}`}
      dangerouslySetInnerHTML={{ __html: html }}
    />
  )
}

function renderMarkdown(md: string): string {
  if (!md) return ''

  const lines = md.split('\n')
  const out: string[] = []
  let inTable = false
  let tableHeaderDone = false
  let inList = false
  let listOrdered = false

  const flushList = () => {
    if (inList) {
      out.push(listOrdered ? '</ol>' : '</ul>')
      inList = false
    }
  }
  const flushTable = () => {
    if (inTable) {
      out.push('</tbody></table>')
      inTable = false
      tableHeaderDone = false
    }
  }

  for (let i = 0; i < lines.length; i++) {
    const line = lines[i]

    // Blank line
    if (line.trim() === '') {
      flushList()
      flushTable()
      out.push('<br/>')
      continue
    }

    // Headings — strip markdown before escaping
    if (line.startsWith('### ')) { flushList(); flushTable(); out.push(`<h3>${inline(line.slice(4))}</h3>`); continue }
    if (line.startsWith('## '))  { flushList(); flushTable(); out.push(`<h2>${inline(line.slice(3))}</h2>`); continue }
    if (line.startsWith('# '))   { flushList(); flushTable(); out.push(`<h1>${inline(line.slice(2))}</h1>`); continue }

    // Table row
    if (line.trim().startsWith('|')) {
      flushList()
      const cells = line.split('|').slice(1, -1).map(c => c.trim())
      // separator row — e.g. |---|---|
      if (cells.every(c => /^[-: ]+$/.test(c))) {
        tableHeaderDone = true
        continue
      }
      if (!inTable) {
        out.push('<table><thead><tr>')
        cells.forEach(c => out.push(`<th>${inline(c)}</th>`))
        out.push('</tr></thead><tbody>')
        inTable = true
        tableHeaderDone = false
      } else {
        out.push('<tr>')
        cells.forEach(c => out.push(`<td>${inline(c)}</td>`))
        out.push('</tr>')
      }
      continue
    }

    // Unordered list
    if (/^[-*] /.test(line)) {
      flushTable()
      if (!inList || listOrdered) { flushList(); out.push('<ul>'); inList = true; listOrdered = false }
      out.push(`<li>${inline(line.slice(2))}</li>`)
      continue
    }

    // Ordered list
    if (/^\d+\. /.test(line)) {
      flushTable()
      if (!inList || !listOrdered) { flushList(); out.push('<ol>'); inList = true; listOrdered = true }
      out.push(`<li>${inline(line.replace(/^\d+\. /, ''))}</li>`)
      continue
    }

    // Regular paragraph
    flushList()
    flushTable()
    out.push(`<p>${inline(line)}</p>`)
  }

  flushList()
  flushTable()
  return out.join('')
}

/** Escape HTML entities, then apply inline markdown transforms. */
function escape(text: string): string {
  return text
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
}

function inline(text: string): string {
  // 1. Escape raw HTML characters first (prevents XSS and broken markup)
  let s = escape(text)
  // 2. Highlight [Project Specific – To Be Completed] placeholders
  s = s.replace(/(\[Project Specific[^\]]*\])/g, '<span class="placeholder-highlight">$1</span>')
  // 3. Bold  **text**
  s = s.replace(/\*\*(.+?)\*\*/g, '<strong>$1</strong>')
  // 4. Italic *text*
  s = s.replace(/\*(.+?)\*/g, '<em>$1</em>')
  // 5. Inline code `text`
  s = s.replace(/`(.+?)`/g, '<code class="bg-navy-900 px-1 rounded text-xs font-mono">$1</code>')
  return s
}
