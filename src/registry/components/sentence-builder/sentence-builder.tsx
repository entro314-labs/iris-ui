'use client'

import { Popover as PopoverPrimitive } from '@base-ui/react/popover'
import { Select as SelectPrimitive } from '@base-ui/react/select'
import { Check, Minus, Plus } from 'lucide-react'
import { AnimatePresence, motion, useReducedMotion } from 'motion/react'
import type { Transition, Variants } from 'motion/react'
import { Fragment, useLayoutEffect, useRef, useState } from 'react'
import type { KeyboardEvent, PointerEvent, ReactNode } from 'react'

import { motionTokens } from '@/lib/motion-tokens'
import { RollingNumber } from '@/lib/rolling-number'
import { usePointerFocus } from '@/lib/use-pointer-focus'
import { cn, focusFromPointer } from '@/lib/utils'
import { Button } from '@/registry/components/button/button'

/** A word in the sentence picked from a short list. */
export interface SentenceChoice {
  id: string
  /** Names the choice for screen readers, such as "Room type". */
  label: string
  options: string[]
}

/** A number in the sentence, dragged sideways, stepped with the arrow keys or the − and + buttons. */
export interface SentenceNumber {
  id: string
  /** Names the number for screen readers, such as "Budget". */
  label: string
  min: number
  max: number
  step?: number
  /** Shown text for a value, such as `(n) => \`€${n}\``. Defaults to a grouped number. */
  format?: (value: number) => string
}

/** Plain text, a choice or a number. */
export type SentencePart = string | SentenceChoice | SentenceNumber
/** The current value of every choice and number, by `id`. */
export type SentenceValues = Record<string, string | number>

export interface SentenceBuilderProps {
  /** The sentence in order: text runs, choices and numbers. */
  parts: SentencePart[]
  /** Every value, controlled. */
  value?: SentenceValues
  /** Values on first render, uncontrolled. Missing ones start at the first option or `min`. */
  defaultValue?: SentenceValues
  /** Called with all values whenever one changes. */
  onValueChange?: (values: SentenceValues) => void
  /** A heading above the sentence. */
  title?: ReactNode
  /** Quiet text at the end of the heading row, such as a scope. */
  aside?: ReactNode
  /** A line under the sentence that answers it, such as how many records match. Announced politely. */
  summary?: (values: SentenceValues) => ReactNode
  /** The card fills its container's width. */
  className?: string
}

const { duration, ease, spring, blur } = motionTokens
/**
 * Pixels of sideways drag per step: fine enough to land on a value, quick enough to sweep the
 * range.
 */
const DRAG_STEP = 7
const enter: Transition = { duration: duration.standard, ease: [...ease.enter] }
const instant: Transition = { duration: 0 }

const isChoice = (part: SentencePart): part is SentenceChoice =>
  typeof part !== 'string' && 'options' in part
const grouped = (value: number) => value.toLocaleString('en-US')
const startValues = (parts: SentencePart[]) => {
  const values: SentenceValues = {}
  for (const part of parts) {
    if (typeof part === 'string') continue
    values[part.id] = isChoice(part) ? (part.options[0] ?? '') : part.min
  }
  return values
}

/** A new word rises from below through a short blur while the old one leaves upward. */
const wordSwap: Variants = {
  enter: { opacity: 0, y: '0.4em', filter: `blur(${blur.subtle}px)` },
  center: { opacity: 1, y: 0, filter: 'blur(0px)', transitionEnd: { filter: 'none' } },
  exit: {
    opacity: 0,
    y: '-0.4em',
    filter: `blur(${blur.subtle}px)`,
    transition: { duration: duration.fast, ease: [...ease.standard] },
  },
}
const wordFade: Variants = {
  enter: { opacity: 0 },
  center: { opacity: 1, y: 0, filter: 'none' },
  exit: { opacity: 0, transition: { duration: duration.instant } },
}

/** The dotted underline and hover fill every editable word shares. */
const mark =
  'relative -mx-1 inline-block cursor-pointer rounded-chip px-1 align-baseline text-ink transition-[background-color] duration-fast ease-standard hover:bg-hover data-popup-open:bg-hover motion-reduce:transition-none'
const underline =
  'underline decoration-line-strong decoration-dotted decoration-[1.5px] underline-offset-[5px] transition-[text-decoration-color] duration-fast ease-standard group-hover/mark:decoration-ink group-data-popup-open/mark:decoration-transparent'

