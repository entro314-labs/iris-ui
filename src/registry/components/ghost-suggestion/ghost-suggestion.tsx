'use client'

import { motion, useReducedMotion } from 'motion/react'
import { useEffect, useId, useRef, useState } from 'react'
import type { ChangeEvent, KeyboardEvent } from 'react'

import { motionTokens } from '@/lib/motion-tokens'
import { cn } from '@/lib/utils'
import { Button } from '@/registry/components/button/button'

export interface GhostSuggestionProps {
  label: string
  value: string
  onValueChange: (value: string) => void
  /**
   * The text that would follow `value`, shown dimmed after the cursor. Pass an empty string when
   * there is none; any typing that does not match it should clear it. Ignored when `suggest` is
   * set.
   */
  suggestion?: string
  /**
   * Asks for the text that would follow, once typing pauses with the cursor at the end. Return
   * `null` or `''` for none. With it the field owns the suggestion: a reply to text that has since
   * changed is dropped, typing what the suggestion says eats into it, and a failed call shows none
   * and goes to `reportError`.
   */
  suggest?: (text: string) => string | null | Promise<string | null>
  /** How long typing has to pause before `suggest` is asked, in ms. */
  delay?: number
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

/** Each word with the spaces around it, so the pieces join back into the whole suggestion. */
const WORDS = /\s*\S+\s*/g

const field = 'p-3 text-sm leading-body wrap-break-word whitespace-pre-wrap'

/** Keeps focus, and the caret, in the field when a touch button is pressed. */
const keepFocus = (event: { preventDefault: () => void }) => event.preventDefault()

/**
 * A text field that shows an inline completion: the suggested rest of the text, dimmed after the
 * cursor. Tab takes it, or one word of it in word mode, → takes one word, and Escape turns it down;
 * typing over it carries on as usual. Tab only stays in the field while a suggestion shows. Pass
 * `suggestion` to drive it yourself, or `suggest` to let the field ask as you type.
 */
export function GhostSuggestion({
  label,
  value,
  onValueChange,
  suggestion = '',
  suggest,
  delay = 400,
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
  const reduce = useReducedMotion()
  // The suggestion shows only while the cursor sits at the end of the text.
  const [atEnd, setAtEnd] = useState(true)
  // With `suggest`, the field keeps its own suggestion.
  const [own, setOwn] = useState('')
  const ghost = suggest ? own : suggestion
  const showing = ghost !== '' && atEnd

  // Each `suggest` call gets a number; a reply that is no longer the latest is dropped.
  const request = useRef(0)
  const timer = useRef<ReturnType<typeof setTimeout>>(undefined)
  // The last value this field produced, to tell a parent's own change (a send, a reset) apart.
  const emitted = useRef(value)

  // A new suggestion (not the old one shortened by typing or taking a word) fades in again and is
  // announced once, instead of on every keystroke that types through it.
  const [shown, setShown] = useState({ text: ghost, batch: 0, spoken: ghost })
  if (ghost !== shown.text) {
    const fresh = !shown.text.endsWith(ghost)
    setShown({
      text: ghost,
      batch: fresh ? shown.batch + 1 : shown.batch,
      spoken: fresh ? ghost : shown.spoken,
    })
  }

  const ask = (text: string) => {
    clearTimeout(timer.current)
    const id = ++request.current
    if (!suggest || !text.trim()) return
    const run = async () => {
      try {
        const reply = await suggest(text)
        if (id === request.current) setOwn(reply ?? '')
      } catch (err) {
        // No suggestion is shown for a failed call; the failure itself goes to the page's error report.
        if (id === request.current) setOwn('')
        reportError(err)
      }
    }
    timer.current = setTimeout(run, delay)
  }

  const askRef = useRef(ask)
  useEffect(() => {
    askRef.current = ask
  })

  // The first suggestion for the text the field starts with; nothing left running after unmount.
  useEffect(() => {
    askRef.current(emitted.current)
    return () => clearTimeout(timer.current)
  }, [])

  // A parent that clears or replaces the text drops the suggestion meant for the old text.
  useEffect(() => {
    if (value === emitted.current) return
    emitted.current = value
    request.current++
    clearTimeout(timer.current)
    // oxlint-disable-next-line react/set-state-in-effect -- an outside change to the text ends its suggestion
    setOwn('')
  }, [value])

  const emit = (next: string) => {
    emitted.current = next
    onValueChange(next)
  }

  const readCaret = () => {
    const node = area.current
    if (node)
      setAtEnd(node.selectionStart === node.value.length && node.selectionEnd === node.value.length)
  }

  const onChange = (event: ChangeEvent<HTMLTextAreaElement>) => {
    const node = event.target
    const next = node.value
    const end = node.selectionStart === next.length && node.selectionEnd === next.length
    setAtEnd(end)
    emit(next)
    if (!suggest) return
    const added = next.startsWith(value) ? next.slice(value.length) : ''
    if (end && added && own.startsWith(added)) {
      // Typing what the suggestion says eats into it rather than asking again.
      const rest = own.slice(added.length)
      setOwn(rest)
      if (!rest) ask(next)
      return
    }
    setOwn('')
    if (end) ask(next)
    else {
      request.current++
      clearTimeout(timer.current)
    }
  }

  const accept = (taken: string) => {
    const next = value + taken
    emit(next)
    onAccept?.(taken)
    if (!suggest) return
    const rest = own.slice(taken.length)
    setOwn(rest)
    if (!rest) ask(next)
  }

  const dismiss = () => {
    if (suggest) {
      request.current++
      clearTimeout(timer.current)
      setOwn('')
    }
    onReject?.()
  }

  const onKeyDown = (event: KeyboardEvent<HTMLTextAreaElement>) => {
    if (!showing) return
    // → at the end of the text has nothing to move past, so it takes a word, as Alt or Ctrl+→ do.
    const word = event.key === 'ArrowRight' && !event.shiftKey && !event.metaKey
    if ((event.key === 'Tab' && !event.shiftKey) || word) {
      event.preventDefault()
      accept(acceptMode === 'word' || word ? nextWord(ghost) : ghost)
    } else if (event.key === 'Escape') {
      event.preventDefault()
      dismiss()
    }
  }

  const words = ghost.match(WORDS) ?? [ghost]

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
          {showing ? (
            <span key={shown.batch} className="text-ink-3">
              {words.map((piece, i) => (
                <motion.span
                  // oxlint-disable-next-line react/no-array-index-key -- the words of one suggestion, in order; typing through keeps them mounted
                  key={i}
                  initial={
                    reduce ? false : { opacity: 0, filter: `blur(${motionTokens.blur.subtle}px)` }
                  }
                  animate={{ opacity: 1, filter: 'blur(0px)' }}
                  transition={{
                    duration: motionTokens.duration.fast,
                    ease: motionTokens.ease.enter,
                    delay: Math.min(i, 10) * motionTokens.stagger.item,
                  }}
                >
                  {piece}
                </motion.span>
              ))}
            </span>
          ) : null}
        </div>
        <textarea
          ref={area}
          id={uid}
          rows={rows}
          value={value}
          placeholder={placeholder}
          aria-describedby={`${uid}-hint${description ? ` ${uid}-description` : ''}`}
          onChange={onChange}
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
        {showing ? <span className="sr-only">Suggestion: {shown.spoken}. </span> : null}
        {showing
          ? acceptMode === 'word'
            ? 'Suggestion ready. Tab takes the next word, Escape turns it down.'
            : 'Suggestion ready. Tab takes it, Escape turns it down.'
          : ' '}
      </span>
      {/* Touch screens have no Tab key: the same choices as buttons, shown only to coarse pointers. */}
      {showing ? (
        <div className="hidden items-center gap-1 pointer-coarse:flex">
          <Button
            variant="ghost"
            size="xs"
            tabIndex={-1}
            onMouseDown={keepFocus}
            onClick={() => accept(ghost)}
          >
            Accept
          </Button>
          <Button
            variant="ghost"
            size="xs"
            tabIndex={-1}
            onMouseDown={keepFocus}
            onClick={() => accept(nextWord(ghost))}
          >
            Next word
          </Button>
          <Button variant="ghost" size="xs" tabIndex={-1} onMouseDown={keepFocus} onClick={dismiss}>
            Dismiss
          </Button>
        </div>
      ) : null}
      {description ? (
        <span id={`${uid}-description`} className="text-xs leading-body text-ink-2">
          {description}
        </span>
      ) : null}
    </div>
  )
}

export default GhostSuggestion
