'use client'

import { Plus, X } from 'lucide-react'
import { useId, useState } from 'react'
import type { ClipboardEvent, KeyboardEvent } from 'react'

import { cn } from '@/lib/utils'

export interface UrlListProps {
  /** The URLs, in order. */
  value: string[]
  onChange: (urls: string[]) => void
  /** Names the list, such as "Redirect URIs". */
  label?: string
  /** A line under the list, linked with `aria-describedby`. */
  description?: string
  /** Placeholder of the field that adds a URL. */
  placeholder?: string
  /**
   * What is wrong with a URL, or null when it is fine. Replaces the default check, which asks for
   * an absolute https URL, so it can accept entries `new URL` cannot parse, such as
   * `https://*.example.com`; call `httpsUrlProblem` inside it to keep the default for the rest.
   */
  validate?: (url: string) => string | null
  /**
   * What is wrong with the list as a whole, such as "Add at least one redirect URI". Shown under
   * the list and announced; the add field is marked invalid.
   */
  error?: string
  /** Most URLs the list takes; the add field hides at the limit. */
  max?: number
  /** Text of the add button. */
  addLabel?: string
  disabled?: boolean
  className?: string
}

/** The default check: an absolute https URL without a fragment, as OAuth redirect URIs must be. */
export function httpsUrlProblem(url: string): string | null {
  let parsed: URL
  try {
    parsed = new URL(url)
  } catch {
    return 'Enter an absolute URL, such as https://app.example.com/callback.'
  }
  if (parsed.protocol !== 'https:') return 'Use an https address.'
  if (url.includes('#')) return 'Leave out the #fragment.'
  return null
}

/** URLs in pasted text: one per line, or separated by spaces or commas. */
function splitUrls(text: string) {
  return text
    .split(/[\s,]+/)
    .map((part) => part.trim())
    .filter(Boolean)
}

const field =
  'h-control-sm w-full min-w-0 rounded-control border border-line bg-surface px-2.5 font-mono text-label text-ink outline-none placeholder:text-ink-3 hover:not-disabled:not-aria-invalid:border-line-strong focus-visible:not-aria-invalid:border-line-strong disabled:cursor-not-allowed disabled:bg-hover disabled:opacity-60 aria-invalid:border-red'

/**
 * An editable list of URLs, such as OAuth redirect URIs, allowed origins or webhook endpoints: each
 * row edits in place, a pasted list adds every line, and invalid or repeated URLs are called out on
 * their row.
 */
