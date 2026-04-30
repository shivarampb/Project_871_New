// @ts-nocheck
import { saveAs } from 'file-saver'
import client from '../api/client'

export interface DownloadDoc {
  docId: string
  title: string
  version: string
  project: string
  aircraft: string
  dal: string
  standard: string
  org: string
  authority: string
  sections: Array<{ heading: string; content: string | string[] }>
}

// ─── Markdown builder ─────────────────────────────────────────────────────────

function sectionsToMarkdown(doc: DownloadDoc): string {
  const meta = [
    '**Document No.:** ' + doc.docId + '-' + doc.project.split(' ')[0].toUpperCase() + '-001',
    '**Version:** ' + doc.version,
    '**Project:** ' + doc.project,
    '**Standard / DAL:** ' + doc.standard + ' / ' + doc.dal,
    '**Aircraft:** ' + doc.aircraft,
    '**Organisation:** ' + doc.org,
    '**Certifying Authority:** ' + doc.authority,
    '**Date:** ' + new Date().toLocaleDateString('en-GB', { month: 'long', year: 'numeric' }),
  ].join('\n')

  let md = '# ' + doc.title + '\n\n' + meta + '\n\n---\n\n'
  for (const s of doc.sections) {
    md += '## ' + s.heading + '\n\n'
    if (Array.isArray(s.content)) {
      for (const item of s.content) {
        md += '- ' + item + '\n'
      }
    } else {
      md += String(s.content) + '\n'
    }
    md += '\n'
  }
  return md
}

// ─── HTML-as-Word fallback (always works in browser) ─────────────────────────

function buildHTMLDoc(doc: DownloadDoc): string {
  const rows = [
    ['Document No.', doc.docId + '-' + doc.project.split(' ')[0].toUpperCase() + '-001'],
    ['Version', doc.version],
    ['Project', doc.project],
    ['Standard / DAL', doc.standard + ' / ' + doc.dal],
    ['Aircraft', doc.aircraft],
    ['Organisation', doc.org],
    ['Certifying Authority', doc.authority],
    ['Date', new Date().toLocaleDateString('en-GB', { month: 'long', year: 'numeric' })],
  ]

  const metaRows = rows.map(function(r) {
    return '<tr><td style="font-weight:bold;background:#f0f4ff;color:#1e3a8a;width:160px;padding:5px 8px;border:.5pt solid #bbb">'
      + r[0] + '</td><td style="padding:5px 8px;border:.5pt solid #bbb">' + r[1] + '</td></tr>'
  }).join('')

  const bodyParts = doc.sections.map(function(s) {
    const bodyHtml = Array.isArray(s.content)
      ? '<ul>' + s.content.map(function(l) { return '<li>' + l + '</li>' }).join('') + '</ul>'
      : '<p>' + String(s.content).replace(/\n/g, '</p><p>') + '</p>'
    return '<h2 style="color:#1e3a8a;border-left:3pt solid #2563eb;padding-left:8pt;font-size:13pt">'
      + s.heading + '</h2>' + bodyHtml
  }).join('\n')

  return '<!DOCTYPE html>'
    + '<html xmlns:o="urn:schemas-microsoft-com:office:office"'
    + ' xmlns:w="urn:schemas-microsoft-com:office:word"'
    + ' xmlns="http://www.w3.org/TR/REC-html40">'
    + '<head><meta charset="UTF-8"><title>' + doc.title + '</title>'
    + '<style>'
    + '@page{margin:2.5cm;size:A4;}'
    + 'body{font-family:Arial,sans-serif;font-size:11pt;color:#111;line-height:1.5;}'
    + 'h1{font-size:20pt;color:#1e3a8a;margin-bottom:12pt;}'
    + 'table{border-collapse:collapse;width:100%;margin-bottom:20pt;}'
    + 'p{margin:4pt 0;}ul{padding-left:18pt;}li{margin:3pt 0;}'
    + '</style></head><body>'
    + '<h1>' + doc.title + '</h1>'
    + '<table>' + metaRows + '</table>'
    + bodyParts
    + '</body></html>'
}

