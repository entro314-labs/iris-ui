'use client'

import { ChevronDown, X } from 'lucide-react'
import { AnimatePresence, motion, useReducedMotion } from 'motion/react'
import type { Variants } from 'motion/react'
import { useEffect, useId, useMemo, useRef, useState } from 'react'

import { motionTokens } from '@/lib/motion-tokens'
import { cn } from '@/lib/utils'

export interface MultiSelectOption {
  value: string
  label: string
  disabled?: boolean
}

export interface MultiSelectProps {
  label: string
  options: MultiSelectOption[]
  value?: string[]
  defaultValue?: string[]
  onValueChange?: (value: string[]) => void
  placeholder?: string
  description?: string
  maxVisible?: number
  disabled?: boolean
  /** Accessible name of the button that clears every choice. */
  clearLabel?: string
  className?: string
}

/* The trigger anchors the menu, so press feedback stays in colour; it never scales. */
const triggerClass =
  'group/trigger relative flex min-h-control-md w-full items-center gap-2 rounded-control border border-line bg-surface py-[5px] pr-[11px] pl-3 text-left text-(length:--text-sm) text-ink [transition:border-color_var(--duration-fast)_var(--ease-standard),background-color_var(--duration-fast)_var(--ease-standard),box-shadow_var(--duration-fast)_var(--ease-standard)] enabled:hover:border-line-strong enabled:hover:bg-hover enabled:active:border-line-strong enabled:active:bg-hover aria-expanded:border-line-strong aria-expanded:bg-hover disabled:cursor-not-allowed disabled:opacity-50 motion-reduce:transition-none'
/* The slot clips while its width springs open or closed; the chip keeps its natural width so the label never re-truncates mid-flight. */
const slotClass = 'flex min-w-0 flex-[0_1_auto] overflow-hidden'
const chipClass =
  'mr-[5px] box-border max-w-36 flex-[0_0_auto] overflow-hidden rounded-full bg-hover px-2 py-1 text-(length:--text-xs) text-ellipsis whitespace-nowrap text-ink shadow-[inset_0_0_0_1px_var(--line-soft)] transition-[background-color] duration-fast ease-standard group-aria-expanded/trigger:bg-surface group-hover/trigger:group-enabled/trigger:bg-surface motion-reduce:transition-none'
/* Arrow keys move the highlight often, so it changes almost instantly. Selection is shown by the check, not by weight, so labels never reflow. */
const optionClass =
  'flex min-h-[38px] w-full items-center justify-between gap-3 rounded-[calc(var(--radius-panel)-5px)] bg-transparent px-[11px] text-left text-(length:--text-sm) text-ink [transition:background-color_var(--duration-instant)_var(--ease-standard),color_var(--duration-instant)_var(--ease-standard)] data-[active=true]:bg-hover disabled:cursor-not-allowed disabled:opacity-[.42] motion-reduce:transition-none [&>span:first-child]:min-w-0 [&>span:first-child]:truncate'

const enter = motionTokens.ease.enter
const standard = motionTokens.ease.standard
/**
 * Each chip sits in a slot whose width opens and collapses on a spring, so neighbours travel with
 * it and nothing overlaps.
 */
const slot: Variants = {
  hidden: { width: 0, opacity: 0 },
  shown: {
    width: 'auto',
    opacity: 1,
    transition: {
      width: motionTokens.spring.smooth,
      opacity: { duration: motionTokens.duration.fast, ease: enter },
    },
  },
  gone: {
    width: 0,
    opacity: 0,
    transition: {
      width: motionTokens.spring.smooth,
      opacity: { duration: motionTokens.duration.instant, ease: standard },
    },
  },
}
/** The chip itself grows in from .9 with a soft blur and shrinks back as it leaves. */
const chip: Variants = {
  hidden: { scale: 0.9, filter: `blur(${motionTokens.blur.soft}px)` },
  shown: {
    scale: 1,
    filter: 'blur(0px)',
    transition: {
      ...motionTokens.spring.snappy,
      filter: { duration: motionTokens.duration.standard, ease: enter },
    },
  },
  gone: {
    scale: 0.9,
    filter: `blur(${motionTokens.blur.subtle}px)`,
    transition: { duration: motionTokens.duration.instant, ease: standard },
  },
}
/**
 * Reduced motion keeps short crossfades; resting states match the moving variants so server and
 * client markup agree.
 */
