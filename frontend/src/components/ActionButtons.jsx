import React from 'react'
import Spinner from './common/Spinner'

/**
 * Action button row with streaming states and dirty-flag gating.
 */
export default function ActionButtons({
  onAnalyze,
  onGeneratePrompt,
  onStopStream,
  hasMessages,
  isLoading,
  isStreamingPrompt,
  isStreamingAnalysis,
  canAnalyze,
}) {
  const isBusy = isLoading !== false || isStreamingPrompt || isStreamingAnalysis
  const analyzeDisabled = !hasMessages || isBusy || !canAnalyze
  const analyzeTitle =
    hasMessages && !canAnalyze && !isBusy
      ? 'No changes recorded since last analysis'
      : undefined

  return (
    <div className="flex flex-col sm:flex-row gap-3">
      {/* Analyze Button / Stop Analyze Button */}
      {isStreamingAnalysis ? (
        <button
          id="stop-analyze-btn"
          type="button"
          onClick={onStopStream}
          className="flex-1 flex items-center justify-center gap-2 rounded-xl border border-rose-300 dark:border-rose-800 bg-rose-50 dark:bg-rose-950/40 px-4 py-3 text-sm font-semibold text-rose-700 dark:text-rose-300 shadow-sm hover:bg-rose-100 dark:hover:bg-rose-900/50 active:scale-98 transition-all"
        >
          <span className="h-2.5 w-2.5 rounded-sm bg-rose-600 dark:bg-rose-400 animate-pulse" />
          <span>Stop Analysis</span>
        </button>
      ) : (
        <button
          id="analyze-btn"
          type="button"
          onClick={onAnalyze}
          disabled={analyzeDisabled}
          title={analyzeTitle}
          className="flex-1 flex items-center justify-center gap-2 rounded-xl bg-blue-600 dark:bg-blue-600 px-4 py-3 text-sm font-semibold text-white shadow-sm hover:bg-blue-700 dark:hover:bg-blue-500 active:scale-98 disabled:opacity-40 disabled:cursor-not-allowed disabled:active:scale-100 transition-all"
        >
          {isLoading === 'analyze' ? (
            <>
              <Spinner size="h-4 w-4" />
              <span>Connecting...</span>
            </>
          ) : (
            <>
              <svg className="h-4 w-4" viewBox="0 0 20 20" fill="currentColor">
                <path fillRule="evenodd" d="M9 3.5a5.5 5.5 0 100 11 5.5 5.5 0 000-11zM2 9a7 7 0 1112.452 4.391l3.328 3.329a.75.75 0 11-1.06 1.06l-3.329-3.328A7 7 0 012 9z" clipRule="evenodd" />
              </svg>
              <span>Analyze Requirements</span>
            </>
          )}
        </button>
      )}

      {/* Generate Prompt / Stop Stream Button */}
      {isStreamingPrompt ? (
        <button
          id="stop-generating-btn"
          type="button"
          onClick={onStopStream}
          className="flex-1 flex items-center justify-center gap-2 rounded-xl border border-rose-300 dark:border-rose-800 bg-rose-50 dark:bg-rose-950/40 px-4 py-3 text-sm font-semibold text-rose-700 dark:text-rose-300 shadow-sm hover:bg-rose-100 dark:hover:bg-rose-900/50 active:scale-98 transition-all"
        >
          <span className="h-2.5 w-2.5 rounded-sm bg-rose-600 dark:bg-rose-400 animate-pulse" />
          <span>Stop</span>
        </button>
      ) : (
        <button
          id="generate-prompt-btn"
          type="button"
          onClick={onGeneratePrompt}
          disabled={!hasMessages || isBusy}
          className="flex-1 flex items-center justify-center gap-2 rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 px-4 py-3 text-sm font-semibold text-slate-800 dark:text-slate-100 shadow-sm hover:bg-slate-50 dark:hover:bg-slate-750 active:scale-98 disabled:opacity-40 disabled:cursor-not-allowed disabled:active:scale-100 transition-all"
        >
          {isLoading === 'prompt' ? (
            <>
              <Spinner size="h-4 w-4" className="text-slate-600 dark:text-slate-300" />
              <span>Connecting...</span>
            </>
          ) : (
            <>
              <svg className="h-4 w-4 text-slate-600 dark:text-slate-300" viewBox="0 0 20 20" fill="currentColor">
                <path fillRule="evenodd" d="M12.315 2c2.43 0 4.633.918 6.27 2.433.24.223.256.6.035.842a.602.602 0 01-.845.035A7.834 7.834 0 0012.315 3.2c-4.418 0-8 3.582-8 8s3.582 8 8 8c2.09 0 3.992-.802 5.419-2.122a.602.602 0 01.844.037.598.598 0 01-.037.842A9.167 9.167 0 0112.315 20.4c-5.08 0-9.2-4.12-9.2-9.2s4.12-9.2 9.2-9.2zm-2.457 4.908a.6.6 0 01.848.04l2.5 2.8a.6.6 0 010 .798l-2.5 2.8a.6.6 0 11-.896-.8l2.143-2.4-2.143-2.4a.6.6 0 01.048-.838z" clipRule="evenodd" />
              </svg>
              <span>Generate Prompt</span>
            </>
          )}
        </button>
      )}
    </div>
  )
}
