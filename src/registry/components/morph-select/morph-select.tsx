'use client'

import { Check, ChevronDown, Search, X } from 'lucide-react'
import { AnimatePresence, animate, motion, useMotionValue, useReducedMotion } from 'motion/react'
import type { Transition, Variants } from 'motion/react'
import {
  useCallback,
  useEffect,
  useId,
  useLayoutEffect,
  useMemo,
  useRef,
  useState,
  useSyncExternalStore,
} from 'react'
import type {
  CSSProperties,
  FocusEvent as ReactFocusEvent,
  KeyboardEvent as ReactKeyboardEvent,
  ReactNode,
} from 'react'

import { motionTokens } from '@/lib/motion-tokens'
import { usePointerFocus } from '@/lib/use-pointer-focus'
import { cn } from '@/lib/utils'

export interface MorphSelectOption {
  value: string
  label: string
  /** A 20px mark shown before the label, in the list and in the trigger. An avatar or a plain icon. */
  icon?: ReactNode
  /** Short trailing detail such as an offset or a count. Rendered with tabular numerals. */
  meta?: string
  /** Extra words that match this option when searching. */
  keywords?: string
  disabled?: boolean
}

/** A labelled run of options. */
export interface MorphSelectGroup {
  label: string
  options: MorphSelectOption[]
}

export type MorphSelectItem = MorphSelectOption | MorphSelectGroup

/**
 * A select whose trigger is the list. Opening grows the trigger itself into the options surface, a
 * highlight glides between options, and the chosen option's label lifts out of the list and settles
 * into the trigger while the trigger springs to its new width. Supports groups, type-ahead, search
 * for long lists, and the full listbox keyboard model. Use it for compact property pickers and form
 * fields with up to a few hundred options. Prefer a combobox when people mostly type free text.
 */
export interface MorphSelectProps {
  /** Visible label, also the accessible name of the trigger and the list. */
  label: string
  /** Keeps the label for assistive technology only. */
  hideLabel?: boolean
  items: MorphSelectItem[]
  value?: string | null
  defaultValue?: string | null
  onValueChange?: (value: string, option: MorphSelectOption) => void
  placeholder?: string
  /** Shows a search field in place of the trigger when open. "auto" turns it on above eight options. */
  searchable?: boolean | 'auto'
  searchPlaceholder?: string
  /** Width of the open surface in px. It never gets narrower than the trigger. Defaults to 272. */
  panelWidth?: number
  /** Tallest the option list gets before it scrolls, in px. Defaults to 296. */
  maxListHeight?: number
  /** Which edge of the trigger stays put while the surface grows. */
  align?: 'start' | 'end'
  /** Adds a hidden input for native form submission. */
  name?: string
  disabled?: boolean
  className?: string
}

interface Section {
  key: string
  label?: string
  options: MorphSelectOption[]
}
interface Change {
  key: number
  value: string | null
  dir: number
  fly: { x: number; y: number } | null
}

const { blur, duration, spring } = motionTokens
type Bezier = [number, number, number, number]
const enter = [...motionTokens.ease.enter] as Bezier
const standard = [...motionTokens.ease.standard] as Bezier
/**
 * Duration springs restated as stiffness and damping, so a retarget mid flight keeps the velocity
 * it already has.
 */
const physical = (visualDuration: number, bounce: number): Transition => {
  const root = (2 * Math.PI) / (visualDuration * 1.2)
  return { type: 'spring', stiffness: root * root, damping: 2 * (1 - bounce) * root, mass: 1 }
}
const GROW = physical(spring.smooth.visualDuration, 0),
  SHRINK = physical(spring.smooth.visualDuration, 0),
  GLIDE = physical(spring.snappy.visualDuration, 0),
  WIDTH = physical(spring.morph.visualDuration, 0)
/**
 * Width that narrows never overshoots: dipping even half a pixel under the closed width ellipsizes
 * the label and nudges the chevron.
 */
const NARROW = physical(spring.morph.visualDuration, 0)
/**
 * The lifted label travels a touch faster than the surface folds, so the closing edge never catches
 * it.
 */
const FLY = physical(spring.snappy.visualDuration, 0)
const OPEN_RADIUS = 22
const TYPEAHEAD_RESET = 600,
  PAGE = 8

/* The root lays out the label and the anchor. The anchor holds the closed trigger's place; the shape floats over it and grows past it when open. */
const rootClass =
  'group/ms relative inline-grid min-w-0 justify-items-start gap-2 font-body text-sm leading-body tracking-body text-ink [--ms-h:var(--control-height-md)] [--ms-trigger-w:0px] data-open:z-30 data-[align=end]:justify-items-end'
