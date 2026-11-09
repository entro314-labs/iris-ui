'use client'

import { GripVertical } from 'lucide-react'
import {
  AnimatePresence,
  animate,
  motion,
  motionValue,
  useReducedMotion,
  useSpring,
  useTransform,
  useVelocity,
} from 'motion/react'
import type { MotionStyle, MotionValue } from 'motion/react'
import { useEffect, useId, useLayoutEffect, useMemo, useRef, useState } from 'react'
import type { KeyboardEvent, PointerEvent, ReactNode } from 'react'

import { motionTokens } from '@/lib/motion-tokens'
import { cn } from '@/lib/utils'

import { widgetGridItems } from './widget-grid-data'
import type { WidgetGridItem, WidgetSize } from './widget-grid-data'

export type { WidgetGridItem, WidgetSize } from './widget-grid-data'

export interface WidgetLayoutItem {
  id: string
  /** Width in columns of six, 2 to 6. */
  span: number
}

export interface WidgetGridProps {
  /** The widgets. Each renders its body for the size its width maps to. */
  items?: WidgetGridItem[]
  /** Controlled order and widths. */
  layout?: WidgetLayoutItem[]
  /** Starting order and widths when `layout` is not controlled. */
  defaultLayout?: WidgetLayoutItem[]
  /** Called on every move and resize, including each step while dragging. */
  onLayoutChange?: (layout: WidgetLayoutItem[]) => void
  className?: string
}

const COLUMNS = 6
const NARROW_COLUMNS = 2
const MIN_SPAN = 2
/** The grid's gap-3 and auto-rows, in px, for the slot and resize maths. */
const GAP = 12
const ROW = 176
/** In step with the `@max-[576px]/widgets` container queries below. */
const NARROW_BELOW = 576
/** Largest lean while dragging, in degrees, and degrees per px/s of pointer speed. */
const TILT = 7
const TILT_PER_SPEED = 0.009
const SIZE_NAME: Record<WidgetSize, string> = { s: 'small', m: 'medium', l: 'large' }

interface Rect {
  x: number
  y: number
  w: number
  h: number
}
interface Drag {
  id: string
  mode: 'pointer' | 'keyboard'
  pointerId: number
  grabX: number
  grabY: number
  lastX: number
  lastY: number
  /**
   * The cell just swapped with, ignored until the pointer leaves it so cells of unequal width don't
   * flip back and forth.
   */
  skipId: string | null
  /** The layout before the lift, restored by Escape. */
  snapshot: WidgetLayoutItem[]
  stop?: () => void
}
interface Body {
  x: MotionValue<number>
  y: MotionValue<number>
}

function sizeForSpan(span: number, narrow: boolean): WidgetSize {
  if (narrow) return span <= MIN_SPAN ? 's' : 'm'
  return span <= 2 ? 's' : span <= 4 ? 'm' : 'l'
}
const clampSpan = (span: number) => Math.min(COLUMNS, Math.max(MIN_SPAN, Math.round(span)))
/** On two columns, small widgets take one and the rest both. */
const narrowSpan = (span: number) => (span <= MIN_SPAN ? 1 : 2)

/** Known ids once each, in the given order, then any widgets the layout left out. */
function normalize(layout: WidgetLayoutItem[], items: WidgetGridItem[]): WidgetLayoutItem[] {
  const known = new Set(items.map((item) => item.id))
  const seen = new Set<string>()
  const out: WidgetLayoutItem[] = []
  for (const entry of layout) {
    if (!known.has(entry.id) || seen.has(entry.id)) continue
    seen.add(entry.id)
    out.push({ id: entry.id, span: clampSpan(entry.span) })
  }
  for (const item of items)
    if (!seen.has(item.id)) out.push({ id: item.id, span: clampSpan(item.defaultSpan ?? MIN_SPAN) })
  return out
}
function moveItem<T>(list: T[], from: number, to: number): T[] {
  const next = list.slice()
  const [moved] = next.splice(from, 1)
  if (moved !== undefined) next.splice(to, 0, moved)
  return next
}
const contains = (rect: Rect, x: number, y: number) =>
  x >= rect.x && x <= rect.x + rect.w && y >= rect.y && y <= rect.y + rect.h

