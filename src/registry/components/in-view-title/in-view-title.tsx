'use client'
import { motion, useInView, useReducedMotion } from 'motion/react'
import type { Transition } from 'motion/react'
import { Fragment, useEffect, useRef, useState, useSyncExternalStore } from 'react'

import { motionTokens } from '@/lib/motion-tokens'
import { cn } from '@/lib/utils'

export type InViewTitleVariant = 'word' | 'line' | 'blur' | 'tracking' | 'wipe'
/**
 * A section title that reveals itself once it scrolls into view. `blur` sharpens word by word and
 * suits most headings; `word` and `line` rise out of a clip for editorial pages; `tracking` opens
 * tight letter spacing; `wipe` uncovers the title from left to right through a soft edge. Pass
 * `lines` to set the breaks for `line`, and `once={false}` to replay on every entry. Titles that
 * are already above the viewport show immediately, and server rendered titles appear on their own
 * if scripts are slow.
 */
export interface InViewTitleProps {
  text: string
  variant?: InViewTitleVariant
  as?: 'h1' | 'h2' | 'h3'
  lines?: string[]
  className?: string
  id?: string
  once?: boolean
}
const subscribeHydration = () => () => {}
const clientSnapshot = () => true
const serverSnapshot = () => false
/**
 * Matches the delay of the stylesheet fallback: when scripts arrive later than this, the fallback
 * has already shown the title, so it stays put instead of animating again.
 */
const FALLBACK_MS = 2400
const lateBoot = typeof window !== 'undefined' && performance.now() > FALLBACK_MS
const enter = [...motionTokens.ease.enter] as [number, number, number, number]
const standard = [...motionTokens.ease.standard] as [number, number, number, number]
/** Horizontal distance each letter travels per step from its word's center in the tracking variant. */
const TRACK_EM = 0.06
/** Every moving part: reduced motion pins it at rest, whatever motion has written inline. */
const PART =
  'motion-reduce:opacity-100! motion-reduce:transform-none! motion-reduce:filter-none! motion-reduce:mask-none!'
/**
 * Server rendered titles start hidden. If scripts have not taken over after 2.4s, show them anyway;
 * the class is dropped on hydration.
 */
const PENDING = 'animate-in-view-title-settle motion-reduce:animate-none'
/**
 * Clips hide the rise; padding with matching negative margins leaves room for descenders and blur
 * without changing layout.
 */
const CLIP =
  'inline-block overflow-hidden align-top mx-[-0.14em] mt-[-0.08em] mb-[-0.2em] px-[.14em] pt-[.08em] pb-[.2em]'
const LINE_CLIP =
  'block overflow-hidden mx-[-0.12em] mt-[-0.06em] mb-[-0.18em] px-[.12em] pt-[.06em] pb-[.18em]'
/**
 * The wipe mask is 2.3 times the title's width with a feathered middle, so the soft edge sits fully
 * outside the title at both ends of the sweep. Padding with matching negative margins keeps
 * descenders and overhangs inside the masked box without changing layout.
 */
const WIPE =
  // tokens-allow: mask alpha gradient, only its alpha is read
  'mx-[-0.12em] mt-[-0.1em] mb-[-0.22em] px-[.12em] pt-[.1em] pb-[.22em] mask-[linear-gradient(90deg,#000_44%,transparent_56%)] mask-size-[230%_100%] mask-no-repeat mask-position-[var(--wipe,0%)_0]'

/**
 * Transform settles longest, blur clears sooner, and opacity leads, so text is readable before it
 * has fully arrived. Hiding is a quick fade with no stagger.
 */
function reveal(instant: boolean, visible: boolean, delay: number, settle = 0.8): Transition {
  if (instant) return { duration: 0 }
  if (!visible) return { duration: motionTokens.duration.exit, ease: standard }
  const track = (duration: number, ease = enter) => ({ duration, delay, ease })
  return {
    y: track(settle),
    x: track(settle),
    '--wipe': track(settle, standard),
    filter: track(settle * 0.78),
    opacity: track(settle * 0.56, standard),
  }
}

