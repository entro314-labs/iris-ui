'use client'

import { Mic, X } from 'lucide-react'
import { useReducedMotion } from 'motion/react'
import { useEffect, useRef, useState } from 'react'
import type { PointerEvent as ReactPointerEvent } from 'react'

import { cn } from '@/lib/utils'

export interface VoiceInputProps {
  /** Called when recording starts. */
  onStart?: () => void
  /** Called when a recording ends normally, with the audio when the component recorded it. */
  onStop?: (audio: Blob | null) => void
  /** Called when the recording is cancelled; nothing should be sent. */
  onCancel?: () => void
  /** The transcript so far, from your speech service, shown under the waveform. */
  transcript?: string
  /**
   * Input levels from 0 to 1, newest last, when your own audio pipeline measures them. Left out,
   * the component opens the microphone on press and measures it itself.
   */
  levels?: number[]
  /** Shows the recording state, for when `levels` come from outside. */
  recording?: boolean
  /** Seconds recorded, for when the recording runs outside. Counted here otherwise. */
  elapsed?: number
  label?: string
  className?: string
}

const BARS = 32
const CANCEL_DISTANCE = 80

/**
 * Push to talk: hold the button to record, release to send, slide left or press Escape to cancel.
 * While recording, a live waveform and a timer show it is listening, and the transcript appears
 * under them. With the keyboard, Enter or Space starts and stops. Under reduced motion the waveform
 * becomes a single level bar.
 */
