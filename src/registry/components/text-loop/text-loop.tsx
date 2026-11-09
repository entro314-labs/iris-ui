'use client'

import {
  animate,
  useAnimationFrame,
  useInView,
  useMotionValue,
  useReducedMotion,
} from 'motion/react'
import { useId, useLayoutEffect, useRef, useState } from 'react'
import type { HTMLAttributes, KeyboardEvent, PointerEvent } from 'react'

import { motionTokens } from '@/lib/motion-tokens'
import { cn } from '@/lib/utils'

export interface TextLoopProps extends Omit<HTMLAttributes<HTMLDivElement>, 'children'> {
  /** The phrase that travels along the path; it is repeated with the separator to fill it. */
  text: string
  /** The path the text follows: a running wave, a single arch, or a figure eight. */
  shape?: 'wave' | 'arch' | 'infinity'
  /** Travel speed in path units per second (the path is 1200 units wide for wave and arch). */
  speed?: number
  /** Which way the text travels. */
  direction?: 'left' | 'right'
  /** Set between repeats of the phrase. */
  separator?: string
  /** Lays the text on a filled band in the tone colour; without it the text is set in that colour. */
  ribbon?: boolean
  /** Colour of the band, or of the text without one. */
  tone?: 'accent' | 'ink'
  /** Fades the loop into its left and right edges. */
  fade?: boolean
  /** Glides to a stop while the pointer is over it. */
  pauseOnHover?: boolean
  /** Glides to a stop, for a Pause control beside it. */
  paused?: boolean
  /**
   * Lets people drag the text along the path and fling it. It also becomes a tab stop: Left and
   * Right arrows push it, Space pauses and resumes.
   */
  draggable?: boolean
}

/** Path geometry in SVG user units: each shape has its own viewBox so the band fills the frame. */
const SHAPES = {
  wave: {
    width: 1200,
    height: 240,
    d: 'M -320 120 Q -160 0 0 120 T 320 120 T 640 120 T 960 120 T 1280 120 T 1600 120',
  },
  arch: { width: 1200, height: 280, d: 'M 120 210 Q 600 -60 1080 210' },
  infinity: {
    width: 800,
    height: 340,
    d: 'M 400 170 C 565 20 700 20 700 170 C 700 320 565 320 400 170 C 235 20 100 20 100 170 C 100 320 235 320 400 170 Z',
  },
} as const

const BAND = 72
const FONT = 38
/**
 * Fling feel: release speeds are capped, a release that came to rest 90 ms before letting go throws
 * nothing.
 */
const MAX_FLING = 2600
/** One arrow press adds this much travel speed, which then decays like a fling. */
const KEY_PUSH = 700
/** A reduced-motion arrow press moves the text this far instead, with no glide. */
const KEY_STEP = 80

// tokens-allow: the fade is a luminance mask; only the white stops' opacity is read, never painted
const MASK = '#fff'

const TONES = {
  accent: { band: 'stroke-accent', onBand: 'fill-on-accent', plain: 'fill-accent-ink' },
  ink: { band: 'stroke-ink', onBand: 'fill-surface', plain: 'fill-ink' },
} as const

const wrap = (value: number, length: number) => ((value % length) + length) % length

/**
 * Text that loops along a curved band: a wave across a hero, an arch over a launch banner, a figure
 * eight beside a call to action. It can be dragged and flung, and pushed or paused from the
 * keyboard. Under reduced motion it stands still on its path.
 */
