'use client'

import { motion, useInView, useReducedMotion } from 'motion/react'
import { useEffect, useMemo, useRef, useState } from 'react'

import { cn } from '@/lib/utils'

export interface TextTypeProps {
  /** One phrase, or several typed in turn. */
  text: string | string[]
  /** Milliseconds per typed character. */
  typingSpeed?: number
  /** Milliseconds per deleted character. */
  deletingSpeed?: number
  /** Milliseconds a finished phrase stays before it is deleted. */
  pauseDuration?: number
  /** Starts again from the first phrase after the last; when false, the last phrase stays. */
  loop?: boolean
  /** How the phrase goes: deleted one character at a time, or selected and then cleared at once. */
  deleteMode?: 'backspace' | 'select'
  /** Chance of a typo, from 0 to 1; each typo is noticed, backspaced and typed again. */
  mistakes?: number
  /** Shows the caret: solid while typing, blinking while it waits. */
  caret?: boolean
  /** The element rendered. */
  as?: 'span' | 'p' | 'div' | 'h1' | 'h2' | 'h3'
  className?: string
}

/** Keys next to each letter and digit on a QWERTY keyboard, the likely slips when typing it. */
const NEIGHBORS: Record<string, string> = {
  a: 'qwsz',
  b: 'vghn',
  c: 'xdfv',
  d: 'serfcx',
  e: 'wsdr',
  f: 'drtgvc',
  g: 'ftyhbv',
  h: 'gyujnb',
  i: 'ujko',
  j: 'huikmn',
  k: 'jiolm',
  l: 'kop',
  m: 'njk',
  n: 'bhjm',
  o: 'iklp',
  p: 'ol',
  q: 'wa',
  r: 'edft',
  s: 'awedxz',
  t: 'rfgy',
  u: 'yhji',
  v: 'cfgb',
  w: 'qase',
  x: 'zsdc',
  y: 'tghu',
  z: 'asx',
  0: '9p',
  1: '2q',
  2: '13w',
  3: '24e',
  4: '35r',
  5: '46t',
  6: '57y',
  7: '68u',
  8: '79i',
  9: '80o',
}

/** A neighbouring key for `char` in the same case, or null when it has none. */
function slipFor(char: string): string | null {
  const keys = NEIGHBORS[char.toLowerCase()]
  if (!keys) return null
  const pick = keys[Math.floor(Math.random() * keys.length)] ?? keys[0] ?? ''
  return char === char.toLowerCase() ? pick : pick.toUpperCase()
}

/** Splits into user-perceived characters, so accents and emoji sequences type as one keystroke. */
function graphemes(value: string): string[] {
  return Array.from(
    new Intl.Segmenter(undefined, { granularity: 'grapheme' }).segment(value),
    (part) => part.segment,
  )
}

interface Typo {
  /** The wrong keys to type, then remove. */
  plan: string[]
  /** How many of them show now. */
  shown: number
  /** True once the slip has been noticed and is being backspaced. */
  fixing: boolean
}

/*
 * Human typing timings, kept as literals: a typo is noticed after 260–580 ms, the fix pauses
 * 90–230 ms before typing on, and a selection holds for eight deletion steps (at least 160 ms).
 */
const NOTICE_MS = [260, 320] as const
const RESUME_MS = [90, 140] as const
const SELECT_HOLD_STEPS = 8

/**
 * Types a phrase character by character, holds it, deletes it and types the next, with an accent
 * caret. Screen readers get each whole phrase, never single keystrokes; reduced motion swaps whole
 * phrases after the same pause.
 */
