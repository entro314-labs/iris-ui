'use client'

import { ChevronDown, Pause, Play } from 'lucide-react'
import { AnimatePresence, motion, useReducedMotion } from 'motion/react'
import { useEffect, useId, useMemo, useRef, useState } from 'react'
import type { HTMLAttributes, PointerEvent as ReactPointerEvent } from 'react'

import { motionTokens } from '@/lib/motion-tokens'
import { cn } from '@/lib/utils'
import { Button } from '@/registry/components/button/button'
import { SlotText } from '@/registry/components/slot-text/slot-text'

export interface VoiceNoteWord {
  /** The word as written in the transcript. */
  word: string
  /** Second of the recording at which the word starts. */
  at: number
}

export interface VoiceNoteProps extends Omit<HTMLAttributes<HTMLDivElement>, 'children'> {
  /** The transcript, one entry per word in order, each with the second it is spoken at. */
  words: VoiceNoteWord[]
  /** Length of the recording in seconds. */
  duration: number
  /**
   * URL of the audio. Without it the playhead runs on its own clock against the word timings, so
   * the transcript still reads along.
   */
  src?: string
  /**
   * Loudness from 0 to 1 across the recording, at any resolution. Left out, the waveform is drawn
   * from the word timings: dots where words are spoken, flat in the pauses.
   */
  peaks?: number[]
  /** Whether the transcript starts open. */
  defaultTranscriptOpen?: boolean
  /** Names the player for assistive tech, such as who sent the note. */
  label?: string
}

const COLS = 38
const ROWS = 7
const RATES = [1, 1.5, 2]
const SEEK_STEP = 2
const time = (seconds: number) =>
  `${Math.floor(seconds / 60)}:${String(Math.floor(seconds % 60)).padStart(2, '0')}`
const fade = { duration: motionTokens.duration.instant }

/**
 * A recorded voice message: play and pause, a dot waveform that fills as it plays and scrubs under
 * the pointer or the arrow keys, a speed toggle, and a transcript whose words light up as they are
 * spoken.
 */
