import React, { useState, useEffect, useRef } from 'react'

/**
 * Generated Prompt Panel with clean streaming view, glowing cursor, and copy functionality.
 */
export default function PromptPanel({ prompt, isStreaming, onStopStream }) {
  const [copied, setCopied] = useState(false)
  const promptContainerRef = useRef(null)

  // Auto-scroll as tokens stream in
  useEffect(() => {
    if (isStreaming && promptContainerRef.current) {
      promptContainerRef.current.scrollTop = promptContainerRef.current.scrollHeight
    }
  }, [prompt, isStreaming])

  const handleCopy = async () => {
    if (!prompt || isStreaming) return
    try {
      if (navigator.clipboard && window.isSecureContext) {
        await navigator.clipboard.writeText(prompt)
      } else {
        const el = document.createElement('textarea')
        el.value = prompt
        el.style.position = 'fixed'
        el.style.left = '-999999px'
        document.body.appendChild(el)
        el.focus()
        el.select()
        document.execCommand('copy')
        el.remove()
      }
      setCopied(true)
      setTimeout(() => setCopied(false), 2000)
    } catch {
      setCopied(false)
    }
  }

  if (!prompt && !isStreaming) return null

  return (
    <div className="flex flex-col h-full overflow-hidden">
      {/* Header bar */}
      <div className="flex items-center justify-between pb-3 border-b border-slate-100 dark:border-slate-800 flex-shrink-0">
        <div className="flex items-center gap-2.5">
          <div className="flex h-7 w-7 items-center justify-center rounded-lg bg-indigo-50 dark:bg-indigo-950/60 text-indigo-600 dark:text-indigo-400 border border-indigo-100 dark:border-indigo-800/60">
            <svg className="h-4 w-4" viewBox="0 0 20 20" fill="currentColor">
              <path fillRule="evenodd" d="M12.315 2c2.43 0 4.633.918 6.27 2.433.24.223.256.6.035.842a.602.602 0 01-.845.035A7.834 7.834 0 0012.315 3.2c-4.418 0-8 3.582-8 8s3.582 8 8 8c2.09 0 3.992-.802 5.419-2.122a.602.602 0 01.844.037.598.598 0 01-.037.842A9.167 9.167 0 0112.315 20.4c-5.08 0-9.2-4.12-9.2-9.2s4.12-9.2 9.2-9.2zm-2.457 4.908a.6.6 0 01.848.04l2.5 2.8a.6.6 0 010 .798l-2.5 2.8a.6.6 0 11-.896-.8l2.143-2.4-2.143-2.4a.6.6 0 01.048-.838z" clipRule="evenodd" />
            </svg>
          </div>
          <h2 className="text-base font-bold text-slate-900 dark:text-slate-100">Generated Prompt</h2>
        </div>

        <div className="flex items-center gap-2">
          {/* Stop Stream Button */}
          {isStreaming && onStopStream && (
            <button
              id="stop-prompt-btn"
              type="button"
              onClick={onStopStream}
              className="flex items-center gap-1.5 rounded-lg border border-rose-200 dark:border-rose-800 bg-rose-50 dark:bg-rose-950/50 px-2.5 py-1 text-xs font-semibold text-rose-700 dark:text-rose-300 hover:bg-rose-100 dark:hover:bg-rose-900/60 transition-all"
            >
              <span className="h-2 w-2 rounded-sm bg-rose-600 dark:bg-rose-400" />
              Stop
            </button>
          )}

          {/* Copy to Clipboard */}
          <button
            id="copy-prompt-btn"
            type="button"
            onClick={handleCopy}
            disabled={isStreaming || !prompt}
            className={`flex items-center gap-1.5 rounded-xl border px-3.5 py-1.5 text-xs font-semibold transition-all shadow-2xs ${
              isStreaming
                ? 'opacity-40 cursor-not-allowed border-slate-200 dark:border-slate-800 bg-slate-100 dark:bg-slate-850 text-slate-400'
                : copied
                ? 'border-emerald-300 dark:border-emerald-700 bg-emerald-50 dark:bg-emerald-950/60 text-emerald-700 dark:text-emerald-300 font-bold'
                : 'border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-700 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-750 active:scale-95'
            }`}
          >
            {copied ? (
              <>
                <svg className="h-3.5 w-3.5 text-emerald-600 dark:text-emerald-400" viewBox="0 0 20 20" fill="currentColor">
                  <path fillRule="evenodd" d="M16.704 4.153a.75.75 0 01.143 1.052l-8 10.5a.75.75 0 01-1.127.075l-4.5-4.5a.75.75 0 011.06-1.06l3.894 3.893 7.48-9.817a.75.75 0 011.05-.143z" clipRule="evenodd" />
                </svg>
                <span>Copied!</span>
              </>
            ) : (
              <>
                <svg className="h-3.5 w-3.5 text-slate-500 dark:text-slate-400" viewBox="0 0 20 20" fill="currentColor">
                  <path d="M7 3.5A1.5 1.5 0 018.5 2h3.879a1.5 1.5 0 011.06.44l3.122 3.12A1.5 1.5 0 0117 6.622V12.5a1.5 1.5 0 01-1.5 1.5h-1v-3.379a3 3 0 00-.879-2.121L10.5 5.379A3 3 0 008.379 4.5H7v-1z" />
                  <path d="M4.5 6A1.5 1.5 0 003 7.5v9A1.5 1.5 0 004.5 18h7a1.5 1.5 0 001.5-1.5v-5.879a1.5 1.5 0 00-.44-1.06L9.44 6.439A1.5 1.5 0 008.378 6H4.5z" />
                </svg>
                <span>Copy Prompt</span>
              </>
            )}
          </button>
        </div>
      </div>

      {/* Streaming Terminal-like Output */}
      <div className="flex-1 overflow-hidden pt-3 flex flex-col">
        <pre
          ref={promptContainerRef}
          className="flex-1 overflow-x-auto overflow-y-auto rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-900 dark:bg-slate-950 p-4 text-xs font-mono text-slate-100 leading-relaxed whitespace-pre-wrap break-words shadow-inner"
        >
          {prompt}
          {isStreaming && (
            <span className="inline-block w-2 h-4 ml-0.5 bg-blue-400 animate-pulse align-middle rounded-xs" />
          )}
        </pre>
      </div>
    </div>
  )
}
