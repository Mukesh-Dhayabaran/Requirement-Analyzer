import React, { useState, useRef, useEffect, useCallback } from 'react'
import Header from './components/Header'
import RequirementList from './components/RequirementList'
import TechStackSelector from './components/TechStackSelector'
import ActionButtons from './components/ActionButtons'
import ResultsSection from './components/ResultsSection'
import ErrorBanner from './components/common/ErrorBanner'

const TECH_STACK_STORAGE_KEY = 'req_analyzer_tech_stack'
const THEME_STORAGE_KEY = 'req_analyzer_theme'
const API_BASE_URL = import.meta.env.VITE_API_URL || 'https://requirement-analyzer.onrender.com'

const DEFAULT_TECH_STACK = {
  frontend: '',
  backend: '',
  database: '',
  auth: '',
  hosting: '',
  customTags: [],
}

/**
 * Format raw error messages into clean, non-technical user-friendly text
 */
function formatUserFriendlyError(rawError) {
  if (!rawError) return 'An unexpected issue occurred. Please try again.'
  const errStr = typeof rawError === 'string' ? rawError : rawError.message || String(rawError)

  if (errStr.includes('429') || errStr.includes('RESOURCE_EXHAUSTED') || errStr.includes('quota')) {
    return 'The AI service is temporarily busy (rate limit reached). Please wait a few seconds and try again.'
  }
  if (errStr.includes('Failed to fetch') || errStr.includes('NetworkError') || errStr.includes('Connection')) {
    return 'Could not connect to the backend server. Please make sure the server is running and check your connection.'
  }
  if (errStr.includes('timed out') || errStr.includes('Timeout')) {
    return 'The request took longer than expected. Please click Retry to generate again.'
  }
  if (errStr.includes('502') || errStr.includes('Bad Gateway')) {
    return 'The AI service encountered a temporary error. Please try again in a moment.'
  }

  return errStr.replace(/^Error:\s*/i, '')
}

/**
 * Main Application Orchestrator
 */