const fade: Variants = {
  hidden: { opacity: 0 },
  shown: {
    opacity: 1,
    y: 0,
    filter: 'blur(0px)',
    transition: { duration: motionTokens.duration.instant },
  },
  gone: { opacity: 0, transition: { duration: motionTokens.duration.instant } },
}
const slotFade: Variants = {
  hidden: { opacity: 0 },
  shown: { width: 'auto', opacity: 1, transition: { duration: motionTokens.duration.instant } },
  gone: { opacity: 0, transition: { duration: motionTokens.duration.instant } },
}
const chipStill: Variants = {
  hidden: { scale: 1, filter: 'blur(0px)' },
  shown: { scale: 1, filter: 'blur(0px)' },
  gone: { scale: 1, filter: 'blur(0px)' },
}
/** The overflow count rolls: a larger number rises from below, a smaller one drops from above. */
const roll: Variants = {
  hidden: (direction: number) => ({
    opacity: 0,
    y: `${direction * 0.5}em`,
    filter: `blur(${motionTokens.blur.subtle}px)`,
  }),
  shown: {
    opacity: 1,
    y: 0,
    filter: 'blur(0px)',
    transition: { duration: motionTokens.duration.standard, ease: enter },
  },
  gone: (direction: number) => ({
    opacity: 0,
    y: `${direction * -0.5}em`,
    filter: `blur(${motionTokens.blur.subtle}px)`,
    transition: { duration: motionTokens.duration.instant, ease: standard },
  }),
}

/** A check that draws itself when an option is picked and retracts when it is removed. */
function CheckMark({ reduce }: { reduce: boolean | null }) {
  return (
    <svg
      className="flex-[0_0_auto]"
      width="16"
      height="16"
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.75"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
    >
      <motion.path
        d="M4 12.5 9 17.5 20 6.5"
        initial={reduce ? { opacity: 0 } : { pathLength: 0, opacity: 0 }}
        animate={{ pathLength: 1, opacity: 1 }}
        exit={reduce ? { opacity: 0 } : { pathLength: 0, opacity: 0 }}
        transition={
          reduce
            ? { duration: motionTokens.duration.instant }
            : {
                pathLength: { duration: motionTokens.duration.standard, ease: enter },
                opacity: { duration: motionTokens.duration.instant },
              }
        }
      />
    </svg>
  )
}

const DEFAULT_DEFAULT_VALUE: NonNullable<MultiSelectProps['defaultValue']> = []

