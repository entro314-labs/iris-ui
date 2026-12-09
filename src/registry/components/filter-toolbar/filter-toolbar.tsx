'use client'

import { Check, ChevronLeft, ChevronRight, Plus, Search, X } from 'lucide-react'
import {
  AnimatePresence,
  animate,
  motion,
  useIsPresent,
  useMotionValue,
  useReducedMotion,
  useTransform,
} from 'motion/react'
import type { HTMLMotionProps, MotionValue, Variants } from 'motion/react'
import { useCallback, useEffect, useId, useLayoutEffect, useRef, useState } from 'react'
import type {
  ChangeEvent,
  FocusEvent,
  KeyboardEvent,
  MouseEvent,
  ReactNode,
  RefObject,
} from 'react'

import { motionTokens } from '@/lib/motion-tokens'
import { cn } from '@/lib/utils'

export interface FilterChip {
  id: string
  label: string
  value?: string
  /**
   * On a chip for one value of a `multiple` field: the field's id, so the menu can list every value
   * picked for it. The chip's own `id` then names the value ("region:attiki"), as the chips the
   * menu hands out do.
   */
  field?: string
  /** On the same chip: the `value` of the picked option, which the menu shows checked. */
  option?: string
}
/** One value a field can take. `hint` sits at the end of the row, for example a count. */
export interface FilterOption {
  value: string
  label?: string
  hint?: string | number
  icon?: ReactNode
}
export interface FilterField {
  id: string
  label: string
  icon?: ReactNode
  /**
   * The values. With `onQueryChange`, the ones matching the current query, as the caller found
   * them.
   */
  options: Array<string | FilterOption>
  /**
   * Several values at once. Each value is a toggle and the menu stays open: a value turned on goes
   * to `onSelect` as a chip of its own (`id` `"{field}:{value}"`, with `field` and `option` set),
   * and one turned off to `onDeselect`. Without it a second pick replaces the first.
   */
  multiple?: boolean
  /**
   * Shows a search input above the values, and the menu narrows `options` to the typed text itself,
   * ignoring case and accents. For a long fixed list.
   */
  searchable?: boolean
  /**
   * Hands the typed text out instead: the caller searches (on a server, by any rule) and passes the
   * results back as `options`; the menu never filters them. Called with `''` when the field opens.
   * Implies a search input.
   */
  onQueryChange?: (query: string) => void
  /**
   * With `onQueryChange`: a search is out. The shown options stay, dimmed under a progress line,
   * until the new ones arrive.
   */
  loading?: boolean
}
/** The Add filter menu's own words, for an interface that is not in English. */
export interface FilterMenuLabels {
  /** Names the button that steps back from a field's values to the fields. */
  back: string
  /** Placeholder and accessible name of a searchable field's input. */
  search: string
  /** Shown, and announced, when a search finds nothing. */
  noResults: string
  /** Shown while a search is out and there is nothing to show yet. */
  searching: string
  /** Announces how many values a search found. */
  results: (count: number) => string
}

const defaultMenuLabels: FilterMenuLabels = {
  back: 'Back to fields',
  search: 'Search',
  noResults: 'No matches',
  searching: 'Searching',
  results: (count) => `${count} ${count === 1 ? 'result' : 'results'}`,
}

export interface FilterMenuProps {
  fields: FilterField[]
  /**
   * Receives a chip whose id is the field id, so a second pick for a field replaces the first, and
   * the option picked (its `value` may differ from the chip's text).
   */
  onSelect: (filter: FilterChip, field: FilterField, option: FilterOption) => void
  /**
   * Called with the chip of a value of a `multiple` field that was turned off: the one in `active`.
   * A toolbar's Add filter removes that chip itself; a menu used alone must handle this.
   */
  onDeselect?: (filter: FilterChip, field: FilterField, option: FilterOption) => void
  /**
   * Applied filters. Each field shows its current values and the value step marks them: a chip
   * matches a field by its `id`, or by `field` for a `multiple` field.
   */
  active?: FilterChip[]
  label?: string
  /**
   * The trigger edge the panel lines up with. It flips or shifts when the viewport, or a clipping
   * ancestor, has no room.
   */
  align?: 'start' | 'end'
  labels?: Partial<FilterMenuLabels>
}

/** The toolbar's own words, for an interface that is not in English. */
export interface FilterToolbarLabels {
  clearAll: string
  /** Shown while no filter is applied; an empty string shows nothing and lets an unframed row close. */
  empty: string
  /** Names a chip's remove button, given the chip's text ("Status: Active"). */
  remove: (filter: string) => string
  /** Announces a removed chip, given its text. */
  removed: (filter: string) => string
  /** Announces a new chip, given its text. */
  added: (filter: string) => string
  /** Announces a chip whose value changed, given its label and new value. */
  changed: (label: string, value: string) => string
  /** The value `changed` receives when a chip's value was taken away. */
  anyValue: string
  /** Announces that every chip went at once. */
  cleared: string
}

const defaultLabels: FilterToolbarLabels = {
  clearAll: 'Clear all',
  empty: 'No filters applied',
  remove: (filter) => `Remove ${filter}`,
  removed: (filter) => `Removed ${filter}`,
  added: (filter) => `Added ${filter}`,
  changed: (label, value) => `${label} changed to ${value}`,
  anyValue: 'any',
  cleared: 'All filters cleared',
}

export interface FilterToolbarProps {
  filters: FilterChip[]
  onRemove: (id: string) => void
  onClearAll?: () => void
  children?: ReactNode
  label?: string
  /** `false` drops the surface, border and padding, for chips set straight on the page. */
  framed?: boolean
  labels?: Partial<FilterToolbarLabels>
  /** Adds an Add filter trigger that morphs into a two step field and value menu. */
  addFilter?: {
    fields: FilterField[]
    onAdd: (filter: FilterChip, field: FilterField, option: FilterOption) => void
    label?: string
    align?: 'start' | 'end'
    labels?: Partial<FilterMenuLabels>
  }
}

const enter = {
  duration: motionTokens.duration.standard,
  ease: [...motionTokens.ease.enter] as const,
}
const leave = {
  duration: motionTokens.duration.instant,
  ease: [...motionTokens.ease.standard] as const,
}
const still = { duration: 0 }
const fade = {
  duration: motionTokens.duration.instant,
  ease: [...motionTokens.ease.standard] as const,
}
const blur = (px: number) => `blur(${px}px)`
const clamp = (value: number) => Math.min(1, Math.max(0, value))
const toOption = (entry: string | FilterOption): FilterOption =>
  typeof entry === 'string' ? { value: entry } : entry
const optionText = (entry: FilterOption) => entry.label ?? entry.value
/** Text folded for matching: lower case, without accents. */
const fold = (text: string) => text.normalize('NFD').replace(/\p{M}/gu, '').toLowerCase()
const isSearchable = (field: FilterField) =>
  field.searchable === true || field.onQueryChange !== undefined
/**
 * Press feedback for the chip and Clear all buttons: colours fade, the press springs back, and
 * pressing shortens the scale to an instant.
 */
