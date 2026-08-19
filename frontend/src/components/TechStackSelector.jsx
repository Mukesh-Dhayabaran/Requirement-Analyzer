import React, { useState } from 'react'

const PRESET_OPTIONS = {
  frontend: ['React', 'Next.js', 'Vue.js', 'Svelte', 'Tailwind CSS', 'TypeScript', 'shadcn/ui'],
  backend: ['FastAPI (Python)', 'Node.js / Express', 'NestJS', 'Go (Golang)', 'Django', 'Spring Boot'],
  database: ['PostgreSQL', 'SQLite', 'MongoDB', 'Supabase', 'Redis', 'Prisma ORM'],
  auth: ['Clerk', 'NextAuth / Auth.js', 'JWT & Sessions', 'Supabase Auth', 'Firebase Auth'],
  hosting: ['Vercel', 'Docker', 'AWS', 'Render', 'Railway'],
}

/**
 * Tech Stack & Architecture Configuration Panel with collapsible view, presets, and custom tags.
 */
export default function TechStackSelector({ techStack, onChange, onClear }) {
  const [isOpen, setIsOpen] = useState(false)
  const [customInput, setCustomInput] = useState('')

  // Count active selections (categories + custom tags)
  const categoryCount = Object.entries(techStack || {})
    .filter(([k, v]) => k !== 'customTags' && Boolean(v))
    .length
  const customTagsCount = (techStack?.customTags || []).length
  const activeCount = categoryCount + customTagsCount

  const handleToggle = (category, value) => {
    const current = techStack[category]
    onChange({ ...techStack, [category]: current === value ? '' : value })
  }

  const handleAddCustomTag = () => {
    const trimmed = customInput.trim()
    if (!trimmed) return
    const currentTags = techStack.customTags || []
    if (!currentTags.includes(trimmed)) {
      onChange({ ...techStack, customTags: [...currentTags, trimmed] })
    }
    setCustomInput('')
  }

  const handleRemoveCustomTag = (tagToRemove) => {
    const currentTags = techStack.customTags || []
    onChange({ ...techStack, customTags: currentTags.filter((t) => t !== tagToRemove) })
  }

  return (
    <div className="rounded-2xl border border-slate-200/80 dark:border-slate-800 bg-white dark:bg-slate-900 shadow-sm overflow-hidden transition-colors">
      {/* Accordion Header */}
      <button
        type="button"
        onClick={() => setIsOpen(!isOpen)}
        className="w-full flex items-center justify-between p-3.5 sm:p-4 text-left hover:bg-slate-50/80 dark:hover:bg-slate-850/50 transition-colors"
      >
        <div className="flex items-center gap-3">
          <div className="flex h-8 w-8 items-center justify-center rounded-xl bg-indigo-50 dark:bg-indigo-950/50 text-indigo-600 dark:text-indigo-400 border border-indigo-100 dark:border-indigo-900/40 shadow-2xs">
            <svg className="h-4 w-4" viewBox="0 0 20 20" fill="currentColor">
              <path fillRule="evenodd" d="M12.315 2c2.43 0 4.633.918 6.27 2.433.24.223.256.6.035.842a.602.602 0 01-.845.035A7.834 7.834 0 0012.315 3.2c-4.418 0-8 3.582-8 8s3.582 8 8 8c2.09 0 3.992-.802 5.419-2.122a.602.602 0 01.844.037.598.598 0 01-.037.842A9.167 9.167 0 0112.315 20.4c-5.08 0-9.2-4.12-9.2-9.2s4.12-9.2 9.2-9.2zm-2.457 4.908a.6.6 0 01.848.04l2.5 2.8a.6.6 0 010 .798l-2.5 2.8a.6.6 0 11-.896-.8l2.143-2.4-2.143-2.4a.6.6 0 01.048-.838z" clipRule="evenodd" />
            </svg>
          </div>
          <div>
            <div className="flex items-center gap-2">
              <span className="text-xs sm:text-sm font-semibold text-slate-900 dark:text-slate-100">
                Target Tech Stack &amp; Frameworks
              </span>
              {activeCount > 0 && (
                <span className="inline-flex items-center rounded-full bg-indigo-50 dark:bg-indigo-950/60 px-2 py-0.5 text-[10px] font-bold text-indigo-700 dark:text-indigo-300 border border-indigo-200 dark:border-indigo-800/60">
                  {activeCount} selected
                </span>
              )}
            </div>
            <p className="text-[11px] text-slate-500 dark:text-slate-400 mt-0.5">
              {activeCount > 0
                ? 'Stack details will be injected into AI prompt generation'
                : 'Optional: Pre-select target frameworks or leave for AI defaults'}
            </p>
          </div>
        </div>

        <div className="flex items-center gap-2 text-slate-400 dark:text-slate-500">
          {/* <span className="text-xs hidden sm:inline text-slate-400 dark:text-slate-500 font-medium">
            {isOpen ? 'Collapse' : 'Configure'}
          </span> */}
          <svg
            className={`h-4 w-4 transition-transform duration-200 ${isOpen ? 'rotate-180' : ''}`}
            viewBox="0 0 20 20"
            fill="currentColor"
          >
            <path fillRule="evenodd" d="M5.23 7.21a.75.75 0 011.06.02L10 11.168l3.71-3.938a.75.75 0 111.08 1.04l-4.25 4.5a.75.75 0 01-1.08 0l-4.25-4.5a.75.75 0 01.02-1.06z" clipRule="evenodd" />
          </svg>
        </div>
      </button>

      {/* Accordion Content */}
      {isOpen && (
        <div className="border-t border-slate-100 dark:border-slate-800 p-4 sm:p-5 space-y-4 bg-slate-50/50 dark:bg-slate-850/30">
          {/* Preset Categories */}
          {Object.entries(PRESET_OPTIONS).map(([category, options]) => (
            <div key={category} className="space-y-1.5">
              <span className="text-[10px] font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400">
                {category}
              </span>
              <div className="flex flex-wrap gap-1.5">
                {options.map((opt) => {
                  const isSelected = techStack[category] === opt
                  return (
                    <button
                      key={opt}
                      type="button"
                      onClick={() => handleToggle(category, opt)}
                      className={`rounded-lg px-2.5 py-1 text-xs font-medium transition-all shadow-2xs ${
                        isSelected
                          ? 'bg-indigo-600 text-white shadow-xs'
                          : 'bg-white dark:bg-slate-800 text-slate-700 dark:text-slate-300 border border-slate-200 dark:border-slate-700 hover:border-indigo-300 dark:hover:border-indigo-600 hover:bg-indigo-50/40 dark:hover:bg-indigo-950/30'
                      }`}
                    >
                      {opt}
                    </button>
                  )
                })}
              </div>
            </div>
          ))}

          {/* Custom Tags Input */}
          <div className="space-y-1.5 pt-2 border-t border-slate-200/60 dark:border-slate-800">
            <span className="text-[10px] font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400">
              Custom Libraries / Architecture Notes
            </span>
            <div className="flex gap-2">
              <input
                type="text"
                value={customInput}
                onChange={(e) => setCustomInput(e.target.value)}
                onKeyDown={(e) => {
                  if (e.key === 'Enter') {
                    e.preventDefault()
                    handleAddCustomTag()
                  }
                }}
                placeholder="e.g. Zustand, Tailwind v3, Stripe API, Socket.io..."
                className="flex-1 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 px-3 py-1.5 text-xs text-slate-800 dark:text-slate-100 placeholder-slate-400 dark:placeholder-slate-500 focus:border-indigo-500 focus:outline-none focus:ring-1 focus:ring-indigo-500 shadow-2xs"
              />
              <button
                type="button"
                onClick={handleAddCustomTag}
                disabled={!customInput.trim()}
                className="rounded-xl bg-slate-200 dark:bg-slate-700 px-3.5 py-1.5 text-xs font-semibold text-slate-700 dark:text-slate-200 hover:bg-slate-300 dark:hover:bg-slate-600 disabled:opacity-40 disabled:cursor-not-allowed transition-all"
              >
                Add
              </button>
            </div>

            {/* Custom tags list */}
            {techStack.customTags && techStack.customTags.length > 0 && (
              <div className="flex flex-wrap gap-1.5 pt-1">
                {techStack.customTags.map((tag) => (
                  <span
                    key={tag}
                    className="inline-flex items-center gap-1 rounded-lg bg-indigo-100/80 dark:bg-indigo-950/60 border border-indigo-200 dark:border-indigo-800/60 px-2 py-0.5 text-xs font-medium text-indigo-800 dark:text-indigo-300"
                  >
                    {tag}
                    <button
                      type="button"
                      onClick={() => handleRemoveCustomTag(tag)}
                      className="text-indigo-600 dark:text-indigo-400 hover:text-indigo-900 dark:hover:text-indigo-200"
                    >
                      &times;
                    </button>
                  </span>
                ))}
              </div>
            )}
          </div>

          {/* Reset Action */}
          {activeCount > 0 && (
            <div className="flex justify-end pt-2 border-t border-slate-200/60 dark:border-slate-800">
              <button
                type="button"
                onClick={onClear}
                className="text-xs text-slate-500 dark:text-slate-400 hover:text-rose-600 dark:hover:text-rose-400 transition-colors"
              >
                Clear All Selections (Use AI Defaults)
              </button>
            </div>
          )}
        </div>
      )}
    </div>
  )
}
