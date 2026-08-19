import React from 'react'
import AnalysisPanel from './AnalysisPanel'
import PromptPanel from './PromptPanel'

/**
 * Right-side results section with dual-view tabs, streaming support, and dark mode.
 * Fixed viewport height to enable clean internal scrolling while pinned in sticky desktop layout.
 */
export default function ResultsSection({
  isLoading,
  activeResult,
  analysisResult,
  isReanalyzed,
  generatedPrompt,
  isStreamingPrompt,
  isStreamingAnalysis,
  onStopStream,
  onSelectTab,
  onError,
}) {
  const hasAnalysis = Boolean(analysisResult) || isStreamingAnalysis
  const hasPrompt = Boolean(generatedPrompt) || isStreamingPrompt
  const hasBoth = hasAnalysis && hasPrompt

  return (
    <section className="rounded-2xl border border-slate-200/80 dark:border-slate-800 bg-white dark:bg-slate-900 shadow-sm p-4 sm:p-6 flex flex-col h-[calc(100vh-100px)] w-full transition-colors overflow-hidden">
      {/* Tab Switcher if both outputs exist */}
      {hasBoth && (
        <div className="flex items-center gap-1.5 p-1 bg-slate-100 dark:bg-slate-800/80 rounded-xl mb-3.5 flex-shrink-0">
          <button
            type="button"
            onClick={() => onSelectTab('analysis')}
            className={`flex-1 py-2 px-3 rounded-lg text-xs font-bold transition-all flex items-center justify-center gap-2 ${
              activeResult === 'analysis'
                ? 'bg-white dark:bg-slate-750 text-blue-600 dark:text-blue-400 shadow-2xs'
                : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-200'
            }`}
          >
            <span>Architecture Analysis</span>
            {isStreamingAnalysis && (
              <span className="h-2 w-2 rounded-full bg-blue-500 animate-ping" />
            )}
          </button>
          <button
            type="button"
            onClick={() => onSelectTab('prompt')}
            className={`flex-1 py-2 px-3 rounded-lg text-xs font-bold transition-all flex items-center justify-center gap-2 ${
              activeResult === 'prompt'
                ? 'bg-white dark:bg-slate-750 text-indigo-600 dark:text-indigo-400 shadow-2xs'
                : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-200'
            }`}
          >
            <span>Developer Prompt</span>
            {isStreamingPrompt && (
              <span className="h-2 w-2 rounded-full bg-indigo-500 animate-ping" />
            )}
          </button>
        </div>
      )}

      {/* Empty Initial State */}
      {!isLoading && !isStreamingAnalysis && !isStreamingPrompt && activeResult === null && !hasAnalysis && !hasPrompt && (
        <div className="flex flex-1 min-h-[340px] flex-col items-center justify-center gap-3.5 text-center px-4">
          <div className="flex h-16 w-16 items-center justify-center rounded-2xl bg-slate-100 dark:bg-slate-800 text-slate-400 dark:text-slate-500 border border-slate-200/60 dark:border-slate-700/60 shadow-2xs">
            <svg className="h-8 w-8" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={1.5}>
              <path strokeLinecap="round" strokeLinejoin="round" d="M19.5 14.25v-2.625a3.375 3.375 0 00-3.375-3.375h-1.5A1.125 1.125 0 0113.5 7.125v-1.5a3.375 3.375 0 00-3.375-3.375H8.25m0 12.75h7.5m-7.5 3H12M10.5 2.25H5.625c-.621 0-1.125.504-1.125 1.125v17.25c0 .621.504 1.125 1.125 1.125h12.75c.621 0 1.125-.504 1.125-1.125V11.25a9 9 0 00-9-9z" />
            </svg>
          </div>
          <div>
            <p className="text-sm sm:text-base font-semibold text-slate-800 dark:text-slate-200">
              Analysis &amp; Prompts will appear here
            </p>
            <p className="text-xs sm:text-sm text-slate-400 dark:text-slate-500 mt-1 max-w-sm leading-relaxed">
              Capture your client meeting requirements on the left, then click <strong className="text-slate-700 dark:text-slate-300">Analyze Requirements</strong> or <strong className="text-slate-700 dark:text-slate-300">Generate Prompt</strong>.
            </p>
          </div>
        </div>
      )}

      {/* Analysis Result View (rendered progressively when streaming or completed) */}
      {(activeResult === 'analysis' || (isStreamingAnalysis && activeResult !== 'prompt')) && (
        <div className="flex-1 overflow-hidden">
          <AnalysisPanel
            analysis={analysisResult}
            isReanalyzed={isReanalyzed}
            isAnalyzing={isStreamingAnalysis}
            onError={onError}
          />
        </div>
      )}

      {/* Generated Prompt View */}
      {(activeResult === 'prompt' || (isStreamingPrompt && activeResult !== 'analysis')) && (
        <div className="flex-1 overflow-hidden">
          <PromptPanel
            prompt={generatedPrompt}
            isStreaming={isStreamingPrompt}
            onStopStream={onStopStream}
          />
        </div>
      )}
    </section>
  )
}