const pressTransition =
  '[transition:background_var(--duration-fast)_var(--ease-standard),color_var(--duration-fast)_var(--ease-standard),transform_var(--duration-spring)_var(--ease-spring)] active:duration-[var(--duration-fast),var(--duration-fast),var(--duration-instant)] active:ease-[var(--ease-standard),var(--ease-standard),var(--ease-standard)] motion-reduce:transition-none'
const textMotion = (reduced: boolean) => ({
  initial: reduced
    ? { opacity: 0 }
    : { opacity: 0, y: '0.3em', filter: blur(motionTokens.blur.soft) },
  animate: { opacity: 1, y: 0, filter: blur(0) },
  exit: reduced
    ? { opacity: 0, transition: still }
    : { opacity: 0, y: '-0.3em', filter: blur(motionTokens.blur.subtle), transition: leave },
  transition: reduced ? fade : enter,
})

/**
 * Text that swaps with a rise and blur while its box springs to the new width, so nothing beside it
 * snaps.
 */
function MorphText({ text }: { text: string }) {
  const reduced = useReducedMotion() ?? false
  const measure = useRef<HTMLSpanElement>(null)
  const width = useMotionValue<number | 'auto'>('auto')
  useLayoutEffect(() => {
    const node = measure.current
    if (!node || typeof ResizeObserver === 'undefined') return
    let last: string | null = null
    // The observer reports the layout size, so an entering chip's scale never shrinks the measurement.
    const observer = new ResizeObserver(([entry]) => {
      if (!entry) return
      const next = Math.ceil(entry.borderBoxSize?.[0]?.inlineSize ?? node.offsetWidth),
        changed = last !== null && last !== node.textContent
      last = node.textContent
      // Only a new value morphs; the first measure and font swaps settle at once.
      if (changed && !reduced)
        animate(width as MotionValue<number>, next, motionTokens.spring.morph)
      else width.jump(next)
    })
    observer.observe(node)
    return () => observer.disconnect()
  }, [reduced, width])
  return (
    <motion.span
      className="relative inline-flex overflow-x-clip overflow-y-visible align-bottom whitespace-nowrap"
      style={{ width }}
    >
      <span
        ref={measure}
        className="pointer-events-none invisible absolute top-0 left-0 whitespace-nowrap"
        aria-hidden="true"
      >
        {text}
      </span>
      <AnimatePresence mode="popLayout" initial={false}>
        <motion.span
          key={text}
          className="inline-block flex-none whitespace-nowrap"
          {...textMotion(reduced)}
        >
          {text}
        </motion.span>
      </AnimatePresence>
    </motion.span>
  )
}

/**
 * Springs a wrapper to the height of its content while filters change; other resizes follow at
 * once.
 */
function useFollowHeight(
  list: RefObject<HTMLElement | null>,
  armed: RefObject<number>,
  reduced: boolean,
) {
  const height = useMotionValue<number | 'auto'>('auto')
  useLayoutEffect(() => {
    const node = list.current
    if (!node || typeof ResizeObserver === 'undefined') return
    let known = false
    const observer = new ResizeObserver(() => {
      const next = node.offsetHeight
      if (!known || reduced || performance.now() > armed.current) {
        known = true
        height.jump(next)
        return
      }
      animate(height as MotionValue<number>, next, motionTokens.spring.smooth)
    })
    observer.observe(node)
    return () => observer.disconnect()
  }, [armed, height, list, reduced])
  return height
}

/**
 * Chips glide with the slot widths, but a chip that wraps to another line would teleport. Resize
 * observers run after layout and before paint, so each jump is offset in the same frame and springs
 * back to zero from where it was seen.
 */
function useReflowGlide(
  list: RefObject<HTMLElement | null>,
  armed: RefObject<number>,
  reduced: boolean,
) {
  useLayoutEffect(() => {
    const node = list.current
    if (!node || typeof ResizeObserver === 'undefined') return
    interface Track {
      x: number
      y: number
      dx: number
      dy: number
      stop?: () => void
    }
    const tracks = new Map<Element, Track>()
    const check = () => {
      const now = performance.now()
      for (const child of Array.from(node.children) as HTMLElement[]) {
        const x = child.offsetLeft,
          y = child.offsetTop,
          track = tracks.get(child)
        if (!track) {
          tracks.set(child, { x, y, dx: 0, dy: 0 })
          continue
        }
        const jx = track.x - x,
          jy = track.y - y
        track.x = x
        track.y = y
        if (reduced || now > armed.current || (Math.abs(jy) < 1 && Math.abs(jx) < 40)) continue
        track.stop?.()
        const fromX = track.dx + jx,
          fromY = track.dy + jy
        const apply = (progress: number) => {
          track.dx = fromX * (1 - progress)
          track.dy = fromY * (1 - progress)
          child.style.translate = progress >= 1 ? '' : `${track.dx}px ${track.dy}px`
        }
        apply(0)
        track.stop = animate(0, 1, {
          ...motionTokens.spring.smooth,
          onUpdate: apply,
          onComplete: () => apply(1),
        }).stop
      }
      for (const child of tracks.keys()) if (child.parentElement !== node) tracks.delete(child)
    }
    const observer = new ResizeObserver(check)
    const watch = () => {
      for (const child of Array.from(node.children)) observer.observe(child)
    }
    const mutations = new MutationObserver(() => {
      watch()
      check()
    })
    observer.observe(node)
    watch()
    mutations.observe(node, { childList: true })
    return () => {
      observer.disconnect()
      mutations.disconnect()
      for (const track of tracks.values()) track.stop?.()
    }
  }, [armed, list, reduced])
}

/** A chip as one line of text: "Status: Active", or the label alone. */
const chipText = (filter: FilterChip) =>
  filter.value ? `${filter.label}: ${filter.value}` : filter.label

function describeChange(before: FilterChip[], after: FilterChip[], labels: FilterToolbarLabels) {
  const removed = before.filter((old) => !after.some((filter) => filter.id === old.id))
  if (!after.length && removed.length > 1) return labels.cleared
  const added = after.filter((filter) => !before.some((old) => old.id === filter.id))
  const changed = after.filter((filter) =>
    before.some((old) => old.id === filter.id && old.value !== filter.value),
  )
  return [
    ...added.map((filter) => labels.added(chipText(filter))),
    ...changed.map((filter) => labels.changed(filter.label, filter.value ?? labels.anyValue)),
    ...removed.map((filter) => labels.removed(chipText(filter))),
  ].join('. ')
}

interface Row {
  key: string
  label: string
  icon?: ReactNode
  meta?: ReactNode
  checked?: boolean
  drill?: boolean
}
type FocusRequest = 'first' | 'last' | 'checked' | 'panel' | 'search' | { key: string }