export default function App() {
  const [inputValue, setInputValue] = useState('')
  const [messages, setMessages] = useState([])
  const [analysisResult, setAnalysisResult] = useState('')
  const [generatedPrompt, setGeneratedPrompt] = useState('')
  const [isLoading, setIsLoading] = useState(false)
  const [isStreamingPrompt, setIsStreamingPrompt] = useState(false)
  const [isStreamingAnalysis, setIsStreamingAnalysis] = useState(false)
  const [errorInfo, setErrorInfo] = useState(null)
  const [analysisCount, setAnalysisCount] = useState(0)
  const [activeResult, setActiveResult] = useState(null)
  const [isDirty, setIsDirty] = useState(true)
  const [deletedItemToast, setDeletedItemToast] = useState(null)

  // Dark / Light Mode with OS preference detection & localStorage persistence
  const [isDark, setIsDark] = useState(() => {
    try {
      const saved = localStorage.getItem(THEME_STORAGE_KEY)
      if (saved !== null) return saved === 'dark'
      return (
        window.matchMedia &&
        window.matchMedia('(prefers-color-scheme: dark)').matches
      )
    } catch {
      return false
    }
  })

  // Sync theme class and data-theme attribute on root element
  useEffect(() => {
    if (isDark) {
      document.documentElement.classList.add('dark')
      document.documentElement.setAttribute('data-theme', 'dark')
    } else {
      document.documentElement.classList.remove('dark')
      document.documentElement.setAttribute('data-theme', 'light')
    }
    try {
      localStorage.setItem(THEME_STORAGE_KEY, isDark ? 'dark' : 'light')
    } catch (e) {
      console.error('Failed to save theme preference:', e)
    }
  }, [isDark])

  const handleToggleTheme = () => setIsDark((prev) => !prev)

  // Tech stack state with localStorage persistence
  const [techStack, setTechStack] = useState(() => {
    try {
      const saved = localStorage.getItem(TECH_STACK_STORAGE_KEY)
      return saved ? JSON.parse(saved) : DEFAULT_TECH_STACK
    } catch {
      return DEFAULT_TECH_STACK
    }
  })

  const listEndRef = useRef(null)
  const inputRef = useRef(null)
  const abortControllerRef = useRef(null)
  const toastTimeoutRef = useRef(null)

  // Auto-scroll requirement list when a new message is appended
  useEffect(() => {
    listEndRef.current?.scrollIntoView({ behavior: 'smooth' })
  }, [messages.length])

  const handleTechStackChange = (updated) => {
    setTechStack(updated)
    try {
      localStorage.setItem(TECH_STACK_STORAGE_KEY, JSON.stringify(updated))
    } catch (e) {
      console.error('Failed to save tech stack to localStorage:', e)
    }
  }

  const handleClearTechStack = () => {
    setTechStack(DEFAULT_TECH_STACK)
    try {
      localStorage.removeItem(TECH_STACK_STORAGE_KEY)
    } catch (e) {
      console.error('Failed to clear tech stack in localStorage:', e)
    }
  }

  // ---------------------------------------------------------------------------
  // Action Handlers
  // ---------------------------------------------------------------------------

  function handleAddRequirement() {
    const trimmed = inputValue.trim()
    if (!trimmed) return

    setMessages((prev) => [
      ...prev,
      { id: Date.now() + Math.random().toString(36).substr(2, 4), text: trimmed, timestamp: new Date() },
    ])
    setInputValue('')
    setIsDirty(true)
    setErrorInfo(null)
    inputRef.current?.focus()
  }

  function handleEditRequirement(index, newText) {
    setMessages((prev) =>
      prev.map((msg, i) =>
        i === index
          ? { ...msg, text: newText, isEdited: true, timestamp: new Date() }
          : msg
      )
    )
    setIsDirty(true)
    setErrorInfo(null)
  }

  function handleDeleteRequirement(index) {
    const target = messages[index]
    if (!target) return

    setMessages((prev) => prev.filter((_, i) => i !== index))
    setIsDirty(true)
    setErrorInfo(null)

    if (toastTimeoutRef.current) clearTimeout(toastTimeoutRef.current)
    setDeletedItemToast({ item: target, index })

    toastTimeoutRef.current = setTimeout(() => {
      setDeletedItemToast(null)
    }, 4500)
  }

  function handleUndoDelete() {
    if (!deletedItemToast) return
    const { item, index } = deletedItemToast
    setMessages((prev) => {
      const next = [...prev]
      next.splice(index, 0, item)
      return next
    })
    setDeletedItemToast(null)
    if (toastTimeoutRef.current) clearTimeout(toastTimeoutRef.current)
  }

  function handleKeyDown(e) {
    if (e.key === 'Enter' && !e.shiftKey) {
      e.preventDefault()
      handleAddRequirement()
    }
  }

  const handleStopStream = useCallback(() => {
    if (abortControllerRef.current) {
      abortControllerRef.current.abort()
      abortControllerRef.current = null
    }
    setIsStreamingAnalysis(false)
    setIsStreamingPrompt(false)
    setIsLoading(false)
  }, [])

  // ---------------------------------------------------------------------------
  // Streamed Analysis Request
  // ---------------------------------------------------------------------------
  async function handleAnalyze() {
    if (messages.length === 0) return

    setIsLoading('analyze')
    setIsStreamingAnalysis(true)
    setErrorInfo(null)
    setAnalysisResult('')
    setActiveResult('analysis')

    const controller = new AbortController()
    abortControllerRef.current = controller

    const payload = {
      messages: messages.map((m) => m.text),
      ...(analysisResult ? { previous_analysis: analysisResult } : {}),
    }

    let gatheredText = ''

    try {
      const response = await fetch(`${API_BASE_URL}/analyze-stream`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload),
        signal: controller.signal,
      })

      if (!response.ok) {
        const errorData = await response.json().catch(() => ({}))
        throw new Error(errorData.detail || `Server error ${response.status}`)
      }

      setIsLoading(false)

      const reader = response.body.getReader()
      const decoder = new TextDecoder('utf-8')
      let buffer = ''

      while (true) {
        const { done, value } = await reader.read()
        if (done) break

        buffer += decoder.decode(value, { stream: true })
        const lines = buffer.split('\n')
        buffer = lines.pop()

        for (const line of lines) {
          const trimmed = line.trim()
          if (!trimmed.startsWith('data:')) continue

          const jsonStr = trimmed.slice(5).trim()
          if (!jsonStr) continue

          try {
            const data = JSON.parse(jsonStr)
            if (data.error) {
              throw new Error(data.error)
            }
            if (data.text) {
              gatheredText += data.text
              setAnalysisResult(gatheredText)
            }
            if (data.done) {
              setIsStreamingAnalysis(false)
              setIsDirty(false)
              setAnalysisCount((prev) => prev + 1)
            }
          } catch (e) {
            if (e.message && e.message.startsWith('Gemini')) {
              throw e
            }
          }
        }
      }
    } catch (err) {
      if (err.name === 'AbortError') {
        // User clicked Stop
      } else {
        const friendlyMessage = formatUserFriendlyError(err)
        setErrorInfo({
          message: friendlyMessage,
          retryAction: () => handleAnalyze(),
        })
        if (gatheredText) {
          setAnalysisResult(
            (prev) => prev + '\n\n*(Analysis stream interrupted — click Retry to regenerate)*'
          )
        }
      }
    } finally {
      setIsStreamingAnalysis(false)
      setIsLoading(false)
      abortControllerRef.current = null
    }
  }

  // ---------------------------------------------------------------------------
  // Streamed Prompt Request
  // ---------------------------------------------------------------------------
  async function handleGeneratePrompt() {
    if (messages.length === 0) return

    setIsLoading('prompt')
    setIsStreamingPrompt(true)
    setErrorInfo(null)
    setGeneratedPrompt('')
    setActiveResult('prompt')

    const controller = new AbortController()
    abortControllerRef.current = controller

    const payload = {
      messages: messages.map((m) => m.text),
      ...(analysisResult ? { analysis: analysisResult } : {}),
      tech_stack: techStack,
    }

    let gatheredPromptText = ''

    try {
      const response = await fetch(`${API_BASE_URL}/generate-prompt-stream`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload),
        signal: controller.signal,
      })

      if (!response.ok) {
        const errorData = await response.json().catch(() => ({}))
        throw new Error(errorData.detail || `Server error ${response.status}`)
      }

      setIsLoading(false)

      const reader = response.body.getReader()
      const decoder = new TextDecoder('utf-8')
      let buffer = ''

      while (true) {
        const { done, value } = await reader.read()
        if (done) break

        buffer += decoder.decode(value, { stream: true })
        const lines = buffer.split('\n')
        buffer = lines.pop()

        for (const line of lines) {
          const trimmed = line.trim()
          if (!trimmed.startsWith('data:')) continue

          const jsonStr = trimmed.slice(5).trim()
          if (!jsonStr) continue

          try {
            const data = JSON.parse(jsonStr)
            if (data.error) {
              throw new Error(data.error)
            }
            if (data.text) {
              gatheredPromptText += data.text
              setGeneratedPrompt(gatheredPromptText)
            }
            if (data.done) {
              setIsStreamingPrompt(false)
            }
          } catch (e) {
            if (e.message && e.message.startsWith('Gemini')) {
              throw e
            }
          }
        }
      }
    } catch (err) {
      if (err.name === 'AbortError') {
        // User clicked Stop
      } else {
        const friendlyMessage = formatUserFriendlyError(err)
        setErrorInfo({
          message: friendlyMessage,
          retryAction: () => handleGeneratePrompt(),
        })
        if (gatheredPromptText) {
          setGeneratedPrompt(
            (prev) => prev + '\n\n*(Prompt stream interrupted — click Retry to regenerate)*'
          )
        }
      }
    } finally {
      setIsStreamingPrompt(false)
      setIsLoading(false)
      abortControllerRef.current = null
    }
  }

  const hasMessages = messages.length > 0
  const isStreamingAny = isStreamingAnalysis || isStreamingPrompt
  const canAnalyze = hasMessages && !isStreamingAny && (analysisResult === '' || isDirty)
  const isReanalyzed = analysisCount > 1

  return (
    <div className="min-h-screen bg-slate-50 dark:bg-[#0b0f17] flex flex-col font-sans text-slate-900 dark:text-slate-100 antialiased transition-colors duration-200">
      {/* Top Application Header */}
      <Header isDark={isDark} onToggleTheme={handleToggleTheme} />

      {/* Main Full-Screen Layout */}
      <main className="flex-1 w-full px-4 sm:px-6 lg:px-8 py-5">
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6 items-start">
          {/* Left Column: Requirements Capture & Controls */}
          <section className="flex flex-col gap-4">
            <RequirementList
              messages={messages}
              inputValue={inputValue}
              onInputChange={(e) => setInputValue(e.target.value)}
              onAddRequirement={handleAddRequirement}
              onKeyDown={handleKeyDown}
              onEdit={handleEditRequirement}
              onDelete={handleDeleteRequirement}
              inputRef={inputRef}
              listEndRef={listEndRef}
            />

            <TechStackSelector
              techStack={techStack}
              onChange={handleTechStackChange}
              onClear={handleClearTechStack}
            />

            <ActionButtons
              onAnalyze={handleAnalyze}
              onGeneratePrompt={handleGeneratePrompt}
              onStopStream={handleStopStream}
              hasMessages={hasMessages}
              isLoading={isLoading}
              isStreamingPrompt={isStreamingPrompt}
              isStreamingAnalysis={isStreamingAnalysis}
              canAnalyze={canAnalyze}
            />

            {errorInfo && (
              <ErrorBanner
                message={errorInfo.message}
                onRetry={errorInfo.retryAction}
                onDismiss={() => setErrorInfo(null)}
              />
            )}
          </section>

          {/* Right Column: Sticky Results Section on Desktop pinned directly below sticky Header */}
          <div className="lg:sticky lg:top-[76px] lg:self-start w-full">
            <ResultsSection
              isLoading={isLoading}
              activeResult={activeResult}
              analysisResult={analysisResult}
              isReanalyzed={isReanalyzed}
              generatedPrompt={generatedPrompt}
              isStreamingPrompt={isStreamingPrompt}
              isStreamingAnalysis={isStreamingAnalysis}
              onStopStream={handleStopStream}
              onSelectTab={(tab) => setActiveResult(tab)}
              onError={(errMsg) =>
                setErrorInfo({ message: formatUserFriendlyError(errMsg) })
              }
            />
          </div>
        </div>
      </main>

      {/* Lightweight Undo Toast */}
      {deletedItemToast && (
        <div className="fixed bottom-5 right-5 z-50 flex items-center gap-3 rounded-2xl border border-slate-700 bg-slate-900 dark:bg-slate-800 px-4 py-3 text-sm text-white shadow-xl animate-fade-in">
          <span className="text-xs sm:text-sm text-slate-200">Requirement removed</span>
          <button
            type="button"
            onClick={handleUndoDelete}
            className="rounded-lg bg-blue-600 px-2.5 py-1 text-xs font-semibold text-white hover:bg-blue-500 transition-colors shadow-xs"
          >
            Undo
          </button>
          <button
            type="button"
            onClick={() => setDeletedItemToast(null)}
            className="text-slate-400 hover:text-white text-xs ml-1"
          >
            ✕
          </button>
        </div>
      )}
    </div>
  )
}
