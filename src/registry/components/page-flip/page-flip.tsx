'use client'

import { ChevronLeft, ChevronRight } from 'lucide-react'
import { AnimatePresence, animate, motion, useReducedMotion } from 'motion/react'
import type { AnimationPlaybackControls } from 'motion/react'
import { useEffect, useLayoutEffect, useRef, useState } from 'react'
import type { CSSProperties, KeyboardEvent, PointerEvent, ReactNode } from 'react'

import { motionTokens } from '@/lib/motion-tokens'
import { cn } from '@/lib/utils'
import { Button } from '@/registry/components/button/button'

export interface PageFlipProps {
  /** Names the book for assistive technology, for example "Pangrati house guide". */
  label: string
  /**
   * Pages in reading order. The first is the cover, alone on the right; each page is a size
   * container, so content sized in `cqw` scales with the book.
   */
  pages: ReactNode[]
  /** Called with the index of the first page in view after a turn settles. */
  onPageChange?: (page: number) => void
  className?: string
}

interface Pt {
  x: number
  y: number
}

/** A page being turned: which way, by which corner, and where that corner is. */
interface Turn {
  dir: 1 | -1
  /** The corner's resting point, in book pixels. */
  corner: Pt
  /** Where the corner is now. */
  at: Pt
}

interface Layers {
  left?: ReactNode
  right?: ReactNode
  /** The page being turned, on its own side. */
  turning?: ReactNode
  /** What is printed on the back of the turning page; `null` is blank paper. */
  back?: ReactNode
  /** The back is not drawn at all. */
  noBack?: boolean
}

/** Below this frame width in px, the book shows one page at a time. */
const SINGLE_BELOW = 520
/** Distance in px from a corner within which the page lifts on hover. */
const PEEK_ZONE = 64
/** How far a hovered corner lifts toward the pointer, at most, in px. */
const PEEK_MAX = 34
/** Pointer travel in px that turns a press into a drag. */
const DRAG_SLOP = 4
const ease = [...motionTokens.ease.standard] as [number, number, number, number]
/** Page-turn timing: a corner crossing the whole spread needs longer than a panel move. */
const TURN = { duration: 0.6, ease }
const SETTLE = { duration: motionTokens.duration.standard, ease }

/** Two pages open: the cover alone on the right, then pairs. */
function twoPages(pages: ReactNode[], spread: number, dir?: 1 | -1): Layers {
  const leftOf = (s: number): ReactNode => (s > 0 ? pages[2 * s - 1] : undefined)
  const rightOf = (s: number): ReactNode => pages[2 * s]
  if (!dir) return { left: leftOf(spread), right: rightOf(spread) }
  // While a page turns, what shows under it belongs to the next spread.
  const target = spread + dir
  return dir === 1
    ? {
        left: leftOf(spread),
        right: rightOf(target),
        turning: rightOf(spread),
        back: leftOf(target),
      }
    : {
        left: leftOf(target),
        right: rightOf(spread),
        turning: leftOf(spread),
        back: rightOf(target),
      }
}

/**
 * One page at a time: a page turns off to the left with blank paper on its back, and turning back
 * brings the previous page in over the current one.
 */
function onePage(pages: ReactNode[], page: number, dir?: 1 | -1): Layers {
  if (dir === 1) return { right: pages[page + 1], turning: pages[page], back: null }
  if (dir === -1) {
    const previous = pages[page - 1]
    return { right: pages[page], back: previous, noBack: previous === undefined }
  }
  return { right: pages[page] }
}

/** How far to slide a closed book so its one page sits in the middle. */
function centerShift({ left, right }: Layers) {
  if (left === undefined) return -0.25
  return right === undefined ? 0.25 : 0
}

const sub = (a: Pt, b: Pt): Pt => ({ x: a.x - b.x, y: a.y - b.y })
const dot = (a: Pt, b: Pt) => a.x * b.x + a.y * b.y
const len = (a: Pt) => Math.hypot(a.x, a.y)
const lerp = (a: Pt, b: Pt, t: number): Pt => ({
  x: a.x + (b.x - a.x) * t,
  y: a.y + (b.y - a.y) * t,
})

