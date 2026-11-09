'use client'

import { useReducedMotion } from 'motion/react'
import { useCallback, useEffect, useId, useRef, useState } from 'react'
import type { PointerEvent, ReactNode } from 'react'

import { haptic } from '@/lib/haptic'
import { cn } from '@/lib/utils'

export interface PullCordProps {
  /** Whether the light is on. Leave it undefined to let the cord keep its own state. */
  checked?: boolean
  /** The starting state when uncontrolled. */
  defaultChecked?: boolean
  /** Called with the new state each time the cord clicks the switch. */
  onCheckedChange?: (checked: boolean) => void
  /** What the cord switches; also the switch's accessible name. */
  label: string
  /** The line under the label. Defaults to "On" or "Off". */
  description?: ReactNode
  className?: string
}

/* The drawing is laid out in its own units, the size of the card. */
const WIDTH = 288
const HEIGHT = 360
/** Where the cord hangs from, under the lamp shade. */
const ANCHOR = { x: WIDTH / 2 + 36, y: 116 }
/*
 * Bespoke physics, tuned by hand: the cord is a chain of points joined by fixed-length links,
 * integrated in px and seconds at a fixed step so it behaves the same at any refresh rate.
 */
const LINKS = 12
const LINK = 8.5
const STEP = 1 / 120
const GRAVITY = 1400
const DAMPING = 0.992
/**
 * Fastest a link may move in one step, so letting go of a stretched cord never flings it into the
 * shade.
 */
const MAX_SPEED = 4
/** Points two links apart never get closer than this, so the cord bends in curves instead of kinks. */
const BEND_MIN = LINK * 1.9
const BEND_STIFFNESS = 0.8
const ITERATIONS = 14
/**
 * How far past its length the cord is pulled before the switch clicks, and how far it can stretch
 * at all; the stretch flattens out, so it slows down instead of stopping at a wall.
 */
const CLICK_PULL = 22
const MAX_STRETCH = 34
/** Below this movement per step for a while, the chain is at rest and the loop stops. */
const REST_EPSILON = 0.015
const REST_STEPS = 24

interface Chain {
  xs: Float64Array
  ys: Float64Array
  held: number
}

const damp = (distance: number, max: number) => max * (1 - Math.exp(-distance / max))
/** Reads a point coordinate; every index used is inside the chain. */
const at = (list: Float64Array, index: number) => list[index] ?? 0

/**
 * Moves points a and b toward `length` apart. A bend constraint only ever pushes apart, and only
 * part of the way each pass: stiff, not rigid. The anchor and the held link never move.
 */
function relax(chain: Chain, a: number, b: number, length: number, bend: boolean) {
  const { xs, ys, held } = chain
  const aFixed = a === 0 || a === held
  const bFixed = b === held
  if (aFixed && bFixed) return
  const dx = at(xs, b) - at(xs, a)
  const dy = at(ys, b) - at(ys, a)
  const dist = Math.hypot(dx, dy) || 0.0001
  if (bend && dist >= length) return
  const diff = ((dist - length) / dist) * (bend ? BEND_STIFFNESS : 1)
  const wa = aFixed ? 0 : bFixed ? 1 : 0.5
  xs[a] = at(xs, a) + dx * diff * wa
  ys[a] = at(ys, a) + dy * diff * wa
  xs[b] = at(xs, b) - dx * diff * (1 - wa)
  ys[b] = at(ys, b) - dy * diff * (1 - wa)
}

/** A smooth curve through the chain's points. */
function cordPath(xs: Float64Array, ys: Float64Array) {
  let d = `M${at(xs, 0).toFixed(2)} ${at(ys, 0).toFixed(2)}`
  for (let i = 1; i < xs.length - 1; i++) {
    const mx = (at(xs, i) + at(xs, i + 1)) / 2
    const my = (at(ys, i) + at(ys, i + 1)) / 2
    d += ` Q${at(xs, i).toFixed(2)} ${at(ys, i).toFixed(2)} ${mx.toFixed(2)} ${my.toFixed(2)}`
  }
  const n = xs.length - 1
  return `${d} L${at(xs, n).toFixed(2)} ${at(ys, n).toFixed(2)}`
}

