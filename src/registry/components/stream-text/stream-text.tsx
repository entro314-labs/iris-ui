'use client'

import { useReducedMotion } from 'motion/react'
import { useEffect, useLayoutEffect, useRef, useState, useSyncExternalStore } from 'react'

import { cn } from '@/lib/utils'

/* ─────────────────────────────────────────────────────────
 * STREAM TEXT — reusable streaming primitive
 * Reveals characters quickly (fast, like a real token stream);
 * the leading edge resolves out of a soft blur, and the caret
 * stays solid while streaming, then blinks once the text
 * settles. Inherits typography from its context, so it drops
 * into any text surface (Selection Actions, chat, etc.).
 * With reduced motion the whole text shows at once.
 * ───────────────────────────────────────────────────────── */

const subscribeHydration = () => () => {}

export function StreamText({
  text,
  charsPerTick = 2,
  tickMs = 9,
  blurTail = 6,
  caret = true,
  className,
  onProgress,
  onDone,
}: {
  text: string
  /** Characters revealed per tick — higher is faster */
  charsPerTick?: number
  /** Interval between reveals, ms */
  tickMs?: number
  /** How many trailing characters carry the soft blur edge */
  blurTail?: number
  /** Render the caret (solid while streaming, blinks once idle) */
  caret?: boolean
  className?: string
  /** Fires each tick — useful for re-anchoring UI to reflowing text */
  onProgress?: () => void
  /** Fires once the full string is shown */
  onDone?: () => void
}) {
  /* progress belongs to one run (text and pace); a new run starts again from zero */
  const run = `${charsPerTick}:${tickMs}:${text}`
  const [progress, setProgress] = useState({ run, count: 0 })
  // Reduced motion shows the whole text, once hydrated, so the server's empty start still matches the first client render.
  const hydrated = useSyncExternalStore(
    subscribeHydration,
    () => true,
    () => false,
  )
  const reduced = !!useReducedMotion() && hydrated
  const count = reduced ? text.length : progress.run === run ? progress.count : 0
  const onProgressRef = useRef(onProgress)
  const onDoneRef = useRef(onDone)
  useLayoutEffect(() => {
    onProgressRef.current = onProgress
    onDoneRef.current = onDone
  })

  useEffect(() => {
    if (reduced) {
      onProgressRef.current?.()
      onDoneRef.current?.()
      return
    }
    let i = 0
    const id = setInterval(() => {
      i = Math.min(i + charsPerTick, text.length)
      setProgress({ run, count: i })
      onProgressRef.current?.()
      if (i >= text.length) {
        clearInterval(id)
        onDoneRef.current?.()
      }
    }, tickMs)
    return () => clearInterval(id)
  }, [run, text, charsPerTick, tickMs, reduced])

  const streaming = count < text.length
  const shown = text.slice(0, count)
  const split = streaming ? Math.max(0, shown.length - blurTail) : shown.length

  return (
    <span className={className}>
      {shown.slice(0, split)}
      {split < shown.length && (
        // tokens-allow: mask alpha gradient, only the alpha channel is read
        <span className="mask-[linear-gradient(to_right,oklch(0_0_0)_20%,oklch(0_0_0/0.2))] blur-[1.6px] motion-reduce:mask-none motion-reduce:blur-none">
          {shown.slice(split)}
        </span>
      )}
      {caret && (
        <span
          aria-hidden
          className={cn(
            'ml-[1.5px] inline-block h-[1.05em] w-0.5 translate-y-[-0.5px] rounded-mark bg-ink align-text-bottom',
            !streaming && 'animate-stream-text-caret-blink motion-reduce:animate-none',
          )}
        />
      )}
    </span>
  )
}