/* One material for both states. The border is an overlay (::after) so it never changes a measurement. */
const shapeClass =
  "absolute top-0 left-0 overflow-clip bg-surface shadow-resting [transition:box-shadow_var(--duration-considered)_var(--ease-standard),background-color_var(--duration-fast)_var(--ease-standard)] after:pointer-events-none after:absolute after:inset-0 after:z-2 after:rounded-[inherit] after:border after:border-line after:transition-[border-color] after:duration-fast after:ease-standard after:content-[''] group-data-[align=end]/ms:right-0 group-data-[align=end]/ms:left-auto group-data-open/ms:bg-surface group-data-open/ms:shadow-floating group-data-disabled/ms:opacity-55 group-[:not([data-open],[data-disabled])]/ms:hover:bg-hover group-[:not([data-open],[data-disabled])]/ms:hover:after:border-line-strong contrast-more:after:border-line-strong motion-reduce:duration-0"
const triggerBase =
  'box-border flex h-(--ms-h) items-center gap-2 py-0 pr-9 pl-3.5 text-(length:--text-sm) font-medium whitespace-nowrap'
/* An invisible copy that says how wide the closed trigger wants to be. It sits in flow until the first measurement lands (the
   root's data-ready), so the server render already has the right size. */
const measureClass =
  'pointer-events-none invisible static w-max max-w-[min(20rem,calc(100vw-2rem))] group-data-ready/ms:absolute group-data-ready/ms:top-0 group-data-ready/ms:left-0 group-data-[align=end]/ms:group-data-ready/ms:right-0 group-data-[align=end]/ms:group-data-ready/ms:left-auto'
const iconClass =
  'grid size-5 flex-none place-items-center text-ink-2 [&>img]:size-5 [&>img]:rounded-full [&>img]:object-cover [&>svg]:size-4'
const valueTextClass = 'min-w-0 truncate'
const hoverWash = 'hover:bg-[color-mix(in_oklab,var(--ink)_8%,transparent)]'
/* The list hangs under the lid at its own width, so it measures the same whatever size the surface is mid spring. */
const listFaceClass =
  "absolute top-(--ms-h) left-0 box-border w-[max(var(--ms-trigger-w),min(var(--ms-panel-w),calc(100vw-2rem)))] px-1.5 pt-0 pb-1.5 group-data-[align=end]/ms:right-0 group-data-[align=end]/ms:left-auto before:absolute before:top-0 before:right-3.5 before:left-3.5 before:h-px before:bg-line-soft before:content-[''] inert:pointer-events-none"
const srOnly =
  'absolute size-px overflow-hidden whitespace-nowrap [clip-path:inset(50%)] [clip:rect(0_0_0_0)]'

const subscribe = () => () => {}
function useReducedFlag() {
  const hydrated = useSyncExternalStore(
    subscribe,
    () => true,
    () => false,
  )
  return !!useReducedMotion() && hydrated
}

const isGroup = (item: MorphSelectItem): item is MorphSelectGroup => 'options' in item

/**
 * Loose options between groups gather into unlabelled sections, so the list keeps the order it was
 * given.
 */
function normalize(items: MorphSelectItem[]): Section[] {
  const out: Section[] = []
  items.forEach((item, index) => {
    if (isGroup(item)) {
      out.push({ key: `group-${index}`, label: item.label, options: item.options })
      return
    }
    const last = out.at(-1)
    if (last && !last.label) last.options.push(item)
    else out.push({ key: `loose-${index}`, options: [item] })
  })
  return out
}

function matches(option: MorphSelectOption, needle: string) {
  return `${option.label} ${option.meta ?? ''} ${option.keywords ?? ''}`
    .toLowerCase()
    .includes(needle)
}

/** Lid values roll with the list: a later option rises from below, an earlier one drops from above. */
const valueVariants: Variants = {
  enter: (change: Change) =>
    change.fly
      ? { opacity: 1, x: change.fly.x, y: change.fly.y, filter: 'blur(0px)' }
      : { opacity: 0, x: 0, y: `${change.dir * 0.5}em`, filter: `blur(${blur.soft}px)` },
  rest: { opacity: 1, x: 0, y: 0, filter: 'blur(0px)' },
  exit: (change: Change) => ({
    opacity: 0,
    x: 0,
    y: change.fly ? '-0.3em' : `${change.dir * -0.45}em`,
    filter: `blur(${blur.subtle}px)`,
    transition: { duration: duration.instant, ease: standard },
  }),
}
const valueFade: Variants = {
  enter: { opacity: 0 },
  rest: { opacity: 1, x: 0, y: 0, filter: 'blur(0px)' },
  exit: { opacity: 0, transition: { duration: duration.instant } },
}

