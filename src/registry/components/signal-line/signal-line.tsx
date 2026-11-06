import { useId } from 'react'

import { cn } from '@/lib/utils'

/**
 * A spike on the line: `x` is where it sits across the width and `height` how tall it rises, both
 * from 0 to 1.
 */
export interface SignalLineSpike {
  x: number
  height: number
}

export interface SignalLineProps {
  /** Where the line spikes. Spikes closer than 2% of the width to the one before are skipped. */
  spikes?: SignalLineSpike[]
  /** `accent` runs the line through the accent and series colours; `neutral` draws it in ink. */
  tone?: 'accent' | 'neutral'
  /** Line weight in px, kept the same however the line is stretched. */
  strokeWidth?: number
  /** Size it here: the line fills its box. */
  className?: string
}

const WIDTH = 1200,
  HEIGHT = 160,
  BASELINE = 96,
  /** How far the tallest spike rises above the baseline. */
  RISE = 80
const defaultSpikes: SignalLineSpike[] = [
  { x: 0.12, height: 0.42 },
  { x: 0.28, height: 0.72 },
  { x: 0.44, height: 0.32 },
  { x: 0.57, height: 0.9 },
  { x: 0.72, height: 0.5 },
  { x: 0.87, height: 0.68 },
]

const n = (value: number) => Math.round(value * 10) / 10

/**
 * A calm baseline that sways gently between spikes; each spike rises sharply, dips below the line
 * and settles. Fixed coordinates, so server and client draw the same path.
 */
function linePath(spikes: SignalLineSpike[]) {
  const parts = [`M0 ${BASELINE}`]
  let x = 0
  for (const spike of spikes.toSorted((a, b) => a.x - b.x)) {
    const at = Math.min(WIDTH - 40, Math.max(40, spike.x * WIDTH))
    if (at - 10 < x + 24) continue
    const rise = RISE * Math.min(1, Math.max(0, spike.height))
    const mid = x + (at - 10 - x) / 2
    parts.push(
      `C${n(x + (mid - x) / 2)} ${BASELINE - 8} ${n(mid - (mid - x) / 2)} ${BASELINE + 8} ${n(mid)} ${BASELINE}`,
      `L${n(at - 10)} ${BASELINE}`,
      `L${n(at)} ${n(BASELINE - rise)}`,
      `L${n(at + 6)} ${n(BASELINE + rise * 0.45)}`,
      `L${n(at + 14)} ${BASELINE}`,
    )
    x = at + 14
  }
  parts.push(`C${n(x + 60)} ${BASELINE - 6} ${WIDTH - 60} ${BASELINE + 6} ${WIDTH} ${BASELINE}`)
  return parts.join(' ')
}

const strokeStops = {
  accent: [
    [0, 'var(--series-4)', 0],
    [0.12, 'var(--series-4)', 1],
    [0.5, 'var(--accent)', 1],
    [0.88, 'var(--series-2)', 1],
    [1, 'var(--series-2)', 0],
  ],
  neutral: [
    [0, 'var(--ink-3)', 0],
    [0.12, 'var(--ink-3)', 1],
    [0.5, 'var(--ink-2)', 1],
    [0.88, 'var(--ink-3)', 1],
    [1, 'var(--ink-3)', 0],
  ],
} as const
const areaColor = { accent: 'var(--accent)', neutral: 'var(--ink-3)' } as const

/**
 * A decorative waveform: a calm line with a few spikes, a gradient stroke that fades out at both
 * ends, a soft glow and a faded area beneath. It stretches to fill its box, draws itself once from
 * left to right, then breathes slowly. With reduced motion it is drawn and still from the start.
 * Hidden from assistive technology.
 */
export function SignalLine({
  spikes = defaultSpikes,
  tone = 'accent',
  strokeWidth = 2,
  className,
}: SignalLineProps) {
  const id = useId()
  const line = linePath(spikes)
  return (
    <svg
      className={cn(
        'block size-full animate-signal-line-breathe overflow-visible motion-reduce:animate-none',
        className,
      )}
      viewBox={`0 0 ${WIDTH} ${HEIGHT}`}
      preserveAspectRatio="none"
      fill="none"
      aria-hidden="true"
      focusable="false"
    >
      <defs>
        <linearGradient
          id={`${id}-stroke`}
          x1="0"
          y1="0"
          x2={WIDTH}
          y2="0"
          gradientUnits="userSpaceOnUse"
        >
          {strokeStops[tone].map(([offset, color, opacity]) => (
            <stop key={offset} offset={offset} style={{ stopColor: color, stopOpacity: opacity }} />
          ))}
        </linearGradient>
        <linearGradient
          id={`${id}-area`}
          x1="0"
          y1="0"
          x2="0"
          y2={HEIGHT}
          gradientUnits="userSpaceOnUse"
        >
          <stop offset="0" style={{ stopColor: areaColor[tone], stopOpacity: 0.2 }} />
          <stop offset="0.6" style={{ stopColor: areaColor[tone], stopOpacity: 0.05 }} />
          <stop offset="1" style={{ stopColor: areaColor[tone], stopOpacity: 0 }} />
        </linearGradient>
        <filter
          id={`${id}-glow`}
          filterUnits="userSpaceOnUse"
          x="-40"
          y="-40"
          width={WIDTH + 80}
          height={HEIGHT + 80}
        >
          <feGaussianBlur stdDeviation="6" result="blur" />
          <feMerge>
            <feMergeNode in="blur" />
            <feMergeNode in="SourceGraphic" />
          </feMerge>
        </filter>
        {/* Draws the line from left to right by uncovering it. A dash offset would not do: dashes on a non scaling stroke are
            measured on screen, so `pathLength` no longer maps them to the whole line. */}
        <clipPath id={`${id}-reveal`} clipPathUnits="userSpaceOnUse">
          <rect
            className="origin-left animate-signal-line-draw [transform-box:fill-box] motion-reduce:animate-none"
            x={-40}
            y={-40}
            width={WIDTH + 80}
            height={HEIGHT + 80}
          />
        </clipPath>
      </defs>
      <g clipPath={`url(#${id}-reveal)`}>
        <path d={`${line} L${WIDTH} ${HEIGHT} L0 ${HEIGHT} Z`} fill={`url(#${id}-area)`} />
        <path
          d={line}
          stroke={`url(#${id}-stroke)`}
          strokeWidth={strokeWidth}
          strokeLinecap="round"
          strokeLinejoin="round"
          vectorEffect="non-scaling-stroke"
          filter={`url(#${id}-glow)`}
        />
      </g>
    </svg>
  )
}

export default SignalLine