export function MultiSelect({
  label,
  options,
  value,
  defaultValue = DEFAULT_DEFAULT_VALUE,
  onValueChange,
  placeholder = 'Select options',
  description,
  maxVisible = 2,
  disabled = false,
  clearLabel = 'Clear selections',
  className,
}: MultiSelectProps) {
  const id = useId()
  const labelId = `${id}-label`
  const valueId = `${id}-value`
  const rootRef = useRef<HTMLDivElement>(null)
  const [internal, setInternal] = useState(defaultValue)
  const [open, setOpen] = useState(false)
  const [activeIndex, setActiveIndex] = useState(-1)
  const selected = value ?? internal
  const selectedSet = useMemo(() => new Set(selected), [selected])
  const labelFor = (item: string) => options.find((option) => option.value === item)?.label ?? item
  const visible = selected
    .slice(0, maxVisible)
    .map((item) => ({ value: item, label: labelFor(item) }))
  const remaining = Math.max(0, selected.length - visible.length)
  // A closed menu forgets its highlight, so the next open starts clean instead of on a stale hovered row.
  const [wasOpen, setWasOpen] = useState(open)
  if (wasOpen !== open) {
    setWasOpen(open)
    if (!open) setActiveIndex(-1)
  }
  const [previousRemaining, setPreviousRemaining] = useState(remaining)
  const [countDirection, setCountDirection] = useState(1)
  if (previousRemaining !== remaining) {
    setPreviousRemaining(remaining)
    setCountDirection(remaining > previousRemaining ? 1 : -1)
  }

  useEffect(() => {
    const close = (event: PointerEvent) => {
      if (!rootRef.current?.contains(event.target as Node)) setOpen(false)
    }
    document.addEventListener('pointerdown', close)
    return () => document.removeEventListener('pointerdown', close)
  }, [])

  const update = (next: string[]) => {
    if (value === undefined) setInternal(next)
    onValueChange?.(next)
  }
  const toggle = (option: MultiSelectOption) => {
    if (disabled || option.disabled) return
    update(
      selectedSet.has(option.value)
        ? selected.filter((item) => item !== option.value)
        : [...selected, option.value],
    )
  }
  const clear = () => {
    update([])
    setOpen(false)
  }
  const enabled = options
    .map((option, index) => (option.disabled ? -1 : index))
    .filter((index) => index >= 0)
  const onKeyDown = (event: React.KeyboardEvent<HTMLButtonElement>) => {
    if (disabled) return
    if (event.key === 'Enter' && open && activeIndex >= 0) {
      event.preventDefault()
      toggle(options[activeIndex]!)
      return
    }
    if (event.key === 'Enter' || event.key === ' ') {
      event.preventDefault()
      setOpen((current) => !current)
      return
    }
    if (event.key === 'Escape') {
      setOpen(false)
      return
    }
    if ((event.key === 'ArrowDown' || event.key === 'ArrowUp') && enabled.length) {
      event.preventDefault()
      setOpen(true)
      const current = enabled.indexOf(activeIndex)
      const next =
        current === -1
          ? event.key === 'ArrowDown'
            ? 0
            : enabled.length - 1
          : event.key === 'ArrowDown'
            ? (current + 1) % enabled.length
            : (current - 1 + enabled.length) % enabled.length
      setActiveIndex(enabled[next]!)
    }
  }
  const reduce = useReducedMotion()

  return (
    <div ref={rootRef} className={cn('relative grid min-w-0 gap-2', className)}>
      <span id={labelId} className="text-sm leading-body font-medium">
        {label}
      </span>
      <div className="relative min-w-0">
        <button
          type="button"
          className={triggerClass}
          disabled={disabled}
          aria-labelledby={`${labelId} ${valueId}`}
          aria-haspopup="listbox"
          aria-expanded={open}
          aria-controls={`${id}-listbox`}
          onClick={() => setOpen((current) => !current)}
          onKeyDown={onKeyDown}
        >
          <span id={valueId} className="sr-only">
            {selected.length ? selected.map(labelFor).join(', ') : placeholder}
          </span>
          <span
            className="relative flex min-h-[26px] min-w-0 flex-1 items-center overflow-hidden"
            aria-hidden="true"
          >
            <AnimatePresence initial={false}>
              {visible.map((item) => (
                <motion.span
                  key={`chip-${item.value}`}
                  className={slotClass}
                  variants={reduce ? slotFade : slot}
                  initial="hidden"
                  animate="shown"
                  exit="gone"
                >
                  <motion.span className={chipClass} variants={reduce ? chipStill : chip}>
                    {item.label}
                  </motion.span>
                </motion.span>
              ))}
              {remaining > 0 && (
                <motion.span
                  key="more"
                  className={cn(slotClass, 'shrink-0')}
                  variants={reduce ? slotFade : slot}
                  initial="hidden"
                  animate="shown"
                  exit="gone"
                >
                  <motion.span
                    className={cn(chipClass, 'inline-flex text-ink-2 tabular-nums')}
                    variants={reduce ? chipStill : chip}
                  >
                    +
                    <span className="inline-grid *:[grid-area:1/1]">
                      <AnimatePresence initial={false} custom={countDirection}>
                        <motion.span
                          key={remaining}
                          custom={countDirection}
                          variants={reduce ? fade : roll}
                          initial="hidden"
                          animate="shown"
                          exit="gone"
                        >
                          {remaining}
                        </motion.span>
                      </AnimatePresence>
                    </span>
                  </motion.span>
                </motion.span>
              )}
              {!selected.length && (
                <motion.span
                  key="placeholder"
                  className="absolute inset-0 flex items-center overflow-hidden whitespace-nowrap text-ink-3"
                  variants={fade}
                  initial="hidden"
                  animate="shown"
                  exit="gone"
                >
                  {placeholder}
                </motion.span>
              )}
            </AnimatePresence>
          </span>
          {/* The chevron stays pinned to the trailing edge; a selection only reserves room for the clear button beside it, so nothing jumps. */}
          <ChevronDown
            className={cn(
              'flex-[0_0_auto] text-ink-3 transition-transform duration-spring ease-spring motion-reduce:transition-none',
              selected.length > 0 && 'ml-[26px]',
              open && 'rotate-180',
            )}
            size={16}
            aria-hidden="true"
          />
        </button>
        <AnimatePresence initial={false}>
          {selected.length > 0 && !disabled && (
            <motion.button
              type="button"
              aria-label={clearLabel}
              className="absolute top-0 right-9 bottom-0 my-auto grid size-[22px] place-items-center rounded-button border-0 bg-transparent text-ink-3 [transition:background-color_var(--duration-fast)_var(--ease-standard),color_var(--duration-fast)_var(--ease-standard)] hover:bg-surface hover:text-ink motion-reduce:transition-none"
              onClick={clear}
              initial={
                reduce
                  ? { opacity: 0 }
                  : { opacity: 0, scale: 0.6, filter: `blur(${motionTokens.blur.subtle}px)` }
              }
              animate={{
                opacity: 1,
                scale: 1,
                filter: 'blur(0px)',
                transition: reduce
                  ? { duration: motionTokens.duration.instant }
                  : {
                      ...motionTokens.spring.snappy,
                      opacity: { duration: motionTokens.duration.fast },
                    },
              }}
              exit={{
                opacity: 0,
                ...(reduce ? {} : { scale: 0.6, filter: `blur(${motionTokens.blur.subtle}px)` }),
                transition: { duration: motionTokens.duration.instant, ease: standard },
              }}
              whileTap={{
                scale: reduce ? 1 : 0.96,
                transition: { duration: motionTokens.duration.instant, ease: standard },
              }}
            >
              <X size={14} aria-hidden="true" />
            </motion.button>
          )}
        </AnimatePresence>
        <AnimatePresence initial={false}>
          {open && (
            <motion.div
              id={`${id}-listbox`}
              className="absolute top-[calc(100%+8px)] right-0 left-0 z-80 origin-top overflow-hidden rounded-panel border border-line bg-surface p-[5px] shadow-floating will-change-[transform,opacity]"
              role="listbox"
              aria-label={label}
              aria-multiselectable="true"
              initial={reduce ? { opacity: 0 } : { opacity: 0, y: -6, scale: 0.97 }}
              animate={{
                opacity: 1,
                y: 0,
                scale: 1,
                transition: reduce
                  ? { duration: motionTokens.duration.instant }
                  : {
                      ...motionTokens.spring.snappy,
                      opacity: { duration: motionTokens.duration.fast, ease: enter },
                    },
              }}
              exit={{
                opacity: 0,
                ...(reduce ? {} : { y: -4, scale: 0.98 }),
                transition: { duration: motionTokens.duration.instant, ease: standard },
              }}
            >
              {options.map((option, index) => (
                <button
                  type="button"
                  role="option"
                  aria-selected={selectedSet.has(option.value)}
                  aria-disabled={option.disabled || undefined}
                  key={option.value}
                  className={optionClass}
                  data-active={activeIndex === index}
                  disabled={option.disabled}
                  onPointerMove={() => {
                    if (activeIndex !== index) setActiveIndex(index)
                  }}
                  onClick={() => toggle(option)}
                >
                  <span>{option.label}</span>
                  <AnimatePresence initial={false}>
                    {selectedSet.has(option.value) && <CheckMark key="check" reduce={reduce} />}
                  </AnimatePresence>
                </button>
              ))}
            </motion.div>
          )}
        </AnimatePresence>
      </div>
      {description && <span className="text-(length:--text-xs) text-ink-3">{description}</span>}
    </div>
  )
}