/**
 * The closed trigger's width, rounded up. offsetWidth rounds to the nearest pixel, and half a pixel
 * short is enough to ellipsize the label.
 */
const triggerWidth = (node: HTMLElement) => {
  const exact = node.getBoundingClientRect().width,
    rounded = node.offsetWidth
  // Under a scaled ancestor the rect is scaled too, so fall back to the layout width with a pixel of slack.
  return Math.abs(exact - rounded) <= 0.5 ? Math.ceil(exact - 0.01) : rounded + 1
}

export function MorphSelect({
  label,
  hideLabel = false,
  items,
  value,
  defaultValue = null,
  onValueChange,
  placeholder = 'Select',
  searchable = 'auto',
  searchPlaceholder,
  panelWidth = 272,
  maxListHeight = 296,
  align = 'start',
  name,
  disabled = false,
  className,
}: MorphSelectProps) {
  const reduced = useReducedFlag()
  const uid = useId()
  const labelId = `${uid}-label`,
    listId = `${uid}-list`,
    optionId = (index: number) => `${uid}-option-${index}`

  const rootRef = useRef<HTMLDivElement>(null)
  const measureRef = useRef<HTMLSpanElement>(null)
  const listFaceRef = useRef<HTMLDivElement>(null)
  const scrollRef = useRef<HTMLDivElement>(null)
  const triggerRef = useRef<HTMLButtonElement>(null)
  const pointerFocus = usePointerFocus()
  const inputRef = useRef<HTMLInputElement>(null)
  const slotRef = useRef<HTMLSpanElement>(null)
  const optionRefs = useRef(new Map<string, HTMLElement>())

  const sections = useMemo(() => normalize(items), [items])
  const all = useMemo(() => sections.flatMap((section) => section.options), [sections])
  const indexOf = useMemo(() => new Map(all.map((option, index) => [option.value, index])), [all])
  const canSearch = searchable === 'auto' ? all.length > 8 : searchable

  const [inner, setInner] = useState<string | null>(defaultValue)
  const selected = value !== undefined ? value : inner
  const selectedOption =
    selected === null ? undefined : all.find((option) => option.value === selected)

  const [open, setOpen] = useState(false)
  const [query, setQuery] = useState('')
  const [active, setActive] = useState<string | null>(null)
  const [change, setChange] = useState<Change>({ key: 0, value: null, dir: 1, fly: null })

  const needle = query.trim().toLowerCase()
  const visibleSections = useMemo(
    () =>
      needle
        ? sections
            .map((section) => ({
              ...section,
              options: section.options.filter((option) => matches(option, needle)),
            }))
            .filter((section) => section.options.length)
        : sections,
    [needle, sections],
  )
  const enabled = useMemo(
    () =>
      visibleSections.flatMap((section) => section.options).filter((option) => !option.disabled),
    [visibleSections],
  )
  const current =
    active !== null && enabled.some((option) => option.value === active)
      ? active
      : (enabled[0]?.value ?? null)
  const resultCount = visibleSections.reduce((sum, section) => sum + section.options.length, 0)

  /* The shape: one surface whose width, height, and corners spring between the trigger and the open list. */
  const anchorW = useMotionValue<number | string>('auto')
  const shapeW = useMotionValue<number | string>('100%'),
    shapeH = useMotionValue<number | string>('100%'),
    radius = useMotionValue(22)
  const sizes = useRef({ trigger: 0, lid: 0, listW: 0, listH: 0 })
  const live = useRef({ open: false, reduced: false, measured: false })
  useLayoutEffect(() => {
    live.current.reduced = reduced
  }, [reduced])

  const place = useCallback(
    (animated: boolean) => {
      const { trigger, lid, listW, listH } = sizes.current
      if (!trigger || !lid) return
      const isOpen = live.current.open
      const next = isOpen
        ? { w: Math.max(trigger, listW), h: lid + listH, r: OPEN_RADIUS }
        : { w: trigger, h: lid, r: lid / 2 }
      if (!animated || live.current.reduced || !live.current.measured) {
        anchorW.jump(trigger)
        shapeW.jump(next.w)
        shapeH.jump(next.h)
        radius.jump(next.r)
        live.current.measured = true
        return
      }
      const lastW = typeof shapeW.get() === 'number' ? (shapeW.get() as number) : next.w
      const lastH = typeof shapeH.get() === 'number' ? (shapeH.get() as number) : next.h
      const lastAnchor = typeof anchorW.get() === 'number' ? (anchorW.get() as number) : trigger
      const transition = next.w * next.h >= lastW * lastH ? GROW : SHRINK
      animate(anchorW, trigger, trigger < lastAnchor ? NARROW : WIDTH)
      animate(shapeW, next.w, isOpen ? transition : next.w < lastW ? NARROW : WIDTH)
      animate(shapeH, next.h, transition)
      animate(radius, next.r, transition)
    },
    [anchorW, radius, shapeH, shapeW],
  )

  useLayoutEffect(() => {
    const measure = measureRef.current,
      face = listFaceRef.current,
      root = rootRef.current
    if (!measure || !face || !root) return
    const read = () => {
      const previous = sizes.current
      // The open list is never narrower than the trigger; the width goes to CSS directly so a new label never waits on a render.
      root.style.setProperty('--ms-trigger-w', `${triggerWidth(measure)}px`)
      const next = {
        trigger: triggerWidth(measure),
        lid: measure.offsetHeight,
        listW: face.offsetWidth,
        listH: face.offsetHeight,
      }
      const changed =
        next.trigger !== previous.trigger ||
        next.lid !== previous.lid ||
        (live.current.open && (next.listW !== previous.listW || next.listH !== previous.listH))
      sizes.current = next
      if (changed) place(live.current.measured)
    }
    read()
    root.dataset.ready = ''
    if (typeof ResizeObserver === 'undefined') return
    const observer = new ResizeObserver(read)
    observer.observe(measure)
    observer.observe(face)
    return () => observer.disconnect()
  }, [place])

  useLayoutEffect(() => {
    if (live.current.open === open) return
    live.current.open = open
    // A pick changes the label and closes in the same commit, so both faces are read fresh before the shape moves.
    const face = listFaceRef.current,
      measure = measureRef.current
    if (face && measure) {
      rootRef.current?.style.setProperty('--ms-trigger-w', `${triggerWidth(measure)}px`)
      sizes.current = {
        trigger: triggerWidth(measure),
        lid: measure.offsetHeight,
        listW: face.offsetWidth,
        listH: face.offsetHeight,
      }
    }
    place(true)
  }, [open, place])

  /* The highlight glides between options on its own spring and fades when nothing is active. */
  const hy = useMotionValue(0),
    hh = useMotionValue(0),
    ho = useMotionValue(0)
  const scrollIntent = useRef(false)
  useLayoutEffect(() => {
    const node = open && current !== null ? optionRefs.current.get(current) : undefined
    if (!node) {
      animate(ho, 0, { duration: reduced || !open ? 0 : 0.12, ease: standard })
      return
    }
    const top = node.offsetTop,
      height = node.offsetHeight
    if (ho.get() < 0.05 || reduced) {
      hy.jump(top)
      hh.jump(height)
    } else {
      animate(hy, top, GLIDE)
      animate(hh, height, GLIDE)
    }
    animate(ho, 1, { duration: reduced ? 0 : 0.12, ease: enter })
    const scroller = scrollRef.current
    if (scroller && scrollIntent.current) {
      scrollIntent.current = false
      const pad = 6
      if (top < scroller.scrollTop + pad) scroller.scrollTop = top - pad
      else if (top + height > scroller.scrollTop + scroller.clientHeight - pad)
        scroller.scrollTop = top + height - scroller.clientHeight + pad
    }
  }, [current, hh, ho, hy, open, reduced, visibleSections])

  /* Focus lands in the lid: the search field when there is one, otherwise the trigger that keeps the active option. */
  const pendingFocus = useRef<'trigger' | 'input' | null>(null)
  useLayoutEffect(() => {
    const target = pendingFocus.current
    pendingFocus.current = null
    if (target === 'input') inputRef.current?.focus({ preventScroll: true })
    if (target === 'trigger') pointerFocus.focus(triggerRef.current, { preventScroll: true })
  }, [open, pointerFocus])

  const typeahead = useRef({ buffer: '', at: 0 })
  /**
   * Space opens and picks on keydown; the click a button fires on the matching keyup must not undo
   * it.
   */
  const suppressClick = useRef(false)
  const [announcement, setAnnouncement] = useState('')

  const openList = (focus?: string | null, seed = '') => {
    if (disabled || open) return
    setQuery(seed)
    setActive(focus !== undefined ? focus : selected)
    scrollIntent.current = true
    pendingFocus.current = canSearch ? 'input' : 'trigger'
    setAnnouncement('')
    setOpen(true)
  }

  const close = useCallback((restoreFocus: boolean) => {
    typeahead.current.buffer = ''
    if (restoreFocus) pendingFocus.current = 'trigger'
    setOpen(false)
  }, [])

  const commit = (option: MorphSelectOption | undefined, source?: HTMLElement | null) => {
    if (!option || option.disabled) return
    if (option.value !== selected) {
      let fly: Change['fly'] = null
      const slot = slotRef.current
      const part = source?.querySelector<HTMLElement>("[data-part='value']")
      if (!reduced && part && slot) {
        const from = part.getBoundingClientRect(),
          to = slot.getBoundingClientRect()
        fly = { x: from.left - to.left, y: from.top + from.height / 2 - (to.top + to.height / 2) }
      }
      const from = selected === null ? -1 : (indexOf.get(selected) ?? -1),
        to = indexOf.get(option.value) ?? 0
      setChange((last) => ({
        key: last.key + 1,
        value: option.value,
        dir: from < 0 ? 1 : Math.sign(to - from) || 1,
        fly,
      }))
      if (value === undefined) setInner(option.value)
      onValueChange?.(option.value, option)
    }
    close(true)
  }

  const typeTo = (char: string) => {
    const now = performance.now(),
      state = typeahead.current
    state.buffer = now - state.at > TYPEAHEAD_RESET ? char : state.buffer + char
    state.at = now
    const buffer = state.buffer.toLowerCase()
    const repeated = buffer.split('').every((letter) => letter === buffer[0])
    const search = repeated ? buffer[0] : buffer
    const pool = all.filter((option) => !option.disabled)
    const from = open ? current : selected
    const at = pool.findIndex((option) => option.value === from)
    const offset = repeated || buffer.length === 1 ? 1 : 0
    const ordered = [...pool.slice(at + offset), ...pool.slice(0, at + offset)]
    return ordered.find((option) => option.label.toLowerCase().startsWith(search!))
  }

  const move = (to: string | null | undefined) => {
    if (to === undefined || to === null) return
    scrollIntent.current = true
    setActive(to)
  }

  const onKey = (event: ReactKeyboardEvent<HTMLElement>, fromInput: boolean) => {
    const { key } = event
    if (key === ' ' && !fromInput) suppressClick.current = true
    const printable = key.length === 1 && !event.metaKey && !event.ctrlKey && !event.altKey
    const typing =
      performance.now() - typeahead.current.at < TYPEAHEAD_RESET &&
      typeahead.current.buffer.length > 0

    if (!open) {
      if (key === 'ArrowDown' || key === 'ArrowUp' || key === 'Enter' || (key === ' ' && !typing)) {
        event.preventDefault()
        openList()
        return
      }
      if (key === 'Home' || key === 'End') {
        event.preventDefault()
        const pool = all.filter((option) => !option.disabled)
        openList((key === 'Home' ? pool[0] : pool.at(-1))?.value ?? null)
        return
      }
      if (printable) {
        event.preventDefault()
        if (canSearch) openList(undefined, key)
        else {
          const hit = typeTo(key)
          openList(hit?.value ?? selected)
        }
      }
      return
    }

    const at = enabled.findIndex((option) => option.value === current)
    const caretKeys = fromInput && query.length > 0
    switch (key) {
      case 'ArrowDown':
        event.preventDefault()
        move(enabled[Math.min(enabled.length - 1, at + 1)]?.value)
        return
      case 'ArrowUp':
        event.preventDefault()
        if (event.altKey) {
          commit(enabled[at], optionRefs.current.get(current ?? ''))
          return
        }
        move(enabled[Math.max(0, at - 1)]?.value)
        return
      case 'PageDown':
        event.preventDefault()
        move(enabled[Math.min(enabled.length - 1, at + PAGE)]?.value)
        return
      case 'PageUp':
        event.preventDefault()
        move(enabled[Math.max(0, at - PAGE)]?.value)
        return
      case 'Home':
        if (caretKeys) return
        event.preventDefault()
        move(enabled[0]?.value)
        return
      case 'End':
        if (caretKeys) return
        event.preventDefault()
        move(enabled.at(-1)?.value)
        return
      case 'Enter':
        event.preventDefault()
        commit(enabled[at], optionRefs.current.get(current ?? ''))
        return
      case 'Escape':
        event.preventDefault()
        event.stopPropagation()
        close(true)
        return
      case 'Tab':
        close(false)
        return
    }
    if (fromInput) return
    if (key === ' ' && !typing) {
      event.preventDefault()
      commit(enabled[at], optionRefs.current.get(current ?? ''))
      return
    }
    if (printable) {
      event.preventDefault()
      move(typeTo(key)?.value)
    }
  }

  // A press outside or focus leaving the control folds the list back into the trigger.
  useEffect(() => {
    if (!open) return
    const down = (event: PointerEvent) => {
      if (!rootRef.current?.contains(event.target as Node)) close(false)
    }
    document.addEventListener('pointerdown', down)
    return () => document.removeEventListener('pointerdown', down)
  }, [close, open])
  const onBlur = (event: ReactFocusEvent<HTMLDivElement>) => {
    const next = event.relatedTarget as Node | null
    if (open && next && !event.currentTarget.contains(next)) close(false)
  }

  const onQuery = (next: string) => {
    setQuery(next)
    setActive(null)
    scrollIntent.current = true
    if (scrollRef.current) scrollRef.current.scrollTop = 0
    const text = next.trim().toLowerCase()
    const count = text ? all.filter((option) => matches(option, text)).length : all.length
    setAnnouncement(
      text ? (count ? `${count} ${count === 1 ? 'option' : 'options'}` : 'No matches') : '',
    )
  }

  const renderValue = (option: MorphSelectOption | undefined) =>
    option ? (
      <>
        {option.icon && (
          <span className={iconClass} aria-hidden="true">
            {option.icon}
          </span>
        )}
        <span className={valueTextClass}>{option.label}</span>
      </>
    ) : (
      <span className="font-normal text-ink-3">{placeholder}</span>
    )

  const showSearch = open && canSearch
  const layerKey = selected ?? '__empty'
  const changeForLayer: Change = change.value === selected ? change : { ...change, fly: null }
  const rootStyle = {
    '--ms-panel-w': `${panelWidth}px`,
    '--ms-list-max': `${maxListHeight}px`,
  } as CSSProperties

  return (
    <div
      ref={rootRef}
      className={cn(rootClass, className)}
      style={rootStyle}
      data-open={open || undefined}
      data-align={align}
      data-disabled={disabled || undefined}
      onBlur={onBlur}
    >
      <span
        id={labelId}
        className={hideLabel ? srOnly : 'text-(length:--text-sm) font-medium text-ink-2'}
      >
        {label}
      </span>

      <motion.div className="relative h-(--ms-h) max-w-full" style={{ width: anchorW }}>
        {/* Sizes the closed trigger. It holds the chosen label with the trigger's own padding, so the width spring has a target before anything moves. */}
        <span ref={measureRef} className={cn(triggerBase, measureClass)} aria-hidden="true">
          {renderValue(selectedOption)}
        </span>

        <motion.div
          className={shapeClass}
          style={{ width: shapeW, height: shapeH, borderRadius: radius }}
        >
          {/* The lid is the trigger row. It stays at the top of the surface in both states and sits above the list, so a lifted label passes over it. */}
          <div className="absolute top-0 right-0 left-0 z-1 h-(--ms-h)">
            <button
              ref={triggerRef}
              type="button"
              className={cn(
                triggerBase,
                'absolute inset-0 m-0 w-full touch-manipulation border-0 bg-transparent text-left text-inherit [-webkit-tap-highlight-color:transparent] disabled:cursor-not-allowed',
              )}
              role="combobox"
              aria-labelledby={labelId}
              aria-haspopup="listbox"
              aria-expanded={open}
              aria-controls={listId}
              aria-activedescendant={
                open && !canSearch && current !== null
                  ? optionId(indexOf.get(current) ?? 0)
                  : undefined
              }
              disabled={disabled}
              inert={showSearch || undefined}
              tabIndex={showSearch ? -1 : 0}
              onClick={() => {
                if (suppressClick.current) {
                  suppressClick.current = false
                  return
                }
                if (open) close(true)
                else openList()
              }}
              onKeyDown={(event) => onKey(event, false)}
              onKeyUp={(event) => {
                if (event.key === ' ')
                  window.setTimeout(() => {
                    suppressClick.current = false
                  })
              }}
            >
              <span
                ref={slotRef}
                className="relative block h-full min-w-0 flex-1 data-hidden:opacity-0 data-hidden:transition-opacity data-hidden:duration-instant data-hidden:ease-standard motion-reduce:duration-0"
                data-hidden={showSearch || undefined}
              >
                <AnimatePresence initial={false} custom={changeForLayer}>
                  <motion.span
                    key={layerKey}
                    className="absolute inset-0 flex min-w-0 items-center gap-2"
                    custom={changeForLayer}
                    variants={reduced ? valueFade : valueVariants}
                    initial="enter"
                    animate="rest"
                    exit="exit"
                    transition={
                      reduced
                        ? { duration: duration.instant }
                        : changeForLayer.fly
                          ? { x: FLY, y: FLY, opacity: { duration: 0 } }
                          : {
                              y: GLIDE,
                              opacity: { duration: duration.fast, ease: enter },
                              filter: { duration: duration.standard, ease: enter },
                            }
                    }
                  >
                    {renderValue(selectedOption)}
                  </motion.span>
                </AnimatePresence>
              </span>
            </button>

            {/* Search takes the lid's place when the list is long. */}
            {canSearch && (
              <motion.div
                className="absolute inset-0 flex items-center gap-2 py-0 pr-0.5 pl-3.5 inert:pointer-events-none"
                inert={!showSearch || undefined}
                initial={false}
                animate={
                  showSearch
                    ? { opacity: 1, filter: 'blur(0px)' }
                    : { opacity: 0, filter: reduced ? 'blur(0px)' : `blur(${blur.subtle}px)` }
                }
                transition={
                  showSearch
                    ? { duration: duration.fast, ease: enter, delay: reduced ? 0 : 0.04 }
                    : { duration: duration.instant, ease: standard }
                }
              >
                <Search
                  className="flex-none text-ink-3"
                  size={16}
                  strokeWidth={1.75}
                  aria-hidden="true"
                />
                <input
                  ref={inputRef}
                  className="h-full min-w-0 flex-1 border-0 bg-transparent p-0 text-(length:--text-sm) tracking-body text-ink outline-none placeholder:text-ink-3"
                  type="text"
                  role="combobox"
                  aria-label={`Search ${label.toLowerCase()}`}
                  aria-expanded={open}
                  aria-controls={listId}
                  aria-autocomplete="list"
                  aria-activedescendant={
                    open && current !== null ? optionId(indexOf.get(current) ?? 0) : undefined
                  }
                  placeholder={searchPlaceholder ?? selectedOption?.label ?? 'Search'}
                  value={query}
                  autoComplete="off"
                  spellCheck={false}
                  onChange={(event) => onQuery(event.target.value)}
                  onKeyDown={(event) => onKey(event, true)}
                />
                <AnimatePresence initial={false}>
                  {query && (
                    <motion.button
                      key="clear"
                      type="button"
                      className={cn(
                        'grid size-6 flex-none place-items-center rounded-button border-0 bg-[color-mix(in_oklab,var(--ink)_8%,transparent)] p-0 text-ink-2 [-webkit-tap-highlight-color:transparent] hover:text-ink',
                        hoverWash,
                      )}
                      aria-label="Clear search"
                      onPointerDown={(event) => event.preventDefault()}
                      onClick={() => {
                        onQuery('')
                        inputRef.current?.focus()
                      }}
                      initial={{ opacity: 0, scale: 0.6 }}
                      animate={{ opacity: 1, scale: 1 }}
                      exit={{ opacity: 0, scale: 0.6, transition: { duration: duration.instant } }}
                      transition={reduced ? { duration: 0 } : GLIDE}
                    >
                      <X size={14} strokeWidth={1.75} aria-hidden="true" />
                    </motion.button>
                  )}
                </AnimatePresence>
                {/* Sits exactly over the shared chevron, so the chevron closes the list in both lid states. */}
                <button
                  type="button"
                  className={cn(
                    'size-9 flex-none rounded-button border-0 bg-transparent p-0 transition-[background-color] duration-fast ease-standard [-webkit-tap-highlight-color:transparent]',
                    hoverWash,
                  )}
                  aria-label={`Close ${label.toLowerCase()}`}
                  onClick={() => close(true)}
                />
              </motion.div>
            )}

            <motion.span
              className="pointer-events-none absolute top-1/2 right-3 -mt-2 grid size-4 place-items-center text-ink-3"
              aria-hidden="true"
              initial={false}
              animate={{ rotate: open ? 180 : 0 }}
              transition={reduced ? { duration: 0 } : GLIDE}
            >
              <ChevronDown size={16} strokeWidth={1.75} />
            </motion.span>
          </div>

          <motion.div
            ref={listFaceRef}
            className={listFaceClass}
            inert={!open || undefined}
            aria-hidden={!open || undefined}
            initial={false}
            animate={
              open
                ? { opacity: 1, y: 0, filter: 'blur(0px)' }
                : {
                    opacity: 0,
                    y: reduced ? 0 : -6,
                    filter: reduced ? 'blur(0px)' : `blur(${blur.subtle}px)`,
                  }
            }
            transition={
              open
                ? {
                    y: GROW,
                    opacity: { duration: duration.fast, ease: enter, delay: reduced ? 0 : 0.04 },
                    filter: { duration: duration.standard, ease: enter, delay: 0.04 },
                  }
                : { duration: duration.instant, ease: standard }
            }
          >
            <div
              ref={scrollRef}
              className="max-h-(--ms-list-max) scrollbar-thin overflow-y-auto overscroll-contain pt-1.5"
            >
              <div
                id={listId}
                className="relative grid gap-0.5"
                role="listbox"
                aria-labelledby={labelId}
              >
                <motion.span
                  className="pointer-events-none absolute top-0 right-0 left-0 rounded-[calc(var(--radius-panel)-6px)] bg-[color-mix(in_oklab,var(--ink)_6.5%,transparent)]"
                  style={{ y: hy, height: hh, opacity: ho }}
                  aria-hidden="true"
                />
                {visibleSections.map((section, sectionIndex) => {
                  const rows = section.options.map((option) => {
                    const index = indexOf.get(option.value) ?? 0
                    const isSelected = option.value === selected,
                      isActive = option.value === current
                    return (
                      // oxlint-disable-next-line jsx-a11y/interactive-supports-focus, jsx-a11y/click-events-have-key-events -- options are reached through aria-activedescendant; the trigger or search field handles the keys
                      <div
                        key={option.value}
                        id={optionId(index)}
                        role="option"
                        aria-selected={isSelected}
                        aria-disabled={option.disabled || undefined}
                        className={cn(
                          'relative box-border flex min-h-9 cursor-pointer items-center gap-2 rounded-[calc(var(--radius-panel)-6px)] py-0 pr-2.5 pl-2 text-ink-2 transition-[color] duration-fast ease-standard select-none',
                          option.disabled
                            ? 'cursor-not-allowed text-ink-3 opacity-60'
                            : (isActive || isSelected) && 'text-ink',
                        )}
                        data-active={isActive || undefined}
                        ref={(node) => {
                          if (node) optionRefs.current.set(option.value, node)
                          else optionRefs.current.delete(option.value)
                        }}
                        onPointerMove={(event) => {
                          if (
                            event.pointerType === 'mouse' &&
                            !option.disabled &&
                            option.value !== current
                          )
                            setActive(option.value)
                        }}
                        onPointerDown={(event) => event.preventDefault()}
                        onClick={(event) => commit(option, event.currentTarget)}
                      >
                        <span
                          className="flex min-w-0 flex-1 items-center gap-2 font-medium"
                          data-part="value"
                        >
                          {option.icon && (
                            <span className={iconClass} aria-hidden="true">
                              {option.icon}
                            </span>
                          )}
                          <span className={valueTextClass}>{option.label}</span>
                        </span>
                        {option.meta && (
                          <span className="flex-none text-(length:--text-xs) text-ink-3 tabular-nums">
                            {option.meta}
                          </span>
                        )}
                        <span
                          className="grid size-4 flex-none transform-[scale(.6)] place-items-center text-ink opacity-0 [transition:opacity_var(--duration-fast)_var(--ease-standard),transform_var(--duration-spring)_var(--ease-spring)] data-on:transform-none data-on:opacity-100 motion-reduce:duration-0"
                          data-on={isSelected || undefined}
                          aria-hidden="true"
                        >
                          <Check size={16} strokeWidth={1.75} />
                        </span>
                      </div>
                    )
                  })
                  return section.label ? (
                    <div
                      key={section.key}
                      role="group"
                      aria-labelledby={`${uid}-${section.key}`}
                      className={cn('grid gap-0.5', sectionIndex > 0 && 'mt-1')}
                    >
                      <div
                        id={`${uid}-${section.key}`}
                        className="px-2.5 pt-2 pb-1 text-(length:--text-xs) font-normal text-ink-3"
                        role="presentation"
                      >
                        {section.label}
                      </div>
                      {rows}
                    </div>
                  ) : (
                    <div
                      key={section.key}
                      role="presentation"
                      className={cn('grid gap-0.5', sectionIndex > 0 && 'mt-1')}
                    >
                      {rows}
                    </div>
                  )
                })}
                {resultCount === 0 && (
                  <p className="m-0 px-2.5 pt-3 pb-3.5 text-(length:--text-sm) text-ink-3">
                    No matches for “{query.trim()}”
                  </p>
                )}
              </div>
            </div>
          </motion.div>
        </motion.div>
      </motion.div>

      {name && <input type="hidden" name={name} value={selected ?? ''} />}
      <span className={srOnly} role="status" aria-live="polite">
        {announcement}
      </span>
    </div>
  )
}

export default MorphSelect