export function InViewTitle({
  text,
  variant = 'blur',
  as = 'h2',
  lines,
  className,
  id,
  once = true,
}: InViewTitleProps) {
  const ref = useRef<HTMLDivElement>(null)
  const inView = useInView(ref, { once, amount: 0.45 })
  const [passed, setPassed] = useState(false)
  useEffect(() => {
    if (inView || passed) return
    const revealPassedTitle = () => {
      if (ref.current && ref.current.getBoundingClientRect().top < 0) setPassed(true)
    }
    revealPassedTitle()
    window.addEventListener('scroll', revealPassedTitle, { passive: true })
    return () => window.removeEventListener('scroll', revealPassedTitle)
  }, [inView, passed])
  const prefersReduced = useReducedMotion()
  const hydrated = useSyncExternalStore(subscribeHydration, clientSnapshot, serverSnapshot)
  const [serverRendered] = useState(!hydrated)
  const reduced = hydrated && prefersReduced
  const late = hydrated && serverRendered && lateBoot
  const visible = reduced || late || inView || passed
  const instant = reduced || late
  const Tag = as
  const wrapperClass = cn('min-w-0 text-ink', className)
  const part = (...extra: string[]) => cn(...extra, PART, !hydrated && PENDING)
  const words = text.split(' ').filter(Boolean)
  const step = Math.min(motionTokens.stagger.word * 1.5, 0.4 / Math.max(words.length, 1))

  if (variant === 'word')
    return (
      <div ref={ref} className={wrapperClass}>
        <Tag id={id} aria-label={text}>
          {words.map((word, index) => (
            <Fragment key={`${word}-${index}`}>
              <span className={CLIP} aria-hidden="true">
                <motion.span
                  className={part('inline-block')}
                  initial={false}
                  animate={visible ? { y: '0em', opacity: 1 } : { y: '0.9em', opacity: 0 }}
                  transition={reveal(instant, visible, index * step)}
                >
                  {word}
                </motion.span>
              </span>
              {index < words.length - 1 ? ' ' : null}
            </Fragment>
          ))}
        </Tag>
      </div>
    )
  if (variant === 'line') {
    const titleLines = lines?.length ? lines : [text]
    return (
      <div ref={ref} className={wrapperClass}>
        <Tag id={id} aria-label={text}>
          {titleLines.map((line, index) => (
            <span className={LINE_CLIP} aria-hidden="true" key={`${line}-${index}`}>
              <motion.span
                className={part('inline-block')}
                initial={false}
                animate={visible ? { y: '0%', opacity: 1 } : { y: '112%', opacity: 0 }}
                transition={reveal(instant, visible, index * motionTokens.stagger.line, 0.86)}
              >
                {line}
              </motion.span>
            </span>
          ))}
        </Tag>
      </div>
    )
  }
  if (variant === 'blur')
    return (
      <div ref={ref} className={wrapperClass}>
        <Tag id={id} aria-label={text}>
          {words.map((word, index) => (
            <Fragment key={`${word}-${index}`}>
              <motion.span
                className={part('inline-block')}
                aria-hidden="true"
                initial={false}
                animate={
                  visible
                    ? { opacity: 1, y: '0em', filter: 'blur(0px)' }
                    : { opacity: 0, y: '0.2em', filter: `blur(${motionTokens.blur.text}px)` }
                }
                transition={reveal(instant, visible, index * step)}
              >
                {word}
              </motion.span>
              {index < words.length - 1 ? ' ' : null}
            </Fragment>
          ))}
        </Tag>
      </div>
    )
  if (variant === 'tracking')
    return (
      <div ref={ref} className={wrapperClass}>
        <Tag id={id} aria-label={text}>
          {words.map((word, index) => {
            const letters = Array.from(word)
            const center = (letters.length - 1) / 2
            const delay = index * motionTokens.stagger.char * 2
            return (
              <Fragment key={`${word}-${index}`}>
                <motion.span
                  className={part('inline-block whitespace-nowrap')}
                  aria-hidden="true"
                  initial={false}
                  animate={
                    visible
                      ? { opacity: 1, filter: 'blur(0px)' }
                      : { opacity: 0, filter: `blur(${motionTokens.blur.soft}px)` }
                  }
                  transition={reveal(instant, visible, delay, 0.9)}
                >
                  {letters.map((letter, letterIndex) => (
                    <motion.span
                      key={letterIndex}
                      className={part('inline-block')}
                      initial={false}
                      animate={{ x: visible ? '0em' : `${(center - letterIndex) * TRACK_EM}em` }}
                      transition={reveal(instant, visible, delay, 1)}
                    >
                      {letter}
                    </motion.span>
                  ))}
                </motion.span>
                {index < words.length - 1 ? ' ' : null}
              </Fragment>
            )
          })}
        </Tag>
      </div>
    )
  // A soft edged mask sweeps across the title instead of a hard clip, so no letter is ever cut mid stroke.
  return (
    <div ref={ref} className={wrapperClass}>
      <motion.div
        className={part(WIPE)}
        initial={false}
        animate={visible ? { '--wipe': '0%', x: '0em' } : { '--wipe': '100%', x: '-0.12em' }}
        transition={reveal(instant, visible, 0, 0.9)}
      >
        <Tag id={id}>{text}</Tag>
      </motion.div>
    </div>
  )
}

export default InViewTitle
