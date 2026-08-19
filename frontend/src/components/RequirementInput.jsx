import React from 'react'

/**
 * Text input and Add Requirement button with enhanced focus states and responsiveness.
 */
export default function RequirementInput({ value, onChange, onAdd, inputRef, onKeyDown }) {
  const isAddDisabled = !value.trim()

  return (
    <div className="border-t border-slate-100 dark:border-slate-800 p-3 bg-slate-50/50 dark:bg-slate-850/40 flex items-center gap-2">
      <div className="relative flex-1">
        <input
          id="requirement-input"
          ref={inputRef}
          type="text"
          value={value}
          onChange={onChange}
          onKeyDown={onKeyDown}
          placeholder="Type requirement note... (Press Enter to add)"
          className="w-full rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 px-3.5 py-2.5 text-sm text-slate-800 dark:text-slate-100 placeholder-slate-400 dark:placeholder-slate-500 focus:border-blue-500 dark:focus:border-blue-400 focus:outline-none focus:ring-2 focus:ring-blue-500/20 dark:focus:ring-blue-400/20 transition-all shadow-2xs"
        />
      </div>
      <button
        id="add-requirement-btn"
        type="button"
        onClick={onAdd}
        disabled={isAddDisabled}
        className="inline-flex items-center justify-center gap-1.5 rounded-xl bg-blue-600 dark:bg-blue-500 px-4 py-2.5 text-sm font-semibold text-white shadow-sm hover:bg-blue-700 dark:hover:bg-blue-600 active:scale-95 disabled:opacity-40 disabled:cursor-not-allowed disabled:active:scale-100 transition-all flex-shrink-0"
      >
        <svg className="h-4 w-4" viewBox="0 0 20 20" fill="currentColor">
          <path fillRule="evenodd" d="M10 3a1 1 0 011 1v5h5a1 1 0 110 2h-5v5a1 1 0 11-2 0v-5H4a1 1 0 110-2h5V4a1 1 0 011-1z" clipRule="evenodd" />
        </svg>
        <span>Add</span>
      </button>
    </div>
  )
}
