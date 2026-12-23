'use client'

import { useEffect, useId, useLayoutEffect, useRef, useState } from 'react'
import type { CSSProperties, ReactNode } from 'react'

import { cn } from '@/lib/utils'
import { Button } from '@/registry/components/button/button'
import GlideMenu from '@/registry/components/glide-menu/glide-menu'

/* ─────────────────────────────────────────────────────────
 * APPROVAL CARD (human-in-the-loop)
 * One question at a time. The stack slides vertically as you
 * move between questions (the card's height animates to fit),
 * the step counter rolls like an odometer, and the footer has
 * a quiet Skip and an accent Continue (Enter in the free-text row).
 * Single-choice answers auto-advance; multi-select waits.
 * For one long question at a time (an interview), turn off
 * `autoAdvance`, keep typed words beside a pick with
 * `customAlongside`, and size the card with `size` and `className`.
 * ───────────────────────────────────────────────────────── */

export interface ApprovalQuestion {
  /** The question. A string, or your own markup for a long one. */
  q: ReactNode
  type: 'radio' | 'check'
  options: string[]
  /** A quieter line under the question, such as an example of what counts. */
  hint?: ReactNode
}

const QUESTIONS: ApprovalQuestion[] = [
  {
    q: 'Which story should I draft first?',
    type: 'radio',
    options: ['Greek bond yields', 'ECB rate signals', 'Ferry strike'],
  },
  {
    q: 'Which formats should I compose?',
    type: 'check',
    options: ['Quick brief', 'Full story', 'Digest block'],
  },
  {
    q: 'Who signs off before it runs?',
    type: 'radio',
    options: ['Desk editor', 'Managing editor', 'Editor-in-chief'],
  },
]

export interface ApprovalLabels {
  skip: string
  continue: string
  send: string
  customPlaceholder: string
  /** Names the typed answer's field for assistive technology. */
  customLabel: string
  sentMessage: string
  dismiss: string
  previous: string
  next: string
  open: string
  startOver: string
}

const DEFAULT_LABELS: ApprovalLabels = {
  skip: 'Skip',
  continue: 'Continue',
  send: 'Send',
  customPlaceholder: 'Something else…',
  customLabel: 'Custom answer',
  sentMessage: 'Answers sent',
  dismiss: 'Dismiss',
  previous: 'Previous question',
  next: 'Next question',
  open: 'Open approval',
  startOver: 'Start over',
}

// tokens-allow: the odometer roll is the counter's own timing
const ROLL_MS = 400
const SLIDE = 'var(--duration-standard) var(--ease-standard)'

/* odometer digits — each character that changes rolls up (or down) */
function RollingDigits({ value }: { value: string }) {
  const prevRef = useRef(value)
  const [oldVal, setOldVal] = useState(value)
  const [newVal, setNewVal] = useState(value)
  const [rolling, setRolling] = useState(false)
  const [shifted, setShifted] = useState(false)
  const [dir, setDir] = useState<'up' | 'down'>('up')

  useEffect(() => {
    if (prevRef.current === value) return
    const from = prevRef.current
    prevRef.current = value
    const fromN = Number.parseInt(from, 10)
    const toN = Number.parseInt(value, 10)
    setDir(Number.isFinite(fromN) && Number.isFinite(toN) && toN < fromN ? 'down' : 'up')
    setOldVal(from)
    setNewVal(value)
    setRolling(true)
    setShifted(false)

    let raf2 = 0
    const raf1 = requestAnimationFrame(() => {
      raf2 = requestAnimationFrame(() => setShifted(true))
    })
    const done = setTimeout(() => {
      setRolling(false)
      setOldVal(value)
      setShifted(false)
    }, ROLL_MS)

    return () => {
      cancelAnimationFrame(raf1)
      cancelAnimationFrame(raf2)
      clearTimeout(done)
    }
  }, [value])

  const chars = rolling ? newVal : oldVal

  return (
    <>
      {Array.from({ length: chars.length }, (_, i) => {
        const o = oldVal[i] ?? ''
        const n = chars[i] ?? ''
        if (!rolling || o === n) {
          return <span key={`${i}-${n}`}>{n}</span>
        }
        const top = dir === 'down' ? n : o
        const bottom = dir === 'down' ? o : n
        const restY = dir === 'down' ? '0' : '-1em'
        const startY = dir === 'down' ? '-1em' : '0'
        return (
          <span
            key={`${i}-${o}-${n}-${dir}`}
            style={{
              display: 'inline-block',
              position: 'relative',
              overflow: 'hidden',
              height: '1em',
              lineHeight: '1em',
              verticalAlign: '-0.05em',
            }}
          >
            <span
              style={{
                display: 'flex',
                flexDirection: 'column',
                // tokens-allow: the odometer roll is the counter's own timing
                transition: 'transform 350ms cubic-bezier(0.4, 0, 0.2, 1)',
                transform: `translateY(${shifted ? restY : startY})`,
              }}
            >
              <span style={{ height: '1em', lineHeight: '1em' }}>{top}</span>
              <span style={{ height: '1em', lineHeight: '1em' }}>{bottom}</span>
            </span>
          </span>
        )
      })}
    </>
  )
}