/** A roving list with one highlight that glides under the pointer and jumps with the keyboard. */
function MenuList({
  rows,
  labelledBy,
  onChoose,
  onBack,
  onLeave,
  choice,
}: {
  rows: Row[]
  labelledBy: string
  onChoose: (row: Row, keyboard: boolean) => void
  onBack?: (keyboard: boolean) => void
  onLeave: () => void
  /** Rows that hold a value: one of them (radio) or any of them (checkbox). */
  choice?: 'radio' | 'checkbox'
}) {
  const reduced = useReducedMotion() ?? false
  const present = useIsPresent()
  const list = useRef<HTMLDivElement>(null)
  const pointer = useRef(false)
  const typed = useRef({ text: '', at: 0 })
  const [current, setCurrent] = useState(() =>
    Math.max(
      0,
      rows.findIndex((row) => row.checked),
    ),
  )
  const [highlight, setHighlight] = useState<{
    top: number
    height: number
    glide: boolean
    ring: boolean
    shown: boolean
  } | null>(null)
  const items = () => Array.from(list.current?.querySelectorAll<HTMLElement>('[data-row]') ?? [])
  const move = (item: HTMLElement | undefined) => {
    const node = list.current
    if (!item || !node) return
    item.focus({ preventScroll: true })
    if (item.offsetTop < node.scrollTop) node.scrollTop = item.offsetTop
    else if (item.offsetTop + item.offsetHeight > node.scrollTop + node.clientHeight)
      node.scrollTop = item.offsetTop + item.offsetHeight - node.clientHeight
  }
  function onKeyDown(event: KeyboardEvent<HTMLDivElement>) {
    const all = items(),
      index = all.indexOf(document.activeElement as HTMLElement)
    const go = (next: number) => {
      event.preventDefault()
      pointer.current = false
      move(all[next])
    }
    if (event.key === 'ArrowDown') {
      go(index === -1 ? 0 : (index + 1) % all.length)
      return
    }
    if (event.key === 'ArrowUp') {
      go(index === -1 ? all.length - 1 : (index - 1 + all.length) % all.length)
      return
    }
    if (event.key === 'Home') {
      go(0)
      return
    }
    if (event.key === 'End') {
      go(all.length - 1)
      return
    }
    if (event.key === 'ArrowRight' && index !== -1 && rows[index]?.drill) {
      event.preventDefault()
      onChoose(rows[index], true)
      return
    }
    if (event.key === 'ArrowLeft' && onBack) {
      event.preventDefault()
      onBack(true)
      return
    }
    if (
      event.key.length === 1 &&
      /\S/.test(event.key) &&
      !event.metaKey &&
      !event.ctrlKey &&
      !event.altKey
    ) {
      const now = performance.now()
      typed.current = {
        text:
          now - typed.current.at < 700
            ? typed.current.text + event.key.toLowerCase()
            : event.key.toLowerCase(),
        at: now,
      }
      const order = [
        ...all.slice(index + (typed.current.text.length > 1 ? 0 : 1)),
        ...all.slice(0, index + (typed.current.text.length > 1 ? 0 : 1)),
      ]
      const match = order.find((item) =>
        (item.dataset.text ?? '').toLowerCase().startsWith(typed.current.text),
      )
      if (match) go(all.indexOf(match))
    }
  }
  function onFocus(event: FocusEvent<HTMLDivElement>) {
    const item = (event.target as HTMLElement).closest<HTMLElement>('[data-row]')
    if (!item) return
    setCurrent(items().indexOf(item))
    // Keyboard focus also draws the focus ring inside the highlight, where the scrolling list cannot clip it.
    const glide = pointer.current && !reduced,
      ring = !pointer.current && item.matches(':focus-visible')
    setHighlight((previous) => ({
      top: item.offsetTop,
      height: item.offsetHeight,
      glide: glide && !!previous?.shown,
      ring,
      shown: true,
    }))
  }
  function onBlur(event: FocusEvent<HTMLDivElement>) {
    // The highlight fades where it is; it keeps its place so the fade is visible.
    if (!list.current?.contains(event.relatedTarget))
      setHighlight(
        (previous) => previous && { ...previous, glide: false, ring: false, shown: false },
      )
  }
  return (
    // oxlint-disable-next-line jsx-a11y/interactive-supports-focus -- roving menu: focus lands on one item at a time, never on the list
    <div
      ref={list}
      className="relative grid max-h-[min(20rem,55vh)] scrollbar-thin overflow-y-auto overscroll-contain"
      role="menu"
      aria-labelledby={labelledBy}
      data-current={present ? '' : undefined}
      onKeyDown={onKeyDown}
      onFocus={onFocus}
      onBlur={onBlur}
      onPointerLeave={() => {
        if (pointer.current && list.current?.contains(document.activeElement)) onLeave()
      }}
    >
      <motion.span
        className="pointer-events-none absolute top-0 right-0 left-0 rounded-[calc(var(--radius-panel)-6px)] bg-[color-mix(in_oklab,var(--ink)_6%,transparent)] opacity-0"
        data-ring={highlight?.ring || undefined}
        aria-hidden="true"
        initial={false}
        animate={
          highlight
            ? { y: highlight.top, height: highlight.height, opacity: highlight.shown ? 1 : 0 }
            : { opacity: 0 }
        }
        transition={{
          default: highlight?.glide ? motionTokens.spring.snappy : still,
          opacity: { duration: reduced ? 0 : 0.08 },
        }}
      />
      {rows.map((row, index) => (
        <button
          key={row.key}
          type="button"
          className="relative flex min-h-control-sm min-w-0 cursor-pointer items-center gap-2.5 rounded-[calc(var(--radius-panel)-6px)] border-0 bg-transparent px-2.5 text-left text-(length:--text-sm) tracking-body text-ink outline-none [-webkit-tap-highlight-color:transparent]"
          role={
            choice === 'radio'
              ? 'menuitemradio'
              : choice === 'checkbox'
                ? 'menuitemcheckbox'
                : 'menuitem'
          }
          aria-checked={choice ? !!row.checked : undefined}
          tabIndex={index === current ? 0 : -1}
          data-row={row.key}
          data-text={row.label}
          onPointerMove={(event) => {
            pointer.current = true
            if (document.activeElement !== event.currentTarget)
              event.currentTarget.focus({ preventScroll: true })
          }}
          onClick={(event: MouseEvent<HTMLButtonElement>) => onChoose(row, event.detail === 0)}
        >
          {row.icon ? (
            <span
              className="inline-flex min-w-4 flex-none items-center justify-center text-ink-2"
              aria-hidden="true"
            >
              {row.icon}
            </span>
          ) : null}
          <span className="min-w-0 flex-1 truncate">{row.label}</span>
          {row.meta ? (
            <span className="inline-flex max-w-[50%] min-w-0 flex-none items-center gap-1.5 text-(length:--text-xs) text-ink-3 tabular-nums">
              {row.meta}
            </span>
          ) : null}
        </button>
      ))}
    </div>
  )
}

/**
 * A searchable field's values: an input over a list. Focus stays in the input; the arrow keys move
 * the active row (`aria-activedescendant`), Enter picks it, Escape steps back to the fields. While
 * a search is out the rows stay, dimmed under a progress line, and the list keeps its height.
 */
