import React from 'react'

/**
 * User-Friendly Inline Error Banner with Retry and Dismiss actions.
 */
export default function ErrorBanner({ message, onDismiss, onRetry, title = 'Unable to complete request' }) {
  if (!message) return null

  return (
    <div className="flex items-start gap-3 rounded-2xl border border-rose-200 dark:border-rose-800/80 bg-rose-50/90 dark:bg-rose-950/40 p-4 text-sm text-rose-800 dark:text-rose-300 shadow-sm transition-all animate-fade-in">
      <div className="flex h-6 w-6 items-center justify-center rounded-lg bg-rose-100 dark:bg-rose-900/60 text-rose-600 dark:text-rose-400 flex-shrink-0 mt-0.5">
        <svg className="h-4 w-4" viewBox="0 0 20 20" fill="currentColor">
          <path fillRule="evenodd" d="M10 18a8 8 0 100-16 8 8 0 000 16zM8.28 7.22a.75.75 0 00-1.06 1.06L8.94 10l-1.72 1.72a.75.75 0 101.06 1.06L10 11.06l1.72 1.72a.75.75 0 101.06-1.06L11.06 10l1.72-1.72a.75.75 0 00-1.06-1.06L10 8.94 8.28 7.22z" clipRule="evenodd" />
        </svg>
      </div>
      <div className="flex-1 min-w-0">
        <p className="font-bold text-rose-900 dark:text-rose-200 text-xs sm:text-sm">{title}</p>
        <p className="mt-0.5 text-xs text-rose-700 dark:text-rose-300/90 leading-relaxed break-words">
          {message}
        </p>
        {onRetry && (
          <div className="mt-2.5 flex items-center gap-2">
            <button
              type="button"
              onClick={onRetry}
              className="inline-flex items-center gap-1.5 rounded-lg bg-rose-600 dark:bg-rose-600 px-3 py-1 text-xs font-semibold text-white shadow-2xs hover:bg-rose-700 dark:hover:bg-rose-500 active:scale-95 transition-all"
            >
              <svg className="h-3.5 w-3.5" viewBox="0 0 20 20" fill="currentColor">
                <path fillRule="evenodd" d="M4 2a1 1 0 011 1v2.101a7.002 7.002 0 0111.601 2.566 1 1 0 11-1.885.666A5.002 5.002 0 005.999 7H9a1 1 0 010 2H4a1 1 0 01-1-1V3a1 1 0 011-1zm.008 9.057a1 1 0 011.276.61A5.002 5.002 0 0014.001 13H11a1 1 0 110-2h5a1 1 0 011 1v5a1 1 0 11-2 0v-2.101a7.002 7.002 0 01-11.601-2.566 1 1 0 01.61-1.276z" clipRule="evenodd" />
              </svg>
              <span>Retry</span>
            </button>
          </div>
        )}
      </div>
      {onDismiss && (
        <button
          type="button"
          onClick={onDismiss}
          className="text-rose-400 dark:text-rose-500 hover:text-rose-700 dark:hover:text-rose-300 transition-colors p-1 rounded-md"
          aria-label="Dismiss error"
        >
          ✕
        </button>
      )}
    </div>
  )
}