function Ico({ path, size = 14, sw = 2 }: { path: ReactNode; size?: number; sw?: number }) {
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth={sw}
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden
    >
      {path}
    </svg>
  )
}

export interface ApprovalCardProps {
  questions?: ApprovalQuestion[]
  labels?: Partial<ApprovalLabels>
  /**
   * Called on send with the options picked for each question, by index, and with what was typed for
   * each.
   */
  onSubmitted?: (answers: Record<number, number[]>, custom: Record<number, string>) => void
  onAnswerChange?: (questionIndex: number, answer: number[]) => void
  resettable?: boolean
  /** A single choice moves on by itself after a beat. Turn it off to wait for the button. */
  autoAdvance?: boolean
  /**
   * Keeps what was typed beside a picked option, as one answer made of both. By default typing
   * replaces a single choice, and choosing clears what was typed.
   */
  customAlongside?: boolean
  /**
   * The typed answer as a field that grows over several lines: Enter adds a line, ⌘ or Ctrl with
   * Enter sends.
   */
  customMultiline?: boolean
  /**
   * The row for a typed answer. Turn it off when only the listed options count, as on a form with a
   * fixed set of answers.
   */
  customAnswer?: boolean
  /** Holds Send until every question has an answer, whichever way people step through them. */
  requireAll?: boolean
  /** The close button in the corner. */
  dismissible?: boolean
  /** The quiet Skip beside the main button. */
  skippable?: boolean
  /** Shows the main button busy and holds every control, while the caller sends the answers on. */
  submitting?: boolean
  /**
   * After sending, the card gives way to a short "sent" line. Turn it off when the caller shows
   * what follows.
   */
  confirmation?: boolean
  /**
   * The counter's text in place of "1 / 3", such as a place in a longer run. It rolls when it
   * changes.
   */
  counter?: string
  /**
   * `lg` sets the question and its options at reading size, for a card that is the page's main
   * thing.
   */
  size?: 'md' | 'lg'
  /** Sizes the card; it is 320px wide at most by default. */
  className?: string
  variant?: string
}