interface CellProps {
  item: WidgetGridItem
  span: number
  narrow: boolean
  body: Body
  lifted: 'pointer' | 'keyboard' | null
  dimmed: boolean
  reduced: boolean
  instructionsId: string
  cellRef: (element: HTMLDivElement | null) => void
  gripRef: (element: HTMLButtonElement | null) => void
  onGripPointerDown: (event: PointerEvent<HTMLButtonElement>) => void
  onGripKeyDown: (event: KeyboardEvent<HTMLButtonElement>) => void
  onGripBlur: () => void
  onResizePointerDown: (event: PointerEvent<HTMLButtonElement>) => void
  onResizeKeyDown: (event: KeyboardEvent<HTMLButtonElement>) => void
  onPoint: (on: boolean) => void
}

/** One widget: a card with a title row, a grip to move it, a handle to resize it and its body. */
function Cell({
  item,
  span,
  narrow,
  body,
  lifted,
  dimmed,
  reduced,
  instructionsId,
  cellRef,
  gripRef,
  onGripPointerDown,
  onGripKeyDown,
  onGripBlur,
  onResizePointerDown,
  onResizeKeyDown,
  onPoint,
}: CellProps) {
  const size = sizeForSpan(span, narrow)
  const columns = narrow ? NARROW_COLUMNS : COLUMNS
  // A held widget leans into the direction it is dragged, from the pointer's speed.
  const lean = (speed: number) =>
    reduced ? 0 : Math.max(-TILT, Math.min(TILT, speed * TILT_PER_SPEED))
  const rotateY = useSpring(useTransform(useVelocity(body.x), lean), motionTokens.spring.gentle)
  const rotateX = useSpring(
    useTransform(useVelocity(body.y), (speed) => -lean(speed)),
    motionTokens.spring.gentle,
  )
  const pinned = lifted === 'pointer'
  return (
    <motion.div
      ref={cellRef}
      // The held widget follows the pointer on its own; every other one glides to its new slot.
      layout={pinned ? false : 'position'}
      transition={reduced ? { duration: 0 } : motionTokens.spring.smooth}
      animate={{ scale: lifted && !reduced ? 1.02 : 1 }}
      data-lifted={lifted ? '' : undefined}
      style={
        {
          x: body.x,
          y: body.y,
          rotateX,
          rotateY,
          transformPerspective: 1400,
          '--span': span,
          '--span-n': narrowSpan(span),
        } as MotionStyle
      }
      className={cn(
        'group/cell relative col-span-(--span) min-w-0 transition-opacity duration-standard ease-standard select-none data-lifted:z-2 @max-[576px]/widgets:col-span-(--span-n)',
        dimmed && 'opacity-45',
      )}
      onPointerEnter={(event) => event.pointerType === 'mouse' && onPoint(true)}
      onPointerLeave={(event) => event.pointerType === 'mouse' && onPoint(false)}
      onFocus={(event) => event.target.matches(':focus-visible') && onPoint(true)}
      onBlur={(event) => {
        if (!event.currentTarget.contains(event.relatedTarget)) onPoint(false)
      }}
    >
      {/* The card glides to a new width while a resize settles; the raised shadow fades in on its own layer when lifted. */}
      <motion.div
        layout={!reduced}
        transition={motionTokens.spring.smooth}
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 rounded-card bg-surface shadow-card after:absolute after:inset-0 after:rounded-[inherit] after:opacity-0 after:shadow-floating after:transition-opacity after:duration-standard after:ease-standard after:content-[''] group-data-lifted/cell:after:opacity-100"
      />
      <div className="relative flex h-full flex-col p-4 pt-3">
        <div className="mb-2 flex h-7 flex-none items-center gap-2">
          {item.icon && <span className="flex text-ink-3">{item.icon}</span>}
          <span className="truncate text-label leading-none font-medium text-ink-2">
            {item.title}
          </span>
          <button
            ref={gripRef}
            type="button"
            aria-label={`Move ${item.title}, ${SIZE_NAME[size]}`}
            aria-describedby={instructionsId}
            aria-pressed={!!lifted}
            className="-mr-2 ml-auto grid size-7 flex-none cursor-grab touch-none place-items-center rounded-button text-ink-3 transition-[color,background-color] duration-fast ease-standard outline-none group-data-lifted/cell:cursor-grabbing group-data-lifted/cell:bg-hover-2 group-data-lifted/cell:text-ink hover:bg-hover hover:text-ink focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent"
            onPointerDown={onGripPointerDown}
            onKeyDown={onGripKeyDown}
            onBlur={onGripBlur}
          >
            <GripVertical size={16} strokeWidth={1.75} aria-hidden="true" />
          </button>
        </div>
        <div className="relative min-h-0 flex-1 overflow-hidden">
          {/* A new size swaps the body for its own layout, crossfading in place. */}
          <AnimatePresence initial={false}>
            <motion.div
              key={size}
              className="absolute inset-0"
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              transition={{
                duration: reduced ? motionTokens.duration.instant : motionTokens.duration.standard,
                ease: [...motionTokens.ease.standard],
              }}
            >
              {item.render(size)}
            </motion.div>
          </AnimatePresence>
        </div>
      </div>
      <button
        type="button"
        aria-label={`Resize ${item.title}, ${narrow ? narrowSpan(span) : span} of ${columns} columns`}
        className="absolute right-0 bottom-0 grid size-7 cursor-ew-resize touch-none place-items-center rounded-button text-ink-3 opacity-0 transition-[color,opacity] duration-fast ease-standard outline-none group-hover/cell:opacity-100 hover:text-ink focus-visible:text-accent focus-visible:opacity-100 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent [@media(hover:none)]:opacity-70"
        onPointerDown={onResizePointerDown}
        onKeyDown={onResizeKeyDown}
      >
        {/* Three dots on the diagonal, the corner's grip. */}
        <svg viewBox="0 0 10 10" className="size-2.5" fill="currentColor" aria-hidden="true">
          <circle cx="8.5" cy="3.5" r="1.1" />
          <circle cx="6" cy="6" r="1.1" />
          <circle cx="3.5" cy="8.5" r="1.1" />
        </svg>
      </button>
    </motion.div>
  )
}

