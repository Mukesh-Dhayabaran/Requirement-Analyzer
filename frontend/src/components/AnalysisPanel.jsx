import React, { useState, useRef, useEffect, useMemo } from 'react'
import ReactMarkdown from 'react-markdown'
import remarkGfm from 'remark-gfm'
import rehypeRaw from 'rehype-raw'
import { exportToDocx, exportToPdf, extractProjectTitle } from '../utils/exportReport'

/**
 * Clean markdown for display:
 * 1. Remove raw emojis from headings (📌, 👥, ⚡, 🗄️, 🔄, 🛡️, ❓, 📁)
 * 2. Clean up bracketed titles like **[Requirement]**: -> **Requirement**:
 * 3. Strip commas between code tags in Data Entities table (e.g. `id`, `name` -> `id` `name`)
 * 4. Convert words with badge markers and trailing colons into clean HTML span tags parsed via rehype-raw
 */
function cleanReportMarkdown(text) {
  if (!text) return ''

  return text
    // Strip emojis from headings
    .replace(/^(#{1,6}\s*)[📌👥⚡🗄️🔄🛡️❓📁]+\s*/gm, '$1')
    // Remove commas between code tokens in table rows: e.g. `id`, `name`, `email` -> `id` `name` `email`
    .replace(/(`[^`]+`)\s*,\s*(?=`)/g, '$1 ')
    // Clean bracketed titles like **[Requirement]** -> **Requirement**
    .replace(/\*\*\[(.*?)\]\*\*/g, '**$1**')
    // Clean *(Inferred)*: or *(Inferred)* or (Inferred): into clean inline badge markers
    .replace(/\*?\s*\(Inferred\)\*?:?/gi, ' <span class="badge-inferred">Inferred</span> ')
    .replace(/\*?\s*\(Optional\)\*?:?/gi, ' <span class="badge-optional">Optional</span> ')
    .replace(/\*?\s*\(Required\)\*?:?/gi, ' <span class="badge-required">Required</span> ')
    .replace(/\*?\s*\(In Progress\)\*?:?/gi, ' <span class="badge-progress">In Progress</span> ')
}

/**
 * Rich, spacious Analysis Result Panel with clean badge rendering,
 * comma-free field names, and print-safe Word / PDF export.
 */
export default function AnalysisPanel({
  analysis,
  isReanalyzed,
  isAnalyzing,
  onError,
}) {
  const [isExporting, setIsExporting] = useState(false)
  const [showExportMenu, setShowExportMenu] = useState(false)
  const scrollContainerRef = useRef(null)
  const exportMenuRef = useRef(null)

  const rawMarkdown =
    typeof analysis === 'string'
      ? analysis
      : analysis?.markdown ||
        (analysis?.summary
          ? `## Project Summary\n${analysis.summary}\n\n## Actors & User Types\n${(analysis.actors || [])
              .map((a) => `- **${a.name}**: ${a.description}`)
              .join('\n')}`
          : '')

  // Cleaned markdown for display without special characters and with parsed badges
  const displayMarkdown = useMemo(() => cleanReportMarkdown(rawMarkdown), [rawMarkdown])

  // Auto-scroll as analysis stream arrives
  useEffect(() => {
    if (isAnalyzing && scrollContainerRef.current) {
      scrollContainerRef.current.scrollTop = scrollContainerRef.current.scrollHeight
    }
  }, [displayMarkdown, isAnalyzing])

  // Close export dropdown on outside click
  useEffect(() => {
    function handleClickOutside(event) {
      if (exportMenuRef.current && !exportMenuRef.current.contains(event.target)) {
        setShowExportMenu(false)
      }
    }
    document.addEventListener('mousedown', handleClickOutside)
    return () => document.removeEventListener('mousedown', handleClickOutside)
  }, [])

  if (!rawMarkdown && !isAnalyzing) return null

  const projectTitle = extractProjectTitle(rawMarkdown)

  const handleExportWord = async () => {
    try {
      setIsExporting(true)
      setShowExportMenu(false)
      await exportToDocx(rawMarkdown, projectTitle)
    } catch (err) {
      console.error('Word export error:', err)
      onError?.('Could not generate Word document. Please try again.')
    } finally {
      setIsExporting(false)
    }
  }

  const handleExportPdf = async () => {
    try {
      setIsExporting(true)
      setShowExportMenu(false)
      await exportToPdf(rawMarkdown, projectTitle)
    } catch (err) {
      console.error('PDF export error:', err)
      onError?.('Could not generate PDF document. Please try again.')
    } finally {
      setIsExporting(false)
    }
  }

  return (
    <div className="flex flex-col h-full overflow-hidden">
      {/* Sticky Header with Re-analyzed badge & Export actions */}
      <div className="flex items-center justify-between pb-3.5 border-b border-slate-200/80 dark:border-slate-800 flex-shrink-0">
        <div className="flex items-center gap-2.5">
          <div className="flex h-8 w-8 items-center justify-center rounded-xl bg-blue-50 dark:bg-blue-950/60 text-blue-600 dark:text-blue-400 border border-blue-100 dark:border-blue-800/60 shadow-2xs">
            <svg className="h-4.5 w-4.5" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={2}>
              <path strokeLinecap="round" strokeLinejoin="round" d="M9 12h6m-6 4h6m2 5H7a2 2 0 01-2-2V5a2 2 0 012-2h5.586a1 1 0 01.707.293l5.414 5.414a1 1 0 01.293.707V19a2 2 0 01-2 2z" />
            </svg>
          </div>
          <div>
            <h2 className="text-base font-bold text-slate-900 dark:text-slate-100 leading-tight">
              Architecture Analysis Report
            </h2>
            <p className="text-[11px] text-slate-400 dark:text-slate-500">
              Synthesized project blueprints, data models, and functional specifications
            </p>
          </div>
        </div>

        <div className="flex items-center gap-2">
          {/* Re-analyzed badge */}
          {isReanalyzed && (
            <span className="hidden sm:inline-flex items-center gap-1.5 rounded-full bg-amber-50 dark:bg-amber-950/60 px-2.5 py-1 text-xs font-semibold text-amber-700 dark:text-amber-300 border border-amber-200 dark:border-amber-800/60">
              <span className="h-1.5 w-1.5 rounded-full bg-amber-500 animate-pulse" />
              Re-analyzed
            </span>
          )}

          {/* Export Menu Dropdown */}
          <div className="relative inline-flex items-center" ref={exportMenuRef}>
            <button
              id="export-report-btn"
              type="button"
              onClick={() => setShowExportMenu(!showExportMenu)}
              disabled={isAnalyzing || isExporting}
              className="flex items-center gap-1.5 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 px-3 py-1.5 text-xs font-semibold text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-700 active:scale-95 disabled:opacity-40 disabled:cursor-not-allowed transition-all shadow-2xs"
            >
              {isExporting ? (
                <>
                  <span className="h-3 w-3 animate-spin rounded-full border-2 border-current border-t-transparent" />
                  <span>Exporting...</span>
                </>
              ) : (
                <>
                  <svg className="h-3.5 w-3.5 text-slate-500 dark:text-slate-400" viewBox="0 0 20 20" fill="currentColor">
                    <path fillRule="evenodd" d="M3 17a1 1 0 011-1h12a1 1 0 110 2H4a1 1 0 01-1-1zm3.293-7.707a1 1 0 011.414 0L9 10.586V3a1 1 0 112 0v7.586l1.293-1.293a1 1 0 111.414 1.414l-3 3a1 1 0 01-1.414 0l-3-3a1 1 0 010-1.414z" clipRule="evenodd" />
                  </svg>
                  <span>Export</span>
                  <svg className="h-3 w-3 text-slate-400" viewBox="0 0 20 20" fill="currentColor">
                    <path fillRule="evenodd" d="M5.293 7.293a1 1 0 011.414 0L10 10.586l3.293-3.293a1 1 0 111.414 1.414l-4 4a1 1 0 01-1.414 0l-4-4a1 1 0 010-1.414z" clipRule="evenodd" />
                  </svg>
                </>
              )}
            </button>

            {/* Dropdown Menu perfectly aligned below button */}
            {showExportMenu && (
              <div className="absolute right-0 top-full mt-1.5 w-48 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 p-1.5 shadow-xl z-50 animate-fade-in origin-top-right">
                <button
                  type="button"
                  onClick={handleExportWord}
                  className="flex w-full items-center gap-2.5 rounded-lg px-3 py-2 text-xs font-medium text-slate-700 dark:text-slate-200 hover:bg-blue-50 dark:hover:bg-blue-950/50 hover:text-blue-700 dark:hover:text-blue-300 transition-colors text-left"
                >
                  <svg className="h-4 w-4 text-blue-600 dark:text-blue-400 flex-shrink-0" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={2}>
                    <path strokeLinecap="round" strokeLinejoin="round" d="M9 12h6m-6 4h6m2 5H7a2 2 0 01-2-2V5a2 2 0 012-2h5.586a1 1 0 01.707.293l5.414 5.414a1 1 0 01.293.707V19a2 2 0 01-2 2z" />
                  </svg>
                  <span>Export as Word (.docx)</span>
                </button>
                <button
                  type="button"
                  onClick={handleExportPdf}
                  className="flex w-full items-center gap-2.5 rounded-lg px-3 py-2 text-xs font-medium text-slate-700 dark:text-slate-200 hover:bg-rose-50 dark:hover:bg-rose-950/50 hover:text-rose-700 dark:hover:text-rose-300 transition-colors text-left"
                >
                  <svg className="h-4 w-4 text-rose-600 dark:text-rose-400 flex-shrink-0" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={2}>
                    <path strokeLinecap="round" strokeLinejoin="round" d="M7 21h10a2 2 0 002-2V9.414a1 1 0 00-.293-.707l-5.414-5.414A1 1 0 0012.586 3H7a2 2 0 00-2 2v14a2 2 0 002 2z" />
                  </svg>
                  <span>Export as PDF</span>
                </button>
              </div>
            )}
          </div>
        </div>
      </div>

      {/* Spacious, Independently Scrollable Markdown Area */}
      <div
        ref={scrollContainerRef}
        className="flex-1 overflow-y-auto pt-5 pb-8 pr-2"
      >
        <div className="prose prose-slate dark:prose-invert max-w-none space-y-7">
          <ReactMarkdown
            remarkPlugins={[remarkGfm]}
            rehypePlugins={[rehypeRaw]}
            components={{
              h2: ({ node, children, ...props }) => (
                <div className="pt-3 first:pt-0">
                  <h2
                    className="text-sm sm:text-base font-bold uppercase tracking-wider text-slate-900 dark:text-slate-100 mb-3 pb-2 border-b border-slate-200/80 dark:border-slate-800 flex items-center gap-2"
                    {...props}
                  >
                    {children}
                  </h2>
                </div>
              ),
              h3: ({ node, ...props }) => (
                <h3
                  className="text-xs sm:text-sm font-bold text-indigo-600 dark:text-indigo-400 uppercase tracking-wide mt-4 mb-2"
                  {...props}
                />
              ),
              p: ({ node, ...props }) => (
                <p
                  className="text-sm leading-relaxed sm:leading-loose text-slate-700 dark:text-slate-300 my-3"
                  {...props}
                />
              ),
              ul: ({ node, ...props }) => (
                <ul className="space-y-2.5 my-3 pl-6 list-disc marker:text-blue-500 dark:marker:text-blue-400" {...props} />
              ),
              ol: ({ node, ...props }) => (
                <ol className="space-y-2.5 my-3 pl-6 list-decimal marker:font-semibold marker:text-indigo-600 dark:marker:text-indigo-400" {...props} />
              ),
              li: ({ node, ...props }) => (
                <li className="text-sm text-slate-700 dark:text-slate-300 leading-relaxed pl-1" {...props} />
              ),
              table: ({ node, ...props }) => (
                <div className="overflow-x-auto my-5 rounded-2xl border border-slate-200 dark:border-slate-800 shadow-sm bg-white dark:bg-slate-900">
                  <table className="min-w-full divide-y divide-slate-200 dark:divide-slate-800 text-left text-xs" {...props} />
                </div>
              ),
              thead: ({ node, ...props }) => (
                <thead className="bg-slate-50 dark:bg-slate-850 font-semibold text-slate-700 dark:text-slate-200" {...props} />
              ),
              tbody: ({ node, ...props }) => (
                <tbody className="divide-y divide-slate-100 dark:divide-slate-800/80 bg-white dark:bg-slate-900" {...props} />
              ),
              tr: ({ node, ...props }) => (
                <tr className="hover:bg-slate-50/80 dark:hover:bg-slate-800/50 transition-colors" {...props} />
              ),
              th: ({ node, ...props }) => (
                <th className="px-4 py-3 font-bold text-slate-900 dark:text-slate-100 border-b border-slate-200 dark:border-slate-800 whitespace-nowrap" {...props} />
              ),
              td: ({ node, children, ...props }) => (
                <td className="px-4 py-3 text-slate-700 dark:text-slate-300 align-top leading-relaxed" {...props}>
                  {children}
                </td>
              ),
              code: ({ node, inline, ...props }) =>
                inline ? (
                  <code className="inline-block rounded-md bg-slate-100 dark:bg-slate-800 px-2 py-0.5 font-mono text-[11px] font-semibold text-blue-700 dark:text-blue-300 border border-slate-200/80 dark:border-slate-700 my-0.5 mr-1" {...props} />
                ) : (
                  <code className="block overflow-x-auto rounded-2xl bg-slate-950 p-4 font-mono text-xs text-slate-200 my-3 border border-slate-800 leading-relaxed shadow-inner" {...props} />
                ),
              blockquote: ({ node, ...props }) => (
                <blockquote className="border-l-4 border-blue-500 bg-blue-50/70 dark:bg-blue-950/30 pl-4 py-2.5 my-3 text-xs sm:text-sm text-blue-950 dark:text-blue-200 rounded-r-2xl italic leading-relaxed" {...props} />
              ),
              strong: ({ node, ...props }) => (
                <strong className="font-semibold text-slate-900 dark:text-slate-100" {...props} />
              ),
              span: ({ node, className, children, ...props }) => {
                if (className?.includes('badge-inferred')) {
                  return (
                    <span className="inline-flex items-center rounded-full bg-purple-100 dark:bg-purple-950/70 border border-purple-200 dark:border-purple-800 px-2.5 py-0.5 text-[10px] font-bold text-purple-700 dark:text-purple-300 mx-1.5 align-middle shadow-2xs">
                      Inferred
                    </span>
                  )
                }
                if (className?.includes('badge-optional')) {
                  return (
                    <span className="inline-flex items-center rounded-full bg-slate-100 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 px-2 py-0.5 text-[10px] font-semibold text-slate-600 dark:text-slate-400 mx-1 align-middle">
                      Optional
                    </span>
                  )
                }
                if (className?.includes('badge-required')) {
                  return (
                    <span className="inline-flex items-center rounded-full bg-emerald-50 dark:bg-emerald-950/60 border border-emerald-200 dark:border-emerald-800/60 px-2 py-0.5 text-[10px] font-semibold text-emerald-700 dark:text-emerald-300 mx-1 align-middle">
                      Required
                    </span>
                  )
                }
                if (className?.includes('badge-progress')) {
                  return (
                    <span className="inline-flex items-center rounded-full bg-blue-50 dark:bg-blue-950/60 border border-blue-200 dark:border-blue-800/60 px-2 py-0.5 text-[10px] font-semibold text-blue-700 dark:text-blue-300 mx-1 align-middle">
                      In Progress
                    </span>
                  )
                }
                return <span className={className} {...props}>{children}</span>
              },
            }}
          >
            {displayMarkdown}
          </ReactMarkdown>

          {/* Live streaming typing indicator */}
          {isAnalyzing && (
            <div className="flex items-center gap-2 pt-2 text-xs font-semibold text-blue-600 dark:text-blue-400 animate-pulse">
              <span className="h-2 w-2 rounded-full bg-blue-500" />
              <span>Analyzing architecture and data entities...</span>
            </div>
          )}
        </div>
      </div>
    </div>
  )
}
