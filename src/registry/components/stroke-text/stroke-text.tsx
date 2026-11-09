'use client'

import { animate, stagger, useInView, useReducedMotion } from 'motion/react'
import { useEffect, useLayoutEffect, useRef, useState } from 'react'
import type { CSSProperties } from 'react'

import { motionTokens } from '@/lib/motion-tokens'
import { cn } from '@/lib/utils'

export type StrokeTextTone =
  | 'accent'
  | 'ink'
  | 'green'
  | 'orange'
  | 'red'
  | 'series-1'
  | 'series-2'
  | 'series-3'
  | 'series-4'

export interface StrokeTextProps {
  /** The text, on one line. */
  text: string
  /** Colour of the outline. The fill takes the text colour from `className`. */
  tone?: StrokeTextTone
  /** How the fill arrives once the outline is drawn: a left-to-right wipe, a fade, or no fill. */
  fill?: 'wipe' | 'fade' | 'none'
  /** Draws when the text scrolls into view, or as soon as it mounts. */
  trigger?: 'in-view' | 'mount'
  /** Seconds each letter's outline takes to draw. */
  duration?: number
  /** Outline width in pixels. */
  strokeWidth?: number
  /** Typography and text colour; defaults to the display face in `ink`. */
  className?: string
}

const tones: Record<StrokeTextTone, string> = {
  accent: 'stroke-accent',
  ink: 'stroke-ink',
  green: 'stroke-green',
  orange: 'stroke-orange',
  red: 'stroke-red',
  'series-1': 'stroke-series-1',
  'series-2': 'stroke-series-2',
  'series-3': 'stroke-series-3',
  'series-4': 'stroke-series-4',
}

const { duration: durations, ease } = motionTokens
/** Seconds between the first letter's outline finishing and the fill starting. */
const FILL_DELAY = 0.2
/** Seconds between one letter starting to draw and the next. */
const LETTER_STAGGER = 0.05
/**
 * A dash longer than any glyph's outline, so a full offset hides the stroke. Seven ems covers the
 * longest outlines of heavy display faces, and em units follow the font size without measuring.
 */
const DASH = '7em'

/** The wipe runs past the line box, so descenders and overhangs are never cut off. */
const WIPE_FROM = 'inset(-50% 110% -50% -10%)'
const WIPE_TO = 'inset(-50% -10% -50% -10%)'

const startFill: Record<NonNullable<StrokeTextProps['fill']>, CSSProperties> = {
  wipe: { clipPath: WIPE_FROM },
  fade: { opacity: 0 },
  none: {},
}

/**
 * A one-line headline whose letters are first drawn as outlines, one after another, and then
 * filled. The text itself stays real, selectable text underneath the outline layer; reduced motion
 * shows the finished state.
 */
export function StrokeText({
  text,
  tone = 'accent',
  fill = 'wipe',
  trigger = 'in-view',
  duration = 1.6,
  strokeWidth = 1.5,
  className,
}: StrokeTextProps) {
  const root = useRef<HTMLSpanElement>(null)
  const outline = useRef<SVGTextElement>(null)
  const fillRef = useRef<HTMLSpanElement>(null)
  const baselineRef = useRef<HTMLSpanElement>(null)
  const [baseline, setBaseline] = useState<number | null>(null)
  const reduced = !!useReducedMotion()
  const inView = useInView(root, { once: true, amount: 0.5 })
  const start = trigger === 'mount' || inView || reduced
  const measured = baseline !== null
  const chars = Array.from(text)

  // The outline layer sits on the real text's baseline, re-read as fonts load and breakpoints change.
  useLayoutEffect(() => {
    const host = root.current
    const mark = baselineRef.current
    if (!host || !mark) return
    const measure = () => setBaseline(mark.offsetTop)
    measure()
    const observer = new ResizeObserver(measure)
    observer.observe(host)
    return () => observer.disconnect()
  }, [])

  useEffect(() => {
    const layer = outline.current
    const filled = fillRef.current
    if (!measured || !start || !layer || !filled) return
    const strokes = Array.from(layer.querySelectorAll('tspan'))
    if (reduced) {
      strokes.forEach((node) => (node.style.strokeDashoffset = '0'))
      filled.style.clipPath = 'none'
      filled.style.opacity = '1'
      return
    }
    const draw = animate(
      strokes,
      { strokeDashoffset: [DASH, '0em'] },
      { duration, delay: stagger(LETTER_STAGGER), ease: [...ease.standard] },
    )
    const fillAt = duration + FILL_DELAY
    const fillFor = Math.max(durations.considered, duration * 0.5)
    const reveal =
      fill === 'wipe'
        ? animate(
            filled,
            { clipPath: [WIPE_FROM, WIPE_TO] },
            { duration: fillFor, delay: fillAt, ease: [...ease.inOut] },
          )
        : fill === 'fade'
          ? animate(
              filled,
              { opacity: [0, 1] },
              { duration: fillFor, delay: fillAt, ease: [...ease.standard] },
            )
          : null
    return () => {
      draw.stop()
      reveal?.stop()
    }
    // A new text replays the draw on its fresh letters.
  }, [measured, start, reduced, text, fill, duration])

  return (
    <span
      ref={root}
      className={cn(
        'relative inline-block font-display font-medium tracking-display whitespace-nowrap text-ink',
        className,
      )}
    >
      <svg
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 size-full overflow-visible"
        style={measured ? undefined : { visibility: 'hidden' }}
      >
        <text
          ref={outline}
          x="0"
          y={baseline ?? 0}
          className={cn('fill-none', tones[tone])}
          strokeWidth={strokeWidth}
          strokeLinejoin="round"
          strokeLinecap="round"
        >
          {chars.map((char, index) => (
            <tspan key={index} style={{ strokeDasharray: DASH, strokeDashoffset: DASH }}>
              {char}
            </tspan>
          ))}
        </text>
      </svg>
      <span
        ref={fillRef}
        className={cn('relative block', fill === 'none' && 'text-transparent')}
        style={startFill[fill]}
      >
        <span ref={baselineRef} aria-hidden="true" className="inline-block h-0 w-0" />
        {text}
      </span>
    </span>
  )
}

export default StrokeText