// ─── Public API ───────────────────────────────────────────────────────────────

export async function downloadAsWord(doc: DownloadDoc): Promise<void> {
  const md       = sectionsToMarkdown(doc)
  const filename = doc.docId + '_' + doc.project.replace(/\s+/g, '_') + '_' + doc.version + '.docx'
  try {
    const resp = await client.post(
      '/export/from-markdown/docx',
      { content: md, filename },
      { responseType: 'blob', timeout: 60000 },
    )
    saveAs(resp.data, filename)
  } catch {
    // Fallback: HTML-as-.doc (always works in browser)
    const html = buildHTMLDoc(doc)
    const blob = new Blob([html], { type: 'application/msword;charset=utf-8' })
    saveAs(blob, doc.docId + '_' + doc.project.replace(/\s+/g, '_') + '_' + doc.version + '.doc')
  }
}

// Client-side PDF fallback — uses the browser's "Save as PDF" via window.print()
// in a hidden iframe. Works offline and without any backend dependency.
function downloadPDFClientSide(doc: DownloadDoc): Promise<void> {
  return new Promise((resolve, reject) => {
    try {
      const html = buildHTMLDoc(doc)
      // Inject a small auto-print script + a clean print stylesheet
      const printableHtml = html.replace(
        '</head>',
        '<style>@media print{@page{size:A4;margin:18mm;}body{margin:0;}}'
        + 'body{background:#fff;}</style>'
        + '<script>window.onload=function(){setTimeout(function(){window.focus();window.print();},250);};<\/script>'
        + '</head>',
      )

      const iframe = document.createElement('iframe')
      iframe.style.position = 'fixed'
      iframe.style.right    = '0'
      iframe.style.bottom   = '0'
      iframe.style.width    = '0'
      iframe.style.height   = '0'
      iframe.style.border   = '0'
      iframe.setAttribute('aria-hidden', 'true')
      iframe.title          = doc.title

      document.body.appendChild(iframe)

      const cleanup = () => {
        setTimeout(() => {
          try { document.body.removeChild(iframe) } catch (_) { /* ignore */ }
        }, 1000)
      }

      iframe.onload = () => {
        try {
          // The script in the HTML triggers print on load; resolve once user dismisses dialog.
          const win = iframe.contentWindow
          if (win) {
            const onAfterPrint = () => {
              win.removeEventListener('afterprint', onAfterPrint)
              cleanup()
              resolve()
            }
            win.addEventListener('afterprint', onAfterPrint)
            // Safety: also resolve after a generous timeout in case afterprint never fires
            setTimeout(() => { cleanup(); resolve() }, 60000)
          } else {
            cleanup()
            resolve()
          }
        } catch (e) {
          cleanup()
          reject(e)
        }
      }

      // Use srcdoc so the iframe loads fully self-contained HTML
      iframe.srcdoc = printableHtml
    } catch (e) {
      reject(e)
    }
  })
}

export async function downloadAsPDF(doc: DownloadDoc): Promise<void> {
  const md       = sectionsToMarkdown(doc)
  const filename = doc.docId + '_' + doc.project.replace(/\s+/g, '_') + '_' + doc.version + '.pdf'
  try {
    const resp = await client.post(
      '/export/from-markdown/pdf',
      { content: md, filename },
      { responseType: 'blob', timeout: 90000 },
    )
    // Validate response — server may have returned an error blob
    const blob = resp.data as Blob
    if (!blob || blob.size === 0 || (blob.type && blob.type.indexOf('pdf') === -1 && blob.type.indexOf('octet-stream') === -1)) {
      throw new Error('Invalid PDF response from server')
    }
    saveAs(blob, filename)
  } catch (err) {
    // Fallback: client-side print-to-PDF via hidden iframe (browser "Save as PDF")
    // This always works in modern browsers without any extra dependencies.
    console.warn('[downloadAsPDF] Server export failed; falling back to client-side print-to-PDF.', err)
    await downloadPDFClientSide(doc)
  }
}
