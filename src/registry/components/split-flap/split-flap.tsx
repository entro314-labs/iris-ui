'use client'

import { motion, useReducedMotion } from 'motion/react'
import type { TargetAndTransition, Transition } from 'motion/react'
import { useEffect, useMemo, useRef, useState } from 'react'
import type { HTMLAttributes } from 'react'

import { motionTokens } from '@/lib/motion-tokens'
import { cn } from '@/lib/utils'

export interface SplitFlapProps extends Omit<HTMLAttributes<HTMLDivElement>, 'children'> {
  /**
   * What the board shows. One entry stays up and flips to each new value you pass; several cycle in
   * order, each held for `hold` seconds. The board sets them in capitals.
   */
  words: string[]
  /** Seconds each entry stays up before the next one flips in. */
  hold?: number
  /** Characters a tile shuffles through before it lands. */
  charset?: 'alpha' | 'alphanumeric' | 'numeric'
  /** How many random characters a tile shows before its own; 0 flips straight to it. */
  flips?: number
  /** Number of tiles. Defaults to the longest entry; shorter entries are padded with blanks. */
  length?: number
  /** Where shorter entries sit on the board. */
  align?: 'start' | 'center' | 'end'
  /** Flips the first entry in from blank tiles on mount. */
  intro?: boolean
  /** Announce each new entry politely to screen readers, once, when it starts to flip. */
  announce?: boolean
}

const CHARSETS = {
  alpha: 'ABCDEFGHIJKLMNOPQRSTUVWXYZ',
  alphanumeric: 'ABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789',
  numeric: '0123456789',
} as const
/** One flap fall in seconds: a real board's flap is that quick, so this stays a literal. */
const FLIP = 0.12
/** Seconds between neighbouring tiles starting, left to right. */
const STAGGER = 0.06

interface Tile {
  /** The character on the lower half and on the falling flap. */
  current: string
  /** The character the flap reveals. */
  next: string
  flipping: boolean
  /** Counts flips, so each flap remounts and plays its fall again. */
  tick: number
}

const pad = (phrase: string, width: number, align: SplitFlapProps['align']) => {
  const safe = phrase.toUpperCase().slice(0, width)
  if (align === 'end') return safe.padStart(width, ' ')
  if (align === 'center')
    return safe
      .padStart(safe.length + Math.floor((width - safe.length) / 2), ' ')
      .padEnd(width, ' ')
  return safe.padEnd(width, ' ')
}

const tilesOf = (phrase: string): Tile[] =>
  Array.from(phrase, (char) => ({ current: char, next: char, flipping: false, tick: 0 }))

const glyph = (char: string) => (char === ' ' ? ' ' : char)

/**
 * A split-flap board for short text: departure-board tiles that shuffle through characters and land
 * one after another, left to right. Screen readers get the entry itself, never the flips. Reduced
 * motion swaps entries without flipping.
 */
