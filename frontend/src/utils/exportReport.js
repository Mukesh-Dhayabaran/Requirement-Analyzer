import {
  Document,
  Packer,
  Paragraph,
  TextRun,
  HeadingLevel,
  Table,
  TableRow,
  TableCell,
  WidthType,
  BorderStyle,
} from 'docx'
import jsPDF from 'jspdf'
import html2canvas from 'html2canvas'

function saveBlob(blob, filename) {
  const url = URL.createObjectURL(blob)
  const a = document.createElement('a')
  a.href = url
  a.download = filename
  document.body.appendChild(a)
  a.click()
  document.body.removeChild(a)
  URL.revokeObjectURL(url)
}

/**
 * Extract a clean project name for filenames
 */
export function extractProjectTitle(markdown) {
  if (!markdown) return 'Architecture_Analysis_Report'

  const h1Match = markdown.match(/^#\s+(.+)$/m)
  if (h1Match && h1Match[1]) {
    return h1Match[1].replace(/[^a-zA-Z0-9_-]/g, '_').substring(0, 40)
  }

  const summaryMatch = markdown.match(/##\s+.*?Project Summary\s*\n+([^\n#]+)/i)
  if (summaryMatch && summaryMatch[1]) {
    const words = summaryMatch[1].trim().split(/\s+/).slice(0, 4).join('_')
    return (
      words.replace(/[^a-zA-Z0-9_-]/g, '').substring(0, 30) ||
      'Architecture_Analysis_Report'
    )
  }

  return 'Architecture_Analysis_Report'
}

/**
 * Convert Markdown text to high-contrast, print-safe standalone HTML
 */
function markdownToPrintHtml(markdownText, title) {
  const lines = markdownText.split('\n')
  let html = `
    <div style="font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, Helvetica, Arial, sans-serif; background-color: #ffffff; color: #0f172a; padding: 36px 40px; width: 780px; box-sizing: border-box; line-height: 1.6; font-size: 13px;">
      <div style="border-bottom: 2px solid #2563eb; padding-bottom: 12px; margin-bottom: 24px;">
        <h1 style="font-size: 22px; font-weight: 800; color: #0f172a; margin: 0 0 6px 0; letter-spacing: -0.02em;">
          AI Architecture &amp; Requirements Analysis
        </h1>
        <p style="font-size: 11px; color: #64748b; margin: 0; font-weight: 500;">
          Document: <strong>${title.replace(/_/g, ' ')}</strong> &bull; Generated on ${new Date().toLocaleDateString()} at ${new Date().toLocaleTimeString()}
        </p>
      </div>
  `

  let inTable = false
  let inList = false
  let listType = 'ul'

  function closeList() {
    if (inList) {
      html += listType === 'ul' ? '</ul>' : '</ol>'
      inList = false
    }
  }

  function closeTable() {
    if (inTable) {
      html += '</tbody></table></div>'
      inTable = false
    }
  }

  for (let i = 0; i < lines.length; i++) {
    const rawLine = lines[i]
    const line = rawLine.trim()

    // Table parsing
    if (line.startsWith('|') && line.endsWith('|')) {
      closeList()
      // Skip separator rows e.g. |:---|:---|
      if (/^\|(\s*:?-+:?\s*\|)+$/.test(line)) {
        continue
      }

      const cells = line
        .slice(1, -1)
        .split('|')
        .map((c) => c.trim())

      if (!inTable) {
        inTable = true
        html += `
          <div style="margin: 16px 0; overflow: hidden; border: 1px solid #cbd5e1; border-radius: 8px;">
            <table style="width: 100%; border-collapse: collapse; text-align: left; font-size: 12px; background: #ffffff;">
              <thead>
                <tr style="background-color: #f1f5f9; border-bottom: 2px solid #cbd5e1;">
        `
        cells.forEach((cell) => {
          html += `<th style="padding: 9px 12px; font-weight: 700; color: #0f172a; border-right: 1px solid #e2e8f0; font-size: 11px; text-transform: uppercase; letter-spacing: 0.03em;">${formatInlineHtml(cell)}</th>`
        })
        html += `</tr></thead><tbody>`
      } else {
        html += `<tr style="border-bottom: 1px solid #e2e8f0;">`
        cells.forEach((cell) => {
          html += `<td style="padding: 8px 12px; color: #334155; border-right: 1px solid #f1f5f9; vertical-align: top;">${formatInlineHtml(cell)}</td>`
        })
        html += `</tr>`
      }
      continue
    } else if (inTable) {
      closeTable()
    }

    if (!line) {
      closeList()
      continue
    }

    // Headings
    if (line.startsWith('## ')) {
      closeList()
      const headingText = line.replace('## ', '').replace(/[📌👥⚡🗄️🔄🛡️❓]/g, '').trim()
      html += `
        <h2 style="font-size: 13px; font-weight: 800; text-transform: uppercase; letter-spacing: 0.05em; color: #0f172a; margin-top: 24px; margin-bottom: 10px; padding-bottom: 6px; border-bottom: 1px solid #e2e8f0;">
          ${headingText}
        </h2>
      `
    } else if (line.startsWith('### ')) {
      closeList()
      const headingText = line.replace('### ', '').trim()
      html += `
        <h3 style="font-size: 12px; font-weight: 700; text-transform: uppercase; letter-spacing: 0.03em; color: #4338ca; margin-top: 14px; margin-bottom: 6px;">
          ${headingText}
        </h3>
      `
    } else if (line.startsWith('- ') || line.startsWith('* ')) {
      if (!inList || listType !== 'ul') {
        closeList()
        html += '<ul style="margin: 8px 0; padding-left: 20px; color: #1e293b; space-y: 4px;">'
        inList = true
        listType = 'ul'
      }
      html += `<li style="margin-bottom: 4px; color: #1e293b;">${formatInlineHtml(line.substring(2))}</li>`
    } else if (/^\d+\.\s/.test(line)) {
      if (!inList || listType !== 'ol') {
        closeList()
        html += '<ol style="margin: 8px 0; padding-left: 20px; color: #1e293b;">'
        inList = true
        listType = 'ol'
      }
      const itemText = line.replace(/^\d+\.\s+/, '')
      html += `<li style="margin-bottom: 4px; color: #1e293b;">${formatInlineHtml(itemText)}</li>`
    } else if (line.startsWith('> ')) {
      closeList()
      html += `
        <div style="border-left: 4px solid #3b82f6; background-color: #eff6ff; padding: 8px 14px; margin: 12px 0; font-style: italic; color: #1e3a8a; border-radius: 0 6px 6px 0;">
          ${formatInlineHtml(line.substring(2))}
        </div>
      `
    } else {
      closeList()
      html += `<p style="margin: 8px 0; color: #1e293b; font-size: 13px; line-height: 1.6;">${formatInlineHtml(line)}</p>`
    }
  }

  closeList()
  closeTable()

  html += '</div>'
  return html
}

function formatInlineHtml(text) {
  if (!text) return ''
  return text
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/(`[^`]+`)\s*,\s*(?=`)/g, '$1 ')
    .replace(/\*?\s*\(Inferred\)\*?:?/gi, '<span style="background-color: #f3e8ff; color: #7e22ce; border: 1px solid #e9d5ff; padding: 1px 7px; border-radius: 9999px; font-size: 10px; font-weight: 700; margin-left: 6px; display: inline-block;">Inferred</span>')
    .replace(/\*?\s*\(Optional\)\*?:?/gi, '<span style="background-color: #f1f5f9; color: #475569; border: 1px solid #e2e8f0; padding: 1px 7px; border-radius: 9999px; font-size: 10px; font-weight: 700; margin-left: 6px; display: inline-block;">Optional</span>')
    .replace(/\*?\s*\(Required\)\*?:?/gi, '<span style="background-color: #ecfdf5; color: #047857; border: 1px solid #a7f3d0; padding: 1px 7px; border-radius: 9999px; font-size: 10px; font-weight: 700; margin-left: 6px; display: inline-block;">Required</span>')
    .replace(/\*\*(.*?)\*\*/g, '<strong style="color: #0f172a; font-weight: 700;">$1</strong>')
    .replace(/`([^`]+)`/g, '<code style="background-color: #f1f5f9; color: #1d4ed8; padding: 2px 5px; border-radius: 4px; font-family: monospace; font-size: 11px; border: 1px solid #e2e8f0; margin-right: 3px;">$1</code>')
}

/**
 * Export structured markdown analysis directly into a genuine Microsoft Word (.docx) document
 */
export async function exportToDocx(markdownText, customTitle) {
  if (!markdownText) return

  const title = customTitle || extractProjectTitle(markdownText)
  const lines = markdownText.split('\n')
  const docChildren = []

  // Document Title Header
  docChildren.push(
    new Paragraph({
      text: 'AI Architecture & Requirements Analysis',
      heading: HeadingLevel.TITLE,
      spacing: { after: 180 },
    })
  )

  docChildren.push(
    new Paragraph({
      children: [
        new TextRun({
          text: `Project: ${title.replace(/_/g, ' ')} | Generated on ${new Date().toLocaleDateString()} at ${new Date().toLocaleTimeString()}`,
          italics: true,
          color: '64748B',
          size: 19,
        }),
      ],
      spacing: { after: 320 },
    })
  )

  let inTable = false
  let tableRows = []

  function flushTable() {
    if (tableRows.length > 0) {
      const docxTable = new Table({
        width: { size: 100, type: WidthType.PERCENTAGE },
        rows: tableRows,
        spacing: { after: 220 },
      })
      docChildren.push(docxTable)
      tableRows = []
    }
    inTable = false
  }

  for (let i = 0; i < lines.length; i++) {
    const rawLine = lines[i]
    const line = rawLine.trim()

    // Table rows
    if (line.startsWith('|') && line.endsWith('|')) {
      if (/^\|(\s*:?-+:?\s*\|)+$/.test(line)) {
        continue
      }

      inTable = true
      const cells = line
        .slice(1, -1)
        .split('|')
        .map((c) => c.trim())

      const isHeader = tableRows.length === 0

      const row = new TableRow({
        children: cells.map(
          (cellText) =>
            new TableCell({
              children: [
                new Paragraph({
                  children: [
                    new TextRun({
                      text: cellText.replace(/`/g, ''),
                      bold: isHeader,
                      size: isHeader ? 20 : 19,
                      color: isHeader ? '0F172A' : '334155',
                    }),
                  ],
                }),
              ],
              shading: isHeader ? { fill: 'F1F5F9' } : undefined,
              margins: { top: 100, bottom: 100, left: 120, right: 120 },
              borders: {
                top: { style: BorderStyle.SINGLE, size: 1, color: 'CBD5E1' },
                bottom: { style: BorderStyle.SINGLE, size: 1, color: 'CBD5E1' },
                left: { style: BorderStyle.SINGLE, size: 1, color: 'CBD5E1' },
                right: { style: BorderStyle.SINGLE, size: 1, color: 'CBD5E1' },
              },
            })
        ),
      })
      tableRows.push(row)
      continue
    } else if (inTable) {
      flushTable()
    }

    if (!line) continue

    // Headings
    if (line.startsWith('## ')) {
      docChildren.push(
        new Paragraph({
          text: line.replace('## ', '').replace(/[📌👥⚡🗄️🔄🛡️❓]/g, '').trim(),
          heading: HeadingLevel.HEADING_1,
          spacing: { before: 280, after: 100 },
        })
      )
    } else if (line.startsWith('### ')) {
      docChildren.push(
        new Paragraph({
          text: line.replace('### ', '').trim(),
          heading: HeadingLevel.HEADING_2,
          spacing: { before: 180, after: 80 },
        })
      )
    } else if (line.startsWith('- ') || line.startsWith('* ')) {
      const bulletContent = line.substring(2)
      docChildren.push(
        new Paragraph({
          children: parseInlineFormatting(bulletContent),
          bullet: { level: 0 },
          spacing: { after: 70 },
        })
      )
    } else if (/^\d+\.\s/.test(line)) {
      const numberMatch = line.match(/^(\d+)\.\s+(.*)$/)
      if (numberMatch) {
        docChildren.push(
          new Paragraph({
            children: [
              new TextRun({ text: `${numberMatch[1]}. `, bold: true, color: '0F172A' }),
              ...parseInlineFormatting(numberMatch[2]),
            ],
            spacing: { after: 70 },
          })
        )
      }
    } else {
      docChildren.push(
        new Paragraph({
          children: parseInlineFormatting(line),
          spacing: { after: 120 },
        })
      )
    }
  }

  if (inTable) flushTable()

  const doc = new Document({
    sections: [
      {
        properties: {
          page: {
            margin: { top: 1440, bottom: 1440, left: 1440, right: 1440 },
          },
        },
        children: docChildren,
      },
    ],
  })

  const blob = await Packer.toBlob(doc)
  saveBlob(blob, `${title}_Analysis.docx`)
}