/** Keeps a point within `radius` of `center`. */
function within(p: Pt, center: Pt, radius: number): Pt {
  const d = sub(p, center)
  const l = len(d)
  if (l <= radius) return p
  return { x: center.x + (d.x / l) * radius, y: center.y + (d.y / l) * radius }
}

/** The part of a polygon on one side of the line through `m` with normal `n`. */
function clipPolygon(poly: Pt[], m: Pt, n: Pt, keepNegative: boolean): Pt[] {
  const side = (p: Pt) => (keepNegative ? -1 : 1) * dot(sub(p, m), n)
  const out: Pt[] = []
  poly.forEach((a, i) => {
    const b = poly[(i + 1) % poly.length]!
    const da = side(a)
    const db = side(b)
    if (da >= 0) out.push(a)
    if (da >= 0 !== db >= 0) out.push(lerp(a, b, da / (da - db)))
  })
  return out
}

const polygon = (points: Pt[], dx: number) =>
  points.length
    ? `polygon(${points.map((p) => `${(p.x - dx).toFixed(2)}px ${p.y.toFixed(2)}px`).join(', ')})`
    : 'polygon(0 0)'

/**
 * Where everything goes for a corner at `at`. The fold is the line halfway between the corner's
 * rest and where it is now: the page keeps the spine side, and the flap (its back) is the other
 * side mirrored across the fold.
 */
function foldStyles(turn: Turn, w: number, h: number) {
  const x0 = turn.dir === 1 ? w : 0
  const page = [
    { x: x0, y: 0 },
    { x: x0 + w, y: 0 },
    { x: x0 + w, y: h },
    { x: x0, y: h },
  ]
  const d = sub(turn.at, turn.corner)
  const l = len(d)
  if (l < 0.5) return null
  const n = { x: d.x / l, y: d.y / l }
  const m = lerp(turn.corner, turn.at, 0.5)
  // Reflection across the fold: X -> A X + b, applied from the page's own spot.
  const a = 1 - 2 * n.x * n.x
  const bc = -2 * n.x * n.y
  const dd = 1 - 2 * n.y * n.y
  const k = 2 * dot(m, n)
  const e = a * x0 + k * n.x - x0
  const f = bc * x0 + k * n.y
  // How far through the turn, which deepens the flap's shadow.
  const progress = Math.min(1, l / (2 * w))
  return {
    front: { clipPath: polygon(clipPolygon(page, m, n, false), x0) } satisfies CSSProperties,
    flap: {
      clipPath: polygon(clipPolygon(page, m, n, true), x0),
      transform: `matrix(${a}, ${bc}, ${bc}, ${dd}, ${e}, ${f})`,
    } satisfies CSSProperties,
    shadow: `drop-shadow(0 ${2 + progress * 6}px ${6 + progress * 10}px color-mix(in oklab, var(--scrim) ${Math.round(26 + (1 - progress) * 22)}%, transparent))`,
  }
}

/**
 * A book whose pages turn like paper: drag a corner and the page folds along the line under the
 * pointer, a tap turns it, and a hovered corner lifts as an invitation. The arrow keys and the
 * buttons below turn pages too. Narrow frames show one page at a time.
 */