function Word({
  part,
  value,
  onPick,
  reduced,
}: {
  part: SentenceChoice
  value: string
  onPick: (value: string) => void
  reduced: boolean
}) {
  const trigger = useRef<HTMLButtonElement | null>(null)
  const sizer = useRef<HTMLSpanElement>(null)
  const pointerFocus = usePointerFocus(trigger)
  const [width, setWidth] = useState<number | null>(null)

  // The word box springs to the width of the next word instead of jumping, so the sentence reflows smoothly.
  useLayoutEffect(() => {
    const node = sizer.current
    if (!node || typeof ResizeObserver === 'undefined') return
    const observer = new ResizeObserver(() => setWidth(node.offsetWidth))
    observer.observe(node)
    return () => observer.disconnect()
  }, [])

  return (
    <SelectPrimitive.Root<string>
      value={value}
      onValueChange={(next) => {
        if (next !== null) onPick(next)
      }}
    >
      <SelectPrimitive.Trigger
        ref={trigger}
        aria-label={`${part.label}: ${value}`}
        onPointerDown={focusFromPointer}
        className={cn('group/mark', mark)}
      >
        <span ref={sizer} aria-hidden="true" className="invisible absolute whitespace-nowrap">
          {value}
        </span>
        <motion.span
          className="relative inline-block overflow-x-clip align-bottom whitespace-nowrap"
          initial={false}
          animate={{ width: width ?? 'auto' }}
          transition={reduced ? instant : spring.morph}
        >
          <AnimatePresence mode="popLayout" initial={false}>
            <motion.span
              key={value}
              className={cn('inline-block', underline)}
              variants={reduced ? wordFade : wordSwap}
              initial="enter"
              animate="center"
              exit="exit"
              transition={reduced ? { duration: duration.instant } : enter}
            >
              {value}
            </motion.span>
          </AnimatePresence>
        </motion.span>
      </SelectPrimitive.Trigger>
      <SelectPrimitive.Portal>
        <SelectPrimitive.Positioner
          className="isolate z-1000"
          alignItemWithTrigger={false}
          align="start"
          sideOffset={6}
          collisionPadding={12}
        >
          <SelectPrimitive.Popup
            finalFocus={pointerFocus.content.finalFocus}
            className="relative box-border max-w-[min(20rem,calc(100vw-20px))] min-w-44 origin-(--transform-origin) animate-select-in overflow-hidden rounded-panel border border-line bg-surface p-1.5 text-ink shadow-floating [--menu-x:0px] [--menu-y:-6px] data-closed:animate-select-out data-[side=top]:[--menu-y:6px] motion-reduce:animate-select-fade-in motion-reduce:data-closed:animate-select-fade-out"
          >
            <SelectPrimitive.List className="max-h-[min(320px,var(--available-height))] overflow-y-auto">
              {part.options.map((option) => (
                <SelectPrimitive.Item
                  key={option}
                  value={option}
                  className="relative flex min-h-9 cursor-default items-center rounded-[calc(var(--radius-panel)-6px)] pr-[34px] pl-[11px] text-sm/[inherit] whitespace-nowrap text-ink transition-[background-color] duration-instant ease-standard outline-none select-none data-highlighted:bg-hover motion-reduce:transition-none"
                >
                  <SelectPrimitive.ItemText>{option}</SelectPrimitive.ItemText>
                  <SelectPrimitive.ItemIndicator className="absolute right-2.5 inline-flex animate-select-indicator-in items-center text-ink motion-reduce:animate-none">
                    <Check size={16} strokeWidth={1.75} aria-hidden="true" />
                  </SelectPrimitive.ItemIndicator>
                </SelectPrimitive.Item>
              ))}
            </SelectPrimitive.List>
          </SelectPrimitive.Popup>
        </SelectPrimitive.Positioner>
      </SelectPrimitive.Portal>
    </SelectPrimitive.Root>
  )
}