export function SplitFlap({
  words,
  hold = 2.4,
  charset = 'alphanumeric',
  flips = 8,
  length,
  align = 'start',
  intro = true,
  announce = false,
  className,
  ...props
}: SplitFlapProps) {
  const reduced = !!useReducedMotion()
  // A key that stays the same while the entries do, so a new array with the same words doesn't restart the board.
  const key = words.join('\u001F')
  const phrases = useMemo(() => key.split('\u001F'), [key])
  const width = Math.max(1, length ?? 0, ...phrases.map((phrase) => phrase.length))
  const boards = useMemo(
    () => phrases.map((phrase) => pad(phrase, width, align)),
    [phrases, width, align],
  )

  const [tiles, setTiles] = useState(() => tilesOf(intro ? ' '.repeat(width) : boards[0]!))
  const [active, setActive] = useState(0)
  /** What the board reads once the current flips land. */
  const shown = useRef<string | null>(null)
  const index = useRef(0)
  const lastBoards = useRef(boards)

  useEffect(() => {
    let cancelled = false
    let timer = 0
    let frame = 0

    // Plans every tile's run of characters for one change, then steps them on animation frames.
    const flipTo = (target: string) => {
      const from = (shown.current ?? target).padEnd(target.length, ' ').slice(0, target.length)
      shown.current = target
      cancelAnimationFrame(frame)
      const plans = reduced
        ? []
        : Array.from(target, (char, i) => ({ i, char })).filter(({ i, char }) => from[i] !== char)
      if (!plans.length) {
        setTiles(tilesOf(target))
        return 0
      }
      const glyphs = CHARSETS[charset]
      const runs = plans.map(({ i, char }) => ({
        i,
        from: from[i]!,
        sequence: [
          ...Array.from(
            { length: flips },
            () => glyphs[Math.floor(Math.random() * glyphs.length)]!,
          ),
          char,
        ],
        start: i * STAGGER * 1000,
        step: -1,
        done: false,
      }))
      setTiles(tilesOf(from))
      const flipMs = FLIP * 1000
      const startedAt = performance.now()

      const tick = (now: number) => {
        if (cancelled) return
        const elapsed = now - startedAt
        const updates: Array<{ i: number; tile: Omit<Tile, 'tick'> }> = []
        let running = false
        for (const run of runs) {
          const local = elapsed - run.start
          if (local < 0) {
            running = true
            continue
          }
          const step = Math.floor(local / flipMs)
          if (step < run.sequence.length) {
            running = true
            if (step === run.step) continue
            run.step = step
            const current = step === 0 ? run.from : run.sequence[step - 1]!
            updates.push({ i: run.i, tile: { current, next: run.sequence[step]!, flipping: true } })
          } else if (!run.done) {
            run.done = true
            const char = run.sequence.at(-1)!
            updates.push({ i: run.i, tile: { current: char, next: char, flipping: false } })
          }
        }
        if (updates.length) {
          setTiles((previous) => {
            const next = [...previous]
            for (const { i, tile } of updates)
              next[i] = { ...tile, tick: (previous[i]?.tick ?? 0) + 1 }
            return next
          })
        }
        if (running) frame = requestAnimationFrame(tick)
      }
      frame = requestAnimationFrame(tick)
      return runs.reduce((max, run) => Math.max(max, run.start + run.sequence.length * flipMs), 0)
    }

    const show = (i: number) => {
      index.current = i
      setActive(i)
      return flipTo(boards[i]!)
    }

    const schedule = (delay: number) => {
      timer = window.setTimeout(() => {
        if (cancelled) return
        // A hidden tab keeps its place instead of flipping unseen.
        if (document.hidden) {
          schedule(hold * 1000)
          return
        }
        const duration = show((index.current + 1) % boards.length)
        schedule(hold * 1000 + duration)
      }, delay)
    }

    shown.current ??= intro ? ' '.repeat(width) : boards[0]!
    // New entries start from the first one; a restart for any other reason keeps the board's place.
    if (lastBoards.current !== boards || index.current >= boards.length) index.current = 0
    lastBoards.current = boards
    const duration = shown.current === boards[index.current] ? 0 : show(index.current)
    if (!duration) setTiles(tilesOf(shown.current))
    if (boards.length > 1) schedule(hold * 1000 + duration)

    return () => {
      cancelled = true
      window.clearTimeout(timer)
      cancelAnimationFrame(frame)
    }
  }, [boards, reduced, charset, flips, hold, intro, width])

  const half = FLIP / 2

  return (
    <div
      {...props}
      className={cn(
        'relative inline-flex items-center gap-[0.1em] font-code text-3xl leading-none font-semibold text-ink tabular-nums select-none',
        className,
      )}
    >
      <span className="sr-only" aria-live={announce ? 'polite' : undefined} aria-atomic="true">
        {phrases[active] ?? phrases[0]}
      </span>
      {tiles.map((tile, i) => (
        <span
          key={i}
          // tokens-allow: tile proportions are set in em so the board scales with its font size
          className="relative h-[1.3em] w-[0.86em] flex-none overflow-hidden rounded-chip shadow-hairline perspective-[8em]"
          aria-hidden="true"
        >
          <Half side="top" char={tile.flipping ? tile.next : tile.current} />
          <Half side="bottom" char={tile.current} />
          {tile.flipping ? (
            <>
              <Half
                key={`front-${tile.tick}`}
                side="top"
                char={tile.current}
                flap
                initial={{ rotateX: 0, filter: 'brightness(1)' }}
                animate={{ rotateX: -90, filter: 'brightness(0.7)' }}
                transition={{ duration: half, ease: [...motionTokens.ease.exit] }}
              />
              <Half
                key={`back-${tile.tick}`}
                side="bottom"
                char={tile.next}
                flap
                initial={{ rotateX: 90, filter: 'brightness(0.7)' }}
                animate={{ rotateX: 0, filter: 'brightness(1)' }}
                transition={{ duration: half, delay: half, ease: [...motionTokens.ease.enter] }}
              />
            </>
          ) : null}
          {/* The hinge between the two halves. */}
          <span className="absolute inset-x-0 top-1/2 z-20 h-px -translate-y-1/2 bg-line" />
        </span>
      ))}
    </div>
  )
}

interface HalfProps {
  side: 'top' | 'bottom'
  char: string
  /** A moving flap: hinged on the middle line and drawn above the still halves. */
  flap?: boolean
  initial?: TargetAndTransition
  animate?: TargetAndTransition
  transition?: Transition
}

/** One half of a tile, showing the top or bottom half of its character. */
function Half({ side, char, flap = false, initial, animate, transition }: HalfProps) {
  const top = side === 'top'
  return (
    <motion.span
      className={cn(
        'absolute inset-x-0 h-1/2 overflow-hidden backface-hidden',
        top ? 'top-0 bg-surface' : 'bottom-0 bg-inset',
        flap && (top ? 'z-10 origin-bottom' : 'z-10 origin-top'),
      )}
      initial={initial}
      animate={animate}
      transition={transition}
    >
      <span
        className={cn(
          'absolute inset-x-0 flex h-[200%] items-center justify-center',
          top ? 'top-0' : 'bottom-0',
        )}
      >
        {glyph(char)}
      </span>
    </motion.span>
  )
}

export default SplitFlap