export function VoiceInput({
  onStart,
  onStop,
  onCancel,
  transcript,
  levels: levelsProp,
  recording: recordingProp,
  elapsed,
  label = 'Hold to talk',
  className,
}: VoiceInputProps) {
  const reduced = useReducedMotion()
  const [innerRecording, setInnerRecording] = useState(false)
  const recording = recordingProp ?? innerRecording
  const [measured, setMeasured] = useState<number[]>([])
  const levels = levelsProp ?? measured
  const [seconds, setSeconds] = useState(0)
  const [cancelling, setCancelling] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const startX = useRef(0)
  const media = useRef<{
    stream: MediaStream
    context: AudioContext
    recorder: MediaRecorder | null
    chunks: Blob[]
    frame: number
  } | null>(null)

  const release = () => {
    const current = media.current
    media.current = null
    if (!current) return
    cancelAnimationFrame(current.frame)
    for (const track of current.stream.getTracks()) track.stop()
    void current.context.close()
  }
  useEffect(() => release, [])

  // A new recording starts its clock at zero, adjusted during render rather than in an effect.
  const [wasRecording, setWasRecording] = useState(recording)
  if (wasRecording !== recording) {
    setWasRecording(recording)
    setSeconds(0)
  }
  useEffect(() => {
    if (!recording) return
    const timer = window.setInterval(() => setSeconds((value) => value + 1), 1000)
    return () => window.clearInterval(timer)
  }, [recording])

  const start = async () => {
    if (recording) return
    setError(null)
    setCancelling(false)
    if (levelsProp === undefined) {
      try {
        const stream = await navigator.mediaDevices.getUserMedia({ audio: true })
        const context = new AudioContext()
        const analyser = context.createAnalyser()
        analyser.fftSize = 512
        context.createMediaStreamSource(stream).connect(analyser)
        const samples = new Uint8Array(analyser.fftSize)
        const recorder = typeof MediaRecorder === 'undefined' ? null : new MediaRecorder(stream)
        const chunks: Blob[] = []
        recorder?.addEventListener('dataavailable', (event) => chunks.push(event.data))
        recorder?.start()
        media.current = { stream, context, recorder, chunks, frame: 0 }
        let last = 0
        const tick = (time: number) => {
          if (!media.current) return
          if (time - last > 50) {
            last = time
            analyser.getByteTimeDomainData(samples)
            let sum = 0
            for (const sample of samples) sum += ((sample - 128) / 128) ** 2
            // Root mean square, lifted so speech fills the bar.
            const level = Math.min(1, Math.sqrt(sum / samples.length) * 4)
            setMeasured((current) => [...current.slice(-(BARS - 1)), level])
          }
          media.current.frame = requestAnimationFrame(tick)
        }
        media.current.frame = requestAnimationFrame(tick)
      } catch (err) {
        setError(
          err instanceof DOMException && err.name === 'NotAllowedError'
            ? 'Microphone blocked. Allow it for this site to talk.'
            : 'No microphone was found.',
        )
        return
      }
    }
    setMeasured([])
    setInnerRecording(true)
    onStart?.()
  }

  const finish = (cancel: boolean) => {
    if (!recording) return
    setInnerRecording(false)
    setCancelling(false)
    const current = media.current
    if (cancel) {
      release()
      onCancel?.()
      return
    }
    if (current?.recorder && current.recorder.state !== 'inactive') {
      current.recorder.addEventListener(
        'stop',
        () => onStop?.(new Blob(current.chunks, { type: current.recorder?.mimeType })),
        { once: true },
      )
      current.recorder.stop()
      release()
    } else {
      release()
      onStop?.(null)
    }
  }

  // Escape cancels while recording, wherever focus is.
  useEffect(() => {
    if (!recording) return
    const onKey = (event: KeyboardEvent) => {
      if (event.key === 'Escape') finish(true)
    }
    document.addEventListener('keydown', onKey)
    return () => document.removeEventListener('keydown', onKey)
  })

  const onPointerDown = (event: ReactPointerEvent<HTMLButtonElement>) => {
    if (event.button !== 0) return
    event.currentTarget.setPointerCapture(event.pointerId)
    startX.current = event.clientX
    void start()
  }
  const onPointerMove = (event: ReactPointerEvent<HTMLButtonElement>) => {
    if (recording) setCancelling(startX.current - event.clientX > CANCEL_DISTANCE)
  }
  const onPointerUp = () => finish(cancelling)

  const latest = levels.at(-1) ?? 0
  const bars = Array.from({ length: BARS }, (_, index) => levels[levels.length - BARS + index] ?? 0)
  const shownSeconds = Math.floor(elapsed ?? seconds)
  const time = `${Math.floor(shownSeconds / 60)}:${String(shownSeconds % 60).padStart(2, '0')}`

  return (
    <div className={cn('grid min-w-0 gap-2 font-body text-ink', className)}>
      <div className="flex min-h-12 items-center gap-3">
        <button
          type="button"
          aria-pressed={recording}
          aria-label={recording ? 'Stop and send' : label}
          onPointerDown={onPointerDown}
          onPointerMove={onPointerMove}
          onPointerUp={onPointerUp}
          onPointerCancel={() => finish(true)}
          onKeyDown={(event) => {
            if (event.key !== 'Enter' && event.key !== ' ') return
            event.preventDefault()
            if (event.repeat) return
            if (recording) finish(false)
            else void start()
          }}
          className={cn(
            'grid size-12 flex-none cursor-pointer touch-none place-items-center rounded-button border-0 transition-[background-color,color,scale] duration-fast ease-standard select-none motion-reduce:transition-none',
            recording
              ? cancelling
                ? 'bg-red text-on-status'
                : 'scale-105 bg-accent text-on-accent motion-reduce:scale-100'
              : 'bg-hover text-ink hover:bg-hover-2',
          )}
        >
          {cancelling ? (
            <X size={20} strokeWidth={2} aria-hidden="true" />
          ) : (
            <Mic size={20} strokeWidth={2} aria-hidden="true" />
          )}
        </button>
        {recording ? (
          <>
            {reduced ? (
              <span
                className="h-2 min-w-0 flex-1 overflow-hidden rounded-full bg-hover"
                aria-hidden="true"
              >
                <span
                  className="block h-full rounded-full bg-accent"
                  style={{ width: `${Math.round(latest * 100)}%` }}
                />
              </span>
            ) : (
              <span className="flex h-8 min-w-0 flex-1 items-center gap-[3px]" aria-hidden="true">
                {bars.map((level, index) => (
                  <span
                    // Bars are positions in the trace, not items.
                    // oxlint-disable-next-line react/no-array-index-key
                    key={index}
                    className={cn(
                      'w-[3px] flex-none rounded-full',
                      cancelling ? 'bg-red' : 'bg-accent',
                    )}
                    style={{
                      height: `${Math.max(12, level * 100)}%`,
                      opacity: 0.35 + level * 0.65,
                    }}
                  />
                ))}
              </span>
            )}
            <span className="flex-none text-sm text-ink-2 tabular-nums" aria-hidden="true">
              {time}
            </span>
          </>
        ) : (
          <span className="text-sm text-ink-2">{label}</span>
        )}
      </div>
      <p className="m-0 min-h-5 text-xs leading-body text-ink-2" role="status">
        {error ??
          (recording
            ? cancelling
              ? 'Release to cancel.'
              : `Recording ${time}. Release to send, slide left or press Escape to cancel.`
            : '')}
      </p>
      {transcript ? (
        <p
          className="m-0 rounded-control bg-inset px-3 py-2 text-sm leading-body text-ink"
          aria-live="polite"
        >
          {transcript}
        </p>
      ) : null}
    </div>
  )
}

export default VoiceInput