function Dial({
  part,
  value,
  onChange,
}: {
  part: SentenceNumber
  value: number
  onChange: (value: number) => void
}) {
  const { min, max, step = 1, label, format = grouped } = part
  const dial = useRef<HTMLSpanElement>(null)
  const drag = useRef<{ x: number; from: number; moved: boolean } | null>(null)
  const [held, setHeld] = useState(false)
  const [open, setOpen] = useState(false)

  const set = (next: number) => {
    const clamped = Math.min(max, Math.max(min, Math.round(next / step) * step))
    if (clamped !== value) onChange(clamped)
  }

  const onPointerDown = (event: PointerEvent<HTMLSpanElement>) => {
    if (event.button !== 0) return
    focusFromPointer(event)
    event.currentTarget.setPointerCapture(event.pointerId)
    drag.current = { x: event.clientX, from: value, moved: false }
    setHeld(true)
  }
  const onPointerMove = (event: PointerEvent<HTMLSpanElement>) => {
    const start = drag.current
    if (!start) return
    const dx = event.clientX - start.x
    if (Math.abs(dx) > 3) start.moved = true
    if (start.moved) set(start.from + Math.round(dx / DRAG_STEP) * step)
  }
  // A press without a drag opens the − and + buttons, the way to step on a touch screen.
  const onPointerUp = () => {
    const start = drag.current
    drag.current = null
    setHeld(false)
    if (start && !start.moved) setOpen((current) => !current)
  }

  const onKeyDown = (event: KeyboardEvent<HTMLSpanElement>) => {
    const by = event.shiftKey ? step * 10 : step
    if (event.key === 'ArrowRight' || event.key === 'ArrowUp') set(value + by)
    else if (event.key === 'ArrowLeft' || event.key === 'ArrowDown') set(value - by)
    else if (event.key === 'PageUp') set(value + step * 10)
    else if (event.key === 'PageDown') set(value - step * 10)
    else if (event.key === 'Home') set(min)
    else if (event.key === 'End') set(max)
    else if (event.key === 'Escape' && open) setOpen(false)
    else return
    event.preventDefault()
  }

  const shown = format(value)
  const noun = label.toLowerCase()

  return (
    <PopoverPrimitive.Root
      open={open}
      onOpenChange={(next, details) => {
        // A press on the number itself toggles on release; it is not an outside press.
        if (!next && details.reason === 'outside-press') {
          const target = details.event.target
          if (target instanceof Node && dial.current?.contains(target)) return
        }
        setOpen(next)
      }}
    >
      <span
        ref={dial}
        role="slider"
        tabIndex={0}
        aria-label={label}
        aria-valuenow={value}
        aria-valuetext={shown}
        aria-valuemin={min}
        aria-valuemax={max}
        data-popup-open={held || open ? '' : undefined}
        onPointerDown={onPointerDown}
        onPointerMove={onPointerMove}
        onPointerUp={onPointerUp}
        onPointerCancel={() => {
          drag.current = null
          setHeld(false)
        }}
        onKeyDown={onKeyDown}
        className={cn(mark, 'group/mark cursor-ew-resize touch-none select-none')}
      >
        <span className={cn('inline-block', underline)}>
          <RollingNumber value={value} text={shown} />
        </span>
      </span>
      <PopoverPrimitive.Portal>
        <PopoverPrimitive.Positioner
          className="isolate z-80"
          anchor={dial}
          sideOffset={8}
          collisionPadding={12}
        >
          {/* Focus stays on the number, which keeps its arrow keys; the buttons are for pointers and touch. */}
          <PopoverPrimitive.Popup
            initialFocus={false}
            finalFocus={false}
            aria-label={label}
            className={cn(
              'flex origin-(--transform-origin) items-center gap-1 rounded-panel border border-line bg-surface p-1.5 text-ink shadow-floating [--popover-y:-5px] [transition:opacity_var(--duration-fast)_var(--ease-enter),transform_var(--duration-spring)_var(--ease-spring)] focus:outline-none data-[side=top]:[--popover-y:5px]',
              'data-starting-style:transform-[translateY(var(--popover-y))_scale(.97)] data-starting-style:opacity-0',
              'data-closed:pointer-events-none data-ending-style:transform-[translateY(calc(var(--popover-y)*.5))_scale(.98)] data-ending-style:opacity-0 data-ending-style:[transition:opacity_var(--duration-fast)_var(--ease-standard),transform_var(--duration-fast)_var(--ease-standard)]',
              'motion-reduce:transform-none motion-reduce:[transition:opacity_var(--duration-instant)_var(--ease-standard)] motion-reduce:data-ending-style:transform-none',
            )}
          >
            <Button
              variant="ghost"
              size="sm"
              aria-label={`Less ${noun}`}
              disabled={value <= min}
              onClick={() => set(value - step)}
            >
              <Minus size={16} strokeWidth={1.75} aria-hidden="true" />
            </Button>
            <span className="min-w-14 text-center text-label text-ink tabular-nums">
              <RollingNumber value={value} text={shown} />
            </span>
            <Button
              variant="ghost"
              size="sm"
              aria-label={`More ${noun}`}
              disabled={value >= max}
              onClick={() => set(value + step)}
            >
              <Plus size={16} strokeWidth={1.75} aria-hidden="true" />
            </Button>
          </PopoverPrimitive.Popup>
        </PopoverPrimitive.Positioner>
      </PopoverPrimitive.Portal>
    </PopoverPrimitive.Root>
  )
}

