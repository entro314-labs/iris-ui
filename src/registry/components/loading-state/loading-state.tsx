'use client'

import { useEffect, useState } from 'react'

/* ─────────────────────────────────────────────────────────
 * LOADING STATE — pixel-grid loader for long-running work
 *
 * Variants:
 *   Drive  — square cells, chevron wavefront driving right;
 *            the 650ms cycle is shorter than the sweep, so
 *            two fronts are always in flight
 *   Dots   — same wavefront, circular cells
 *   Orbit  — a comet lapping the grid perimeter
 *   Surfer — the Drive loader paired with a video card below
 *
 * Paired with a shimmering label and a live elapsed timer
 * in mono tabular figures. Reduced motion freezes the grid
 * to its dim state; the timer still ticks.
 * ───────────────────────────────────────────────────────── */

const chevron = Array.from({ length: 9 }, (_, i) => {
  const r = Math.floor(i / 3),
    c = i % 3
  return (c + Math.abs(r - 1)) * 90
})

const ORBIT_ORDER = [0, 1, 2, 5, 8, 7, 6, 3]
const orbit = Array.from({ length: 9 }, (_, i) => {
  const k = ORBIT_ORDER.indexOf(i)
  return k === -1 ? null : k * 110
})

const PATTERNS: Record<string, { delays: Array<number | null>; dur: number; round: boolean }> = {
  Drive: { delays: chevron, dur: 650, round: false },
  Dots: { delays: chevron, dur: 650, round: true },
  Orbit: { delays: orbit, dur: 950, round: false },
}

function LoaderGrid({
  delays,
  dur,
  round,
}: {
  delays: Array<number | null>
  dur: number
  round: boolean
}) {
  return (
    <span aria-hidden className="grid shrink-0 grid-cols-[repeat(3,4px)] gap-[1.5px]">
      {delays.map((delay, index) => (
        <span
          key={index}
          // tokens-allow: a 1px corner keeps the square pixel distinct from the round variant on a 4px dot
          className={`size-[4px] bg-ink ${round ? 'rounded-full' : 'rounded-[1px]'} ${delay === null ? '' : 'animate-loading-state-pixel-on'}`}
          style={
            delay === null
              ? { opacity: 0.07 }
              : { opacity: 0.15, animationDuration: `${dur}ms`, animationDelay: `${delay}ms` }
          }
        />
      ))}
    </span>
  )
}

function useElapsed() {
  const [ds, setDs] = useState(0)
  useEffect(() => {
    const t = setInterval(() => setDs((d) => d + 1), 100)
    return () => clearInterval(t)
  }, [])
  const total = ds / 10
  if (total < 60) return `${total.toFixed(1)}s`
  return `${Math.floor(total / 60)}m ${(total % 60).toFixed(1)}s`
}

export default function LoadingState({
  label,
  variant = 'Drive',
  /**
   * The video for the Surfer variant's card; without one (or if it fails to load) the card shows
   * the loader and "Video unavailable"
   */
  videoSrc,
  timer = true,
}: {
  label?: string
  variant?: string
  videoSrc?: string
  /** Shows the elapsed time. Turn it off for a wait whose length says nothing, such as a person's. */
  timer?: boolean
}) {
  const elapsed = useElapsed()
  const surfer = variant === 'Surfer'
  const resolvedLabel = label ?? (surfer ? 'Transcribing the recording' : 'Clustering stories')
  const [videoOk, setVideoOk] = useState(true)
  const { delays, dur, round } = PATTERNS[variant] ?? PATTERNS.Drive!

  const labelEl = (
    <span
      className="bg-clip-text text-label font-medium text-transparent"
      style={{
        backgroundImage:
          'linear-gradient(90deg, var(--ink-3) 35%, var(--ink) 50%, var(--ink-3) 65%)',
        backgroundSize: '200% 100%',
        animation: 'shimmer-text 1.4s linear infinite',
      }}
    >
      {resolvedLabel}
    </span>
  )
  // out of the live region: a screen reader would read every tenth of a second
  const elapsedEl = timer && (
    <span aria-hidden="true" className="font-mono text-xs/normal text-ink-2 tabular-nums">
      {elapsed}
    </span>
  )

  if (surfer) {
    return (
      <div role="status" className="flex w-fit flex-col items-start">
        <div className="flex items-center gap-2.5">
          <LoaderGrid {...PATTERNS.Drive!} />
          {labelEl}
          {elapsedEl}
        </div>

        {/* the context card follows the status text it is illustrating */}
        <div
          className="mt-2 w-56 overflow-hidden rounded-control shadow-overlay"
          style={{
            animation: 'pop-in var(--duration-fast) var(--ease-enter) both',
            transformOrigin: 'top left',
          }}
        >
          <div className="relative aspect-video w-full" style={{ background: 'var(--tooltip-bg)' }}>
            {videoSrc && videoOk ? (
              <video
                src={videoSrc}
                autoPlay
                muted
                loop
                playsInline
                onError={() => setVideoOk(false)}
                className="h-full w-full object-cover"
              />
            ) : (
              <div className="flex h-full w-full flex-col items-center justify-center gap-1.5">
                <LoaderGrid {...PATTERNS.Drive!} />
                <span
                  className="px-3 text-center font-mono text-micro"
                  style={{ color: 'var(--tooltip-muted)' }}
                >
                  Video unavailable
                </span>
              </div>
            )}
          </div>
        </div>
      </div>
    )
  }

  return (
    <output className="flex w-fit items-center gap-2.5">
      <LoaderGrid delays={delays} dur={dur} round={round} />
      {labelEl}
      {elapsedEl}
    </output>
  )
}
