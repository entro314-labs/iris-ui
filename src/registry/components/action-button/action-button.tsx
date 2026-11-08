'use client'

import { ArrowRight } from 'lucide-react'
import { AnimatePresence, animate, motion, useMotionValue, useReducedMotion } from 'motion/react'
import type { TargetAndTransition, Variants } from 'motion/react'
import { useEffect, useLayoutEffect, useRef, useState } from 'react'
import type { ButtonHTMLAttributes, RefObject } from 'react'

import { motionTokens } from '@/lib/motion-tokens'
import { cn } from '@/lib/utils'

export interface ActionButtonProps extends Omit<
  ButtonHTMLAttributes<HTMLButtonElement>,
  'onClick' | 'onDrag' | 'onDragEnd' | 'onDragStart' | 'onAnimationStart'
> {
  label: string
  successLabel?: string
  pendingLabel?: string
  onAction: () => void | Promise<void>
  resetAfterMs?: number
  onActionError?: (error: unknown) => void
}

const pressVariants: Variants = {
  pressed: (button: RefObject<HTMLButtonElement | null>) => ({
    scale: (button.current?.offsetWidth ?? 0) > 220 ? 0.985 : 0.97,
    transition: { duration: motionTokens.duration.instant, ease: [...motionTokens.ease.standard] },
  }),
}
const rest: TargetAndTransition = { opacity: 1, y: 0, scale: 1, filter: 'blur(0px)' }
const labelIn = {
  duration: motionTokens.duration.fast,
  ease: [...motionTokens.ease.enter],
} as const
const labelOut: TargetAndTransition = {
  opacity: 0,
  transition: { duration: motionTokens.duration.instant, ease: [...motionTokens.ease.standard] },
}
const iconIn: TargetAndTransition = {
  opacity: 0,
  scale: 0.6,
  filter: `blur(${motionTokens.blur.subtle}px)`,
}
const iconOut: TargetAndTransition = {
  ...iconIn,
  transition: { duration: motionTokens.duration.fast, ease: [...motionTokens.ease.standard] },
}
/** The arrow leaves in the direction of the action and returns from behind once the button resets. */
const arrowIn: TargetAndTransition = {
  opacity: 0,
  x: -6,
  filter: `blur(${motionTokens.blur.subtle}px)`,
}
const arrowOut: TargetAndTransition = {
  opacity: 0,
  x: 8,
  filter: `blur(${motionTokens.blur.subtle}px)`,
  transition: { duration: motionTokens.duration.fast, ease: [...motionTokens.ease.standard] },
}
const iconRest: TargetAndTransition = { ...rest, x: 0 }
const fadeIn: TargetAndTransition = { ...rest, opacity: 0 }
const fadeOut: TargetAndTransition = {
  opacity: 0,
  transition: { duration: motionTokens.duration.instant },
}
/** Scale rides the spring; opacity and blur tween so blur never overshoots below zero. */
const iconEnter = {
  ...motionTokens.spring.snappy,
  opacity: { duration: motionTokens.duration.fast, ease: [...motionTokens.ease.enter] },
  filter: { duration: motionTokens.duration.fast, ease: [...motionTokens.ease.enter] },
} as const

/**
 * Springs the wrapper to the natural width of its content when the text changes, so new text never
 * snaps the layout. Other resizes (a late web font, a parent reflow) jump straight to the new
 * width, so nothing wobbles on first paint.
 */
function useMorphWidth(content: RefObject<HTMLElement | null>, key: string, reduced: boolean) {
  const width = useMotionValue<number | 'auto'>('auto')
  const lastKey = useRef(key),
    armedUntil = useRef(0)
  useLayoutEffect(() => {
    if (lastKey.current === key) return
    lastKey.current = key
    armedUntil.current = performance.now() + 700
  }, [key])
  useEffect(() => {
    const node = content.current,
      slot = node?.parentElement
    if (!node || !slot || typeof ResizeObserver === 'undefined') return
    let measured = false
    const observer = new ResizeObserver(([entry]) => {
      if (!entry) return
      const next = entry.contentRect.width
      if (!next || !measured || reduced || performance.now() > armedUntil.current) {
        measured = next > 0
        width.jump(next || 'auto')
        delete slot.dataset.morphing
        return
      }
      slot.dataset.morphing = ''
      animate(width, next, {
        ...motionTokens.spring.snappy,
        onComplete: () => {
          delete slot.dataset.morphing
        },
      })
    })
    observer.observe(node)
    return () => observer.disconnect()
  }, [content, reduced, width])
  return width
}

/** The success tick draws itself from its short stroke, the way a hand would write it. */
function DrawnCheck({ reduced }: { reduced: boolean }) {
  return (
    <svg
      className="text-current"
      width={17}
      height={17}
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth={2}
      strokeLinecap="round"
      strokeLinejoin="round"
    >
      <motion.path
        d="M4 12l5 5L20 6"
        initial={reduced ? false : { pathLength: 0, opacity: 0 }}
        animate={{ pathLength: 1, opacity: 1 }}
        transition={{
          pathLength: {
            duration: motionTokens.duration.standard,
            ease: [...motionTokens.ease.enter],
            delay: 0.05,
          },
          opacity: { duration: 0.05, delay: 0.05 },
        }}
      />
    </svg>
  )
}