function parseInlineFormatting(text) {
  const runs = []
  const parts = text.split(/(\*\*.*?\*\*)/g)

  for (const part of parts) {
    if (part.startsWith('**') && part.endsWith('**')) {
      runs.push(
        new TextRun({
          text: part.slice(2, -2),
          bold: true,
          color: '0F172A',
        })
      )
    } else if (part) {
      runs.push(
        new TextRun({
          text: part.replace(/`/g, ''),
          color: '334155',
        })
      )
    }
  }
  return runs.length > 0 ? runs : [new TextRun({ text, color: '334155' })]
}

/**
 * Export high-resolution, print-safe PDF completely decoupled from app theme
 */
export async function exportToPdf(markdownText, customTitle) {
  if (!markdownText) return

  const title = customTitle || extractProjectTitle(markdownText)
  const printHtml = markdownToPrintHtml(markdownText, title)

  // Create temporary container for clean rendering
  const tempContainer = document.createElement('div')
  tempContainer.style.position = 'fixed'
  tempContainer.style.left = '-9999px'
  tempContainer.style.top = '0'
  tempContainer.style.width = '780px'
  tempContainer.style.backgroundColor = '#ffffff'
  tempContainer.style.zIndex = '-9999'
  tempContainer.innerHTML = printHtml

  document.body.appendChild(tempContainer)

  try {
    const canvas = await html2canvas(tempContainer, {
      scale: 2,
      useCORS: true,
      logging: false,
      backgroundColor: '#ffffff',
      windowWidth: 800,
    })

    const imgData = canvas.toDataURL('image/png')
    const pdf = new jsPDF('p', 'mm', 'a4')

    const pdfWidth = pdf.internal.pageSize.getWidth()
    const pdfHeight = pdf.internal.pageSize.getHeight()
    const margin = 12

    const contentWidth = pdfWidth - margin * 2
    const contentHeight = (canvas.height * contentWidth) / canvas.width

    let heightLeft = contentHeight
    let position = margin

    pdf.addImage(imgData, 'PNG', margin, position, contentWidth, contentHeight)
    heightLeft -= pdfHeight - margin * 2

    while (heightLeft > 0) {
      position = heightLeft - contentHeight + margin
      pdf.addPage()
      pdf.addImage(imgData, 'PNG', margin, position, contentWidth, contentHeight)
      heightLeft -= pdfHeight - margin * 2
    }

    pdf.save(`${title}_Analysis.pdf`)
  } finally {
    document.body.removeChild(tempContainer)
  }
}