const REST = {
  xs: Float64Array.from({ length: LINKS + 1 }, () => ANCHOR.x),
  ys: Float64Array.from({ length: LINKS + 1 }, (_, i) => ANCHOR.y + i * LINK),
}
const REST_PATH = cordPath(REST.xs, REST.ys)

/**
 * A lamp on a card with a cord you pull to switch it, for a setting that deserves a moment of play:
 * night mode, a focus light, a quiet hour. The cord hangs on a small physics chain; pull it down
 * past its length and the switch clicks, once per pull. It is a real switch underneath, so Tab
 * reaches it and Space or Enter toggles it.
 */
export function PullCord({
  checked: checkedProp,
  defaultChecked = false,
  onCheckedChange,
  label,
  description,
  className,
}: PullCordProps) {
  const reduced = useReducedMotion() ?? false
  // Stripped to a plain name, so it is safe inside url(#…).
  const glowId = useId().replace(/[^a-zA-Z0-9-]/g, '')
  const [inner, setInner] = useState(defaultChecked)
  const checked = checkedProp ?? inner
  const [focused, setFocused] = useState(false)
  const [grabbing, setGrabbing] = useState(false)

  const svgRef = useRef<SVGSVGElement>(null)
  const cordRef = useRef<SVGPathElement>(null)
  const hitRef = useRef<SVGPathElement>(null)
  const beadRef = useRef<SVGGElement>(null)
  const sim = useRef({
    xs: Float64Array.from(REST.xs),
    ys: Float64Array.from(REST.ys),
    pxs: Float64Array.from(REST.xs),
    pys: Float64Array.from(REST.ys),
    raf: 0,
    last: 0,
    carry: 0,
    still: 0,
    /** The link being held, or -1, and where the hand holds it. */
    held: -1,
    targetX: 0,
    targetY: 0,
    /** The switch clicks once per pull and re-arms when the cord eases back. */
    armed: true,
  })

  const toggle = (next: boolean) => {
    if (checkedProp === undefined) setInner(next)
    onCheckedChange?.(next)
  }

  const draw = useCallback(() => {
    const { xs, ys } = sim.current
    const d = cordPath(xs, ys)
    cordRef.current?.setAttribute('d', d)
    hitRef.current?.setAttribute('d', d)
    const angle =
      (Math.atan2(at(xs, LINKS) - at(xs, LINKS - 1), at(ys, LINKS) - at(ys, LINKS - 1)) * 180) /
      Math.PI
    beadRef.current?.setAttribute(
      'transform',
      `translate(${at(xs, LINKS).toFixed(2)} ${at(ys, LINKS).toFixed(2)}) rotate(${(-angle).toFixed(2)})`,
    )
  }, [])

  // Verlet: each free link keeps last step's velocity plus gravity; the held link goes to the hand.
  // Then every link is pulled back to its length, several passes, so the chain settles.
  const step = useCallback(() => {
    const s = sim.current
    const { xs, ys, pxs, pys } = s
    let moved = 0
    for (let i = 1; i <= LINKS; i++) {
      if (i === s.held) continue
      const x = at(xs, i)
      const y = at(ys, i)
      let vx = (x - at(pxs, i)) * DAMPING
      let vy = (y - at(pys, i)) * DAMPING
      const speed = Math.hypot(vx, vy)
      if (speed > MAX_SPEED) {
        vx *= MAX_SPEED / speed
        vy *= MAX_SPEED / speed
      }
      pxs[i] = x
      pys[i] = y
      xs[i] = x + vx
      ys[i] = y + vy + GRAVITY * STEP * STEP
      moved = Math.max(moved, Math.abs(vx) + Math.abs(vy))
    }
    if (s.held > 0) {
      const i = s.held
      moved = Math.max(moved, Math.abs(s.targetX - at(xs, i)) + Math.abs(s.targetY - at(ys, i)))
      pxs[i] = at(xs, i)
      pys[i] = at(ys, i)
      xs[i] = s.targetX
      ys[i] = s.targetY
    }
    for (let k = 0; k < ITERATIONS; k++) {
      for (let i = 0; i < LINKS; i++) relax(s, i, i + 1, LINK, false)
      for (let i = 0; i + 2 <= LINKS; i++) relax(s, i, i + 2, BEND_MIN, true)
    }
    return moved
  }, [])

  const tick = useCallback(
    (now: number) => {
      const s = sim.current
      s.raf = 0
      const elapsed = s.last ? Math.min((now - s.last) / 1000, 0.05) : STEP
      s.last = now
      s.carry += elapsed
      let moved = 0
      while (s.carry >= STEP) {
        moved = Math.max(moved, step())
        s.carry -= STEP
      }
      draw()
      s.still = moved < REST_EPSILON ? s.still + 1 : 0
      if (s.held > 0 || s.still < REST_STEPS) s.raf = requestAnimationFrame(tick)
      else s.last = 0
    },
    [draw, step],
  )

  const wake = () => {
    const s = sim.current
    s.still = 0
    if (!s.raf) s.raf = requestAnimationFrame(tick)
  }

  useEffect(() => {
    const s = sim.current
    return () => {
      cancelAnimationFrame(s.raf)
      s.raf = 0
    }
  }, [])

  /** Maps the pointer into the drawing's units. */
  const localPoint = (event: PointerEvent) => {
    const rect = svgRef.current?.getBoundingClientRect()
    if (!rect?.width || !rect.height) return { x: ANCHOR.x, y: ANCHOR.y }
    return {
      x: ((event.clientX - rect.left) / rect.width) * WIDTH,
      y: ((event.clientY - rect.top) / rect.height) * HEIGHT,
    }
  }

  /**
   * The hand pulls the cord a little past its length, with growing resistance, never off the
   * anchor.
   */
  const reach = (index: number, x: number, y: number) => {
    const dx = x - ANCHOR.x
    const dy = y - ANCHOR.y
    const dist = Math.hypot(dx, dy) || 0.0001
    const length = index * LINK
    if (dist <= length) return { x, y, pull: 0 }
    const allowed = length + damp(dist - length, MAX_STRETCH)
    return {
      x: ANCHOR.x + (dx / dist) * allowed,
      y: ANCHOR.y + (dy / dist) * allowed,
      pull: dy > 0 ? (allowed - length) * (dy / dist) : 0,
    }
  }

  const onPointerDown = (event: PointerEvent<SVGElement>) => {
    const s = sim.current
    if (s.held > 0 || event.button !== 0) return
    event.preventDefault()
    const point = localPoint(event)
    // Hold the link nearest to where the cord was grabbed.
    let nearest = LINKS
    let best = Number.POSITIVE_INFINITY
    for (let i = 1; i <= LINKS; i++) {
      const d = Math.hypot(at(s.xs, i) - point.x, at(s.ys, i) - point.y)
      if (d < best) {
        best = d
        nearest = i
      }
    }
    svgRef.current?.setPointerCapture(event.pointerId)
    s.held = nearest
    s.targetX = at(s.xs, nearest)
    s.targetY = at(s.ys, nearest)
    s.armed = true
    setGrabbing(true)
    wake()
  }

  const onPointerMove = (event: PointerEvent<SVGSVGElement>) => {
    const s = sim.current
    if (s.held < 0) return
    const point = localPoint(event)
    const target = reach(s.held, point.x, point.y)
    s.targetX = target.x
    s.targetY = target.y
    // The switch clicks as soon as the cord is pulled far enough, not on release.
    if (s.armed && target.pull > CLICK_PULL) {
      s.armed = false
      haptic(8)
      toggle(!checked)
    } else if (!s.armed && target.pull < CLICK_PULL * 0.4) {
      s.armed = true
    }
    wake()
  }

  const onPointerUp = () => {
    const s = sim.current
    if (s.held < 0) return
    s.held = -1
    setGrabbing(false)
    if (reduced) {
      // No swing back: the cord drops straight to rest.
      s.xs.set(REST.xs)
      s.ys.set(REST.ys)
      s.pxs.set(REST.xs)
      s.pys.set(REST.ys)
      draw()
      return
    }
    wake()
  }

  const onKeyToggle = () => {
    toggle(!checked)
    const s = sim.current
    if (reduced) return
    // A small tug on the bead, so the cord answers the key too.
    s.pys[LINKS] = at(s.ys, LINKS) - 5
    wake()
  }

  return (
    <div
      className={cn(
        'relative h-90 w-72 overflow-hidden rounded-card border border-line select-none',
        'transition-colors duration-standard ease-standard',
        checked ? 'bg-surface' : 'bg-canvas',
        className,
      )}
    >
      <svg
        aria-hidden="true"
        className={cn('absolute inset-0 size-full touch-none', grabbing && 'cursor-grabbing')}
        viewBox={`0 0 ${WIDTH} ${HEIGHT}`}
        ref={svgRef}
        onPointerMove={onPointerMove}
        onPointerUp={onPointerUp}
        onPointerCancel={onPointerUp}
        onLostPointerCapture={onPointerUp}
      >
        <defs>
          {/* Decorative light under the shade, built from the accent token. */}
          <linearGradient id={glowId} x1="0" y1="0" x2="0" y2="1">
            <stop offset="0" style={{ stopColor: 'var(--accent)', stopOpacity: 0.16 }} />
            <stop offset="1" style={{ stopColor: 'var(--accent)', stopOpacity: 0 }} />
          </linearGradient>
        </defs>
        <path
          d={`M${WIDTH / 2 - 44} 116 L${WIDTH / 2 + 44} 116 L${WIDTH / 2 + 130} ${HEIGHT} L${WIDTH / 2 - 130} ${HEIGHT} Z`}
          fill={`url(#${glowId})`}
          className={cn(
            'transition-opacity duration-considered ease-standard',
            checked ? 'opacity-100' : 'opacity-0',
          )}
        />
        {/* Ceiling wire, shade and bulb. */}
        <line
          className="stroke-line-strong"
          strokeWidth={1.5}
          x1={WIDTH / 2}
          x2={WIDTH / 2}
          y1={0}
          y2={62}
        />
        <path
          className="fill-ink"
          d={`M${WIDTH / 2 - 14} 62 h28 l38 50 q2 4 -3 4 h-98 q-5 0 -3 -4 Z`}
        />
        <path
          className={cn(
            'transition-[fill] duration-standard ease-standard',
            checked ? 'fill-accent' : 'fill-line-strong',
          )}
          d={`M${WIDTH / 2 - 15} 116 a15 13 0 0 0 30 0 Z`}
        />

        <path
          ref={cordRef}
          className="stroke-ink-3"
          d={REST_PATH}
          fill="none"
          strokeLinecap="round"
          strokeWidth={1.5}
        />
        {/* A wider invisible copy of the cord, so it is easy to grab. */}
        <path
          ref={hitRef}
          className={cn(!grabbing && 'cursor-grab')}
          d={REST_PATH}
          fill="none"
          stroke="transparent"
          strokeWidth={22}
          pointerEvents="stroke"
          onPointerDown={onPointerDown}
        />
        <g
          ref={beadRef}
          className={cn(!grabbing && 'cursor-grab')}
          transform={`translate(${ANCHOR.x} ${ANCHOR.y + LINKS * LINK})`}
          onPointerDown={onPointerDown}
        >
          <circle fill="transparent" r={20} />
          {/* The switch itself is visually hidden, so its keyboard focus is drawn round the bead. */}
          {focused && (
            <rect
              className="fill-none stroke-accent"
              height={30}
              rx={9}
              strokeWidth={2}
              width={20}
              x={-10}
              y={-4}
            />
          )}
          <rect className="fill-ink" height={20} rx={5} width={10} x={-5} y={1} />
        </g>
      </svg>

      <div className="pointer-events-none absolute inset-x-0 bottom-0 grid gap-0.5 p-5">
        <p className="text-sm leading-body font-medium text-ink">{label}</p>
        <p className="text-xs leading-body text-ink-2">{description ?? (checked ? 'On' : 'Off')}</p>
      </div>

      <button
        type="button"
        role="switch"
        aria-checked={checked}
        aria-label={label}
        className="sr-only"
        onClick={onKeyToggle}
        onFocus={(event) => setFocused(event.currentTarget.matches(':focus-visible'))}
        onBlur={() => setFocused(false)}
      />
    </div>
  )
}

export default PullCord