/**
 * Swaps one label for the next with a single crossfade: the old text fades out fast, the new one
 * fades in, and the width follows without overshoot.
 */
function SwapText({ text, reduced }: { text: string; reduced: boolean }) {
  const sizerRef = useRef<HTMLSpanElement>(null)
  const width = useMorphWidth(sizerRef, text, reduced)
  return (
    <motion.span
      className="relative inline-grid min-w-0 justify-items-start data-morphing:[clip-path:inset(-.6em_0_-.6em_-.3em)]"
      style={{ width }}
      aria-hidden="true"
    >
      <span ref={sizerRef} className="invisible whitespace-pre [grid-area:1/1]">
        {text}
      </span>
      <AnimatePresence initial={false}>
        <motion.span
          key={text}
          className="whitespace-pre [grid-area:1/1]"
          initial={reduced ? false : { opacity: 0, y: 2 }}
          animate={{ opacity: 1, y: 0 }}
          exit={reduced ? { opacity: 0, transition: { duration: 0 } } : labelOut}
          transition={labelIn}
        >
          {text}
        </motion.span>
      </AnimatePresence>
    </motion.span>
  )
}

export function ActionButton({
  label,
  successLabel = 'Saved',
  pendingLabel = 'Saving',
  onAction,
  resetAfterMs = 2400,
  onActionError,
  className,
  disabled,
  ...props
}: ActionButtonProps) {
  const [state, setState] = useState<'idle' | 'pending' | 'success'>('idle')
  const resetTimer = useRef<ReturnType<typeof setTimeout> | null>(null)
  const buttonRef = useRef<HTMLButtonElement>(null)
  const reduceMotion = useReducedMotion() ?? false
  const text = state === 'pending' ? pendingLabel : state === 'success' ? successLabel : label

  useEffect(
    () => () => {
      if (resetTimer.current) clearTimeout(resetTimer.current)
    },
    [],
  )

  async function run() {
    if (state === 'pending') return
    if (resetTimer.current) clearTimeout(resetTimer.current)
    setState('pending')
    try {
      await onAction()
      setState('success')
      if (resetAfterMs > 0) resetTimer.current = setTimeout(() => setState('idle'), resetAfterMs)
    } catch (err) {
      setState('idle')
      onActionError?.(err)
    }
  }

  const pending = state === 'pending'
  const arrow = state === 'idle'

  // Pending stays focusable (aria-disabled instead of disabled), so a keyboard user keeps focus through the whole save.
  return (
    <motion.button
      {...props}
      ref={buttonRef}
      tabIndex={props.tabIndex ?? 0}
      type={props.type ?? 'button'}
      className={cn(
        'relative inline-flex min-h-control-md cursor-pointer items-center justify-center overflow-hidden rounded-button border border-accent bg-accent px-5 text-sm leading-body font-medium text-on-accent transition-[background,border-color,color,box-shadow,opacity] duration-fast ease-standard [-webkit-tap-highlight-color:transparent] enabled:hover:shadow-resting disabled:cursor-not-allowed disabled:not-data-[state=pending]:opacity-70 data-[state=pending]:cursor-progress motion-reduce:transition-none',
        className,
      )}
      disabled={disabled}
      aria-disabled={pending ? true : props['aria-disabled']}
      aria-busy={pending}
      data-state={state}
      onClick={run}
      custom={buttonRef}
      variants={pressVariants}
      whileTap={reduceMotion || disabled || pending ? undefined : 'pressed'}
      transition={motionTokens.spring.snappy}
    >
      <span
        className="inline-flex min-h-5 items-center justify-center gap-2 whitespace-nowrap"
        aria-hidden="true"
      >
        <SwapText text={text} reduced={reduceMotion} />
        <span className="grid size-[17px] flex-[0_0_17px] place-items-center">
          <AnimatePresence initial={false}>
            <motion.span
              key={state}
              className="grid size-[17px] place-items-center [grid-area:1/1]"
              initial={reduceMotion ? fadeIn : arrow ? arrowIn : iconIn}
              animate={iconRest}
              exit={reduceMotion ? fadeOut : arrow ? arrowOut : iconOut}
              transition={reduceMotion ? { duration: motionTokens.duration.instant } : iconEnter}
            >
              {pending ? (
                <span className="inline-block size-4 animate-[spin_.7s_linear_infinite] rounded-full border-[1.5px] border-current border-r-transparent motion-reduce:animate-none" />
              ) : state === 'success' ? (
                <DrawnCheck reduced={reduceMotion} />
              ) : (
                <ArrowRight className="flex-none" width={17} height={17} />
              )}
            </motion.span>
          </AnimatePresence>
        </span>
      </span>
      <span className="absolute size-px overflow-hidden whitespace-nowrap [clip:rect(0_0_0_0)]">
        {label}
      </span>
      <output
        className="absolute size-px overflow-hidden whitespace-nowrap [clip:rect(0_0_0_0)]"
        aria-live="polite"
      >
        {state === 'pending' ? pendingLabel : state === 'success' ? successLabel : ''}
      </output>
    </motion.button>
  )
}

export default ActionButton
