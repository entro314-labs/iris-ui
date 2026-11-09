'use client'

import { motion, useInView, useReducedMotion } from 'motion/react'
import type { TargetAndTransition, Variants } from 'motion/react'
import { useEffect, useId, useRef, useState } from 'react'
import type { KeyboardEvent, PointerEvent, ReactNode, RefObject } from 'react'

import { motionTokens } from '@/lib/motion-tokens'
import { cn } from '@/lib/utils'
import { ScrollFade } from '@/registry/components/scroll-fade/scroll-fade'

export interface AnimatedListItem {
  id: string
  title: string
  /** A second line under the title, such as a size or a type. */
  description?: string
  /** A short value at the end of the row, such as a time. */
  meta?: string
  /** A 16–18px icon shown in a well at the start of the row. */
  icon?: ReactNode
}

/**
 * How rows arrive as they scroll into view: `pop` scales up from small, `slide` travels further at
 * full size, `fade` only drifts a little.
 */
export type AnimatedListAnimation = 'pop' | 'slide' | 'fade'

export interface AnimatedListProps {
  items: AnimatedListItem[]
  /** Names the list for screen readers, such as "Recent documents". */
  label: string
  /** The chosen row's `id`, controlled. `null` chooses none. */
  value?: string | null
  /** The chosen row's `id` on first render, uncontrolled. */
  defaultValue?: string | null
  /** Called with the row's `id` when it is clicked, or chosen with Enter or Space. */
  onValueChange?: (value: string) => void
  animation?: AnimatedListAnimation
  /** Size the list here; it scrolls past its max height (24rem by default). */
  className?: string
}

const { duration, ease, spring, stagger } = motionTokens
const Viewport = motion.create(ScrollFade)

/**
 * Rows wait just out of view, above or below by the side they left from, so they come back the way
 * they went. Offsets are in px, fixed to the row rather than the text: 12px with a scale to 0.8
 * reads as a pop, 28px at nearly full size as travel, 4px as a drift. Waiting further out of view
 * also keeps a row at the edge from flickering in and out.
 */
const hidden: Record<AnimatedListAnimation, (side: number) => TargetAndTransition> = {
  pop: (side) => ({ opacity: 0, y: 12 * side, scale: 0.8 }),
  slide: (side) => ({ opacity: 0, y: 28 * side, scale: 0.98 }),
  fade: (side) => ({ opacity: 0, y: 4 * side }),
}

/**
 * A scrolling list of rows that pop in as they scroll into view, with a highlight that glides to
 * the row under the pointer or the arrow keys, and one row that can be chosen. It is a listbox: Tab
 * focuses it, arrows, Home and End move, Enter or Space chooses.
 */
export function AnimatedList({
  items,
  label,
  value,
  defaultValue = null,
  onValueChange,
  animation = 'pop',
  className,
}: AnimatedListProps) {
  const id = useId()
  const reduced = useReducedMotion() ?? false
  const tray = useRef<HTMLDivElement>(null)
  // Rows hold still until the list itself is on screen, so the first entrance is seen.
  const entered = useInView(tray, { once: true, margin: '0px 0px -10% 0px' })
  const viewport = useRef<HTMLDivElement>(null)
  const rows = useRef(new Map<number, HTMLDivElement>())
  const [own, setOwn] = useState(defaultValue)
  const chosen = value === undefined ? own : value
  const [active, setActive] = useState(-1)
  const [focused, setFocused] = useState(false)
  // Only the first entrance staggers; rows that scroll in later arrive as soon as they show.
  const [scrolled, setScrolled] = useState(false)
  const byKey = useRef(false)
  // Smooth scrolling slides rows under a still pointer, and the browser reports that as movement.
  const pointer = useRef({ x: 0, y: 0 })

  useEffect(() => {
    if (!byKey.current) return
    byKey.current = false
    rows.current
      .get(active)
      ?.scrollIntoView({ block: 'nearest', behavior: reduced ? 'auto' : 'smooth' })
  }, [active, reduced])

  const choose = (index: number) => {
    const item = items[index]
    if (!item) return
    if (value === undefined) setOwn(item.id)
    onValueChange?.(item.id)
  }

  const onKeyDown = (event: KeyboardEvent<HTMLDivElement>) => {
    const last = items.length - 1
    if (last < 0 || event.altKey || event.ctrlKey || event.metaKey) return
    let next: number
    switch (event.key) {
      case 'ArrowDown':
        next = Math.min(last, active + 1)
        break
      case 'ArrowUp':
        next = active < 0 ? last : Math.max(0, active - 1)
        break
      case 'Home':
        next = 0
        break
      case 'End':
        next = last
        break
      case 'Enter':
      case ' ':
        if (active < 0) return
        event.preventDefault()
        choose(active)
        return
      default:
        return
    }
    event.preventDefault()
    byKey.current = true
    setActive(next)
  }

  const activeItem = items[active]

  return (
    // The listbox is the scroller inside: it takes focus on Tab and on a click on any row. Its own
    // outline would sit under the edge fade, so the tray draws the keyboard ring instead.
    <div
      ref={tray}
      className={cn(
        'flex max-h-96 w-full flex-col rounded-window bg-canvas p-1.5 shadow-card select-none has-focus-visible:outline-2 has-focus-visible:outline-offset-2 has-focus-visible:outline-(--focus-outline)',
        className,
      )}
    >
      <Viewport
        ref={viewport}
        role="listbox"
        tabIndex={0}
        aria-label={label}
        aria-activedescendant={activeItem ? `${id}-${activeItem.id}` : undefined}
        layoutScroll
        onKeyDown={onKeyDown}
        onFocus={() => {
          setFocused(true)
          if (active < 0 && items.length) {
            const at = items.findIndex((item) => item.id === chosen)
            setActive(Math.max(0, at))
          }
        }}
        onBlur={() => {
          setFocused(false)
          setActive(-1)
        }}
        onPointerLeave={() => {
          if (!focused) setActive(-1)
        }}
        onScroll={() => {
          if (!scrolled) setScrolled(true)
        }}
        className="flex min-h-0 flex-1 flex-col gap-2 overscroll-contain p-1.5"
      >
        {items.map((item, index) => (
          <Row
            key={item.id}
            item={item}
            optionId={`${id}-${item.id}`}
            highlightId={`${id}-highlight`}
            active={index === active}
            selected={item.id === chosen}
            entered={entered}
            delay={scrolled ? 0 : Math.min(index, 10) * stagger.item}
            animation={animation}
            reduced={reduced}
            root={viewport}
            rowRef={(element) => {
              if (element) rows.current.set(index, element)
              else rows.current.delete(index)
            }}
            onPointerMove={(event) => {
              const { clientX: x, clientY: y } = event
              if (x === pointer.current.x && y === pointer.current.y) return
              pointer.current = { x, y }
              setActive(index)
            }}
            onClick={() => {
              setActive(index)
              choose(index)
            }}
          />
        ))}
      </Viewport>
    </div>
  )
}