export default function ApprovalCard({
  questions = QUESTIONS,
  labels,
  onSubmitted,
  onAnswerChange,
  resettable = true,
  autoAdvance = true,
  customAlongside = false,
  customMultiline = false,
  customAnswer = true,
  requireAll = false,
  dismissible = true,
  skippable = true,
  submitting = false,
  confirmation = true,
  counter,
  size = 'md',
  className,
}: ApprovalCardProps = {}) {
  const t = { ...DEFAULT_LABELS, ...labels }
  const lg = size === 'lg'
  const [qi, setQi] = useState(0)
  const [answers, setAnswers] = useState<Record<number, number[]>>({})
  const [custom, setCustom] = useState<Record<number, string>>({})
  const [sent, setSent] = useState(false)
  const [open, setOpen] = useState(true)
  const id = useId()

  const advanceTimer = useRef<ReturnType<typeof setTimeout> | null>(null)
  const questionRefs = useRef<Array<HTMLDivElement | null>>([])
  const measured = useRef(false)
  const [viewportH, setViewportH] = useState<number | undefined>(undefined)
  const [trackY, setTrackY] = useState(0)
  const [animate, setAnimate] = useState(false)
  // Until the first question is measured, render only the active one so the
  // initial (and SSR) height is Q1's height — not all questions stacked, which
  // would flash to full height and then shrink on mount.
  const [ready, setReady] = useState(false)

  const last = qi === questions.length - 1
  const answered = (index: number) =>
    (answers[index] ?? []).length > 0 || Boolean(custom[index]?.trim())
  const hasAnswer = answered(qi)
  const canAdvance = hasAnswer && !(last && requireAll && !questions.every((_, i) => answered(i)))

  const sync = (withAnim: boolean) => {
    const item = questionRefs.current[qi]
    if (!item) return
    const reduce = window?.matchMedia?.('(prefers-reduced-motion: reduce)')?.matches
    setViewportH(item.offsetHeight)
    setTrackY(item.offsetTop)
    setAnimate(withAnim && !reduce)
  }

  useLayoutEffect(() => {
    const withAnim = measured.current
    measured.current = true
    sync(withAnim)
    // oxlint-disable-next-line react/set-state-in-effect -- the viewport height is measured from the DOM before paint, so it cannot be derived during render
    setReady(true)
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [qi, answers, custom, open, sent])

  useEffect(() => {
    const id = requestAnimationFrame(() => sync(measured.current))
    return () => cancelAnimationFrame(id)
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [qi])

  // Focus follows the question: a control of the one that left is hidden, so it cannot keep it.
  const shownQi = useRef(qi)
  useEffect(() => {
    const left = questionRefs.current[shownQi.current]
    if (shownQi.current !== qi && left?.contains(document.activeElement))
      questionRefs.current[qi]?.focus({ preventScroll: true })
    shownQi.current = qi
  }, [qi])

  // The active question can change height without a state of this card changing: its container
  // was resized, or a typed answer grew over another line.
  useEffect(() => {
    const item = questionRefs.current[qi]
    if (!item || typeof ResizeObserver === 'undefined') return
    const observer = new ResizeObserver(() => sync(false))
    observer.observe(item)
    return () => observer.disconnect()
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [qi, ready])

  useEffect(
    () => () => {
      if (advanceTimer.current) clearTimeout(advanceTimer.current)
    },
    [],
  )

  const goTo = (next: number) => {
    if (advanceTimer.current) clearTimeout(advanceTimer.current)
    setQi(Math.min(Math.max(next, 0), questions.length - 1))
  }

  const send = () => {
    if (advanceTimer.current) clearTimeout(advanceTimer.current)
    if (submitting) return
    if (confirmation) setSent(true)
    onSubmitted?.(answers, custom)
  }

  const advance = () => {
    if (last) send()
    else goTo(qi + 1)
  }

  const toggle = (index: number) => {
    const type = questions[qi]!.type
    setAnswers((current) => {
      const picked = current[qi] ?? []
      const next =
        type === 'radio'
          ? [index]
          : picked.includes(index)
            ? picked.filter((item) => item !== index)
            : [...picked, index]
      onAnswerChange?.(qi, next)
      return { ...current, [qi]: next }
    })
    if (type === 'radio') {
      if (!customAlongside) setCustom((current) => ({ ...current, [qi]: '' }))
      if (!autoAdvance) return
      if (advanceTimer.current) clearTimeout(advanceTimer.current)
      // With `requireAll` the last pick waits for the button, which knows whether a question was left open.
      if (last && requireAll) return
      advanceTimer.current = setTimeout(() => {
        if (last) send()
        else setQi((current) => Math.min(questions.length - 1, current + 1))
      }, 480)
    }
  }

  const reset = () => {
    setQi(0)
    setAnswers({})
    setCustom({})
    setSent(false)
    setOpen(true)
    measured.current = false
  }

  if (!open) {
    return (
      <Button type="button" variant="secondary" size="sm" onClick={() => setOpen(true)}>
        {t.open}
      </Button>
    )
  }

  if (sent) {
    return (
      <div
        className={cn('flex w-full max-w-80 items-center gap-3', className)}
        style={{ animation: 'pop-in var(--duration-standard) var(--ease-out-strong) both' }}
      >
        <span className="inline-flex items-center gap-1.5 rounded-full bg-green-tint py-1 pr-2.5 pl-1 text-label-sm font-medium text-green">
          <span className="flex size-4.5 items-center justify-center rounded-full bg-green text-on-status">
            <svg
              width="11"
              height="11"
              viewBox="0 0 24 24"
              fill="none"
              stroke="currentColor"
              strokeWidth="3"
              strokeLinecap="round"
              strokeLinejoin="round"
            >
              <path d="M20 6L9 17l-5-5" />
            </svg>
          </span>
          {t.sentMessage}
        </span>
        {resettable && (
          <button
            type="button"
            onClick={reset}
            className="text-xs/normal font-medium text-ink-3 transition-colors duration-fast hover:text-ink"
          >
            {t.startOver}
          </button>
        )}
      </div>
    )
  }

  const row = cn(
    'relative z-10 flex rounded-control text-left transition-colors duration-instant',
    lg ? 'items-start gap-3 py-2.5 pr-3 pl-2.5' : 'items-center gap-1.5 py-1 pr-2 pl-1',
  )
  const field = cn(
    'min-w-0 flex-1 bg-transparent text-ink outline-none placeholder:text-ink-3',
    lg ? 'pl-1 text-sm leading-snug' : 'pl-1.5 text-label',
  )
  const multiple = questions.length > 1

  return (
    <div className={cn('w-full max-w-80', className)}>
      <div
        className="relative overflow-hidden rounded-card bg-surface shadow-card"
        style={{ animation: 'fade-up var(--duration-considered) var(--ease-out-strong) both' }}
      >
        {dismissible ? (
          <Button
            type="button"
            variant="ghost"
            size="xs"
            aria-label={t.dismiss}
            onClick={() => setOpen(false)}
            className="absolute top-2.5 right-2.5 z-10 text-ink-3"
          >
            <Ico size={14} sw={2.2} path={<path d="M18 6L6 18M6 6l12 12" />} />
          </Button>
        ) : null}
        <div className={lg ? 'p-5 pb-3' : 'p-3'}>
          {/* the question itself is the heading */}
          <div
            className="overflow-hidden"
            style={{ height: viewportH, transition: animate ? `height ${SLIDE}` : undefined }}
            aria-live="polite"
          >
            <div
              style={{
                display: 'flex',
                flexDirection: 'column',
                gap: 26,
                transform: `translate3d(0, ${-trackY}px, 0)`,
                transition: animate ? `transform ${SLIDE}` : undefined,
                willChange: 'transform',
              }}
            >
              {questions.map((question, qIdx) => {
                const active = qIdx === qi
                // Before the first measure, mount only the active question so the
                // card opens at its real height instead of flashing to full height.
                if (!ready && !active) return null
                const picked = answers[qIdx] ?? []
                const questionStyle: CSSProperties = {
                  opacity: active ? 1 : 0,
                  transition: animate ? `opacity ${SLIDE}` : undefined,
                  pointerEvents: active ? undefined : 'none',
                }
                const change = (value: string) => {
                  if (!active) return
                  setCustom((current) => ({ ...current, [qIdx]: value }))
                  if (question.type === 'radio' && !customAlongside)
                    setAnswers((current) => ({ ...current, [qIdx]: [] }))
                }
                return (
                  <div
                    key={qIdx}
                    ref={(el) => {
                      questionRefs.current[qIdx] = el
                    }}
                    role="group"
                    aria-labelledby={`${id}-${qIdx}`}
                    aria-describedby={question.hint ? `${id}-${qIdx}-hint` : undefined}
                    tabIndex={-1}
                    aria-hidden={active ? undefined : true}
                    className="outline-none"
                    style={questionStyle}
                  >
                    <div
                      id={`${id}-${qIdx}`}
                      className={cn(
                        'font-medium whitespace-pre-line text-ink',
                        dismissible && 'pr-7',
                        lg ? 'text-lg leading-snug' : 'text-sm leading-normal',
                      )}
                    >
                      {question.q}
                    </div>
                    {question.hint ? (
                      <div
                        id={`${id}-${qIdx}-hint`}
                        className={cn('mt-1 text-ink-2', lg ? 'text-sm/normal' : 'text-xs/normal')}
                      >
                        {question.hint}
                      </div>
                    ) : null}
                    <GlideMenu
                      className={cn('flex flex-col gap-1', lg ? 'mt-4' : 'mt-2.5')}
                      highlightClassName="inset-x-0 rounded-control bg-hover"
                    >
                      {question.options.map((option, i) => {
                        const on = picked.includes(i)
                        return (
                          <button
                            key={option}
                            type="button"
                            data-menu-row
                            aria-pressed={on}
                            tabIndex={active ? 0 : -1}
                            disabled={submitting}
                            onClick={() => {
                              if (active) toggle(i)
                            }}
                            className={row}
                          >
                            <span
                              className={`flex shrink-0 items-center justify-center transition-colors duration-fast ${lg ? 'mt-px size-4.5' : 'size-4'} ${question.type === 'radio' ? 'rounded-full' : 'rounded-chip'} ${on ? 'bg-ink text-canvas' : 'text-transparent shadow-[inset_0_0_0_1.5px_var(--line-strong)]'}`}
                            >
                              {question.type === 'radio' ? (
                                <span
                                  className="size-1.5 rounded-full bg-canvas transition-transform duration-fast"
                                  style={{ transform: on ? 'scale(1)' : 'scale(0)' }}
                                />
                              ) : (
                                <svg
                                  width="12"
                                  height="12"
                                  viewBox="0 0 24 24"
                                  fill="none"
                                  stroke="currentColor"
                                  strokeWidth="3"
                                  strokeLinecap="round"
                                  strokeLinejoin="round"
                                >
                                  <path d="M20 6L9 17l-5-5" />
                                </svg>
                              )}
                            </span>
                            <span
                              className={`transition-colors duration-fast ${lg ? 'text-sm leading-snug' : 'text-label leading-none'} ${on ? 'text-ink' : 'text-ink-2'}`}
                            >
                              {option}
                            </span>
                          </button>
                        )
                      })}
                      {customAnswer ? (
                        <label data-menu-row className={row}>
                          {customMultiline ? (
                            <textarea
                              value={custom[qIdx] ?? ''}
                              // Where the field cannot size itself to its content, it starts at two lines and scrolls.
                              rows={2}
                              tabIndex={active ? 0 : -1}
                              disabled={submitting}
                              onChange={(event) => change(event.target.value)}
                              onKeyDown={(event) => {
                                if (
                                  event.key === 'Enter' &&
                                  (event.metaKey || event.ctrlKey) &&
                                  canAdvance
                                ) {
                                  event.preventDefault()
                                  advance()
                                }
                              }}
                              placeholder={t.customPlaceholder}
                              aria-label={t.customLabel}
                              className={cn(field, '[field-sizing:content] resize-none')}
                            />
                          ) : (
                            <input
                              value={custom[qIdx] ?? ''}
                              tabIndex={active ? 0 : -1}
                              disabled={submitting}
                              onChange={(event) => change(event.target.value)}
                              onKeyDown={(event) => {
                                if (event.key === 'Enter' && canAdvance) {
                                  event.preventDefault()
                                  advance()
                                }
                              }}
                              placeholder={t.customPlaceholder}
                              aria-label={t.customLabel}
                              className={field}
                            />
                          )}
                        </label>
                      ) : null}
                    </GlideMenu>
                  </div>
                )
              })}
            </div>
          </div>
        </div>

        {/* footer — step nav (rolling counter) + pill actions */}
        <div
          className={cn('flex items-center justify-between gap-3', lg ? 'px-5 pt-1 pb-4' : 'p-2.5')}
        >
          <div className="flex items-center gap-1 text-ink-3">
            {multiple ? (
              <button
                type="button"
                aria-label={t.previous}
                disabled={qi <= 0}
                onClick={() => goTo(qi - 1)}
                className="flex size-[18px] items-center justify-center rounded-button transition-colors duration-instant enabled:hover:text-ink disabled:opacity-30"
              >
                <Ico size={14} path={<path d="M18 15l-6-6-6 6" />} />
              </button>
            ) : null}
            {multiple || counter !== undefined ? (
              <span className="inline-flex items-center text-xs leading-none font-medium tracking-body text-ink-2 tabular-nums">
                <RollingDigits value={counter ?? `${qi + 1} / ${questions.length}`} />
              </span>
            ) : null}
            {multiple ? (
              <button
                type="button"
                aria-label={t.next}
                disabled={last}
                onClick={() => goTo(qi + 1)}
                className="flex size-[18px] items-center justify-center rounded-button transition-colors duration-instant enabled:hover:text-ink disabled:opacity-30"
              >
                <Ico size={14} path={<path d="M6 9l6 6 6-6" />} />
              </button>
            ) : null}
          </div>

          <div className="-mr-0.5 flex items-center gap-1.5">
            {skippable ? (
              <Button
                variant="ghost"
                size="sm"
                disabled={submitting}
                onClick={() => (last ? setOpen(false) : goTo(qi + 1))}
              >
                {t.skip}
              </Button>
            ) : null}
            <Button
              size={lg ? 'md' : 'sm'}
              disabled={!canAdvance || submitting}
              loading={submitting}
              onClick={advance}
            >
              {last ? t.send : t.continue}
            </Button>
          </div>
        </div>
      </div>
    </div>
  )
}
