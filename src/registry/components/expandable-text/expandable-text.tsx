'use client'

import { ChevronDown } from 'lucide-react'
import { animate, motion, useMotionValue, useReducedMotion, useTransform } from 'motion/react'
import type { AnimationPlaybackControls } from 'motion/react'
import { useEffect, useId, useLayoutEffect, useRef, useState, useSyncExternalStore } from 'react'
import type { CSSProperties, FocusEvent, HTMLAttributes, ReactNode } from 'react'

import { cn } from '@/lib/utils'

/**
 * Long text clamped to a few lines with a soft fade over the last one. Read more opens it to its
 * full height with a calm ease out, and Show less closes it again, bringing the start of the text
 * back into view when it had scrolled away. The toggle only appears when the text really overflows
 * its lines, and stays correct as the width or font changes.
 */
export interface ExpandableTextProps extends Omit<HTMLAttributes<HTMLDivElement>, 'children'> {
  /**
   * The text. Plain strings, paragraphs, and inline links all work; the whole text stays available
   * to screen readers while clamped.
   */
  children: ReactNode
  /** How many lines show while collapsed. */
  lines?: number
  /** Controlled open state. */
  expanded?: boolean
  defaultExpanded?: boolean
  onExpandedChange?: (expanded: boolean) => void
  /** Toggle label while collapsed. */
  moreLabel?: string
  /** Toggle label while open. */
  lessLabel?: string
}

const noop = () => () => {}
/**
 * A soft ease out: it answers the click at once, then spends most of its time settling, so a long
 * paragraph glides open instead of snapping.
 */
const ease = [0.32, 0.5, 0.2, 1] as const
/**
 * Opening takes 500 to 600ms and closing 400 to 450ms, growing gently with the distance the text
 * travels.
 */
const openDuration = (distance: number) => 0.5 + Math.min(distance / 1600, 0.1)
const closeDuration = (distance: number) => 0.4 + Math.min(distance / 2000, 0.05)
/**
 * The labels crossfade with a short vertical drift and a brief blur, timed to the opening. The
 * incoming label rises from below, the outgoing one lifts away.
 */
const label =
  'pointer-events-none [grid-area:1/1] filter-[blur(2px)] opacity-0 transform-[translateY(-4px)] [transition:opacity_var(--duration-standard)_var(--ease-standard),transform_var(--duration-considered)_var(--ease-standard),filter_var(--duration-standard)_var(--ease-standard)] data-active:filter-[blur(0)] data-active:opacity-100 data-active:transform-none motion-reduce:transition-none'

/** Reduced motion only counts after hydration, so the server and the first client render agree. */
function useReduced() {
  const hydrated = useSyncExternalStore(
    noop,
    () => true,
    () => false,
  )
  const reduced = useReducedMotion() ?? false
  return hydrated && reduced
}