export function VoiceNote({
  words,
  duration,
  src,
  peaks: givenPeaks,
  defaultTranscriptOpen = true,
  label = 'Voice note',
  className,
  ...props
}: VoiceNoteProps) {
  const reduced = useReducedMotion()
  const transcriptId = useId()
  // The playhead runs in a ref every frame; state follows in tenths of a second, so the dots re-render only when they could change.
  const head = useRef(0)
  const [shown, setShown] = useState(0)
  const [playing, setPlaying] = useState(false)
  const [rate, setRate] = useState(1)
  const [reading, setReading] = useState(defaultTranscriptOpen)
  const [error, setError] = useState('')
  const audio = useRef<HTMLAudioElement | null>(null)
  const scrubbing = useRef(false)

  const show = (seconds: number) => {
    head.current = seconds
    setShown(seconds >= duration ? duration : Math.floor(seconds * 10) / 10)
  }

  const peaks = useMemo(() => {
    if (givenPeaks?.length)
      return Array.from(
        { length: COLS },
        (_, column) => givenPeaks[Math.floor((column / COLS) * givenPeaks.length)] ?? 0,
      )
    // No audio levels: a word is voiced for a short while after it starts, and the shape of each burst is a fixed
    // pattern seeded by the column and the word, so the same transcript always draws the same wave.
    return Array.from({ length: COLS }, (_, column) => {
      const at = ((column + 0.5) / COLS) * duration
      const current = words.findLast((word) => word.at <= at)
      if (!current) return 0.04
      const next = words.find((word) => word.at > at)
      const gap = next ? next.at - current.at : 1
      if (at - current.at >= Math.min(0.42, gap * 0.85)) return 0.04
      return (
        0.2 + 0.8 * Math.abs(Math.sin(column * 2.3 + current.word.length) * Math.cos(column * 0.7))
      )
    })
  }, [givenPeaks, duration, words])

  useEffect(() => {
    if (!src) return
    const element = new Audio(src)
    audio.current = element
    element.onended = () => setPlaying(false)
    element.onerror = () => {
      setPlaying(false)
      setError('This recording could not be loaded.')
    }
    return () => {
      element.pause()
      element.onended = null
      element.onerror = null
      audio.current = null
    }
  }, [src])

  useEffect(() => {
    if (audio.current) audio.current.playbackRate = rate
  }, [rate])

  useEffect(() => {
    if (!playing) return
    let frame = 0
    let last = performance.now()
    const tick = (now: number) => {
      const elapsed = (now - last) / 1000
      last = now
      if (!scrubbing.current) {
        const next = Math.min(
          duration,
          audio.current ? audio.current.currentTime : head.current + elapsed * rate,
        )
        head.current = next
        setShown(next >= duration ? duration : Math.floor(next * 10) / 10)
        if (next >= duration) setPlaying(false)
      }
      frame = requestAnimationFrame(tick)
    }
    frame = requestAnimationFrame(tick)
    return () => cancelAnimationFrame(frame)
  }, [playing, rate, duration])

  const play = () => {
    const from = head.current >= duration ? 0 : head.current
    show(from)
    setError('')
    const element = audio.current
    if (element) {
      element.currentTime = from
      element.play().then(
        () => setPlaying(true),
        (err: unknown) => {
          setPlaying(false)
          setError(
            err instanceof DOMException && err.name === 'NotAllowedError'
              ? 'Playback was blocked. Press play again.'
              : 'This recording could not be played.',
          )
        },
      )
      return
    }
    setPlaying(true)
  }
  const pause = () => {
    audio.current?.pause()
    setPlaying(false)
  }
  const seek = (seconds: number) => {
    const to = Math.max(0, Math.min(duration, seconds))
    if (audio.current) audio.current.currentTime = to
    show(to)
  }
  const scrubTo = (event: ReactPointerEvent<HTMLDivElement>) => {
    const box = event.currentTarget.getBoundingClientRect()
    seek(((event.clientX - box.left) / Math.max(1, box.width)) * duration)
  }

  const played = duration > 0 ? shown / duration : 0
  const spoken = words.findLastIndex((word) => word.at <= shown + 0.05)

  return (
    <div
      role="group"
      aria-label={label}
      {...props}
      className={cn(
        'w-96 max-w-full min-w-0 rounded-card bg-surface p-3 font-body text-ink shadow-card',
        className,
      )}
    >
      <div className="flex items-center gap-3">
        <Button
          size="lg"
          aria-label={playing ? 'Pause' : 'Play'}
          onClick={playing ? pause : play}
          className="flex-none"
        >
          {playing ? (
            <Pause size={16} strokeWidth={2} aria-hidden="true" />
          ) : (
            <Play size={16} strokeWidth={2} className="translate-x-px" aria-hidden="true" />
          )}
        </Button>

        {/* One slider for pointer and keys: press or drag anywhere on the dots to scrub, arrows step two seconds. */}
        <div
          role="slider"
          tabIndex={0}
          aria-label="Playback position"
          aria-valuemin={0}
          aria-valuemax={Math.round(duration)}
          aria-valuenow={Math.round(shown)}
          aria-valuetext={`${time(shown)} of ${time(duration)}`}
          onKeyDown={(event) => {
            if (event.key === 'ArrowRight' || event.key === 'ArrowUp')
              seek(head.current + SEEK_STEP)
            else if (event.key === 'ArrowLeft' || event.key === 'ArrowDown')
              seek(head.current - SEEK_STEP)
            else if (event.key === 'Home') seek(0)
            else if (event.key === 'End') seek(duration)
            else return
            event.preventDefault()
          }}
          onPointerDown={(event) => {
            if (event.button !== 0) return
            event.currentTarget.setPointerCapture(event.pointerId)
            scrubbing.current = true
            scrubTo(event)
          }}
          onPointerMove={(event) => {
            if (scrubbing.current) scrubTo(event)
          }}
          onPointerUp={() => {
            scrubbing.current = false
          }}
          onPointerCancel={() => {
            scrubbing.current = false
          }}
          className="grid h-9 min-w-0 flex-1 cursor-pointer touch-pan-y content-center items-center justify-between gap-y-0.5 rounded-chip"
          style={{
            gridTemplateColumns: `repeat(${COLS}, 3px)`,
            gridTemplateRows: `repeat(${ROWS}, 3px)`,
            gridAutoFlow: 'column',
          }}
        >
          {/* Each column lights from the middle row out by its loudness; columns behind the playhead take the accent. */}
          {peaks.flatMap((peak, column) => {
            const reach = peak < 0.08 ? 0 : peak < 0.35 ? 1 : peak < 0.65 ? 2 : 3
            const done = (column + 0.5) / COLS <= played
            return Array.from({ length: ROWS }, (_, row) => {
              const lit = Math.abs(row - (ROWS - 1) / 2) <= reach
              return (
                <span
                  key={`${column}-${row}`}
                  className={cn(
                    'size-0.75 rounded-full transition-[background-color,opacity] duration-fast ease-standard motion-reduce:transition-none',
                    lit && done ? 'bg-accent' : 'bg-ink',
                    lit ? (done ? 'opacity-100' : 'opacity-28') : 'opacity-7',
                  )}
                />
              )
            })
          })}
        </div>

        <p
          className="m-0 flex min-w-18 flex-none justify-end text-xs leading-body tabular-nums"
          aria-hidden="true"
        >
          <SlotText value={time(shown)} spins={0} duration={0.3} stagger={0} align="end" />
          <span className="text-ink-2">&nbsp;/ {time(duration)}</span>
        </p>
      </div>

      <div className="mt-2 flex items-center gap-1 pl-13">
        <Button
          variant="secondary"
          size="xs"
          aria-label={`Playback speed ${rate}×`}
          onClick={() =>
            setRate((current) => RATES[(RATES.indexOf(current) + 1) % RATES.length] ?? 1)
          }
        >
          {`${rate}×`}
        </Button>
        <Button
          variant="ghost"
          size="xs"
          aria-expanded={reading}
          aria-controls={transcriptId}
          onClick={() => setReading((open) => !open)}
        >
          Transcript
          <motion.span
            className="flex"
            animate={{ rotate: reading ? 180 : 0 }}
            transition={reduced ? { duration: 0 } : motionTokens.spring.snappy}
          >
            <ChevronDown size={14} strokeWidth={2} aria-hidden="true" />
          </motion.span>
        </Button>
      </div>

      {error ? (
        <p className="m-0 pt-2 pl-13 text-xs leading-body text-red" role="alert">
          {error}
        </p>
      ) : null}

      <AnimatePresence initial={false}>
        {reading && (
          <motion.div
            key="transcript"
            id={transcriptId}
            className="overflow-hidden"
            initial={reduced ? { opacity: 0 } : { height: 0, opacity: 0 }}
            animate={{ height: 'auto', opacity: 1 }}
            exit={reduced ? { opacity: 0, transition: fade } : { height: 0, opacity: 0 }}
            transition={
              reduced
                ? fade
                : {
                    height: motionTokens.spring.smooth,
                    opacity: {
                      duration: motionTokens.duration.standard,
                      ease: [...motionTokens.ease.standard],
                    },
                  }
            }
          >
            {/* Spoken words take full ink as the playhead passes them; the rest wait in the secondary ink. */}
            <p className="m-0 pt-2.5 pr-3 pb-1.5 pl-13 text-sm leading-body">
              {words.map((word, index) => (
                <span
                  // Words are positions in the transcript; the same word can repeat.
                  // oxlint-disable-next-line react/no-array-index-key
                  key={index}
                  className={cn(
                    'transition-colors duration-fast ease-standard motion-reduce:transition-none',
                    index <= spoken ? 'text-ink' : 'text-ink-2',
                  )}
                >
                  {index > 0 && ' '}
                  {word.word}
                </span>
              ))}
            </p>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  )
}

export default VoiceNote
