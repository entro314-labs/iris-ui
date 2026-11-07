'use client'

import { Eye, Lock, LockOpen, Plus, X } from 'lucide-react'
import { useId, useRef, useState } from 'react'
import type { ClipboardEvent, KeyboardEvent } from 'react'

import { cn } from '@/lib/utils'
import { Button } from '@/registry/components/button/button'

export interface KeyValueEntry {
  id: string
  key: string
  value: string
  /** Masks the value until it is held to reveal. */
  secret?: boolean
}

export interface KeyValueEditorProps {
  value: KeyValueEntry[]
  onChange: (entries: KeyValueEntry[]) => void
  /** Names the list, such as "Environment variables". */
  label?: string
  /** New rows start as secrets. */
  secretByDefault?: boolean
  className?: string
}

const VALID_KEY = /^[A-Za-z_][A-Za-z0-9_]*$/

/**
 * Lines of a `.env` file as entries: `KEY=value`, with `export` and surrounding quotes dropped and
 * comments and blank lines skipped.
 */
export function parseEnv(text: string): Array<{ key: string; value: string }> {
  return text
    .split(/\r?\n/)
    .map((line) => line.trim())
    .filter((line) => line && !line.startsWith('#') && line.includes('='))
    .map((line) => {
      const clean = line.replace(/^export\s+/, '')
      const at = clean.indexOf('=')
      const raw = clean.slice(at + 1).trim()
      const quoted = /^(['"])(.*)\1$/.exec(raw)
      return {
        key: clean.slice(0, at).trim(),
        value: quoted ? (quoted[2] ?? '') : raw.replace(/\s+#.*$/, ''),
      }
    })
}

/** What is wrong with a row, if anything: an empty key, a bad character or a repeat. */
function problemOf(entry: KeyValueEntry, index: number, entries: KeyValueEntry[]) {
  if (!entry.key) return entry.value ? 'Add a key for this value.' : null
  if (!VALID_KEY.test(entry.key)) return 'Use letters, digits and _, and do not start with a digit.'
  const first = entries.findIndex((other) => other.key === entry.key)
  if (first !== index) return `Same key as row ${first + 1}; only one is used.`
  return null
}

let counter = 0
const newId = () => {
  counter += 1
  return `kv-${Date.now().toString(36)}-${counter}`
}

/**
 * An editor for environment variables and secrets: key and value rows, secret values masked until
 * held to reveal, a pasted `.env` file split into rows, and empty, invalid or repeated keys called
 * out on their row.
 */
export function KeyValueEditor({
  value: entries,
  onChange,
  label = 'Environment variables',
  secretByDefault = true,
  className,
}: KeyValueEditorProps) {
  const uid = useId()
  const [revealed, setRevealed] = useState<string | null>(null)
  const list = useRef<HTMLUListElement>(null)

  const patch = (id: string, change: Partial<KeyValueEntry>) =>
    onChange(entries.map((entry) => (entry.id === id ? { ...entry, ...change } : entry)))

  const add = () => {
    const id = newId()
    onChange([...entries, { id, key: '', value: '', secret: secretByDefault }])
    requestAnimationFrame(() =>
      list.current?.querySelector<HTMLInputElement>(`[data-key-input="${id}"]`)?.focus(),
    )
  }

  // A paste with several lines or an `=` is read as a `.env` file: existing keys are updated, new ones added.
  const onPaste = (event: ClipboardEvent<HTMLInputElement>, id: string) => {
    const text = event.clipboardData.getData('text')
    if (!text.includes('=')) return
    const parsed = parseEnv(text)
    if (!parsed.length) return
    event.preventDefault()
    const next = entries.filter((entry) => !(entry.id === id && !entry.key && !entry.value))
    for (const { key, value } of parsed) {
      const existing = next.findIndex((entry) => entry.key === key)
      const found = next[existing]
      if (found) next[existing] = { ...found, value }
      else next.push({ id: newId(), key, value, secret: secretByDefault })
    }
    onChange(next)
  }

  const holdProps = (id: string) => ({
    onPointerDown: () => setRevealed(id),
    onPointerUp: () => setRevealed(null),
    onPointerLeave: () => setRevealed(null),
    onKeyDown: (event: KeyboardEvent) => {
      if (event.key === ' ' || event.key === 'Enter') {
        event.preventDefault()
        setRevealed(id)
      }
    },
    onKeyUp: () => setRevealed(null),
    onBlur: () => setRevealed(null),
  })

  return (
    <div className={cn('grid min-w-0 gap-2 font-body text-ink', className)}>
      <span id={`${uid}-label`} className="text-sm font-medium">
        {label}
      </span>
      <div
        className="grid grid-cols-[minmax(0,2fr)_minmax(0,3fr)_auto] gap-x-2 px-0.5 text-xs text-ink-2"
        aria-hidden="true"
      >
        <span>Key</span>
        <span>Value</span>
        <span className="w-[4.75rem]" />
      </div>
      <ul ref={list} aria-labelledby={`${uid}-label`} className="m-0 grid list-none gap-2 p-0">
        {entries.map((entry, index) => {
          const problem = problemOf(entry, index, entries)
          const masked = entry.secret && revealed !== entry.id
          const name = entry.key || `row ${index + 1}`
          return (
            <li key={entry.id} className="grid gap-1">
              <div className="grid grid-cols-[minmax(0,2fr)_minmax(0,3fr)_auto] items-center gap-2">
                <input
                  data-key-input={entry.id}
                  aria-label={`Key, row ${index + 1}`}
                  aria-invalid={problem ? true : undefined}
                  aria-describedby={problem ? `${uid}-${entry.id}-problem` : undefined}
                  value={entry.key}
                  placeholder="KEY"
                  spellCheck={false}
                  autoCapitalize="characters"
                  onChange={(event) => patch(entry.id, { key: event.target.value.trim() })}
                  onPaste={(event) => onPaste(event, entry.id)}
                  className="h-control-sm w-full min-w-0 rounded-control border border-line bg-surface px-2.5 font-mono text-[13px] text-ink outline-none placeholder:text-ink-3 hover:border-line-strong focus-visible:border-line-strong aria-invalid:border-red"
                />
                <input
                  aria-label={`Value of ${name}`}
                  type={masked ? 'password' : 'text'}
                  value={entry.value}
                  placeholder="value"
                  spellCheck={false}
                  autoComplete="off"
                  onChange={(event) => patch(entry.id, { value: event.target.value })}
                  onPaste={(event) => onPaste(event, entry.id)}
                  className="h-control-sm w-full min-w-0 rounded-control border border-line bg-surface px-2.5 font-mono text-[13px] text-ink outline-none placeholder:text-ink-3 hover:border-line-strong focus-visible:border-line-strong"
                />
                <span className="flex items-center">
                  {entry.secret ? (
                    <button
                      type="button"
                      aria-label={`Hold to reveal ${name}`}
                      title="Hold to reveal"
                      {...holdProps(entry.id)}
                      className="grid size-7 cursor-pointer place-items-center rounded-button border-0 bg-transparent text-ink-2 select-none hover:bg-hover hover:text-ink"
                    >
                      <Eye size={15} strokeWidth={1.8} aria-hidden="true" />
                    </button>
                  ) : (
                    <span className="size-7" />
                  )}
                  <button
                    type="button"
                    aria-pressed={!!entry.secret}
                    aria-label={`Secret: ${name}`}
                    title={entry.secret ? 'Secret' : 'Plain value'}
                    onClick={() => patch(entry.id, { secret: !entry.secret })}
                    className={cn(
                      'grid size-7 cursor-pointer place-items-center rounded-button border-0 bg-transparent text-ink-2 hover:bg-hover hover:text-ink',
                      entry.secret && 'text-ink',
                    )}
                  >
                    {entry.secret ? (
                      <Lock size={15} strokeWidth={1.8} aria-hidden="true" />
                    ) : (
                      <LockOpen size={15} strokeWidth={1.8} aria-hidden="true" />
                    )}
                  </button>
                  <button
                    type="button"
                    aria-label={`Remove ${name}`}
                    onClick={() => onChange(entries.filter((other) => other.id !== entry.id))}
                    className="grid size-7 cursor-pointer place-items-center rounded-button border-0 bg-transparent text-ink-2 hover:bg-hover hover:text-ink"
                  >
                    <X size={15} strokeWidth={1.8} aria-hidden="true" />
                  </button>
                </span>
              </div>
              {problem ? (
                <span id={`${uid}-${entry.id}-problem`} className="px-0.5 text-xs text-red">
                  {problem}
                </span>
              ) : null}
            </li>
          )
        })}
      </ul>
      <div className="flex flex-wrap items-center gap-3">
        <Button variant="ghost" size="sm" onClick={add}>
          <Plus size={15} strokeWidth={1.8} aria-hidden="true" />
          Add variable
        </Button>
        <span className="text-xs text-ink-2">
          Paste a .env file into any field to add its lines.
        </span>
      </div>
    </div>
  )
}

export default KeyValueEditor
