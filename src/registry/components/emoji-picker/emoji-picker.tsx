'use client'

import { Apple, Clock, Hand, Heart, Lamp, Leaf, Plane, Search, Smile, Trophy } from 'lucide-react'
import type { LucideIcon } from 'lucide-react'
import { useReducedMotion } from 'motion/react'
import { useDeferredValue, useId, useMemo, useRef, useState } from 'react'
import type { KeyboardEvent } from 'react'

import { cn } from '@/lib/utils'
import { emojiCategories } from '@/registry/components/emoji-picker/emoji-data'
import type { Emoji, EmojiCategory } from '@/registry/components/emoji-picker/emoji-data'

export type { Emoji } from '@/registry/components/emoji-picker/emoji-data'

export interface EmojiPickerProps {
  /** Called with the chosen emoji. */
  onSelect: (emoji: Emoji) => void
  /** Emoji characters to list first under "Recent", most recent first. */
  recent?: string[]
  /** Columns in the grid. */
  columns?: number
  /** Puts the cursor in the search field when the picker mounts, as when it opens in a popover. */
  autoFocus?: boolean
  className?: string
}

interface Section {
  id: 'recent' | EmojiCategory['id']
  label: string
  emoji: Emoji[]
}

const noRecent: string[] = []

const icons: Record<Section['id'], LucideIcon> = {
  recent: Clock,
  smileys: Smile,
  people: Hand,
  nature: Leaf,
  food: Apple,
  activities: Trophy,
  travel: Plane,
  objects: Lamp,
  symbols: Heart,
}

const byChar = new Map(
  emojiCategories.flatMap((category) => category.emoji.map((e) => [e.emoji, e])),
)

function matches(emoji: Emoji, words: string[]) {
  return words.every(
    (word) =>
      emoji.name.includes(word) || emoji.keywords.some((keyword) => keyword.startsWith(word)),
  )
}

/**
 * A panel for choosing an emoji: a search over names and words, a row of categories that scrolls
 * the grid and follows it, and a line naming the emoji under the pointer or focus. The emoji set
 * ships with the component, so it works offline. Place it in a `Popover` for a trigger.
 */