export function TextType({
  text,
  typingSpeed = 50,
  deletingSpeed = 30,
  pauseDuration = 2000,
  loop = true,
  deleteMode = 'backspace',
  mistakes = 0,
  caret = true,
  as = 'span',
  className,
}: TextTypeProps) {
  const phrases = typeof text === 'string' ? [text] : text
  const root = useRef<HTMLSpanElement>(null)
  const inView = useInView(root, { once: true, amount: 0.1 })
  const reduced = !!useReducedMotion()
  const [index, setIndex] = useState(0)
  const [count, setCount] = useState(0)
  const [deleting, setDeleting] = useState(false)
  const [selected, setSelected] = useState(false)
  const [typo, setTypo] = useState<Typo | null>(null)
  const lastSlip = useRef(-1)

  const phrase = phrases[index % Math.max(1, phrases.length)] ?? ''
  const chars = useMemo(() => graphemes(phrase), [phrase])
  const total = chars.length
  const shown = Math.min(count, total)
  const hasNext = loop || index < phrases.length - 1

  useEffect(() => {
    if (!inView) return
    let timer = 0
    const wait = (ms: number, next: () => void) => {
      timer = window.setTimeout(next, ms)
    }

    if (reduced) {
      if (typo || deleting || selected)
        wait(0, () => {
          setTypo(null)
          setDeleting(false)
          setSelected(false)
        })
      else if (shown < total) wait(0, () => setCount(total))
      else if (hasNext && phrases.length > 1)
        wait(pauseDuration, () => {
          setIndex((index + 1) % phrases.length)
          setCount(0)
        })
      return () => window.clearTimeout(timer)
    }

    if (typo) {
      if (!typo.fixing && typo.shown < typo.plan.length)
        wait(typingSpeed, () => setTypo({ ...typo, shown: typo.shown + 1 }))
      else if (!typo.fixing)
        wait(NOTICE_MS[0] + Math.random() * NOTICE_MS[1], () => setTypo({ ...typo, fixing: true }))
      else if (typo.shown > 0)
        wait(Math.max(45, deletingSpeed), () => setTypo({ ...typo, shown: typo.shown - 1 }))
      else wait(RESUME_MS[0] + Math.random() * RESUME_MS[1], () => setTypo(null))
    } else if (!deleting && shown < total) {
      const next = chars[shown] ?? ''
      const slip = mistakes > 0 && shown > 0 && lastSlip.current !== shown ? slipFor(next) : null
      if (slip && Math.random() < Math.min(1, mistakes) * 0.16) {
        lastSlip.current = shown
        const plan = [slip]
        const follow = chars[shown + 1]
        if (follow?.trim() && Math.random() < 0.4) plan.push(follow)
        wait(typingSpeed, () => setTypo({ plan, shown: 1, fixing: false }))
      } else wait(typingSpeed, () => setCount(shown + 1))
    } else if (!deleting) {
      if (hasNext) wait(pauseDuration, () => setDeleting(true))
    } else if (shown > 0 && deleteMode === 'select') {
      if (!selected) wait(deletingSpeed, () => setSelected(true))
      else
        wait(Math.max(160, deletingSpeed * SELECT_HOLD_STEPS), () => {
          setSelected(false)
          setCount(0)
        })
    } else if (shown > 0) {
      wait(deletingSpeed, () => setCount(shown - 1))
    } else {
      wait(0, () => {
        lastSlip.current = -1
        setDeleting(false)
        setIndex((index + 1) % Math.max(1, phrases.length))
      })
    }
    return () => window.clearTimeout(timer)
  }, [
    inView,
    reduced,
    typo,
    deleting,
    selected,
    shown,
    total,
    chars,
    index,
    phrases.length,
    hasNext,
    mistakes,
    typingSpeed,
    deletingSpeed,
    pauseDuration,
    deleteMode,
  ])

  const typing = !reduced && (shown < total || deleting || typo !== null)
  const Tag = as

  return (
    <Tag className={cn('whitespace-pre-wrap', className)}>
      <span className="sr-only">{phrase}</span>
      <span ref={root} aria-hidden="true">
        <span className={cn(selected && 'bg-accent-tint')}>{chars.slice(0, shown).join('')}</span>
        {typo ? typo.plan.slice(0, typo.shown).join('') : null}
        {caret ? (
          <motion.span
            className="ml-px inline-block h-[1.05em] w-0.5 translate-y-[-0.05em] rounded-mark bg-accent align-text-bottom"
            animate={{ opacity: typing || reduced ? 1 : [1, 1, 0, 0] }}
            transition={
              typing || reduced
                ? { duration: 0 }
                : { duration: 1, times: [0, 0.5, 0.5, 1], repeat: Infinity, ease: 'linear' }
            }
          />
        ) : null}
      </span>
    </Tag>
  )
}

export default TextType
