'use client'

import { Search } from 'lucide-react'
import { useEffect, useState } from 'react'

import { cn } from '@/lib/utils'
import { Dialog, DialogContent } from '@/registry/components/dialog/dialog'

export interface Shortcut {
  /** The keys pressed together, such as `['⌘', 'K']`. */
  keys: string[]
  label: string
}

export interface ShortcutSection {
  title: string
  shortcuts: Shortcut[]
}

export interface ShortcutSheetProps {
  /** One shortcut map for the whole app, so the sheet and the bindings never drift apart. */
  sections: ShortcutSection[]
  open?: boolean
  defaultOpen?: boolean
  onOpenChange?: (open: boolean) => void
  /** Opens the sheet when `?` is pressed outside a text field. */
  openWithQuestionMark?: boolean
  title?: string
}

const keyClass =
  'inline-grid h-[22px] min-w-[22px] place-items-center rounded-[5px] border border-line bg-surface px-1.5 font-mono text-[11px] leading-none text-ink-2 shadow-[0_1px_0_var(--line)]'

/** Whether a key press happened while typing, where `?` is a character, not a command. */
function typing(target: EventTarget | null) {
  return (
    target instanceof HTMLElement &&
    (target.isContentEditable || ['INPUT', 'TEXTAREA', 'SELECT'].includes(target.tagName))
  )
}

/**
 * Every keyboard shortcut in one searchable sheet, grouped by section and drawn from the same map
 * the app binds, opened with `?`. Search matches the action or the keys.
 */
export function ShortcutSheet({
  sections,
  open: openProp,
  defaultOpen = false,
  onOpenChange,
  openWithQuestionMark = true,
  title = 'Keyboard shortcuts',
}: ShortcutSheetProps) {
  const [inner, setInner] = useState(defaultOpen)
  const open = openProp ?? inner
  const [query, setQuery] = useState('')
  const setOpen = (next: boolean) => {
    if (openProp === undefined) setInner(next)
    if (!next) setQuery('')
    onOpenChange?.(next)
  }

  useEffect(() => {
    if (!openWithQuestionMark) return
    const onKey = (event: KeyboardEvent) => {
      if (
        event.key !== '?' ||
        event.metaKey ||
        event.ctrlKey ||
        event.altKey ||
        typing(event.target)
      )
        return
      event.preventDefault()
      if (openProp === undefined) setInner(true)
      onOpenChange?.(true)
    }
    document.addEventListener('keydown', onKey)
    return () => document.removeEventListener('keydown', onKey)
  }, [openWithQuestionMark, openProp, onOpenChange])

  const words = query.trim().toLowerCase().split(/\s+/).filter(Boolean)
  const shown = sections
    .map((section) => ({
      ...section,
      shortcuts: section.shortcuts.filter((shortcut) =>
        words.every(
          (word) =>
            shortcut.label.toLowerCase().includes(word) ||
            shortcut.keys.some((key) => key.toLowerCase() === word),
        ),
      ),
    }))
    .filter((section) => section.shortcuts.length)

  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogContent title={title} size="lg">
        <div className="grid gap-4">
          <label className="flex h-control-md items-center gap-2 rounded-control border border-line bg-surface px-3 focus-within:border-line-strong hover:border-line-strong">
            <Search
              size={16}
              strokeWidth={1.8}
              className="flex-none text-ink-2"
              aria-hidden="true"
            />
            <span className="sr-only">Search shortcuts</span>
            <input
              type="search"
              value={query}
              placeholder="Search by action or key"
              onChange={(event) => setQuery(event.target.value)}
              className="w-full min-w-0 border-0 bg-transparent text-sm text-ink outline-none placeholder:text-ink-3 [&::-webkit-search-cancel-button]:hidden"
            />
          </label>
          <div
            className="grid max-h-[60vh] gap-5 overflow-y-auto sm:grid-cols-2"
            role="status"
            aria-live="polite"
          >
            {shown.length === 0 ? (
              <p className="m-0 text-sm text-ink-2 sm:col-span-2">
                No shortcut matches “{query.trim()}”.
              </p>
            ) : null}
            {shown.map((section) => (
              <section key={section.title} className="grid content-start gap-1.5">
                <h3 className="m-0 text-xs font-medium text-ink-2">{section.title}</h3>
                <ul className="m-0 grid list-none p-0">
                  {section.shortcuts.map((shortcut) => (
                    <li
                      key={shortcut.label}
                      className={cn(
                        'flex min-h-9 items-center justify-between gap-3 border-b border-line-soft text-sm last:border-b-0',
                      )}
                    >
                      <span>{shortcut.label}</span>
                      <span className="flex flex-none items-center gap-1">
                        {shortcut.keys.map((key) => (
                          <kbd key={key} className={keyClass}>
                            {key}
                          </kbd>
                        ))}
                      </span>
                    </li>
                  ))}
                </ul>
              </section>
            ))}
          </div>
        </div>
      </DialogContent>
    </Dialog>
  )
}

export default ShortcutSheet