export function UrlList({
  value: urls,
  onChange,
  label = 'Redirect URIs',
  description,
  placeholder = 'https://app.example.com/callback',
  validate = httpsUrlProblem,
  error,
  max,
  addLabel = 'Add',
  disabled = false,
  className,
}: UrlListProps) {
  const uid = useId()
  const [draft, setDraft] = useState('')
  const [draftProblem, setDraftProblem] = useState<string | null>(null)
  const full = max !== undefined && urls.length >= max

  const problemOf = (url: string, index: number) => {
    if (!url) return 'Enter a URL or remove this row.'
    const first = urls.indexOf(url)
    if (first !== index) return `Same as row ${first + 1}.`
    return validate(url)
  }

  // Adds what is valid and new, up to the limit; the first problem stays in the field to fix.
  const add = (candidates: string[]) => {
    const next = [...urls]
    let problem: string | null = null
    let rest = ''
    for (const url of candidates) {
      const wrong = validate(url) ?? (next.includes(url) ? 'Already in the list.' : null)
      if (wrong || (max !== undefined && next.length >= max)) {
        problem ??= wrong ?? `The list takes at most ${max} URLs.`
        rest ||= url
        continue
      }
      next.push(url)
    }
    if (next.length !== urls.length) onChange(next)
    setDraft(rest)
    setDraftProblem(problem)
  }

  const onDraftKeyDown = (event: KeyboardEvent<HTMLInputElement>) => {
    if (event.key !== 'Enter') return
    event.preventDefault()
    if (draft.trim()) add([draft.trim()])
  }

  const onDraftPaste = (event: ClipboardEvent<HTMLInputElement>) => {
    const pasted = splitUrls(event.clipboardData.getData('text'))
    if (pasted.length < 2) return
    event.preventDefault()
    add(pasted)
  }

  const descriptionId = description ? `${uid}-description` : undefined
  const errorId = error ? `${uid}-error` : undefined
  const describedBy = [descriptionId, errorId].filter(Boolean).join(' ') || undefined

  return (
    <div className={cn('grid min-w-0 gap-2 font-body text-ink', className)}>
      <span id={`${uid}-label`} className="text-sm leading-body font-medium">
        {label}
      </span>
      {urls.length > 0 ? (
        <ul
          aria-labelledby={`${uid}-label`}
          aria-describedby={describedBy}
          className="m-0 grid list-none gap-2 p-0"
        >
          {urls.map((url, index) => {
            const problem = problemOf(url, index)
            const problemId = `${uid}-row-${index}-problem`
            return (
              // Rows are their positions: editing a URL in place must not move focus.
              <li key={index} className="grid gap-1">
                <div className="grid grid-cols-[minmax(0,1fr)_auto] items-center gap-1">
                  <input
                    aria-label={`URL ${index + 1}`}
                    aria-invalid={problem ? true : undefined}
                    aria-describedby={problem ? problemId : undefined}
                    value={url}
                    disabled={disabled}
                    spellCheck={false}
                    autoComplete="off"
                    inputMode="url"
                    onChange={(event) => {
                      onChange(
                        urls.map((other, i) => (i === index ? event.target.value.trim() : other)),
                      )
                    }}
                    className={field}
                  />
                  <button
                    type="button"
                    aria-label={`Remove ${url || `row ${index + 1}`}`}
                    disabled={disabled}
                    onClick={() => {
                      onChange(urls.filter((_, i) => i !== index))
                    }}
                    className="grid size-7 cursor-pointer place-items-center rounded-button border-0 bg-transparent text-ink-2 transition-colors duration-fast ease-standard hover:not-disabled:bg-hover hover:not-disabled:text-ink disabled:cursor-not-allowed disabled:opacity-50 motion-reduce:transition-none"
                  >
                    <X size={15} strokeWidth={1.8} aria-hidden="true" />
                  </button>
                </div>
                {problem ? (
                  <span id={problemId} className="px-0.5 text-xs leading-body text-red">
                    {problem}
                  </span>
                ) : null}
              </li>
            )
          })}
        </ul>
      ) : null}
      {full ? null : (
        <div className="grid gap-1">
          <div className="grid grid-cols-[minmax(0,1fr)_auto] items-center gap-2">
            <input
              aria-label={`Add to ${label.toLowerCase()}`}
              aria-invalid={draftProblem || error ? true : undefined}
              aria-describedby={draftProblem ? `${uid}-draft-problem` : describedBy}
              value={draft}
              placeholder={placeholder}
              disabled={disabled}
              spellCheck={false}
              autoComplete="off"
              inputMode="url"
              onChange={(event) => {
                setDraft(event.target.value)
                setDraftProblem(null)
              }}
              onKeyDown={onDraftKeyDown}
              onPaste={onDraftPaste}
              className={field}
            />
            <button
              type="button"
              disabled={disabled || !draft.trim()}
              onClick={() => {
                add([draft.trim()])
              }}
              className="inline-flex h-control-sm cursor-pointer items-center gap-1.5 rounded-control border border-line bg-surface px-3 text-label font-medium text-ink transition-colors duration-fast ease-standard hover:not-disabled:bg-hover disabled:cursor-not-allowed disabled:text-ink-3 motion-reduce:transition-none"
            >
              <Plus size={15} strokeWidth={1.8} aria-hidden="true" />
              {addLabel}
            </button>
          </div>
          {draftProblem ? (
            <span
              id={`${uid}-draft-problem`}
              role="alert"
              className="px-0.5 text-xs leading-body text-red"
            >
              {draftProblem}
            </span>
          ) : null}
        </div>
      )}
      {error ? (
        <span id={errorId} role="alert" className="px-0.5 text-xs leading-body text-red">
          {error}
        </span>
      ) : null}
      {description ? (
        <span id={descriptionId} className="block text-xs leading-body text-ink-3">
          {description}
        </span>
      ) : null}
    </div>
  )
}

export default UrlList
