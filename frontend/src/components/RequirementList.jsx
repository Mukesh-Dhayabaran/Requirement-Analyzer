import React from 'react'
import RequirementBubble from './RequirementBubble'
import RequirementInput from './RequirementInput'

/**
 * Requirements panel: running note list + input bar with modern styling.
 */
export default function RequirementList({
  messages,
  inputValue,
  onInputChange,
  onAddRequirement,
  onKeyDown,
  onEdit,
  onDelete,
  inputRef,
  listEndRef,
}) {
  return (
    <div className="rounded-2xl border border-slate-200/80 dark:border-slate-800 bg-white dark:bg-slate-900 shadow-sm overflow-hidden flex flex-col transition-colors">
      {/* Header bar */}
      <div className="border-b border-slate-100 dark:border-slate-800 px-4 sm:px-5 py-3 flex items-center justify-between bg-slate-50/70 dark:bg-slate-850/60">
        <div className="flex items-center gap-2">
          <svg className="h-4 w-4 text-blue-600 dark:text-blue-400" viewBox="0 0 20 20" fill="currentColor">
            <path fillRule="evenodd" d="M18 10c0 3.866-3.582 7-8 7a8.841 8.841 0 01-4.083-.98L2 17l1.338-3.123C2.493 12.767 2 11.434 2 10c0-3.866 3.582-7 8-7s8 3.134 8 7zM7 9H5v2h2V9zm8 0h-2v2h2V9zM9 9h2v2H9V9z" clipRule="evenodd" />
          </svg>
          <span className="text-sm font-semibold text-slate-800 dark:text-slate-200">Captured Requirements</span>
        </div>
        {messages.length > 0 && (
          <span className="inline-flex items-center gap-1 rounded-full bg-blue-50 dark:bg-blue-950/60 border border-blue-200 dark:border-blue-800/60 px-2.5 py-0.5 text-xs font-semibold text-blue-700 dark:text-blue-300">
            {messages.length} {messages.length === 1 ? 'requirement' : 'requirements'}
          </span>
        )}
      </div>

      {/* Messages list */}
      <div className="flex flex-col gap-3 p-4 min-h-[220px] max-h-[380px] overflow-y-auto">
        {messages.length === 0 ? (
          <div className="flex flex-col items-center justify-center my-auto min-h-[170px] gap-3 text-center px-4">
            <div className="flex h-12 w-12 items-center justify-center rounded-2xl bg-blue-50 dark:bg-blue-950/40 text-blue-600 dark:text-blue-400 border border-blue-100 dark:border-blue-900/50 shadow-2xs">
              <svg className="h-6 w-6" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={1.75}>
                <path strokeLinecap="round" strokeLinejoin="round" d="M12 9v6m3-3H9m12 0a9 9 0 11-18 0 9 9 0 0118 0z" />
              </svg>
            </div>
            <div>
              <p className="text-sm font-medium text-slate-800 dark:text-slate-200">No requirements recorded yet</p>
              <p className="text-xs text-slate-400 dark:text-slate-500 mt-1 max-w-xs">
                Type client discussion points or functional requirements below and hit Enter.
              </p>
            </div>
          </div>
        ) : (
          messages.map((msg, i) => (
            <RequirementBubble
              key={msg.id ?? i}
              index={i}
              text={msg.text}
              timestamp={msg.timestamp}
              isEdited={msg.isEdited}
              onEdit={onEdit}
              onDelete={onDelete}
            />
          ))
        )}
        <div ref={listEndRef} />
      </div>

      {/* Input bar */}
      <RequirementInput
        value={inputValue}
        onChange={onInputChange}
        onAdd={onAddRequirement}
        onKeyDown={onKeyDown}
        inputRef={inputRef}
      />
    </div>
  )
}
