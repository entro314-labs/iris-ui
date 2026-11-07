'use client'

import { useId, useRef, useState } from 'react'
import type { KeyboardEvent } from 'react'

import { cn } from '@/lib/utils'

export interface GhostSuggestionProps {
  label: string
  value: string
  onValueChange: (value: string) => void
  /**
   * The text that would follow `value`, shown dimmed after the cursor. Pass an empty string when
   * there is none; any typing that does not match it should clear it.
   */
  suggestion: string
  /** `all` takes the whole suggestion on Tab; `word` takes it one word per Tab. */
  acceptMode?: 'all' | 'word'
  /** Called with the text taken from the suggestion. */
  onAccept?: (accepted: string) => void
  /** Called when Escape turns the suggestion down. */
  onReject?: () => void
  description?: string
  placeholder?: string
  rows?: number
  className?: string
}

/** The next word of a suggestion, with the spaces before it and the one after it. */
function nextWord(text: string) {
  const match = /^\s*\S+\s?/.exec(text)
  return match ? match[0] : text
}

const field = 'p-3 text-sm leading-body wrap-break-word whitespace-pre-wrap'

/**
 * A text field that shows an inline completion: the suggested rest of the text, dimmed after the
 * cursor. Tab takes it, or one word of it in word mode, and Escape turns it down; typing over it
 * carries on as usual. Tab only stays in the field while a suggestion shows.
 */
export function GhostSuggestion({
  label,
  value,
  onValueChange,
  suggestion,
  acceptMode = 'all',
  onAccept,
  onReject,
  description,
  placeholder,
  rows = 4,
  className,
}: GhostSuggestionProps) {
  const uid = useId()
  const area = useRef<HTMLTextAreaElement>(null)
  const mirror = useRef<HTMLDivElement>(null)
  // The suggestion shows only while the cursor sits at the end of the text.
  const [atEnd, setAtEnd] = useState(true)
  const showing = suggestion !== '' && atEnd

  const readCaret = () => {
    const node = area.current
    if (node)
      setAtEnd(node.selectionStart === node.value.length && node.selectionEnd === node.value.length)
  }

  const onKeyDown = (event: KeyboardEvent<HTMLTextAreaElement>) => {
    if (!showing) return
    const word = event.key === 'ArrowRight' && (event.altKey || event.ctrlKey)
    if ((event.key === 'Tab' && !event.shiftKey) || word) {
      event.preventDefault()
      const taken = acceptMode === 'word' || word ? nextWord(suggestion) : suggestion
      onValueChange(value + taken)
      onAccept?.(taken)
    } else if (event.key === 'Escape') {
      event.preventDefault()
      onReject?.()
    }
  }

  return (
    <div className={cn('grid min-w-0 gap-2', className)}>
      <label htmlFor={uid} className="text-sm leading-body font-medium">
        {label}
      </label>
      <div className="relative rounded-control bg-surface">
        {/* A copy of the text with the suggestion after it, laid out exactly as the field, under it. */}
        <div
          ref={mirror}
          aria-hidden="true"
          className={cn(
            field,
            'pointer-events-none absolute inset-0 overflow-hidden border border-transparent text-transparent',
          )}
        >
          {value}
          {showing ? <span className="text-ink-3">{suggestion}</span> : null}
        </div>
        <textarea
          ref={area}
          id={uid}
          rows={rows}
          value={value}
          placeholder={placeholder}
          aria-describedby={`${uid}-hint${description ? ` ${uid}-description` : ''}`}
          onChange={(event) => {
            onValueChange(event.target.value)
            readCaret()
          }}
          onKeyDown={onKeyDown}
          onKeyUp={readCaret}
          onClick={readCaret}
          onSelect={readCaret}
          onScroll={(event) => {
            if (mirror.current) mirror.current.scrollTop = event.currentTarget.scrollTop
          }}
          className={cn(
            field,
            'relative block w-full resize-y rounded-control border border-line-strong bg-transparent text-ink outline-none [transition:border-color_var(--duration-fast)_var(--ease-standard)] placeholder:text-ink-3 hover:border-ink focus-visible:border-ink motion-reduce:transition-none',
          )}
        />
      </div>
      <span id={`${uid}-hint`} className="text-xs leading-body text-ink-2" aria-live="polite">
        {showing ? <span className="sr-only">Suggestion: {suggestion}. </span> : null}
        {showing
          ? acceptMode === 'word'
            ? 'Suggestion ready. Tab takes the next word, Escape turns it down.'
            : 'Suggestion ready. Tab takes it, Escape turns it down.'
          : ' '}
      </span>
      {description ? (
        <span id={`${uid}-description`} className="text-xs leading-body text-ink-2">
          {description}
        </span>
      ) : null}
    </div>
  )
}

export default GhostSuggestion