function SearchList({
  rows,
  query,
  onQuery,
  loading,
  labels,
  labelledBy,
  onChoose,
  onBack,
}: {
  rows: Row[]
  query: string
  onQuery: (query: string) => void
  loading: boolean
  labels: FilterMenuLabels
  labelledBy: string
  onChoose: (row: Row, keyboard: boolean) => void
  onBack: (keyboard: boolean) => void
}) {
  const id = useId()
  const list = useRef<HTMLDivElement>(null)
  const [kept, setKept] = useState(0)
  const [active, setActive] = useState(0)
  // The highlight goes back to the top when the values change, not when only their checks do.
  const keys = rows.map((row) => row.key).join('\u0000')
  const [seenKeys, setSeenKeys] = useState(keys)
  if (seenKeys !== keys) {
    setSeenKeys(keys)
    setActive(0)
  }
  const current = rows.length ? Math.min(active, rows.length - 1) : -1
  // The list keeps the height it had while a search is out, so stale rows never collapse the panel.
  useLayoutEffect(() => {
    const height = list.current?.offsetHeight ?? 0
    if (!loading && height !== kept) setKept(height)
  }, [loading, kept, rows])
  const show = (index: number) => {
    const node = list.current,
      item = node?.querySelector<HTMLElement>(`[data-index="${index}"]`)
    if (!node || !item) return
    if (item.offsetTop < node.scrollTop) node.scrollTop = item.offsetTop
    else if (item.offsetTop + item.offsetHeight > node.scrollTop + node.clientHeight)
      node.scrollTop = item.offsetTop + item.offsetHeight - node.clientHeight
  }
  function onKeyDown(event: KeyboardEvent<HTMLInputElement>) {
    if (event.key === 'ArrowDown' || event.key === 'ArrowUp') {
      event.preventDefault()
      if (!rows.length) return
      const next =
        event.key === 'ArrowDown'
          ? (current + 1) % rows.length
          : (current - 1 + rows.length) % rows.length
      setActive(next)
      show(next)
      return
    }
    if (event.key === 'Enter') {
      event.preventDefault()
      const row = rows[current]
      if (row) onChoose(row, true)
      return
    }
    if (event.key === 'Escape') {
      event.preventDefault()
      event.stopPropagation()
      onBack(true)
      return
    }
    // The caret keeps Left and Right; they do not step back to the fields as they do in a plain list.
    if (event.key === 'ArrowLeft' || event.key === 'ArrowRight') event.stopPropagation()
  }
  const note = loading && !rows.length ? labels.searching : !rows.length ? labels.noResults : null
  const announcement =
    loading || !query ? '' : rows.length ? labels.results(rows.length) : labels.noResults
  return (
    <div className="grid gap-1">
      <label className="relative mx-0.5 flex min-h-control-sm items-center gap-2 rounded-control border border-line bg-surface pr-2 pl-2.5 transition-[border-color] duration-fast ease-standard focus-within:border-ink motion-reduce:transition-none">
        <Search size={15} strokeWidth={1.8} className="flex-none text-ink-3" aria-hidden="true" />
        <input
          type="search"
          role="combobox"
          aria-expanded="true"
          aria-autocomplete="list"
          aria-controls={`${id}list`}
          aria-activedescendant={current >= 0 ? `${id}row${current}` : undefined}
          aria-label={labels.search}
          placeholder={labels.search}
          autoComplete="off"
          spellCheck={false}
          data-search=""
          value={query}
          onChange={(event: ChangeEvent<HTMLInputElement>) => onQuery(event.target.value)}
          onKeyDown={onKeyDown}
          className="min-w-0 flex-1 border-0 bg-transparent text-(length:--text-sm) tracking-body text-ink outline-none placeholder:text-ink-3 [&::-webkit-search-cancel-button]:hidden"
        />
        {/* A request in flight draws a thin line along the field's foot; the rows below stay. */}
        {loading ? (
          <span
            className="pointer-events-none absolute right-2 -bottom-px left-2 h-0.5 overflow-hidden rounded-mark"
            aria-hidden="true"
          >
            <span className="block h-full w-2/5 animate-progress-sweep bg-accent motion-reduce:w-full motion-reduce:animate-spinner-breathe" />
          </span>
        ) : null}
      </label>
      <div
        ref={list}
        id={`${id}list`}
        className={cn(
          'relative grid max-h-[min(20rem,55vh)] scrollbar-thin content-start overflow-y-auto overscroll-contain transition-opacity duration-fast ease-standard motion-reduce:transition-none',
          loading && rows.length > 0 && 'opacity-55',
        )}
        style={loading && kept ? { minHeight: kept } : undefined}
        role="listbox"
        aria-labelledby={labelledBy}
        aria-busy={loading || undefined}
      >
        {rows.map((row, index) => (
          // The input keeps focus: a row answers the pointer and is chosen through the input's keys.
          // oxlint-disable-next-line jsx-a11y/click-events-have-key-events
          <div
            key={row.key}
            id={`${id}row${index}`}
            role="option"
            tabIndex={-1}
            aria-selected={index === current}
            data-index={index}
            data-checked={row.checked || undefined}
            className={cn(
              'relative flex min-h-control-sm min-w-0 cursor-pointer items-center gap-2.5 rounded-[calc(var(--radius-panel)-6px)] px-2.5 text-(length:--text-sm) tracking-body text-ink',
              index === current && 'bg-[color-mix(in_oklab,var(--ink)_6%,transparent)]',
            )}
            onPointerMove={() => {
              if (index !== current) setActive(index)
            }}
            onMouseDown={(event) => event.preventDefault()}
            onClick={() => onChoose(row, false)}
          >
            {row.icon ? (
              <span
                className="inline-flex min-w-4 flex-none items-center justify-center text-ink-2"
                aria-hidden="true"
              >
                {row.icon}
              </span>
            ) : null}
            <span className="min-w-0 flex-1 truncate">{row.label}</span>
            {row.meta ? (
              <span className="inline-flex max-w-[50%] min-w-0 flex-none items-center gap-1.5 text-(length:--text-xs) text-ink-3 tabular-nums">
                {row.meta}
              </span>
            ) : null}
          </div>
        ))}
        {note ? (
          <p className="m-0 flex min-h-control-sm items-center px-2.5 text-(length:--text-sm) text-ink-3">
            {note}
          </p>
        ) : null}
      </div>
      <span className="sr-only" role="status">
        {announcement}
      </span>
    </div>
  )
}

type Phase = 'closed' | 'open' | 'closing'

/**
 * The room the panel may use: the viewport, narrowed on each axis by any ancestor that clips that
 * axis, so a panel inside a scrolling or clipped container flips and shifts within what is actually
 * visible.
 */
function roomFor(node: HTMLElement) {
  const room = {
    left: 0,
    top: 0,
    right: document.documentElement.clientWidth,
    bottom: window.innerHeight,
  }
  for (
    let parent = node.parentElement;
    parent && parent !== document.body;
    parent = parent.parentElement
  ) {
    const style = getComputedStyle(parent)
    if (style.overflowX === 'visible' && style.overflowY === 'visible') continue
    const box = parent.getBoundingClientRect()
    if (style.overflowX !== 'visible') {
      room.left = Math.max(room.left, box.left)
      room.right = Math.min(room.right, box.right)
    }
    if (style.overflowY !== 'visible') {
      room.top = Math.max(room.top, box.top)
      room.bottom = Math.min(room.bottom, box.bottom)
    }
  }
  return room
}

