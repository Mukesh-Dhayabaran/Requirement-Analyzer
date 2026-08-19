import React, { useState, useEffect, useRef } from 'react'
import { formatTime } from '../utils/helpers'

/**
 * Requirement message item with inline editing, deletion, and dark/light mode support.
 */
export default function RequirementBubble({ text, timestamp, index, isEdited, onEdit, onDelete }) {
  const [isHovered, setIsHovered] = useState(false)
  const [isEditing, setIsEditing] = useState(false)
  const [draft, setDraft] = useState(text)
  const textareaRef = useRef(null)

  // Focus and select end when entering edit mode
  useEffect(() => {
    if (isEditing && textareaRef.current) {
      textareaRef.current.focus()
      textareaRef.current.selectionStart = textareaRef.current.value.length
    }
  }, [isEditing])

  function handleStartEdit() {
    setDraft(text)
    setIsEditing(true)
  }

  function handleSave() {
    const trimmed = draft.trim()
    if (trimmed && trimmed !== text) {
      onEdit(index, trimmed)
    }
    setIsEditing(false)
  }

  function handleCancel() {
    setDraft(text)
    setIsEditing(false)
  }

  function handleKeyDown(e) {
    if (e.key === 'Enter' && !e.shiftKey) {
      e.preventDefault()
      handleSave()
    } else if (e.key === 'Escape') {
      handleCancel()
    }
  }

  return (
    <div
      className="group relative flex flex-col items-start gap-1 w-full animate-fade-in"
      onMouseEnter={() => setIsHovered(true)}
      onMouseLeave={() => setIsHovered(false)}
    >
      <div className="flex items-start gap-2.5 w-full">
        {/* Index counter badge */}
        {typeof index === 'number' && (
          <span className="mt-1 flex h-5 w-5 flex-shrink-0 items-center justify-center rounded-full bg-blue-100 dark:bg-blue-900/60 text-[10px] font-bold text-blue-700 dark:text-blue-300 border border-blue-200 dark:border-blue-700/60 shadow-2xs">
            {index + 1}
          </span>
        )}

        {/* Message Content or Inline Edit Box */}
        <div className="flex-1 min-w-0">
          {isEditing ? (
            <div className="flex flex-col gap-2 rounded-xl border border-blue-400 dark:border-blue-500 bg-white dark:bg-slate-800 p-3 shadow-md">
              <textarea
                ref={textareaRef}
                value={draft}
                onChange={(e) => setDraft(e.target.value)}
                onKeyDown={handleKeyDown}
                rows={2}
                placeholder="Edit requirement..."
                className="w-full bg-transparent text-sm text-slate-800 dark:text-slate-100 placeholder-slate-400 dark:placeholder-slate-500 resize-none focus:outline-none leading-relaxed"
              />
              <div className="flex items-center justify-end gap-2 pt-1 border-t border-slate-100 dark:border-slate-700/80">
                <button
                  type="button"
                  onClick={handleCancel}
                  className="rounded-lg px-2.5 py-1 text-xs font-medium text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-700 transition-colors"
                >
                  Cancel
                </button>
                <button
                  type="button"
                  onClick={handleSave}
                  disabled={!draft.trim()}
                  className="rounded-lg bg-blue-600 dark:bg-blue-500 px-3 py-1 text-xs font-semibold text-white shadow-xs hover:bg-blue-700 dark:hover:bg-blue-600 disabled:opacity-40 transition-all"
                >
                  Save Changes
                </button>
              </div>
            </div>
          ) : (
            <div className="flex items-start justify-between gap-2 rounded-2xl rounded-tl-sm border border-blue-100 dark:border-slate-750 bg-blue-50/80 dark:bg-slate-800/90 px-4 py-2.5 shadow-2xs transition-colors group-hover:border-blue-200 dark:group-hover:border-slate-700">
              <p className="flex-1 text-sm text-slate-800 dark:text-slate-100 leading-relaxed break-words whitespace-pre-wrap">
                {text}
              </p>

              {/* Action buttons (Edit / Delete) */}
              <div className={`flex items-center gap-1 flex-shrink-0 transition-opacity duration-150 ${isHovered ? 'opacity-100' : 'opacity-80 sm:opacity-0'}`}>
                <button
                  type="button"
                  onClick={handleStartEdit}
                  title="Edit requirement"
                  className="flex h-6 w-6 items-center justify-center rounded-md text-slate-400 dark:text-slate-400 hover:text-blue-600 dark:hover:text-blue-400 hover:bg-blue-100/60 dark:hover:bg-slate-700/80 transition-all"
                >
                  <svg className="h-3.5 w-3.5" viewBox="0 0 20 20" fill="currentColor">
                    <path d="M13.586 3.586a2 2 0 112.828 2.828l-.793.793-2.828-2.828.793-.793zM11.379 5.793L3 14.172V17h2.828l8.38-8.379-2.83-2.828z" />
                  </svg>
                </button>
                <button
                  type="button"
                  onClick={() => onDelete(index)}
                  title="Delete requirement"
                  className="flex h-6 w-6 items-center justify-center rounded-md text-slate-400 dark:text-slate-400 hover:text-rose-600 dark:hover:text-rose-400 hover:bg-rose-50 dark:hover:bg-rose-950/50 transition-all"
                >
                  <svg className="h-3.5 w-3.5" viewBox="0 0 20 20" fill="currentColor">
                    <path fillRule="evenodd" d="M9 2a1 1 0 00-.894.553L7.382 4H4a1 1 0 000 2v10a2 2 0 002 2h8a2 2 0 002-2V6a1 1 0 100-2h-3.382l-.724-1.447A1 1 0 0011 2H9zM7 8a1 1 0 012 0v6a1 1 0 11-2 0V8zm5-1a1 1 0 00-1 1v6a1 1 0 102 0V8a1 1 0 00-1-1z" clipRule="evenodd" />
                  </svg>
                </button>
              </div>
            </div>
          )}
        </div>
      </div>

      {/* Timestamp & edited marker */}
      <div className="ml-7 flex items-center gap-1.5 text-[11px] text-slate-400 dark:text-slate-500 font-medium">
        <span>{formatTime(timestamp)}</span>
        {isEdited && (
          <span className="text-[10px] italic text-slate-400 dark:text-slate-500">(edited)</span>
        )}
      </div>
    </div>
  )
}