function Row({
  item,
  optionId,
  highlightId,
  active,
  selected,
  entered,
  delay,
  animation,
  reduced,
  root,
  rowRef,
  onPointerMove,
  onClick,
}: {
  item: AnimatedListItem
  optionId: string
  highlightId: string
  active: boolean
  selected: boolean
  entered: boolean
  delay: number
  animation: AnimatedListAnimation
  reduced: boolean
  root: RefObject<HTMLDivElement | null>
  rowRef: (element: HTMLDivElement | null) => void
  onPointerMove: (event: PointerEvent<HTMLDivElement>) => void
  onClick: () => void
}) {
  const [shown, setShown] = useState(false)
  // 1 waits below the view, -1 above it.
  const [side, setSide] = useState(1)
  const variants: Variants = {
    out: (from: number) => (reduced ? { opacity: 0 } : hidden[animation](from)),
    in: { opacity: 1, y: 0, scale: 1 },
  }
  const wait = shown ? delay : 0

  return (
    <motion.div
      ref={rowRef}
      id={optionId}
      role="option"
      aria-selected={selected}
      custom={side}
      variants={variants}
      initial="out"
      animate={entered && shown ? 'in' : 'out'}
      transition={{
        default: { ...(reduced ? { duration: duration.fast } : spring.smooth), delay: wait },
        opacity: { duration: duration.standard, ease: [...ease.standard], delay: wait },
      }}
      viewport={{ root, amount: 0.5 }}
      onViewportEnter={() => setShown(true)}
      onViewportLeave={(entry) => {
        const bounds = entry?.rootBounds
        setSide(bounds && entry.boundingClientRect.top < bounds.top ? -1 : 1)
        setShown(false)
      }}
      onPointerMove={onPointerMove}
      onClick={onClick}
      className="relative flex min-w-0 shrink-0 scroll-my-12 items-center gap-3 rounded-card bg-surface py-2.5 pr-3.5 pl-2.5 text-ink shadow-card transition-colors duration-fast ease-standard aria-selected:bg-accent-tint motion-reduce:transition-none"
    >
      {active && (
        <motion.span
          layoutId={highlightId}
          aria-hidden="true"
          className="pointer-events-none absolute inset-0 rounded-[inherit] border border-line-strong"
          transition={reduced ? { duration: 0 } : spring.snappy}
        />
      )}
      {item.icon && (
        <span className="grid size-9 flex-none place-items-center rounded-control bg-inset text-ink-2">
          {item.icon}
        </span>
      )}
      <span className="grid min-w-0 flex-1">
        <span className="truncate text-label leading-body font-medium">{item.title}</span>
        {item.description && (
          <span className="truncate text-xs leading-body text-ink-2">{item.description}</span>
        )}
      </span>
      {item.meta && (
        <span className="flex-none text-xs leading-body text-ink-2 tabular-nums">{item.meta}</span>
      )}
    </motion.div>
  )
}

export default AnimatedList