const DEFAULT_ACTIVE: NonNullable<FilterMenuProps['active']> = []

/**
 * An Add filter button that grows into its own menu: pick a field, then a value. The shape springs
 * between the button and the panel, and the panel renders in place, so keep its ancestors free of
 * overflow clipping.
 */
export function FilterMenu({
  fields,
  onSelect,
  onDeselect,
  active = DEFAULT_ACTIVE,
  label = 'Add filter',
  align = 'end',
  labels: givenLabels,
}: FilterMenuProps) {
  const labels = { ...defaultMenuLabels, ...givenLabels }
  const reduced = useReducedMotion() ?? false
  const id = useId(),
    panelId = `${id}panel`,
    titleId = `${id}title`
  const root = useRef<HTMLDivElement>(null),
    trigger = useRef<HTMLButtonElement>(null),
    panel = useRef<HTMLDivElement>(null)
  const phaseRef = useRef<Phase>('closed'),
    run = useRef(0),
    focusNext = useRef<FocusRequest | null>(null)
  const [phase, setPhase] = useState<Phase>('closed')
  const [fieldId, setFieldId] = useState<string | null>(null)
  const [query, setQuery] = useState('')
  const [direction, setDirection] = useState(1)
  const [up, setUp] = useState(false)
  // The content scales up from the trigger's center, so it reads as growing out of the button.
  const [origin, setOrigin] = useState('100% 0')
  // The surface is the button's own rounded rectangle. At rest it fills the trigger; while open it springs to the panel.
  const width = useMotionValue<number | string>('100%'),
    height = useMotionValue<number | string>('100%')
  const left = useMotionValue(0),
    target = useMotionValue(0)
  // The panel content stays put at its final position while the surface edge travels across it.
  const panelX = useTransform(() => target.get() - left.get())
  // How far the shape has grown from the button (0) to the panel (1). The label and the content read it, so they
  // reveal with the morph, never ahead of the growing edge, and reverse with it when a close interrupts an open.
  const from = useMotionValue(0),
    to = useMotionValue(0)
  const progress = useTransform(() => {
    const now = width.get(),
      start = from.get(),
      end = to.get()
    return typeof now !== 'number' ? 0 : end > start ? clamp((now - start) / (end - start)) : 1
  })
  const faceOut = useTransform(() => clamp(progress.get() / 0.35)),
    contentIn = useTransform(() => clamp((progress.get() - 0.4) / 0.5))
  // Reduced motion jumps the shape, so progress goes 0 to 1 in one frame and these in-between values never paint.
  const faceStyle = {
    opacity: useTransform(() => 1 - faceOut.get()),
    scale: useTransform(() => 1 - faceOut.get() * 0.04),
    filter: useTransform(() =>
      faceOut.get() ? blur(faceOut.get() * motionTokens.blur.subtle) : 'none',
    ),
  }
  const contentStyle = {
    opacity: contentIn,
    transformOrigin: origin,
    scale: useTransform(() => 0.96 + contentIn.get() * 0.04),
    y: useTransform(() => (1 - contentIn.get()) * (up ? -6 : 6)),
    filter: useTransform(() =>
      contentIn.get() === 1 ? 'none' : blur((1 - contentIn.get()) * motionTokens.blur.soft),
    ),
  }
  const open = phase === 'open',
    field = fields.find((entry) => entry.id === fieldId) ?? null

  const openMenu = useCallback(
    (focus: FocusRequest) => {
      const button = trigger.current,
        content = panel.current
      if (!button || !content) return
      const rect = button.getBoundingClientRect(),
        panelWidth = content.offsetWidth + 2,
        panelHeight = content.offsetHeight + 2
      const room = roomFor(root.current ?? button),
        gutter = 16
      const min = room.left + gutter - rect.left,
        max = room.right - gutter - rect.left - panelWidth,
        end = rect.width - panelWidth
      let x =
        align === 'end'
          ? end >= min
            ? end
            : max >= 0
              ? 0
              : end
          : max >= 0
            ? 0
            : end >= min
              ? end
              : 0
      x = Math.round(Math.min(Math.max(x, min), Math.max(min, max)))
      const below = room.bottom - rect.top,
        above = rect.bottom - room.top
      const nextUp = below < panelHeight + gutter && above > below
      if (phaseRef.current === 'closed') {
        width.jump(rect.width)
        height.jump(rect.height)
        left.jump(0)
      }
      target.jump(x)
      from.jump(rect.width)
      to.jump(panelWidth)
      phaseRef.current = 'open'
      run.current += 1
      focusNext.current = focus
      setPhase('open')
      setUp(nextUp)
      setFieldId(null)
      setDirection(-1)
      setOrigin(`${Math.round(rect.width / 2 - x)}px ${nextUp ? '100%' : '0'}`)
      const transition = reduced ? still : motionTokens.spring.morph
      animate(left, x, transition)
      animate(width as MotionValue<number>, panelWidth, transition)
      animate(height as MotionValue<number>, panelHeight, transition)
    },
    [align, from, height, left, reduced, target, to, width],
  )

  const closeMenu = useCallback(
    (restore: false | 'keyboard' | 'pointer') => {
      const button = trigger.current
      if (phaseRef.current !== 'open' || !button) return
      phaseRef.current = 'closing'
      const token = (run.current += 1)
      setPhase('closing')
      // Focus returns to the trigger; its ring shows only when the menu was closed from the keyboard.
      if (restore) button.focus({ preventScroll: true, focusVisible: restore === 'keyboard' })
      // Closing is quicker than opening: the snappy spring lands the shape back on the button.
      const transition = reduced ? still : motionTokens.spring.snappy
      animate(left, 0, transition)
      const rect = button.getBoundingClientRect()
      animate(height as MotionValue<number>, rect.height, transition)
      animate(width as MotionValue<number>, rect.width, {
        ...transition,
        onComplete: () => {
          if (token !== run.current) return
          phaseRef.current = 'closed'
          width.jump('100%')
          height.jump('100%')
          setPhase('closed')
          setFieldId(null)
        },
      })
    },
    [height, left, reduced, width],
  )

  // A new step changes the panel height; the surface follows on the smooth spring instead of snapping.
  useLayoutEffect(() => {
    const content = panel.current
    if (!content || typeof ResizeObserver === 'undefined') return
    const observer = new ResizeObserver(() => {
      if (phaseRef.current !== 'open') return
      animate(
        height as MotionValue<number>,
        content.offsetHeight + 2,
        reduced ? still : motionTokens.spring.smooth,
      )
    })
    observer.observe(content)
    return () => observer.disconnect()
  }, [height, reduced])

  // Focus moves into the panel once it is interactive: an item for keyboard users, the dialog itself for the pointer.
  useLayoutEffect(() => {
    const request = focusNext.current,
      content = panel.current
    if (!request || !content || phase !== 'open') return
    focusNext.current = null
    if (request === 'panel') {
      content.focus({ preventScroll: true })
      return
    }
    if (request === 'search') {
      content.querySelector<HTMLElement>('[data-search]')?.focus({ preventScroll: true })
      return
    }
    const items = Array.from(content.querySelectorAll<HTMLElement>('[data-current] [data-row]'))
    const next =
      request === 'first'
        ? items[0]
        : request === 'last'
          ? items.at(-1)
          : request === 'checked'
            ? (items.find((item) => item.getAttribute('aria-checked') === 'true') ?? items[0])
            : (items.find((item) => item.dataset.row === request.key) ?? items[0])
    next?.focus({ preventScroll: true })
  }, [phase, fieldId])

  useEffect(() => {
    if (phase !== 'open') return
    const onPointerDown = (event: PointerEvent) => {
      const node = root.current,
        hit = event.target as Element | null
      if (!node || (hit && node.contains(hit))) return
      closeMenu(false)
      // A press on empty space hands focus back to the trigger; a press on another control keeps its own focus.
      if (
        !hit?.closest?.('button, a[href], input, select, textarea, [tabindex], [contenteditable]')
      )
        window.setTimeout(() => {
          const focused = document.activeElement
          if (!focused || focused === document.body || node.contains(focused))
            trigger.current?.focus({ preventScroll: true, focusVisible: false })
        }, 0)
    }
    document.addEventListener('pointerdown', onPointerDown, true)
    return () => document.removeEventListener('pointerdown', onPointerDown, true)
  }, [closeMenu, phase])

  function onPanelKeyDown(event: KeyboardEvent<HTMLDivElement>) {
    if (event.defaultPrevented) return
    const items = Array.from(
      panel.current?.querySelectorAll<HTMLElement>('[data-current] [data-row]') ?? [],
    )
    if (event.key === 'ArrowDown' || event.key === 'ArrowUp') {
      event.preventDefault()
      ;(event.key === 'ArrowDown' ? items[0] : items.at(-1))?.focus({ preventScroll: true })
    }
    if (event.key === 'ArrowLeft' && field) {
      event.preventDefault()
      goBack(true)
    }
  }
  function goBack(keyboard: boolean) {
    if (!field) return
    focusNext.current = keyboard ? { key: field.id } : 'panel'
    setDirection(-1)
    setFieldId(null)
  }
  function chooseField(row: Row, keyboard: boolean) {
    const next = fields.find((entry) => entry.id === row.key)
    const searching = next !== undefined && isSearchable(next)
    // A searchable field takes typing at once, from the keyboard or the pointer.
    focusNext.current = searching ? 'search' : keyboard ? 'checked' : 'panel'
    setDirection(1)
    setFieldId(row.key)
    if (searching) {
      setQuery('')
      next.onQueryChange?.('')
    }
  }
  function changeQuery(next: string) {
    setQuery(next)
    field?.onQueryChange?.(next)
  }
  function chooseValue(row: Row, keyboard: boolean) {
    if (!field) return
    const option =
      field.options.map(toOption).find((entry) => entry.value === row.key) ??
      ({ value: row.key, label: row.label } satisfies FilterOption)
    if (field.multiple) {
      // Each value toggles and the menu stays open for the next.
      const chip = {
        id: `${field.id}:${option.value}`,
        label: field.label,
        value: row.label,
        field: field.id,
        option: option.value,
      }
      // The chip to take away is the caller's own, which may not carry the id built above.
      const picked = active.find(
        (filter) => filter.field === field.id && filter.option === option.value,
      )
      if (picked) onDeselect?.(picked, field, option)
      else onSelect(chip, field, option)
      return
    }
    onSelect({ id: field.id, label: field.label, value: row.label }, field, option)
    closeMenu(keyboard ? 'keyboard' : 'pointer')
  }

  const valuesOf = (entry: FilterField) =>
    active.flatMap((filter) =>
      filter.value !== undefined && (filter.id === entry.id || filter.field === entry.id)
        ? [filter.value]
        : [],
    )
  const fieldRows: Row[] = fields.map((entry) => ({
    key: entry.id,
    label: entry.label,
    icon: entry.icon,
    drill: true,
    meta: (
      <>
        {valuesOf(entry).length ? (
          <span className="truncate">{valuesOf(entry).join(', ')}</span>
        ) : null}
        <ChevronRight size={15} strokeWidth={1.8} aria-hidden="true" />
      </>
    ),
  }))
  // A field that searches itself narrows its options to the query; one that hands the query out shows its options as given.
  const folded = fold(query.trim())
  const shownOptions = field
    ? field.options
        .map(toOption)
        .filter(
          (entry) =>
            !field.searchable ||
            field.onQueryChange !== undefined ||
            !folded ||
            fold(optionText(entry)).includes(folded) ||
            fold(entry.value).includes(folded),
        )
    : []
  const valueRows: Row[] = field
    ? shownOptions.map((entry) => {
        const text = optionText(entry),
          checked = field.multiple
            ? active.some((filter) => filter.field === field.id && filter.option === entry.value)
            : valuesOf(field)[0] === text
        return {
          key: entry.value,
          label: text,
          icon: entry.icon,
          checked,
          meta:
            entry.hint != null || checked ? (
              <>
                {entry.hint != null ? (
                  <span className="min-w-[2ch] text-right">{entry.hint}</span>
                ) : null}
                <span
                  className={cn(
                    'inline-flex w-[15px] text-ink',
                    checked ? 'opacity-100' : 'opacity-0',
                  )}
                  data-on={checked || undefined}
                >
                  <Check size={15} strokeWidth={2} aria-hidden="true" />
                </span>
              </>
            ) : null,
        }
      })
    : []
  // Steps travel in the direction of the move: forward slides in from the end edge, back from the start edge.
  const step: Variants = {
    enter: (dir: number) =>
      reduced ? { opacity: 0 } : { opacity: 0, x: dir * 18, filter: blur(motionTokens.blur.soft) },
    center: {
      opacity: 1,
      x: 0,
      filter: blur(0),
      transition: reduced ? fade : { ...enter, x: motionTokens.spring.smooth },
    },
    exit: (dir: number) =>
      reduced
        ? { opacity: 0, transition: still }
        : { opacity: 0, x: dir * -18, filter: blur(motionTokens.blur.subtle), transition: leave },
  }

  const closed = phase === 'closed'
  // The trigger is transparent and the surface behind it is the button's rounded rectangle. Opening springs that same
  // surface to the panel size, so the button itself becomes the menu.
  return (
    // oxlint-disable-next-line jsx-a11y/no-static-element-interactions -- the root is not a control; it catches Escape and focus leaving the trigger and panel inside it
    <div
      ref={root}
      className={cn('relative isolate inline-flex flex-none', !closed && 'z-30')}
      data-state={phase}
      data-y={up ? 'up' : 'down'}
      onKeyDown={(event) => {
        if (event.key === 'Escape' && phaseRef.current === 'open') {
          event.preventDefault()
          event.stopPropagation()
          closeMenu('keyboard')
        }
      }}
      onBlur={(event) => {
        const next = event.relatedTarget as Node | null
        if (phaseRef.current === 'open' && next && !root.current?.contains(next)) closeMenu(false)
      }}
    >
      <button
        ref={trigger}
        type="button"
        className={cn(
          'peer relative z-1 inline-flex min-h-control-sm cursor-pointer items-center rounded-button border border-transparent bg-transparent px-3 text-(length:--text-sm) leading-body font-medium tracking-body whitespace-nowrap text-ink [-webkit-tap-highlight-color:transparent]',
          open && 'pointer-events-none',
        )}
        data-filter-trigger=""
        aria-haspopup="dialog"
        aria-expanded={open}
        aria-controls={panelId}
        tabIndex={open ? -1 : undefined}
        onClick={(event) => {
          if (phaseRef.current !== 'open') openMenu(event.detail === 0 ? 'first' : 'panel')
        }}
        onKeyDown={(event) => {
          if (event.key === 'ArrowDown' || event.key === 'ArrowUp') {
            event.preventDefault()
            openMenu(event.key === 'ArrowDown' ? 'first' : 'last')
          }
        }}
      >
        <motion.span className="inline-flex items-center gap-2 [&_svg]:flex-none" style={faceStyle}>
          <Plus size={15} strokeWidth={1.8} aria-hidden="true" />
          {label}
        </motion.span>
      </button>
      {/* clip, not hidden: focus and scripts cannot scroll the panel inside the growing shape. The trigger anchors the panel,
        so a press answers in color and never scales. */}
      <motion.div
        className={cn(
          'absolute top-0 z-0 box-border overflow-clip border border-line [transition:background-color_var(--duration-fast)_var(--ease-standard),border-radius_var(--duration-spring)_var(--ease-spring),box-shadow_var(--duration-standard)_var(--ease-standard)] motion-reduce:transition-none',
          up && 'top-auto bottom-0',
          // Closed, the pill radius is clamped to half the trigger height, so it springs to the panel radius instead of
          // staying round until the last frame (9999px interpolates through values that all still read as a pill).
          open
            ? 'rounded-panel bg-surface shadow-floating'
            : 'rounded-[min(var(--radius-button),calc(var(--spacing-control-sm)/2))] bg-surface',
          closed &&
            'peer-hover:bg-hover peer-hover:shadow-resting peer-active:bg-[color-mix(in_oklab,var(--hover),var(--line)_55%)]',
        )}
        style={{ left, width, height }}
      >
        <motion.div
          ref={panel}
          id={panelId}
          className={cn(
            'absolute top-0 left-0 w-[min(var(--filter-menu-width,16rem),calc(100vw-var(--space-8)))] p-1.5 outline-none',
            up && 'top-auto bottom-0',
            closed && 'invisible',
          )}
          role="dialog"
          aria-labelledby={titleId}
          tabIndex={-1}
          inert={!open}
          style={{ x: panelX }}
          onKeyDown={onPanelKeyDown}
        >
          <motion.div style={contentStyle}>
            <div className={cn('flex h-8 items-center pr-2 pl-2.5', up && 'mt-1')}>
              <AnimatePresence initial={false}>
                {field ? (
                  <motion.button
                    key="back"
                    type="button"
                    className="-ml-1.5 grid size-7 flex-none cursor-pointer place-items-center rounded-button border-0 bg-transparent p-0 text-ink-2 transition-[background-color,color] duration-fast ease-standard hover:bg-hover hover:text-ink active:bg-hover active:text-ink motion-reduce:transition-none"
                    aria-label={labels.back}
                    onClick={(event) => goBack(event.detail === 0)}
                    initial={
                      reduced
                        ? { opacity: 0, width: 28, marginRight: 2 }
                        : { opacity: 0, width: 0, marginRight: 0, scale: 0.6 }
                    }
                    animate={{ opacity: 1, width: 28, marginRight: 2, scale: 1 }}
                    exit={
                      reduced
                        ? { opacity: 0, transition: still }
                        : {
                            opacity: 0,
                            width: 0,
                            marginRight: 0,
                            scale: 0.6,
                            transition: { ...motionTokens.spring.snappy, opacity: leave },
                          }
                    }
                    transition={reduced ? fade : { ...motionTokens.spring.snappy, opacity: enter }}
                  >
                    <ChevronLeft size={16} strokeWidth={1.8} aria-hidden="true" />
                  </motion.button>
                ) : null}
              </AnimatePresence>
              <span
                className="relative flex min-w-0 text-(length:--text-sm) font-medium tracking-body whitespace-nowrap text-ink"
                id={titleId}
              >
                <AnimatePresence mode="popLayout" initial={false}>
                  <motion.span
                    key={field?.id ?? 'fields'}
                    className="block"
                    {...textMotion(reduced)}
                  >
                    {field ? field.label : label}
                  </motion.span>
                </AnimatePresence>
              </span>
            </div>
            <div className="relative mt-0.5">
              <AnimatePresence mode="popLayout" initial={false} custom={direction}>
                <motion.div
                  key={field?.id ?? 'fields'}
                  className="w-full"
                  custom={direction}
                  variants={step}
                  initial="enter"
                  animate="center"
                  exit="exit"
                >
                  {field && isSearchable(field) ? (
                    <SearchList
                      rows={valueRows}
                      query={query}
                      onQuery={changeQuery}
                      loading={field.onQueryChange !== undefined && field.loading === true}
                      labels={labels}
                      labelledBy={titleId}
                      onChoose={chooseValue}
                      onBack={goBack}
                    />
                  ) : field ? (
                    <MenuList
                      rows={valueRows}
                      labelledBy={titleId}
                      choice={field.multiple ? 'checkbox' : 'radio'}
                      onChoose={chooseValue}
                      onBack={goBack}
                      onLeave={() => panel.current?.focus({ preventScroll: true })}
                    />
                  ) : (
                    <MenuList
                      rows={fieldRows}
                      labelledBy={titleId}
                      onChoose={chooseField}
                      onLeave={() => panel.current?.focus({ preventScroll: true })}
                    />
                  )}
                </motion.div>
              </AnimatePresence>
            </div>
          </motion.div>
        </motion.div>
      </motion.div>
    </div>
  )
}

