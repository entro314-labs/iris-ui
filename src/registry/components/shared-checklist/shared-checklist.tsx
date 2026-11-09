'use client'

import { ChevronDown, Plus } from 'lucide-react'
import { AnimatePresence, motion, useReducedMotion } from 'motion/react'
import type { Transition } from 'motion/react'
import { memo, useCallback, useEffect, useId, useLayoutEffect, useRef, useState } from 'react'
import type { KeyboardEvent, ReactNode } from 'react'

import { motionTokens } from '@/lib/motion-tokens'
import { RollingNumber } from '@/lib/rolling-number'
import { cn } from '@/lib/utils'
import { AvatarGroup } from '@/registry/components/avatar-group/avatar-group'
import { Avatar } from '@/registry/components/avatar/avatar'
import { Button } from '@/registry/components/button/button'
import { Checkbox } from '@/registry/components/checkbox/checkbox'
import { ScrollFade } from '@/registry/components/scroll-fade/scroll-fade'

export interface SharedChecklistPerson {
  id: string
  name: string
  /** A local portrait; without one the person's initials show. */
  src?: string
}

export type SharedChecklistTone =
  | 'accent'
  | 'green'
  | 'orange'
  | 'red'
  | 'series-1'
  | 'series-2'
  | 'series-3'
  | 'series-4'

export interface SharedChecklistGroup {
  id: string
  label: string
  /** Colour of the group's mark. Defaults to `series-1` to `series-4` in order. */
  tone?: SharedChecklistTone
}

export interface SharedChecklistItem {
  id: string
  title: string
  /** The `id` of its group. */
  group: string
  /** The `id` of the person who added it. */
  by: string
  done?: boolean
  /**
   * When it was added, in ms since the epoch. A row added in the last 2 s is lit with its author's
   * name.
   */
  addedAt?: number
}

export interface SharedChecklistProps {
  /** The list's heading. */
  title: string
  /** Everyone on the list; the first four show in the header. */
  people: SharedChecklistPerson[]
  /** Open items sit under these in order; finished ones move to Done. */
  groups: SharedChecklistGroup[]
  /** Every item, controlled. Push items from other people here and they arrive lit. */
  items?: SharedChecklistItem[]
  /** Items on first render, uncontrolled. */
  defaultItems?: SharedChecklistItem[]
  /** Called with every item after a check, an uncheck or an add. */
  onItemsChange?: (items: SharedChecklistItem[]) => void
  /** The `id` of the person using the list; their adds are signed with it. */
  me: string
  /** Height of the scrolling list in px. */
  height?: number
  /** The card is at most 400px wide and never wider than its container. */
  className?: string
}

const { duration, spring } = motionTokens
const ROW = 36
/** How long a new row stays lit with its author's name. */
const FRESH = 2200
/** How long a checked row stays in place, struck through, before it moves to Done. */
const SETTLE = 700
const instant: Transition = { duration: 0 }
const fold: Transition = spring.smooth

const toneFill: Record<SharedChecklistTone, string> = {
  accent: 'bg-accent',
  green: 'bg-green',
  orange: 'bg-orange',
  red: 'bg-red',
  'series-1': 'bg-series-1',
  'series-2': 'bg-series-2',
  'series-3': 'bg-series-3',
  'series-4': 'bg-series-4',
}
const NO_ITEMS: SharedChecklistItem[] = []
const SERIES: SharedChecklistTone[] = ['series-1', 'series-2', 'series-3', 'series-4']
const toneOf = (group: SharedChecklistGroup, index: number) =>
  group.tone ?? SERIES[index % SERIES.length] ?? 'series-1'

/**
 * A checklist several people share: open items grouped under headings, finished ones folded into
 * Done, and an add field where `#name` files the item under a group. Checked items strike through
 * and settle before they move, counts roll, and a row someone just added is lit with their name for
 * a moment.
 */