/**
 * A dashboard of widgets on six columns that people arrange themselves: drag a widget by its grip
 * to move it, the others gliding out of the way, and drag its corner to make it wider or narrower,
 * its body switching to a small, medium or large layout. While one is held the rest dim and dots
 * mark the slots it can land in. Space lifts a widget for the arrow keys, Escape puts it back.
 * Below 576px the grid folds to two columns.
 */
export function WidgetGrid({
  items = widgetGridItems,
  layout,
  defaultLayout,
  onLayoutChange,
  className,
}: WidgetGridProps) {
  const instructionsId = useId()
  const reduced = !!useReducedMotion()
  const [own, setOwn] = useState(() => normalize(defaultLayout ?? [], items))
  const current = useMemo(() => normalize(layout ?? own, items), [layout, own, items])
  const layoutKey = current.map((entry) => `${entry.id}:${entry.span}`).join('|')
  const itemsById = useMemo(() => new Map(items.map((item) => [item.id, item])), [items])

  const [narrow, setNarrow] = useState(false)
  const [lifted, setLifted] = useState<{ id: string; mode: Drag['mode'] } | null>(null)
  const [resizingId, setResizingId] = useState<string | null>(null)
  // The last widget hovered or keyboard-focused stays lit while the others dim.
  const [pointedId, setPointedId] = useState<string | null>(null)
  const [message, setMessage] = useState('')
  const [slotRows, setSlotRows] = useState(0)

  // Each widget's drag offset lives outside React, so following the pointer never re-renders.
  const [bodies] = useState(() => new Map<string, Body>())
  const bodyOf = (id: string) => {
    let body = bodies.get(id)
    if (!body) {
      body = { x: motionValue(0), y: motionValue(0) }
      bodies.set(id, body)
    }
    return body
  }

  const wrapRef = useRef<HTMLDivElement>(null)
  const gridRef = useRef<HTMLDivElement>(null)
  const cells = useRef(new Map<string, HTMLDivElement>())
  const grips = useRef(new Map<string, HTMLButtonElement>())
  const rects = useRef(new Map<string, Rect>())
  const dragRef = useRef<Drag | null>(null)
  const resizeRef = useRef<{ id: string; x: number; span: number; stop: () => void } | null>(null)
  /** A dropped widget springing home from wherever it was let go. */
  const settleRef = useRef<{ id: string; from: Rect | undefined } | null>(null)
  /** Set while a keyboard move reorders the DOM, so the grip's passing blur doesn't drop it. */
  const reorderingRef = useRef(false)
  const layoutRef = useRef(current)
  const latest = useRef({ layout, onLayoutChange, itemsById, narrow })
  useLayoutEffect(() => {
    layoutRef.current = current
    latest.current = { layout, onLayoutChange, itemsById, narrow }
  })

  const titleOf = (id: string) => latest.current.itemsById.get(id)?.title ?? id
  // A trailing space makes a repeated message read again.
  const announce = (text: string) => setMessage((prev) => (prev === text ? `${text} ` : text))
  const positionOf = (id: string) => {
    const list = layoutRef.current
    return `position ${list.findIndex((entry) => entry.id === id) + 1} of ${list.length}`
  }
  const commit = (next: WidgetLayoutItem[]) => {
    layoutRef.current = next
    if (latest.current.layout === undefined) setOwn(next)
    latest.current.onLayoutChange?.(next)
  }
  // offset* ignore transforms, so these are the widgets' resting slots.
  const measure = () => {
    const next = new Map<string, Rect>()
    for (const [id, element] of cells.current)
      next.set(id, {
        x: element.offsetLeft,
        y: element.offsetTop,
        w: element.offsetWidth,
        h: element.offsetHeight,
      })
    rects.current = next
    return next
  }
  const toGrid = (clientX: number, clientY: number) => {
    const box = gridRef.current?.getBoundingClientRect()
    return { x: clientX - (box?.left ?? 0), y: clientY - (box?.top ?? 0) }
  }
  /** Keeps a pointer-held widget under the pointer, even after its slot moved. */
  const placeDragged = () => {
    const drag = dragRef.current
    const rect = drag ? rects.current.get(drag.id) : undefined
    if (drag?.mode !== 'pointer' || !rect) return
    const point = toGrid(drag.lastX, drag.lastY)
    const body = bodyOf(drag.id)
    body.x.set(point.x - drag.grabX - rect.x)
    body.y.set(point.y - drag.grabY - rect.y)
  }
  const spanText = (span: number) => {
    const isNarrow = latest.current.narrow
    return `${isNarrow ? narrowSpan(span) : span} of ${isNarrow ? NARROW_COLUMNS : COLUMNS} columns, ${SIZE_NAME[sizeForSpan(span, isNarrow)]}`
  }

  // After every layout change: measure, re-seat the held widget, keep keyboard focus, settle a drop.
  useLayoutEffect(() => {
    const next = measure()
    placeDragged()
    const drag = dragRef.current
    if (drag?.mode === 'keyboard') {
      // React may move the focused node when it reorders; keep focus on its grip.
      const grip = grips.current.get(drag.id)
      if (grip && document.activeElement !== grip) grip.focus({ preventScroll: true })
    }
    reorderingRef.current = false
    const settle = settleRef.current
    if (!settle) return
    settleRef.current = null
    const body = bodyOf(settle.id)
    const to = next.get(settle.id)
    // A cancelled drag lands in its old slot: carry the offset across so it springs from where it was let go.
    if (settle.from && to && (settle.from.x !== to.x || settle.from.y !== to.y)) {
      body.x.jump(body.x.get() + settle.from.x - to.x)
      body.y.jump(body.y.get() + settle.from.y - to.y)
    }
    if (reduced) {
      body.x.jump(0)
      body.y.jump(0)
      return
    }
    animate(body.x, 0, motionTokens.spring.smooth)
    animate(body.y, 0, motionTokens.spring.smooth)
    // The helpers read refs only; the layout, the column count and a lift or drop are the triggers.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [layoutKey, narrow, lifted, reduced])

  // The container's width picks six or two columns; a lift measures the slots afresh.
  useEffect(() => {
    const wrap = wrapRef.current
    if (!wrap) return
    const observer = new ResizeObserver(() => setNarrow(wrap.clientWidth < NARROW_BELOW))
    observer.observe(wrap)
    return () => observer.disconnect()
  }, [])

  // While a widget is held or resized, dots at every gutter crossing mark the slots.
  const showSlots = lifted !== null || resizingId !== null
  useLayoutEffect(() => {
    const grid = gridRef.current
    if (!showSlots || !grid) return
    setSlotRows(Math.max(1, Math.round((grid.offsetHeight + GAP) / (ROW + GAP))))
  }, [showSlots, layoutKey, narrow])

  // Ends any drag or resize still running when the grid unmounts.
  useEffect(
    () => () => {
      dragRef.current?.stop?.()
      resizeRef.current?.stop()
    },
    [],
  )

  /* Moving */

  const hitTest = (x: number, y: number) => {
    const drag = dragRef.current
    if (!drag) return
    if (drag.skipId) {
      const skip = rects.current.get(drag.skipId)
      if (skip && contains(skip, x, y)) return
      drag.skipId = null
    }
    const list = layoutRef.current
    const from = list.findIndex((entry) => entry.id === drag.id)
    const to = list.findIndex((entry) => {
      const rect = rects.current.get(entry.id)
      return entry.id !== drag.id && rect !== undefined && contains(rect, x, y)
    })
    const target = list[to]
    if (!target) return
    drag.skipId = target.id
    commit(moveItem(list, from, to))
    announce(`${titleOf(drag.id)} moved to position ${to + 1} of ${list.length}.`)
  }

  const endDrag = (cancel: boolean) => {
    const drag = dragRef.current
    if (!drag) return
    drag.stop?.()
    dragRef.current = null
    settleRef.current = { id: drag.id, from: rects.current.get(drag.id) }
    if (cancel) {
      reorderingRef.current = true
      commit(drag.snapshot)
    }
    setLifted(null)
    const title = titleOf(drag.id)
    if (cancel) {
      const index = drag.snapshot.findIndex((entry) => entry.id === drag.id)
      announce(
        `Move cancelled. ${title} returned to position ${index + 1} of ${drag.snapshot.length}.`,
      )
    } else announce(`${title} dropped at ${positionOf(drag.id)}.`)
  }

  const liftPointer = (id: string, event: PointerEvent<HTMLButtonElement>) => {
    if (event.button !== 0 || dragRef.current || resizeRef.current) return
    event.preventDefault()
    const rect = measure().get(id)
    if (!rect) return
    const body = bodyOf(id)
    body.x.stop()
    body.y.stop()
    const point = toGrid(event.clientX, event.clientY)
    const drag: Drag = {
      id,
      mode: 'pointer',
      pointerId: event.pointerId,
      grabX: point.x - (rect.x + body.x.get()),
      grabY: point.y - (rect.y + body.y.get()),
      lastX: event.clientX,
      lastY: event.clientY,
      skipId: null,
      snapshot: layoutRef.current,
    }
    const move = (next: globalThis.PointerEvent) => {
      if (next.pointerId !== drag.pointerId) return
      drag.lastX = next.clientX
      drag.lastY = next.clientY
      placeDragged()
      const at = toGrid(next.clientX, next.clientY)
      hitTest(at.x, at.y)
    }
    const up = (next: globalThis.PointerEvent) => {
      if (next.pointerId === drag.pointerId) endDrag(false)
    }
    const key = (next: globalThis.KeyboardEvent) => {
      if (next.key !== 'Escape') return
      next.preventDefault()
      endDrag(true)
    }
    window.addEventListener('pointermove', move)
    window.addEventListener('pointerup', up)
    window.addEventListener('pointercancel', up)
    window.addEventListener('keydown', key)
    drag.stop = () => {
      window.removeEventListener('pointermove', move)
      window.removeEventListener('pointerup', up)
      window.removeEventListener('pointercancel', up)
      window.removeEventListener('keydown', key)
    }
    dragRef.current = drag
    setLifted({ id, mode: 'pointer' })
    announce(`${titleOf(id)} lifted, ${positionOf(id)}.`)
  }

  /** The closest widget in the row above or below, by index. */
  const verticalNeighbor = (id: string, up: boolean) => {
    const list = layoutRef.current
    const from = rects.current.get(id)
    if (!from) return -1
    const center = from.x + from.w / 2
    let best = -1,
      bestDy = Infinity,
      bestDx = Infinity
    list.forEach((entry, index) => {
      const rect = rects.current.get(entry.id)
      if (!rect) return
      const inRow = up ? rect.y + rect.h <= from.y + 1 : rect.y >= from.y + from.h - 1
      if (!inRow) return
      const dy = Math.abs(rect.y - from.y)
      const dx = Math.abs(rect.x + rect.w / 2 - center)
      if (dy < bestDy - 1 || (Math.abs(dy - bestDy) <= 1 && dx < bestDx)) {
        best = index
        bestDy = dy
        bestDx = dx
      }
    })
    return best
  }

  const onGripKeyDown = (event: KeyboardEvent<HTMLButtonElement>, id: string) => {
    const drag = dragRef.current
    if (event.key === ' ' || event.key === 'Enter') {
      event.preventDefault()
      if (drag?.id === id) endDrag(false)
      else if (!drag) {
        dragRef.current = {
          id,
          mode: 'keyboard',
          pointerId: -1,
          grabX: 0,
          grabY: 0,
          lastX: 0,
          lastY: 0,
          skipId: null,
          snapshot: layoutRef.current,
        }
        setLifted({ id, mode: 'keyboard' })
        announce(
          `${titleOf(id)} lifted, ${positionOf(id)}. Arrow keys move it, Space drops it, Escape cancels.`,
        )
      }
      return
    }
    if (drag?.id !== id || drag.mode !== 'keyboard') return
    if (event.key === 'Escape') {
      event.preventDefault()
      endDrag(true)
      return
    }
    const list = layoutRef.current
    const from = list.findIndex((entry) => entry.id === id)
    const to =
      event.key === 'ArrowLeft'
        ? Math.max(0, from - 1)
        : event.key === 'ArrowRight'
          ? Math.min(list.length - 1, from + 1)
          : event.key === 'ArrowUp' || event.key === 'ArrowDown'
            ? verticalNeighbor(id, event.key === 'ArrowUp')
            : null
    if (to === null) return
    event.preventDefault()
    if (to < 0 || to === from) {
      announce(`${titleOf(id)} is at ${positionOf(id)}.`)
      return
    }
    reorderingRef.current = true
    commit(moveItem(list, from, to))
    announce(`${titleOf(id)} moved to position ${to + 1} of ${list.length}.`)
  }

  /* Resizing */

  const applySpan = (id: string, span: number) => {
    const list = layoutRef.current
    const entry = list.find((item) => item.id === id)
    if (!entry || entry.span === span) return
    commit(list.map((item) => (item.id === id ? { ...item, span } : item)))
    announce(`${titleOf(id)} resized to ${spanText(span)}.`)
  }
  /**
   * Whole columns from how far the handle moved since the press, so the span stays stable when the
   * widget wraps to another row. Two columns only toggle between half and full width.
   */
  const spanFromPointer = (clientX: number) => {
    const start = resizeRef.current
    const grid = gridRef.current
    if (!start || !grid) return null
    const isNarrow = latest.current.narrow
    const width = (grid.clientWidth + GAP) / (isNarrow ? NARROW_COLUMNS : COLUMNS)
    const steps = Math.round((clientX - start.x) / width)
    if (!isNarrow) return clampSpan(start.span + steps)
    return narrowSpan(start.span) + steps <= 1 ? MIN_SPAN : Math.max(3, start.span)
  }
  const startResize = (id: string, event: PointerEvent<HTMLButtonElement>) => {
    if (event.button !== 0 || dragRef.current || resizeRef.current) return
    event.preventDefault()
    const move = (next: globalThis.PointerEvent) => {
      const span = spanFromPointer(next.clientX)
      if (span !== null) applySpan(id, span)
    }
    const up = () => {
      resizeRef.current?.stop()
      resizeRef.current = null
      setResizingId(null)
    }
    window.addEventListener('pointermove', move)
    window.addEventListener('pointerup', up)
    window.addEventListener('pointercancel', up)
    resizeRef.current = {
      id,
      x: event.clientX,
      span: layoutRef.current.find((entry) => entry.id === id)?.span ?? MIN_SPAN,
      stop: () => {
        window.removeEventListener('pointermove', move)
        window.removeEventListener('pointerup', up)
        window.removeEventListener('pointercancel', up)
      },
    }
    setResizingId(id)
  }
  const onResizeKeyDown = (event: KeyboardEvent<HTMLButtonElement>, id: string) => {
    const entry = layoutRef.current.find((item) => item.id === id)
    const delta =
      event.key === 'ArrowRight' || event.key === 'ArrowUp'
        ? 1
        : event.key === 'ArrowLeft' || event.key === 'ArrowDown'
          ? -1
          : 0
    if (!entry || delta === 0) return
    event.preventDefault()
    const span = latest.current.narrow
      ? delta > 0
        ? Math.max(3, entry.span)
        : MIN_SPAN
      : clampSpan(entry.span + delta)
    applySpan(id, span)
  }

  const activeId = lifted?.id ?? resizingId ?? pointedId
  const columns = narrow ? NARROW_COLUMNS : COLUMNS
  const slots: ReactNode[] = []
  if (showSlots)
    for (let col = 0; col <= columns; col++)
      for (let row = 0; row <= slotRows; row++)
        slots.push(
          <circle
            key={`${col}:${row}`}
            cx={`${(col / columns) * 100}%`}
            cy={`${(row / Math.max(1, slotRows)) * 100}%`}
            r={1.5}
          />,
        )

  return (
    <div ref={wrapRef} className={cn('@container/widgets w-full font-body text-ink', className)}>
      <div
        ref={gridRef}
        className="relative grid auto-rows-[176px] grid-cols-6 gap-3 @max-[576px]/widgets:grid-flow-row-dense @max-[576px]/widgets:grid-cols-2"
      >
        {slots.length > 0 && (
          <svg
            aria-hidden="true"
            className="pointer-events-none absolute -top-1.5 -left-1.5 size-[calc(100%+12px)] overflow-visible fill-line-strong"
          >
            {slots}
          </svg>
        )}
        {current.map((entry) => {
          const item = itemsById.get(entry.id)
          if (!item) return null
          const id = entry.id
          const point = (on: boolean) =>
            setPointedId((prev) => (on ? id : prev === id ? null : prev))
          return (
            <Cell
              key={id}
              item={item}
              span={entry.span}
              narrow={narrow}
              body={bodyOf(id)}
              lifted={lifted?.id === id ? lifted.mode : null}
              dimmed={activeId !== null && activeId !== id}
              reduced={reduced}
              instructionsId={instructionsId}
              cellRef={(element) => {
                if (element) cells.current.set(id, element)
                else cells.current.delete(id)
              }}
              gripRef={(element) => {
                if (element) grips.current.set(id, element)
                else grips.current.delete(id)
              }}
              onGripPointerDown={(event) => liftPointer(id, event)}
              onGripKeyDown={(event) => onGripKeyDown(event, id)}
              onGripBlur={() => {
                const drag = dragRef.current
                if (drag?.mode === 'keyboard' && drag.id === id && !reorderingRef.current)
                  endDrag(false)
              }}
              onResizePointerDown={(event) => startResize(id, event)}
              onResizeKeyDown={(event) => onResizeKeyDown(event, id)}
              onPoint={point}
            />
          )
        })}
      </div>
      <p id={instructionsId} className="sr-only">
        Press Space to pick up a widget. Use the arrow keys to move it, Space to drop it and Escape
        to cancel. With a pointer, drag the grip. The corner handle resizes with the arrow keys or a
        drag.
      </p>
      <p aria-live="assertive" className="sr-only">
        {message}
      </p>
    </div>
  )
}

export default WidgetGrid