export function ExpandableText({
  children,
  lines = 3,
  expanded: expandedProp,
  defaultExpanded = false,
  onExpandedChange,
  moreLabel = 'Read more',
  lessLabel = 'Show less',
  className,
  style,
  ...props
}: ExpandableTextProps) {
  const [uncontrolled, setUncontrolled] = useState(defaultExpanded)
  const expanded = expandedProp ?? uncontrolled
  // Long text is the common case, so the server renders the toggle and the first measurement removes it when the text fits.
  const [overflowing, setOverflowing] = useState(true)
  const [animating, setAnimating] = useState(false)
  // The state the DOM has settled in. The clamp only changes once a move ends, so the height can be read before anything lifts.
  const [settled, setSettled] = useState(expanded)
  const reduced = useReduced()
  const contentId = useId()
  const root = useRef<HTMLDivElement>(null)
  const content = useRef<HTMLDivElement>(null)
  const inner = useRef<HTMLDivElement>(null)
  const probe = useRef<HTMLSpanElement>(null)
  const clampHeight = useRef(0)
  const range = useRef({ from: 0, to: 0 })
  const running = useRef<AnimationPlaybackControls | null>(null)
  const lastExpanded = useRef(expanded)
  /**
   * 0 is clamped, 1 is fully open. Height, the fade, and the chevron all follow this one value, so
   * they always move in step.
   */
  const progress = useMotionValue(expanded ? 1 : 0)
  const height = useMotionValue<number | 'auto'>('auto')
  const rotate = useTransform(progress, [0, 1], [0, 180])
  // The fade eases away as the text opens and only returns as it nears the clamp again. While the height moves, newly revealed lines
  // rise through the soft edge instead of being uncovered by a hard line.
  const maskImage = useTransform(progress, (value) => {
    const fade = Math.pow(1 - Math.min(Math.max(value, 0), 1), 1.35)
    return fade <= 0.002
      ? 'none'
      : // tokens-allow: mask alpha gradient, only its alpha is read
        `linear-gradient(to bottom, #000 calc(100% - 1.6lh), rgb(0 0 0 / ${(1 - fade * 0.96).toFixed(3)}) 100%)`
  })

  useEffect(
    () =>
      progress.on('change', (value) => {
        if (!running.current) return
        const { from, to } = range.current
        height.set(from + (to - from) * value)
      }),
    [progress, height],
  )

  // The probe is exactly `lines` lines tall in the text's own line height, so fonts, sizes, and wrapping never need to be computed by hand.
  useLayoutEffect(() => {
    const probeNode = probe.current,
      innerNode = inner.current
    if (!probeNode || !innerNode) return
    const measure = () => {
      clampHeight.current = probeNode.getBoundingClientRect().height
      setOverflowing(innerNode.getBoundingClientRect().height > clampHeight.current + 1)
    }
    measure()
    if (typeof ResizeObserver === 'undefined') return
    const observer = new ResizeObserver(measure)
    observer.observe(probeNode)
    observer.observe(innerNode)
    return () => observer.disconnect()
  }, [lines])

  // Animate whenever the open state changes, from the toggle or a controlled prop. A change mid-flight carries on from the current height.
  useLayoutEffect(() => {
    if (lastExpanded.current === expanded) return
    lastExpanded.current = expanded
    const node = content.current,
      innerNode = inner.current
    running.current?.stop()
    running.current = null
    if (!node || !innerNode || reduced) {
      progress.set(expanded ? 1 : 0)
      height.set('auto')
      setAnimating(false)
      setSettled(expanded)
      return
    }
    const full = innerNode.getBoundingClientRect().height
    const clamp = Math.min(clampHeight.current, full)
    const current = node.getBoundingClientRect().height
    // Progress maps the clamp to 0 and the full height to 1; resync it to the real height in case the text reflowed since the last move.
    range.current = { from: clamp, to: full }
    const span = Math.max(full - clamp, 1)
    progress.jump(Math.min(Math.max((current - clamp) / span, 0), 1))
    // Pin the current height before the clamp lifts, so nothing jumps for a frame.
    node.style.height = `${current}px`
    height.set(current)
    setAnimating(true)
    const target = expanded ? 1 : 0
    const distance = Math.abs(target - progress.get()) * span
    running.current = animate(progress, target, {
      duration: expanded ? openDuration(distance) : closeDuration(distance),
      ease: [...ease],
      onComplete: () => {
        running.current = null
        height.set('auto')
        setAnimating(false)
        setSettled(expanded)
      },
    })
  }, [expanded, reduced, progress, height])

  useEffect(() => () => running.current?.stop(), [])

  const setExpanded = (next: boolean) => {
    if (next === expanded) return
    // Closing from far down the page would leave the reader below the text; bring its start back into view as it closes.
    const node = root.current
    if (!next && node && node.getBoundingClientRect().top < 0)
      node.scrollIntoView({ block: 'start', behavior: reduced ? 'auto' : 'smooth' })
    if (expandedProp === undefined) setUncontrolled(next)
    onExpandedChange?.(next)
  }

  // A link or button hidden below the clamp opens the text when it receives keyboard focus.
  const onFocusCapture = (event: FocusEvent<HTMLDivElement>) => {
    props.onFocusCapture?.(event)
    if (
      expanded ||
      !overflowing ||
      event.target === content.current ||
      !content.current?.contains(event.target)
    )
      return
    const box = content.current?.getBoundingClientRect(),
      target = event.target.getBoundingClientRect()
    if (box && target.bottom > box.bottom + 1) setExpanded(true)
  }

  const clamped = !settled && !animating && overflowing
  const masked = overflowing && (!settled || animating)
  return (
    <div
      {...props}
      ref={root}
      onFocusCapture={onFocusCapture}
      className={cn(
        'grid min-w-0 justify-items-start gap-2 text-sm leading-body tracking-body text-ink-2',
        className,
      )}
      style={{ ...style, '--expandable-text-lines': lines } as CSSProperties}
    >
      <motion.div
        ref={content}
        id={contentId}
        className="relative w-full min-w-0 overflow-hidden wrap-anywhere data-clamped:max-h-[calc(var(--expandable-text-lines)*1lh)]"
        data-clamped={clamped ? '' : undefined}
        style={{
          height,
          WebkitMaskImage: masked ? maskImage : 'none',
          maskImage: masked ? maskImage : 'none',
        }}
      >
        {/* Exactly `lines` lines tall in the text's own line height; measured to decide whether the toggle is needed. */}
        <span
          ref={probe}
          className="pointer-events-none invisible absolute top-0 left-0 h-[calc(var(--expandable-text-lines)*1lh)] w-0"
          aria-hidden="true"
        />
        <div ref={inner} className="*:first:mt-0 *:last:mb-0 [&_p]:m-0 [&_p]:mb-[.75em]">
          {children}
        </div>
      </motion.div>
      {overflowing && (
        <button
          type="button"
          className="-ml-0.5 inline-flex min-h-7 cursor-pointer items-center gap-1 rounded-button border-0 bg-transparent px-0.5 font-medium text-ink transition-[color] duration-fast ease-standard [-webkit-tap-highlight-color:transparent] hover:text-ink-2 active:text-ink-3 motion-reduce:transition-none"
          aria-expanded={expanded}
          aria-controls={contentId}
          onClick={() => setExpanded(!expanded)}
        >
          {/* Both labels share one grid cell, so the button keeps the wider width and the chevron never jumps as they crossfade. */}
          <span className="inline-grid justify-items-start">
            <span
              className={label}
              data-active={!expanded || undefined}
              aria-hidden={expanded || undefined}
            >
              {moreLabel}
            </span>
            <span
              className={cn(label, 'not-data-active:transform-[translateY(4px)]')}
              data-active={expanded || undefined}
              aria-hidden={!expanded || undefined}
            >
              {lessLabel}
            </span>
          </span>
          <motion.span className="inline-flex text-ink-3" aria-hidden="true" style={{ rotate }}>
            <ChevronDown width={16} height={16} strokeWidth={1.75} />
          </motion.span>
        </button>
      )}
    </div>
  )
}

export default ExpandableText