export function FilterToolbar({
  filters,
  onRemove,
  onClearAll,
  children,
  label = 'Active filters',
  framed = true,
  labels: givenLabels,
  addFilter,
}: FilterToolbarProps) {
  const labels = { ...defaultLabels, ...givenLabels }
  const reduced = useReducedMotion() ?? false
  const root = useRef<HTMLDivElement>(null),
    list = useRef<HTMLDivElement>(null)
  const armed = useRef(0),
    pendingFocus = useRef<number | null>(null)
  const [seen, setSeen] = useState(filters)
  const [message, setMessage] = useState('')
  if (seen !== filters) {
    setSeen(filters)
    const next = describeChange(seen, filters, labels)
    if (next) setMessage(next)
  }
  const signature = filters.map((filter) => `${filter.id}:${filter.value ?? ''}`).join('|')
  // Layout motion runs only for a moment after the filters change, so window resizes and font swaps settle at once.
  useLayoutEffect(() => {
    armed.current = performance.now() + 900
  }, [signature])
  const frameHeight = useFollowHeight(list, armed, reduced)
  useReflowGlide(list, armed, reduced)
  // A removed chip hands focus to its neighbor, or to the Add filter trigger once the list is empty.
  useLayoutEffect(() => {
    const index = pendingFocus.current,
      node = root.current
    if (index === null || !node) return
    pendingFocus.current = null
    const next = filters[Math.min(index, filters.length - 1)]
    const target = next
      ? node.querySelector<HTMLElement>(`[data-chip-remove="${CSS.escape(next.id)}"]`)
      : node.querySelector<HTMLElement>('[data-filter-trigger]')
    target?.focus({ preventScroll: true })
  }, [filters])
  const still = { duration: 0 }
  // Each chip sits in a slot whose width grows or collapses, so the chips beside it, the toolbar, and its
  // actions all follow in the normal flow. While the slot moves it clips, and the chip keeps its natural width.
  // (Popping chips out of the flow would glide the chips but snap the width of a content-sized toolbar.)
  // The slot clips with a pill radius while it opens, so a growing chip reads as a pill stretching out, never as a hard cut.
  const slotClass = 'inline-flex max-w-full min-w-0 flex-none rounded-full'
  const slot = (gap: number): HTMLMotionProps<'span'> => ({
    initial: reduced
      ? false
      : { width: 0, marginRight: -gap, overflow: 'clip', '--slot-moving': 1 },
    animate: {
      width: 'auto',
      marginRight: 0,
      transitionEnd: { overflow: 'visible', '--slot-moving': 0 },
    },
    exit: reduced
      ? { opacity: 0, transition: still }
      : {
          width: 0,
          marginRight: -gap,
          overflow: 'clip',
          '--slot-moving': 1,
          pointerEvents: 'none',
          transition: { ...motionTokens.spring.smooth, '--slot-moving': still },
        },
    transition: reduced ? still : motionTokens.spring.smooth,
  })
  const chip = {
    initial: reduced
      ? (false as const)
      : { opacity: 0, scale: 0.9, filter: blur(motionTokens.blur.soft) },
    animate: { opacity: 1, scale: 1, filter: blur(0) },
    exit: reduced
      ? { opacity: 0, transition: still }
      : { opacity: 0, scale: 0.9, filter: blur(motionTokens.blur.subtle), transition: leave },
    transition: reduced ? still : { ...enter, scale: motionTokens.spring.snappy },
  }
  const text = reduced ? { ...textMotion(true), initial: false as const } : textMotion(false)
  // The note waits for the leaving chips to fade before it rises in.
  const emptyText = reduced
    ? text
    : { ...text, transition: { ...enter, delay: motionTokens.duration.instant * 0.75 } }
  // In a column the frame must size from its height, not a zero flex basis, or its spring is ignored and a new line of chips snaps.
  return (
    <div
      ref={root}
      className={cn(
        'relative flex items-start justify-between gap-4 max-[520px]:flex-col max-[520px]:items-stretch',
        framed && 'min-h-control-lg rounded-panel border border-line bg-surface px-4 py-3',
        // Unframed, the gap would hold the column open with nothing in it.
        !framed && filters.length === 0 && 'gap-0',
      )}
      role="group"
      aria-label={label}
    >
      {/* The frame springs to the chip list height, so a new line of chips opens the toolbar instead of snapping it. */}
      <motion.div className="min-w-0 flex-1 max-[520px]:flex-none" style={{ height: frameHeight }}>
        <div
          ref={list}
          className={cn(
            'relative flex min-w-0 flex-wrap items-center gap-2',
            // Unframed and with no empty note, the row closes to nothing when the last chip leaves.
            (framed || labels.empty !== '') && 'min-h-control-sm',
          )}
        >
          <AnimatePresence initial={false}>
            {filters.map((filter, index) => (
              <motion.span className={slotClass} key={filter.id} {...slot(8)}>
                <motion.span
                  className="inline-flex min-h-control-sm max-w-[calc(100%+var(--slot-moving,0)*100vw)] flex-none items-center gap-2 rounded-full border border-line bg-hover pr-2 pl-3 text-(length:--text-xs) text-ink-2"
                  {...chip}
                >
                  <span className="overflow-x-clip overflow-y-visible text-ellipsis whitespace-nowrap">
                    {filter.label}
                    {filter.value ? (
                      <span className="font-medium text-ink">
                        <span className="font-normal text-ink-2"> · </span>
                        <MorphText text={filter.value} />
                      </span>
                    ) : null}
                  </span>
                  <button
                    type="button"
                    className={cn(
                      'grid size-6 flex-[0_0_24px] cursor-pointer place-items-center rounded-button border-0 bg-transparent text-ink-3 hover:bg-line hover:text-ink motion-safe:active:transform-[scale(.96)]',
                      pressTransition,
                    )}
                    data-chip-remove={filter.id}
                    aria-label={labels.remove(chipText(filter))}
                    onClick={(event) => {
                      if (document.activeElement === event.currentTarget)
                        pendingFocus.current = index
                      onRemove(filter.id)
                    }}
                  >
                    <X size={14} strokeWidth={1.8} aria-hidden="true" />
                  </button>
                </motion.span>
              </motion.span>
            ))}
          </AnimatePresence>
          {/* The empty note sits over the leading edge instead of in the flow, so it fades in where the chips were rather than riding their collapsing slots across the row. */}
          <AnimatePresence initial={false}>
            {filters.length || labels.empty === '' ? null : (
              <motion.span
                key="empty"
                className="pointer-events-none absolute top-0 bottom-0 left-0 flex max-w-full items-center overflow-hidden text-(length:--text-sm) whitespace-nowrap text-ink-3"
                {...emptyText}
              >
                {labels.empty}
              </motion.span>
            )}
          </AnimatePresence>
        </div>
      </motion.div>
      {/* Below 520px the actions wrap, so an action beside Clear all never pushes the toolbar wider than a phone. */}
      <div className="inline-flex flex-[0_0_auto] items-center gap-3 max-[520px]:flex-wrap max-[520px]:justify-end">
        {addFilter ? (
          <FilterMenu
            fields={addFilter.fields}
            onSelect={addFilter.onAdd}
            onDeselect={(chip) => {
              onRemove(chip.id)
            }}
            active={filters}
            label={addFilter.label}
            align={addFilter.align}
            labels={addFilter.labels}
          />
        ) : null}
        {children}
        <AnimatePresence initial={false}>
          {filters.length > 0 ? (
            <motion.span key="clear" className={slotClass} {...slot(12)}>
              <button
                className={cn(
                  'min-h-control-sm cursor-pointer rounded-button border-0 bg-transparent px-3 text-(length:--text-sm) leading-body tracking-body whitespace-nowrap text-ink-3 hover:bg-hover hover:text-ink motion-safe:active:transform-[scale(.97)]',
                  pressTransition,
                )}
                type="button"
                onClick={() => {
                  pendingFocus.current = -1
                  onClearAll?.()
                }}
              >
                <motion.span className="block" {...text}>
                  {labels.clearAll}
                </motion.span>
              </button>
            </motion.span>
          ) : null}
        </AnimatePresence>
      </div>
      <span className="sr-only" role="status">
        {message}
      </span>
    </div>
  )
}

export default FilterToolbar