/**
 * A sentence whose words and numbers are the fields: pick a word from its list, drag a number
 * sideways or step it with the arrow keys, and a line underneath answers the sentence as it
 * changes. Words morph to their new width; numbers roll.
 */
export function SentenceBuilder({
  parts,
  value,
  defaultValue,
  onValueChange,
  title,
  aside,
  summary,
  className,
}: SentenceBuilderProps) {
  const reduced = useReducedMotion() ?? false
  const [own, setOwn] = useState<SentenceValues>(() => ({
    ...startValues(parts),
    ...defaultValue,
  }))
  const values = value ? { ...own, ...value } : own
  const change = (id: string) => (next: string | number) => {
    const all = { ...values, [id]: next }
    if (!value) setOwn(all)
    onValueChange?.(all)
  }

  // The well follows the sentence's height when a longer word wraps it onto another line.
  const sentence = useRef<HTMLParagraphElement>(null)
  const [height, setHeight] = useState<number | 'auto'>('auto')
  const [moving, setMoving] = useState(false)
  useLayoutEffect(() => {
    const node = sentence.current
    if (!node || typeof ResizeObserver === 'undefined') return
    const observer = new ResizeObserver(() => setHeight(node.offsetHeight))
    observer.observe(node)
    return () => observer.disconnect()
  }, [])

  const answer = summary?.(values)
  const answerKey = parts
    .filter((part) => typeof part !== 'string')
    .map((part) => values[part.id])
    .join('|')

  return (
    <section className={cn('w-full rounded-window bg-surface p-1.5 shadow-card', className)}>
      {(title || aside) && (
        <header className="flex min-h-10 items-center gap-3 px-3">
          {title && <h3 className="min-w-0 truncate text-label font-medium text-ink">{title}</h3>}
          {aside && <span className="ml-auto shrink-0 text-xs text-ink-2">{aside}</span>}
        </header>
      )}
      <div className="rounded-card bg-canvas px-4">
        <motion.div
          className={moving ? 'overflow-hidden' : undefined}
          initial={false}
          animate={{ height }}
          transition={reduced ? instant : spring.smooth}
          onAnimationStart={() => setMoving(true)}
          onAnimationComplete={() => setMoving(false)}
        >
          <p
            ref={sentence}
            className="py-5 text-lg leading-8 text-pretty text-ink-2 max-[380px]:text-base max-[380px]:leading-7"
          >
            {parts.map((part, index) =>
              typeof part === 'string' ? (
                <Fragment key={index}>{part}</Fragment>
              ) : isChoice(part) ? (
                <Word
                  key={part.id}
                  part={part}
                  value={String(values[part.id])}
                  onPick={change(part.id)}
                  reduced={reduced}
                />
              ) : (
                <Dial
                  key={part.id}
                  part={part}
                  value={Number(values[part.id])}
                  onChange={change(part.id)}
                />
              ),
            )}
          </p>
        </motion.div>
        {summary && (
          <div
            aria-live="polite"
            className="flex min-h-10 items-center overflow-hidden border-t border-line text-label-sm text-ink-2"
          >
            <AnimatePresence mode="popLayout" initial={false}>
              <motion.span
                key={answerKey}
                className="py-2.5 tabular-nums"
                initial={reduced ? { opacity: 0 } : { opacity: 0, y: 4 }}
                animate={{ opacity: 1, y: 0 }}
                exit={reduced ? { opacity: 0 } : { opacity: 0, y: -4 }}
                transition={reduced ? { duration: duration.instant } : enter}
              >
                {answer}
              </motion.span>
            </AnimatePresence>
          </div>
        )}
      </div>
    </section>
  )
}

export default SentenceBuilder