export function SharedChecklist({
  title,
  people,
  groups,
  items: controlled,
  defaultItems = NO_ITEMS,
  onItemsChange,
  me,
  height = 340,
  className,
}: SharedChecklistProps) {
  const id = useId()
  const reduced = useReducedMotion() ?? false
  const [own, setOwn] = useState(defaultItems)
  const items = controlled ?? own
  const [now, setNow] = useState(0)
  const [closed, setClosed] = useState<Record<string, boolean>>({ done: true })
  const [settling, setSettling] = useState<Record<string, boolean>>({})
  const [draft, setDraft] = useState('')
  const timers = useRef<Record<string, ReturnType<typeof setTimeout>>>({})

  // Handlers read the latest props through a ref, so the memoised rows never re-render for a new callback.
  const live = useRef({ items, controlled: controlled !== undefined, onItemsChange, reduced })
  useLayoutEffect(() => {
    live.current = { items, controlled: controlled !== undefined, onItemsChange, reduced }
  })

  const commit = useCallback((next: SharedChecklistItem[]) => {
    live.current.items = next
    if (!live.current.controlled) setOwn(next)
    live.current.onItemsChange?.(next)
  }, [])

  const toggle = useCallback(
    (itemId: string) => {
      const item = live.current.items.find((entry) => entry.id === itemId)
      if (!item) return
      const done = !item.done
      commit(live.current.items.map((entry) => (entry.id === itemId ? { ...entry, done } : entry)))
      clearTimeout(timers.current[itemId])
      const settles = done && !live.current.reduced
      setSettling((current) => ({ ...current, [itemId]: settles }))
      if (settles)
        timers.current[itemId] = setTimeout(
          () => setSettling((current) => ({ ...current, [itemId]: false })),
          SETTLE,
        )
    },
    [commit],
  )

  // One timer, set for when the newest row stops being fresh.
  const newest = Math.max(0, ...items.map((item) => item.addedAt ?? 0))
  useEffect(() => {
    if (!newest) return
    const timer = setTimeout(
      () => setNow(Date.now()),
      Math.max(0, newest + FRESH - Date.now()) + 20,
    )
    return () => clearTimeout(timer)
  }, [newest])
  useEffect(() => {
    const pending = timers.current
    return () => Object.values(pending).forEach(clearTimeout)
  }, [])

  const who = new Map(people.map((person) => [person.id, person]))
  const finished = items.filter((item) => item.done).length
  const done = items.filter((item) => item.done && !settling[item.id])
  const isFresh = (item: SharedChecklistItem) =>
    item.addedAt !== undefined && now - item.addedAt < FRESH

  // `#tag` anywhere files the item under the group whose id or label starts with it; otherwise the first group.
  const add = () => {
    const tag = /#(\w+)/.exec(draft)?.[1]?.toLowerCase()
    const group =
      groups.find((entry) => tag && (entry.id === tag || entry.label.toLowerCase().startsWith(tag)))
        ?.id ?? groups[0]?.id
    const text = draft.replace(/#\w+/, '').replace(/\s+/g, ' ').trim()
    if (!text || !group) return
    commit([...items, { id: `${Date.now()}`, title: text, group, by: me, addedAt: Date.now() }])
    setDraft('')
    setClosed((current) => ({ ...current, [group]: false }))
  }

  const hint = /(?:^|\s)#(\w*)$/.exec(draft)?.[1]?.toLowerCase()
  const matches =
    hint === undefined
      ? []
      : groups.filter(
          (group) => group.label.toLowerCase().startsWith(hint) || group.id.startsWith(hint),
        )
  const first = matches[0]
  const pick = (group: SharedChecklistGroup) =>
    setDraft((current) => current.replace(/#\w*$/, `#${group.id} `))
  const complete = (event: KeyboardEvent<HTMLInputElement>) => {
    if ((event.key === 'Tab' || event.key === 'Enter') && first && hint !== first.id) {
      event.preventDefault()
      pick(first)
    }
  }
  const typed = draft.trim().length > 0

  return (
    <div
      className={cn(
        'flex w-full max-w-100 flex-col rounded-window bg-canvas p-1.5 shadow-card',
        className,
      )}
    >
      <div className="flex min-h-12 items-center justify-between gap-3 pr-1.5 pl-3">
        <div className="min-w-0">
          <h3 className="truncate text-label leading-body font-medium text-ink">{title}</h3>
          <p className="mt-0.5 flex items-center gap-1.5 text-xs leading-none text-ink-2">
            <Pie part={items.length ? finished / items.length : 0} reduced={reduced} />
            <span className="flex items-center whitespace-nowrap tabular-nums">
              <RollingNumber value={finished} text={`${finished}`} />
              &nbsp;of {items.length} done
            </span>
          </p>
        </div>
        <AvatarGroup
          size="sm"
          max={4}
          label={`${people.length} people on this list`}
          members={people.map((person) => ({ name: person.name, src: person.src }))}
        />
      </div>

      <div className="flex flex-col overflow-hidden rounded-card bg-surface shadow-card">
        <ScrollFade className="overscroll-contain px-1.5 py-1" style={{ height }}>
          {groups.map((group, index) => {
            const rows = items.filter(
              (item) => item.group === group.id && (!item.done || settling[item.id]),
            )
            const shut = !!closed[group.id]
            return (
              <section key={group.id} className="pt-1">
                <Heading
                  label={group.label}
                  mark={toneFill[toneOf(group, index)]}
                  count={rows.filter((item) => !item.done).length}
                  closed={shut}
                  reduced={reduced}
                  onToggle={() => setClosed((current) => ({ ...current, [group.id]: !shut }))}
                />
                <Fold open={!shut} reduced={reduced}>
                  <AnimatePresence initial={false}>
                    {rows.map((item) => (
                      <Grow key={item.id} reduced={reduced}>
                        <Row
                          item={item}
                          by={who.get(item.by)}
                          fresh={isFresh(item)}
                          reduced={reduced}
                          onToggle={toggle}
                        />
                      </Grow>
                    ))}
                    {!rows.length && (
                      <Grow key="empty" reduced={reduced}>
                        <p className="flex h-full items-center px-2.5 text-label-sm text-ink-2">
                          All clear
                        </p>
                      </Grow>
                    )}
                  </AnimatePresence>
                </Fold>
              </section>
            )
          })}

          <section className="mt-1 border-t border-line-soft pt-1">
            <Heading
              label="Done"
              count={done.length}
              closed={!!closed.done}
              reduced={reduced}
              onToggle={() => setClosed((current) => ({ ...current, done: !current.done }))}
            />
            <Fold open={!closed.done} reduced={reduced}>
              <AnimatePresence initial={false}>
                {done.map((item) => (
                  <Grow key={item.id} reduced={reduced}>
                    <Row
                      item={item}
                      by={who.get(item.by)}
                      fresh={false}
                      reduced={reduced}
                      onToggle={toggle}
                    />
                  </Grow>
                ))}
              </AnimatePresence>
            </Fold>
          </section>
        </ScrollFade>

        <form
          onSubmit={(event) => {
            event.preventDefault()
            add()
          }}
          className="relative border-t border-line"
        >
          <div className="flex min-h-12 items-center gap-2.5 pr-2 pl-4">
            <Plus size={14} strokeWidth={1.75} aria-hidden="true" className="shrink-0 text-ink-3" />
            <input
              value={draft}
              onChange={(event) => setDraft(event.target.value)}
              onKeyDown={complete}
              role="combobox"
              aria-label="Add an item"
              aria-autocomplete="list"
              aria-expanded={matches.length > 0}
              aria-controls={`${id}-groups`}
              aria-activedescendant={first ? `${id}-group-${first.id}` : undefined}
              enterKeyHint="done"
              placeholder="Add an item, # for a group"
              className="min-w-0 flex-1 bg-transparent text-label text-ink outline-none placeholder:text-ink-3 max-sm:text-base"
            />
            <AnimatePresence initial={false}>
              {typed && (
                <motion.span
                  className="shrink-0"
                  initial={{ opacity: 0, scale: reduced ? 1 : 0.9 }}
                  animate={{ opacity: 1, scale: 1 }}
                  exit={{ opacity: 0, scale: reduced ? 1 : 0.9 }}
                  transition={reduced ? { duration: duration.instant } : spring.snappy}
                >
                  <Button type="submit" variant="primary" size="xs">
                    Add
                  </Button>
                </motion.span>
              )}
            </AnimatePresence>
          </div>
          <AnimatePresence>
            {matches.length > 0 && (
              <motion.div
                id={`${id}-groups`}
                role="listbox"
                aria-label="Groups"
                initial={{ opacity: 0, y: reduced ? 0 : 4 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{
                  opacity: 0,
                  y: reduced ? 0 : 4,
                  transition: { duration: duration.instant },
                }}
                transition={reduced ? { duration: duration.instant } : spring.snappy}
                className="absolute bottom-[calc(100%-6px)] left-10 z-10 flex max-w-[calc(100%-3rem)] scrollbar-none gap-1 overflow-x-auto rounded-control border border-line bg-surface p-1 shadow-floating"
              >
                {matches.map((group, index) => (
                  <button
                    key={group.id}
                    id={`${id}-group-${group.id}`}
                    type="button"
                    role="option"
                    aria-selected={index === 0}
                    tabIndex={-1}
                    onMouseDown={(event) => event.preventDefault()}
                    onClick={() => pick(group)}
                    className={cn(
                      'flex shrink-0 cursor-pointer items-center gap-1.5 rounded-chip px-2 py-1 text-xs whitespace-nowrap transition-[background-color] duration-instant ease-standard',
                      index === 0 ? 'bg-hover text-ink' : 'text-ink-2 hover:bg-hover',
                    )}
                  >
                    <span
                      aria-hidden="true"
                      className={cn(
                        'size-2 rounded-mark',
                        toneFill[toneOf(group, groups.indexOf(group))],
                      )}
                    />
                    {group.label}
                    {index === 0 && (
                      <kbd className="ml-1 rounded-chip border border-line px-1 font-body text-micro text-ink-2 max-sm:hidden">
                        Tab
                      </kbd>
                    )}
                  </button>
                ))}
              </motion.div>
            )}
          </AnimatePresence>
        </form>
      </div>
    </div>
  )
}

/** A 12px pie that fills with the share of finished items. */
function Pie({ part, reduced }: { part: number; reduced: boolean }) {
  const circumference = 2 * Math.PI * 2.25
  return (
    <svg viewBox="0 0 12 12" className="size-3 shrink-0 -rotate-90 text-accent" aria-hidden="true">
      <circle cx="6" cy="6" r="5.25" fill="none" stroke="var(--line-strong)" strokeWidth="1.5" />
      <motion.circle
        cx="6"
        cy="6"
        r="2.25"
        fill="none"
        stroke="currentColor"
        strokeWidth="4.5"
        strokeDasharray={`${circumference} ${circumference}`}
        initial={false}
        animate={{ strokeDashoffset: circumference * (1 - part) }}
        transition={reduced ? instant : spring.smooth}
      />
    </svg>
  )
}

function Grow({ reduced, children }: { reduced: boolean; children: ReactNode }) {
  return (
    <motion.div
      initial={{ height: 0, opacity: 0 }}
      animate={{ height: ROW, opacity: 1 }}
      exit={{ height: 0, opacity: 0 }}
      transition={reduced ? instant : fold}
      className="overflow-hidden"
    >
      {children}
    </motion.div>
  )
}

function Fold({
  open,
  reduced,
  children,
}: {
  open: boolean
  reduced: boolean
  children: ReactNode
}) {
  return (
    <motion.div
      initial={false}
      animate={{ height: open ? 'auto' : 0, opacity: open ? 1 : 0 }}
      transition={reduced ? instant : fold}
      className="overflow-hidden"
      inert={!open}
    >
      {children}
    </motion.div>
  )
}

function Heading({
  label,
  mark,
  count,
  closed,
  reduced,
  onToggle,
}: {
  label: string
  /** The group's colour class; Done has none. */
  mark?: string
  count: number
  closed: boolean
  reduced: boolean
  onToggle: () => void
}) {
  return (
    <button
      type="button"
      aria-expanded={!closed}
      aria-label={`${label}, ${count}`}
      onClick={onToggle}
      className="group flex h-8 w-full cursor-pointer items-center gap-2 rounded-control px-2.5 text-left"
    >
      {mark && <span aria-hidden="true" className={cn('size-2 shrink-0 rounded-mark', mark)} />}
      <span className={cn('text-xs leading-none font-medium', mark ? 'text-ink' : 'text-ink-2')}>
        {label}
      </span>
      <span className="flex items-center text-xs leading-none text-ink-2 tabular-nums">
        <RollingNumber value={count} text={`${count}`} />
      </span>
      <motion.span
        aria-hidden="true"
        className="ml-auto flex text-ink-3 opacity-0 transition-opacity duration-fast ease-standard group-hover:opacity-100 group-focus-visible:opacity-100 pointer-coarse:opacity-100"
        initial={false}
        animate={{ rotate: closed ? -90 : 0 }}
        transition={reduced ? instant : spring.snappy}
      >
        <ChevronDown size={14} strokeWidth={1.75} />
      </motion.span>
    </button>
  )
}

const Row = memo(function Row({
  item,
  by,
  fresh,
  reduced,
  onToggle,
}: {
  item: SharedChecklistItem
  by?: SharedChecklistPerson
  fresh: boolean
  reduced: boolean
  onToggle: (id: string) => void
}) {
  const done = !!item.done
  return (
    <div
      className="relative flex items-center gap-1 rounded-control pr-2 transition-[background-color] duration-fast ease-standard hover:bg-hover"
      style={{ height: ROW }}
    >
      <motion.span
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 rounded-control bg-accent-tint"
        initial={false}
        animate={{ opacity: fresh ? 1 : 0 }}
        transition={{
          duration: reduced ? 0 : fresh ? duration.standard : duration.considered,
        }}
      />
      <Checkbox checked={done} onCheckedChange={() => onToggle(item.id)} aria-label={item.title} />
      <span className="relative min-w-0 flex-1 truncate text-label">
        <span
          className={cn(
            'transition-[color] duration-standard ease-standard',
            done ? 'text-ink-2' : 'text-ink',
          )}
        >
          {item.title}
        </span>
        <motion.span
          aria-hidden="true"
          className="absolute top-1/2 left-0 h-px w-full origin-left bg-ink-2"
          initial={false}
          animate={{ scaleX: done ? 1 : 0 }}
          transition={reduced ? instant : spring.snappy}
        />
      </span>
      {by && (
        <motion.span
          aria-hidden={!fresh}
          initial={false}
          animate={{ opacity: fresh ? 1 : 0, x: fresh || reduced ? 0 : 4 }}
          transition={reduced ? instant : { duration: duration.standard }}
          className="pointer-events-none absolute top-1/2 right-9 -translate-y-1/2 rounded-chip bg-accent-tint px-1.5 text-caption whitespace-nowrap text-ink-2 max-[360px]:hidden"
        >
          {by.name.split(' ')[0]} · just now
        </motion.span>
      )}
      {by && <Avatar name={by.name} src={by.src} size="sm" className="relative size-6" />}
    </div>
  )
})

export default SharedChecklist