export function TextLoop({
  text,
  shape = 'wave',
  speed = 90,
  direction = 'left',
  separator = '·',
  ribbon = true,
  tone = 'accent',
  fade = false,
  pauseOnHover = true,
  paused = false,
  draggable = false,
  className,
  onKeyDown,
  ...props
}: TextLoopProps) {
  const reduced = !!useReducedMotion()
  const rawId = useId().replace(/[^a-zA-Z0-9_-]/g, '')
  const pathId = `text-loop-${rawId}`
  const maskId = `${pathId}-mask`
  const fadeId = `${pathId}-fade`
  const geometry = SHAPES[shape]
  const colors = TONES[tone]

  const rootRef = useRef<HTMLDivElement>(null)
  const svgRef = useRef<SVGSVGElement>(null)
  const pathRef = useRef<SVGPathElement>(null)
  const measureRef = useRef<SVGTextElement>(null)
  const headRef = useRef<SVGTextPathElement>(null)
  const tailRef = useRef<SVGTextPathElement>(null)
  const inView = useInView(rootRef)

  const [metrics, setMetrics] = useState({ length: 0, reps: 1 })
  const [hovered, setHovered] = useState(false)
  const [held, setHeld] = useState(false)

  // Mutable loop state: written every frame, so it lives in refs and reaches the DOM through setAttribute.
  const travel = useRef(0)
  const fling = useRef(0)
  const drag = useRef<{ id: number; x: number; t: number; velocity: number } | null>(null)
  const throttle = useMotionValue(1)

  const unit = `${text} ${separator} `

  const apply = () => {
    const { length } = metrics
    if (!length) return
    const offset = wrap(travel.current, length)
    travel.current = offset
    headRef.current?.setAttribute('startOffset', String(offset))
    tailRef.current?.setAttribute('startOffset', String(offset - length))
  }

  // Measure the path and one run of the phrase, then again once web fonts land and change the run's width.
  useLayoutEffect(() => {
    let cancelled = false
    const measure = () => {
      const path = pathRef.current
      const run = measureRef.current
      if (cancelled || !path || !run) return
      const length = path.getTotalLength()
      const runWidth = run.getComputedTextLength()
      const reps = runWidth > 0 ? Math.max(1, Math.round(length / runWidth)) : 1
      setMetrics((prev) => (prev.length === length && prev.reps === reps ? prev : { length, reps }))
    }
    measure()
    void document.fonts.ready.then(measure)
    return () => {
      cancelled = true
    }
  }, [geometry, unit])

  useLayoutEffect(apply)

  const stopped = paused || held || (pauseOnHover && hovered)
  useLayoutEffect(() => {
    if (reduced) {
      throttle.jump(stopped ? 0 : 1)
      return
    }
    const glide = animate(throttle, stopped ? 0 : 1, {
      duration: motionTokens.duration.considered,
      ease: [...motionTokens.ease.inOut],
    })
    return () => glide.stop()
  }, [stopped, reduced, throttle])

  const base = reduced ? 0 : speed * (direction === 'left' ? -1 : 1)

  useAnimationFrame((_, deltaMs) => {
    if (!inView || drag.current || !metrics.length) return
    const dt = Math.min(0.05, deltaMs / 1000)
    // A fling or key push loses about two thirds of its speed every 0.55 s.
    fling.current *= Math.exp(-dt / 0.55)
    const velocity = base * throttle.get() + fling.current
    if (Math.abs(velocity) < 0.01) return
    travel.current += velocity * dt
    apply()
  })

  const unitsPerPixel = () => geometry.width / (svgRef.current?.getBoundingClientRect().width || 1)

  const onPointerDown = (event: PointerEvent<HTMLDivElement>) => {
    if (event.pointerType === 'mouse' && event.button !== 0) return
    event.currentTarget.setPointerCapture(event.pointerId)
    drag.current = {
      id: event.pointerId,
      x: event.clientX,
      t: performance.now(),
      velocity: base * throttle.get() + fling.current,
    }
  }
  const onPointerMove = (event: PointerEvent<HTMLDivElement>) => {
    const state = drag.current
    if (!state || state.id !== event.pointerId) return
    const now = performance.now()
    const delta = (event.clientX - state.x) * unitsPerPixel()
    travel.current += delta
    apply()
    // Smoothed pointer speed, so one jittery move doesn't decide the throw.
    state.velocity = state.velocity * 0.6 + (delta / (Math.max(1, now - state.t) / 1000)) * 0.4
    state.x = event.clientX
    state.t = now
  }
  const onPointerUp = (event: PointerEvent<HTMLDivElement>) => {
    const state = drag.current
    if (!state || state.id !== event.pointerId) return
    drag.current = null
    if (reduced) return
    const release =
      performance.now() - state.t > 90
        ? 0
        : Math.min(MAX_FLING, Math.max(-MAX_FLING, state.velocity))
    fling.current = release - base * throttle.get()
  }

  const handleKeyDown = (event: KeyboardEvent<HTMLDivElement>) => {
    onKeyDown?.(event)
    if (event.defaultPrevented) return
    if (event.key === 'ArrowLeft' || event.key === 'ArrowRight') {
      event.preventDefault()
      const sign = event.key === 'ArrowLeft' ? -1 : 1
      if (reduced) {
        travel.current += KEY_STEP * sign
        apply()
      } else {
        fling.current = Math.min(MAX_FLING, Math.max(-MAX_FLING, fling.current + KEY_PUSH * sign))
      }
    } else if (event.key === ' ' || event.key === 'Enter') {
      event.preventDefault()
      setHeld((value) => !value)
    }
  }

  const loopText = unit.repeat(metrics.reps)
  const fitLength = metrics.length || undefined
  const textClass = cn('font-display font-semibold', ribbon ? colors.onBand : colors.plain)

  return (
    // oxlint-disable-next-line jsx-a11y/no-noninteractive-element-interactions -- one moving graphic: it takes drag and arrow keys and is announced once, as its phrase
    <div
      {...props}
      ref={rootRef}
      role="img"
      aria-label={props['aria-label'] ?? text}
      aria-roledescription="moving text"
      aria-keyshortcuts={draggable ? 'ArrowLeft ArrowRight Space' : undefined}
      // oxlint-disable-next-line jsx-a11y/no-noninteractive-tabindex -- draggable text is a tab stop so the arrow keys and Space can push and pause it
      tabIndex={draggable ? 0 : undefined}
      className={cn(
        'relative w-full min-w-0 overflow-hidden select-none',
        draggable && 'cursor-grab touch-pan-y active:cursor-grabbing',
        className,
      )}
      onPointerEnter={(event) => {
        if (event.pointerType !== 'touch') setHovered(true)
      }}
      onPointerLeave={() => setHovered(false)}
      onPointerDown={draggable ? onPointerDown : undefined}
      onPointerMove={draggable ? onPointerMove : undefined}
      onPointerUp={draggable ? onPointerUp : undefined}
      onPointerCancel={draggable ? onPointerUp : undefined}
      onKeyDown={draggable ? handleKeyDown : onKeyDown}
    >
      <svg
        ref={svgRef}
        className="block h-auto w-full"
        viewBox={`0 0 ${geometry.width} ${geometry.height}`}
        preserveAspectRatio="xMidYMid meet"
        aria-hidden="true"
      >
        {fade ? (
          <defs>
            <linearGradient id={fadeId} x1="0" y1="0" x2="1" y2="0">
              <stop offset="0" stopColor={MASK} stopOpacity="0" />
              <stop offset="0.14" stopColor={MASK} stopOpacity="1" />
              <stop offset="0.86" stopColor={MASK} stopOpacity="1" />
              <stop offset="1" stopColor={MASK} stopOpacity="0" />
            </linearGradient>
            <mask
              id={maskId}
              maskUnits="userSpaceOnUse"
              x="0"
              y="0"
              width={geometry.width}
              height={geometry.height}
            >
              <rect width={geometry.width} height={geometry.height} fill={`url(#${fadeId})`} />
            </mask>
          </defs>
        ) : null}

        {/* Measures one run of the phrase; never painted. */}
        <text ref={measureRef} className={cn(textClass, 'invisible')} fontSize={FONT}>
          {unit}
        </text>

        <g mask={fade ? `url(#${maskId})` : undefined}>
          <path
            ref={pathRef}
            id={pathId}
            d={geometry.d}
            fill="none"
            className={ribbon ? colors.band : 'stroke-none'}
            strokeWidth={ribbon ? BAND : 0}
            strokeLinecap="round"
            strokeLinejoin="round"
          />
          {/* Two copies, one a full path length behind the other, so the loop never shows a gap as it wraps. */}
          <text
            className={textClass}
            fontSize={FONT}
            dominantBaseline="central"
            textLength={fitLength}
            lengthAdjust="spacing"
          >
            <textPath ref={headRef} href={`#${pathId}`} startOffset={0}>
              {loopText}
            </textPath>
          </text>
          <text
            className={textClass}
            fontSize={FONT}
            dominantBaseline="central"
            textLength={fitLength}
            lengthAdjust="spacing"
          >
            <textPath ref={tailRef} href={`#${pathId}`} startOffset={0}>
              {loopText}
            </textPath>
          </text>
        </g>
      </svg>
    </div>
  )
}

export default TextLoop