export function EmojiPicker({
  onSelect,
  recent = noRecent,
  columns = 8,
  autoFocus = false,
  className,
}: EmojiPickerProps) {
  const reduced = useReducedMotion()
  const baseId = useId()
  const scroller = useRef<HTMLDivElement>(null)
  const grid = useRef<HTMLDivElement>(null)
  const [query, setQuery] = useState('')
  const deferredQuery = useDeferredValue(query)
  const [active, setActive] = useState<Section['id']>(recent.length ? 'recent' : 'smileys')
  const [shown, setShown] = useState<Emoji | null>(null)
  const [cursor, setCursor] = useState(0)

  const sections = useMemo<Section[]>(() => {
    const recentEmoji = recent.flatMap((char) => {
      const emoji = byChar.get(char)
      return emoji ? [emoji] : []
    })
    const all: Section[] = [
      ...(recentEmoji.length
        ? [{ id: 'recent' as const, label: 'Recent', emoji: recentEmoji }]
        : []),
      ...emojiCategories,
    ]
    const words = deferredQuery.trim().toLowerCase().split(/\s+/).filter(Boolean)
    if (!words.length) return all
    const found = emojiCategories.flatMap((category) =>
      category.emoji.filter((emoji) => matches(emoji, words)),
    )
    return [{ id: 'smileys', label: 'Results', emoji: found }]
  }, [deferredQuery, recent])

  const searching = deferredQuery.trim() !== ''
  const flat = sections.flatMap((section) => section.emoji)

  const focusCell = (index: number) => {
    const next = Math.max(0, Math.min(flat.length - 1, index))
    setCursor(next)
    const cell = grid.current?.querySelector<HTMLElement>(`[data-index="${next}"]`)
    cell?.focus()
    cell?.scrollIntoView({ block: 'nearest' })
  }

  const onGridKeyDown = (event: KeyboardEvent<HTMLDivElement>) => {
    const steps: Record<string, number> = {
      ArrowRight: 1,
      ArrowLeft: -1,
      ArrowDown: columns,
      ArrowUp: -columns,
    }
    const step = steps[event.key]
    if (step !== undefined) {
      event.preventDefault()
      if (event.key === 'ArrowUp' && cursor < columns && !searching) {
        scroller.current?.parentElement?.querySelector<HTMLInputElement>('input')?.focus()
        return
      }
      focusCell(cursor + step)
    } else if (event.key === 'Home') {
      event.preventDefault()
      focusCell(0)
    } else if (event.key === 'End') {
      event.preventDefault()
      focusCell(flat.length - 1)
    }
  }

  const jumpTo = (id: Section['id']) => {
    setActive(id)
    const heading = scroller.current?.querySelector<HTMLElement>(`[data-section="${id}"]`)
    if (heading && scroller.current) {
      scroller.current.scrollTo({ top: heading.offsetTop, behavior: reduced ? 'auto' : 'smooth' })
    }
  }

  // The category row follows the grid: the last section whose heading has passed the top.
  const onScroll = () => {
    const node = scroller.current
    if (!node || searching) return
    let current: Section['id'] = sections[0]?.id ?? 'smileys'
    for (const heading of node.querySelectorAll<HTMLElement>('[data-section]')) {
      if (heading.offsetTop - node.scrollTop <= 8) {
        const id = sections.find((section) => section.id === heading.dataset.section)?.id
        if (id) current = id
      }
    }
    setActive(current)
  }

  // Where each section starts in the flat list the arrow keys walk.
  const starts = sections.map((_, index) =>
    sections.slice(0, index).reduce((sum, section) => sum + section.emoji.length, 0),
  )
  return (
    <div
      className={cn(
        'grid max-w-full gap-2 rounded-panel border border-line bg-surface p-2 text-ink shadow-floating',
        className,
      )}
      // Room for the columns of 36px cells, plus the panel's padding and border, so searching never changes the width.
      style={{ width: columns * 36 + 22 }}
    >
      <label className="flex min-h-control-sm items-center gap-2 rounded-control border border-line bg-surface px-2.5 transition-[border-color] duration-fast ease-standard focus-within:border-line-strong hover:border-line-strong motion-reduce:transition-none">
        <Search size={15} strokeWidth={1.8} className="flex-none text-ink-2" aria-hidden="true" />
        <span className="sr-only">Search emoji</span>
        <input
          type="search"
          // The picker opens to type into, like a menu that takes typeahead.
          // oxlint-disable-next-line jsx-a11y/no-autofocus
          autoFocus={autoFocus}
          value={query}
          placeholder="Search"
          onChange={(event) => {
            setQuery(event.target.value)
            setCursor(0)
            scroller.current?.scrollTo({ top: 0 })
          }}
          onKeyDown={(event) => {
            if (event.key === 'ArrowDown') {
              event.preventDefault()
              focusCell(0)
            } else if (event.key === 'Enter' && flat[0]) {
              event.preventDefault()
              onSelect(flat[0])
            }
          }}
          aria-controls={`${baseId}-grid`}
          className="w-full min-w-0 border-0 bg-transparent text-sm text-ink outline-none placeholder:text-ink-3 [&::-webkit-search-cancel-button]:hidden"
        />
      </label>

      {searching ? null : (
        <div role="toolbar" aria-label="Categories" className="flex justify-between">
          {sections.map((section) => {
            const Icon = icons[section.id]
            const on = active === section.id
            return (
              <button
                key={section.id}
                type="button"
                aria-label={section.label}
                aria-pressed={on}
                title={section.label}
                onClick={() => jumpTo(section.id)}
                className={cn(
                  'grid size-8 cursor-pointer place-items-center rounded-button border-0 bg-transparent text-ink-2 transition-[background-color,color] duration-fast ease-standard hover:bg-hover hover:text-ink motion-reduce:transition-none',
                  on &&
                    'bg-[color-mix(in_oklab,var(--control-on)_12%,transparent)] text-ink hover:bg-[color-mix(in_oklab,var(--control-on)_12%,transparent)]',
                )}
              >
                <Icon size={16} strokeWidth={1.8} aria-hidden="true" />
              </button>
            )
          })}
        </div>
      )}

      <div
        ref={scroller}
        onScroll={onScroll}
        className="relative h-64 overflow-y-auto overscroll-contain"
      >
        {/* oxlint-disable-next-line jsx-a11y/interactive-supports-focus -- the cells carry focus; the grid only routes arrow keys */}
        <div
          ref={grid}
          id={`${baseId}-grid`}
          role="grid"
          aria-label="Emoji"
          aria-colcount={columns}
          onKeyDown={onGridKeyDown}
        >
          {sections.map((section, sectionIndex) => {
            const start = starts[sectionIndex] ?? 0
            const rows = Array.from(
              { length: Math.ceil(section.emoji.length / columns) },
              (_, row) => section.emoji.slice(row * columns, row * columns + columns),
            )
            return (
              <div key={section.id} role="rowgroup" aria-label={section.label}>
                <div
                  data-section={section.id}
                  className="sticky top-0 z-1 bg-surface px-1 pt-1 pb-1 text-xs font-medium text-ink-2"
                  aria-hidden="true"
                >
                  {section.label}
                </div>
                {section.emoji.length === 0 ? (
                  <p className="m-0 px-1 py-6 text-center text-sm text-ink-2">
                    No emoji match “{deferredQuery.trim()}”.
                  </p>
                ) : null}
                {rows.map((row, rowIndex) => (
                  <div key={row.map((e) => e.emoji).join('')} role="row" className="flex px-0.5">
                    {row.map((emoji, column) => {
                      const index = start + rowIndex * columns + column
                      return (
                        <button
                          key={emoji.emoji}
                          type="button"
                          role="gridcell"
                          data-index={index}
                          tabIndex={index === cursor ? 0 : -1}
                          aria-label={emoji.name}
                          onClick={() => onSelect(emoji)}
                          onFocus={() => {
                            setCursor(index)
                            setShown(emoji)
                          }}
                          onPointerEnter={() => setShown(emoji)}
                          className="grid size-9 cursor-pointer place-items-center rounded-control border-0 bg-transparent text-[22px] leading-none transition-[background-color,scale] duration-fast ease-standard hover:bg-hover focus-visible:bg-hover active:scale-90 motion-reduce:transition-none motion-reduce:active:scale-100"
                        >
                          {emoji.emoji}
                        </button>
                      )
                    })}
                  </div>
                ))}
              </div>
            )
          })}
        </div>
      </div>

      <div className="flex min-h-9 items-center gap-2 border-t border-line-soft px-1 pt-2">
        {shown ? (
          <>
            <span className="text-[22px] leading-none" aria-hidden="true">
              {shown.emoji}
            </span>
            <span className="min-w-0 truncate text-sm text-ink">{shown.name}</span>
          </>
        ) : (
          <span className="text-sm text-ink-2">Pick an emoji</span>
        )}
      </div>
    </div>
  )
}

export default EmojiPicker
