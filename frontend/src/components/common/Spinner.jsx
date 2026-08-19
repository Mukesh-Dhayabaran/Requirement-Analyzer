import React from 'react'

/**
 * Reusable animated spinner with customizable size and color classes
 */
export default function Spinner({ size = 'h-4 w-4', className = '' }) {
  return (
    <span
      className={`inline-block ${size} animate-spin rounded-full border-2 border-current border-t-transparent ${className}`}
      role="status"
      aria-label="Loading"
    />
  )
}