export function PageFlip({ label, pages, onPageChange, className }: PageFlipProps) {
  const reduceMotion = !!useReducedMotion()
  const frameRef = useRef<HTMLElement>(null)
  const bookRef = useRef<HTMLDivElement>(null)
  const [size, setSize] = useState({ w: 0, h: 0 })
  // Narrow frames show one page at a time, with the spine off to the left.
  const [single, setSingle] = useState(false)
  const singleRef = useRef(false)
  // The spread on two pages, or the page on one.
  const [spread, setSpread] = useState(0)
  const [turn, setTurn] = useState<Turn | null>(null)
  // The spread a committed turn is heading for, so the book recenters with it.
  const [heading, setHeading] = useState<number | null>(null)
  const turnRef = useRef<Turn | null>(null)
  const pressRef = useRef<{ start: Pt; dragging: boolean; back?: boolean } | null>(null)
  const animRef = useRef<AnimationPlaybackControls | null>(null)
  const playingRef = useRef(false)
  // A turn that will finish on its own: presses wait for it.
  const committingRef = useRef(false)

  const spreads = single ? pages.length : Math.floor(pages.length / 2) + 1
  const firstOf = (s: number) => (single ? s : Math.max(0, 2 * s - 1))

  useLayoutEffect(() => {
    const book = bookRef.current
    const frame = frameRef.current
    if (!(book && frame)) return
    const measure = () => {
      const narrow = frame.clientWidth < SINGLE_BELOW
      if (narrow !== singleRef.current) {
        singleRef.current = narrow
        setSingle(narrow)
        // Keep the same page in view when the layout changes.
        setSpread((s) => (narrow ? Math.max(0, 2 * s - 1) : Math.ceil(s / 2)))
      }
      setSize({ w: book.clientWidth / 2, h: book.clientHeight })
    }
    measure()
    const observer = new ResizeObserver(measure)
    observer.observe(frame)
    observer.observe(book)
    return () => observer.disconnect()
  }, [])

  useEffect(() => () => animRef.current?.stop(), [])

  const stop = () => {
    animRef.current?.stop()
    playingRef.current = false
  }

  const setAt = (next: Turn | null) => {
    turnRef.current = next
    setTurn(next)
  }

  /** Keeps the corner where paper can reach, so the page stays on its spine. */
  const reach = (p: Pt, corner: Pt) => {
    const { w, h } = size
    const spineSame = { x: w, y: corner.y }
    const spineOther = { x: w, y: corner.y === 0 ? h : 0 }
    return within(within(p, spineSame, w), spineOther, Math.hypot(w, h))
  }

  const cornerFor = (dir: 1 | -1, y: number): Pt => ({
    x: dir === 1 ? 2 * size.w : 0,
    y: y < size.h / 2 ? 0 : size.h,
  })

  const settle = (next: number) => {
    setSpread(next)
    onPageChange?.(firstOf(next))
  }

  /** Runs the corner from where it is to `to`, lifting it on the way over when the turn completes. */
  const run = (from: Turn, to: Pt, complete: boolean) => {
    stop()
    const start = from.at
    const lift = complete ? size.h * 0.14 * (from.corner.y === 0 ? 1 : -1) : 0
    const next = spread + from.dir
    committingRef.current = complete
    if (complete) setHeading(next)
    playingRef.current = true
    animRef.current = animate(0, 1, {
      ...(complete ? TURN : SETTLE),
      onUpdate: (t) => {
        const p = lerp(start, to, t)
        setAt({ ...from, at: { x: p.x, y: p.y + Math.sin(Math.PI * t) * lift } })
      },
      onComplete: () => {
        playingRef.current = false
        committingRef.current = false
        setAt(null)
        setHeading(null)
        if (complete) settle(next)
      },
    })
  }

  const canTurn = (dir: 1 | -1) => (dir === 1 ? spread < spreads - 1 : spread > 0)

  const go = (dir: 1 | -1) => {
    if (!canTurn(dir) || !size.w || committingRef.current) return
    // Reduced motion: no corner travels; the spread crossfades instead.
    if (reduceMotion) {
      settle(spread + dir)
      return
    }
    const corner = cornerFor(dir, size.h)
    run(
      { dir, corner, at: { x: corner.x - dir, y: corner.y - 1 } },
      { x: corner.x - dir * 2 * size.w, y: corner.y },
      true,
    )
  }

  const local = (event: PointerEvent): Pt => {
    const rect = bookRef.current?.getBoundingClientRect()
    return rect ? { x: event.clientX - rect.left, y: event.clientY - rect.top } : { x: 0, y: 0 }
  }

  const onPointerDown = (event: PointerEvent<HTMLDivElement>) => {
    if (event.button !== 0 || !size.w || committingRef.current) return
    const p = local(event)
    // On one page, its left edge goes back and the rest turns forward.
    const backZone = single && p.x < size.w * 1.3
    const dir: 1 | -1 = p.x >= size.w && !backZone ? 1 : -1
    if (!canTurn(dir)) return
    if (reduceMotion) {
      go(dir)
      return
    }
    stop()
    event.currentTarget.setPointerCapture(event.pointerId)
    if (single && dir === -1) {
      pressRef.current = { start: p, dragging: false, back: true }
      return
    }
    pressRef.current = { start: p, dragging: false }
    const current = turnRef.current
    const corner = current?.dir === dir ? current.corner : cornerFor(dir, p.y)
    setAt({ dir, corner, at: current?.dir === dir ? current.at : corner })
  }

  /** A corner near the pointer lifts a little, inviting the turn. */
  const peek = (p: Pt) => {
    const dir: 1 | -1 = p.x >= size.w ? 1 : -1
    const corner = cornerFor(dir, p.y)
    const current = turnRef.current
    if (!canTurn(dir) || len(sub(p, corner)) >= PEEK_ZONE) {
      if (current) run(current, current.corner, false)
      return
    }
    stop()
    const toward = sub(p, corner)
    const l = Math.max(1, len(toward))
    const lift = Math.min(PEEK_MAX, l * 0.6 + 14)
    setAt({
      dir,
      corner,
      at: reach(
        { x: corner.x + (toward.x / l) * lift, y: corner.y + (toward.y / l) * lift },
        corner,
      ),
    })
  }

  const onPointerMove = (event: PointerEvent<HTMLDivElement>) => {
    const p = local(event)
    const press = pressRef.current
    const current = turnRef.current
    if (press?.back) {
      press.dragging ||= len(sub(p, press.start)) >= DRAG_SLOP
      return
    }
    if (press && current) {
      if (!press.dragging && len(sub(p, press.start)) < DRAG_SLOP) return
      press.dragging = true
      setAt({ ...current, at: reach(p, current.corner) })
      return
    }
    if (event.pointerType === 'mouse' && !playingRef.current && !reduceMotion) peek(p)
  }

  const onPointerUp = () => {
    const press = pressRef.current
    const current = turnRef.current
    pressRef.current = null
    if (press?.back) {
      if (!press.dragging) go(-1)
      return
    }
    // Only a press that started on the page turns it; a release after a press elsewhere leaves a peek to settle.
    if (!(press && current)) return
    // A tap turns the page; a drag turns it once the corner has crossed the spine.
    const crossed = current.dir === 1 ? current.at.x < size.w : current.at.x > size.w
    const complete = press.dragging ? crossed : true
    run(
      current,
      complete
        ? { x: current.corner.x - current.dir * 2 * size.w, y: current.corner.y }
        : current.corner,
      complete,
    )
  }

  const onPointerLeave = () => {
    const current = turnRef.current
    if (!pressRef.current && current && !playingRef.current) run(current, current.corner, false)
  }

  const onKeyDown = (event: KeyboardEvent<HTMLElement>) => {
    if (event.altKey || event.ctrlKey || event.metaKey) return
    const target = event.target
    if (target instanceof Element && target.closest('input, textarea, select, [contenteditable]'))
      return
    if (event.key !== 'ArrowRight' && event.key !== 'ArrowLeft') return
    event.preventDefault()
    go(event.key === 'ArrowRight' ? 1 : -1)
  }

  const fold = turn && size.w ? foldStyles(turn, size.w, size.h) : null
  const layers = single ? onePage(pages, spread, turn?.dir) : twoPages(pages, spread, turn?.dir)
  const side = turn?.dir === 1 ? 'right' : 'left'
  // A closed book sits centered: the cover alone, or the back alone.
  const shift = single ? 0 : centerShift(twoPages(pages, heading ?? spread))
  const first = firstOf(spread) + 1
  const last = single ? spread + 1 : Math.min(pages.length, 2 * spread + 1)

  return (
    // oxlint-disable-next-line jsx-a11y/no-noninteractive-element-interactions -- the book region delegates the arrow keys from its pages and buttons
    <section
      ref={frameRef}
      className={cn(
        'flex w-full max-w-2xl flex-col items-center gap-5 overflow-x-clip',
        // The gutter shade: a faint dim in light, a deeper one on dark paper.
        '[--gutter:color-mix(in_oklab,var(--scrim-soft)_45%,transparent)] dark:[--gutter:var(--scrim-soft)]',
        className,
      )}
      aria-roledescription="book"
      aria-label={label}
      onKeyDown={onKeyDown}
    >
      <div
        className={cn(
          'shrink-0 motion-reduce:transition-none',
          single
            ? 'w-[200%] self-start'
            : 'w-full transition-transform duration-considered ease-in-out-strong',
        )}
        style={{ transform: `translateX(${single ? -50 : shift * 100}%)` }}
      >
        {/* oxlint-disable-next-line jsx-a11y/no-noninteractive-element-interactions -- the pages are a surface turned with a pointer or the arrow keys */}
        <div
          ref={bookRef}
          className="relative aspect-[3/2] w-full touch-none rounded-chip select-none focus-visible:[--focus-outline-offset:4px]"
          role="group"
          aria-label="Pages"
          // oxlint-disable-next-line jsx-a11y/no-noninteractive-tabindex -- the pages are a focusable surface turned with the arrow keys
          tabIndex={0}
          onPointerDown={onPointerDown}
          onPointerMove={onPointerMove}
          onPointerUp={onPointerUp}
          onPointerCancel={onPointerUp}
          onPointerLeave={onPointerLeave}
        >
          <AnimatePresence initial={false}>
            <motion.div
              // Reduced motion keys the open pages by spread, so a turn crossfades them.
              key={reduceMotion ? spread : 'pages'}
              className="absolute inset-0"
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              transition={{ duration: motionTokens.duration.standard, ease }}
            >
              {layers.left !== undefined && <Paper side="left">{layers.left}</Paper>}
              {layers.right !== undefined && <Paper side="right">{layers.right}</Paper>}
            </motion.div>
          </AnimatePresence>
          {turn && layers.turning !== undefined && (
            <Paper side={side} style={fold?.front} hidden>
              {layers.turning}
            </Paper>
          )}
          {turn && fold && layers.back !== undefined && !layers.noBack && (
            // The shadow sits on a wrapper: a clip on the same element would cut it off.
            <div className="pointer-events-none absolute inset-0" style={{ filter: fold.shadow }}>
              <Paper back side={side} style={fold.flap} hidden>
                {layers.back}
              </Paper>
            </div>
          )}
        </div>
      </div>

      <div className="flex items-center gap-3">
        <Button
          type="button"
          variant="secondary"
          size="sm"
          className="aria-disabled:cursor-default aria-disabled:text-ink-3"
          aria-label="Previous page"
          // aria-disabled, not disabled: focus stays on the button at either end, so the arrow keys keep working.
          aria-disabled={spread === 0}
          onClick={() => go(-1)}
        >
          <ChevronLeft size={18} strokeWidth={1.75} aria-hidden="true" />
        </Button>
        <span
          className="min-w-24 text-center text-xs leading-body text-ink-2 tabular-nums"
          aria-live="polite"
        >
          {first === last ? first : `${first}–${last}`} of {pages.length}
        </span>
        <Button
          type="button"
          variant="secondary"
          size="sm"
          className="aria-disabled:cursor-default aria-disabled:text-ink-3"
          aria-label="Next page"
          aria-disabled={spread === spreads - 1}
          onClick={() => go(1)}
        >
          <ChevronRight size={18} strokeWidth={1.75} aria-hidden="true" />
        </Button>
      </div>
    </section>
  )
}

/** One sheet of paper on its side of the spine, with a shade where it curves into the gutter. */
function Paper({
  side,
  back = false,
  hidden = false,
  style,
  children,
}: {
  side: 'left' | 'right'
  /** The back of a sheet is a shade darker, so a fold reads as paper. */
  back?: boolean
  /** Copies drawn while a page turns, kept from assistive technology. */
  hidden?: boolean
  style?: CSSProperties
  children: ReactNode
}) {
  return (
    <div
      className={cn(
        '@container absolute top-0 h-full w-1/2 origin-top-left overflow-hidden text-ink shadow-hairline',
        back ? 'bg-canvas' : 'bg-surface',
        side === 'left' ? 'left-0 rounded-l-chip' : 'left-1/2 rounded-r-chip',
      )}
      style={style}
      aria-hidden={hidden || undefined}
      inert={hidden}
    >
      {/* The back of a page reads the right way round once it is folded over. */}
      <div className={cn('size-full', back && '-scale-x-100')}>{children}</div>
      <span
        aria-hidden="true"
        className={cn(
          'pointer-events-none absolute inset-y-0 w-[8%]',
          side === 'left'
            ? 'right-0 bg-[linear-gradient(to_left,var(--gutter),transparent)]'
            : 'left-0 bg-[linear-gradient(to_right,var(--gutter),transparent)]',
        )}
      />
    </div>
  )
}

export default PageFlip
