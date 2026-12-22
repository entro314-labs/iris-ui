'use client'

import { X as Xmark } from 'lucide-react'
import { AnimatePresence, motion, useAnimate, useReducedMotion } from 'motion/react'
import { useEffect, useId, useLayoutEffect, useRef, useState } from 'react'
import type { ClipboardEvent, KeyboardEvent, MouseEvent } from 'react'

import { motionTokens } from '@/lib/motion-tokens'
import { cn } from '@/lib/utils'

export interface TagInputProps {
  label: string
  value?: string[]
  defaultValue?: string[]
  onValueChange?: (value: string[]) => void
  placeholder?: string
  description?: string
  /** What is wrong with the tags, such as "Add at least one topic". Marks the field invalid. */
  error?: string
  /**
   * What is wrong with a tag, or null when it is fine. Runs before a tag is added by Enter, comma,
   * paste or blur; a rejected tag stays in the field with the message under it.
   */
  validate?: (tag: string) => string | null
  /**
   * Rewrites a tag before it is checked and added, such as lower-casing a domain or dropping a
   * leading "@". Runs on Enter, comma, paste and blur, after trimming and before the duplicate
   * check and `validate`, so two spellings of one tag count as the same; a tag it empties is
   * dropped.
   */
  normalize?: (tag: string) => string
  disabled?: boolean
  id?: string
}

const srOnly = 'absolute size-px overflow-hidden whitespace-nowrap [clip-path:inset(50%)]'
/* The shell animates its height to the content box, which carries the wrapping rows. The border darkens on focus. */
const controlClass =
  'box-content overflow-hidden rounded-control border border-line bg-surface [transition:border-color_var(--duration-fast)_var(--ease-standard)] focus-within:border-ink focus-within:outline-2 focus-within:outline-offset-2 focus-within:outline-transparent hover:not-focus-within:not-has-[input[aria-invalid=true]]:not-has-[input:disabled]:border-line-strong has-[input[aria-invalid=true]]:border-red has-[input:disabled]:bg-hover has-[input:disabled]:opacity-50 motion-reduce:transition-none'
const tagClass =
  'relative box-border inline-flex min-h-7 cursor-default items-center gap-[3px] rounded-full border border-line bg-hover py-0 pr-1 pl-[9px] text-(length:--text-sm) whitespace-nowrap text-ink'
/* A resting tag is not a stacking context (its filter ends at none), so its label and button sit above the ring while its fill
   stays below. Quick press, spring release. */
const removeClass =
  'relative z-2 grid size-[22px] place-items-center rounded-button border-0 bg-transparent text-ink-2 [transition:background-color_var(--duration-fast)_var(--ease-standard),color_var(--duration-fast)_var(--ease-standard),transform_var(--duration-spring)_var(--ease-spring)] hover:bg-surface hover:text-ink focus-visible:bg-surface focus-visible:text-ink focus-visible:outline-none active:transform-[scale(.96)] active:[transition:background-color_var(--duration-fast)_var(--ease-standard),color_var(--duration-fast)_var(--ease-standard),transform_var(--duration-instant)_var(--ease-standard)] motion-reduce:transition-none motion-reduce:active:transform-none'

/**
 * Changed words rise in and unblur while unchanged words hold still. Assistive tech reads the plain
 * copy.
 */
function MotionText({ text }: { text: string }) {
  const reduced = useReducedMotion()
  const words = text.split(' ')
  return (
    <>
      <span className={srOnly}>{text}</span>
      {/* Words are measured against this box when they pop out to leave, so it must be the positioned parent. */}
      <span className="relative block" aria-hidden="true">
        <AnimatePresence initial={false} mode="popLayout">
          {words.map((word, index) => (
            <motion.span
              key={`${index}:${word}`}
              className="inline-block whitespace-pre"
              initial={
                reduced
                  ? { opacity: 0 }
                  : { opacity: 0, y: '0.35em', filter: `blur(${motionTokens.blur.soft}px)` }
              }
              animate={{ opacity: 1, y: 0, filter: 'blur(0px)' }}
              exit={
                reduced
                  ? { opacity: 0, transition: { duration: 0 } }
                  : {
                      opacity: 0,
                      y: '-0.35em',
                      filter: `blur(${motionTokens.blur.subtle}px)`,
                      transition: {
                        duration: motionTokens.duration.instant,
                        ease: [...motionTokens.ease.standard],
                      },
                    }
              }
              transition={
                reduced
                  ? { duration: motionTokens.duration.instant }
                  : { duration: motionTokens.duration.standard, ease: [...motionTokens.ease.enter] }
              }
            >
              {index < words.length - 1 ? `${word} ` : word}
            </motion.span>
          ))}
        </AnimatePresence>
      </span>
    </>
  )
}

/** Helper and error copy: the row opens its height on a spring, then the words settle in. */
function FieldMessage({
  id,
  text,
  className,
  alert,
}: {
  id?: string
  text?: string
  className?: string
  alert?: boolean
}) {
  return (
    <AnimatePresence initial={false}>
      {text ? (
        <MessageRow key="message" id={id} text={text} className={className} alert={alert} />
      ) : null}
    </AnimatePresence>
  )
}

/**
 * The row tracks the measured copy, so a longer message that wraps opens its next line instead of
 * snapping.
 */
function MessageRow({
  id,
  text,
  className,
  alert,
}: {
  id?: string
  text: string
  className?: string
  alert?: boolean
}) {
  const reduced = useReducedMotion()
  const copyRef = useRef<HTMLSpanElement>(null)
  const [height, setHeight] = useState<number | 'auto'>('auto')
  useEffect(() => {
    const node = copyRef.current
    if (!node || typeof ResizeObserver === 'undefined') return
    const observer = new ResizeObserver(([entry]) =>
      setHeight(entry?.borderBoxSize?.[0]?.blockSize ?? node.offsetHeight),
    )
    observer.observe(node)
    return () => observer.disconnect()
  }, [])
  // Reduced motion mounts the row at full height: a zero-duration open would still paint one collapsed frame.
  return (
    <motion.span
      className="block overflow-hidden"
      initial={reduced ? false : { height: 0, opacity: 0 }}
      animate={{ height, opacity: 1 }}
      exit={{
        height: 0,
        opacity: 0,
        transition: reduced
          ? { duration: 0 }
          : {
              height: motionTokens.spring.smooth,
              opacity: { duration: motionTokens.duration.instant },
            },
      }}
      transition={
        reduced
          ? { duration: 0 }
          : {
              height: motionTokens.spring.smooth,
              opacity: { duration: motionTokens.duration.fast },
            }
      }
    >
      <motion.span
        ref={copyRef}
        id={id}
        className={className}
        role={alert ? 'alert' : undefined}
        initial={reduced ? false : { y: '0.35em', filter: `blur(${motionTokens.blur.soft}px)` }}
        animate={{ y: 0, filter: 'blur(0px)' }}
        transition={{
          duration: reduced ? 0 : motionTokens.duration.standard,
          ease: [...motionTokens.ease.enter],
        }}
      >
        <MotionText text={text} />
      </motion.span>
    </motion.span>
  )
}

const DEFAULT_DEFAULT_VALUE: NonNullable<TagInputProps['defaultValue']> = []

/**
 * Tags in pasted text: one per line, or separated by commas. Spaces stay, since a tag may have
 * them.
 */
function splitTags(text: string) {
  return text
    .split(/[\n\r,]+/)
    .map((part) => part.trim())
    .filter(Boolean)
}

/**
 * Tags keep the field still: a new tag blurs in where its text was typed while the caret glides
 * aside, a removed tag leaves its slot and the rest glide in, and the shell follows wrapped rows on
 * a spring. Backspace or the arrow keys pick a tag first, a ring glides to it, and the next
 * Backspace removes it.
 */
export function TagInput({
  label,
  value,
  defaultValue = DEFAULT_DEFAULT_VALUE,
  onValueChange,
  placeholder = 'Add a tag',
  description,
  error,
  validate,
  normalize,
  disabled = false,
  id,
}: TagInputProps) {
  const generatedId = useId()
  const inputId = id ?? generatedId
  const [internal, setInternal] = useState(defaultValue)
  const [draft, setDraft] = useState('')
  /** Why the tag in the field was not added; cleared as soon as the draft changes. */
  const [problem, setProblem] = useState<string | null>(null)
  const shownError = problem ?? error
  const hintId = description ? `${inputId}-description` : undefined
  const errorId = shownError ? `${inputId}-error` : undefined
  const describedBy = [hintId, errorId].filter(Boolean).join(' ') || undefined
  const [picked, setPicked] = useState<string | null>(null)
  const [notice, setNotice] = useState('')
  const reduced = useReducedMotion()
  const [scope, animate] = useAnimate<HTMLDivElement>()
  const contentRef = useRef<HTMLDivElement>(null)
  const inputRef = useRef<HTMLInputElement>(null)
  const ringRef = useRef<HTMLSpanElement>(null)
  const ringAt = useRef('')
  // The shell follows its wrapped rows on a spring instead of jumping when a tag starts or leaves a line.
  const [height, setHeight] = useState<number | 'auto'>('auto')
  const tags = value ?? internal
  const active = picked !== null && tags.includes(picked) ? picked : null
  useEffect(() => {
    const node = contentRef.current
    if (!node || typeof ResizeObserver === 'undefined') return
    const observer = new ResizeObserver(() => setHeight(node.offsetHeight))
    observer.observe(node)
    return () => observer.disconnect()
  }, [])
  // The ring measures the picked tag's resting box, glides between picks, and fades in place when the pick clears.
  useLayoutEffect(() => {
    const ring = ringRef.current
    const node =
      active === null
        ? null
        : contentRef.current?.querySelector<HTMLElement>(`[data-tag="${CSS.escape(active)}"]`)
    if (!ring) return
    // It leaves on the same curve as a removed tag, so a picked tag and its ring fade out as one piece.
    if (!node) {
      if (ringAt.current)
        animate(ring, reduced ? { opacity: 0 } : { opacity: 0, scale: 0.9 }, {
          duration: reduced ? 0 : motionTokens.duration.instant,
          ease: [...motionTokens.ease.standard],
        })
      ringAt.current = ''
      return
    }
    const box = {
      x: node.offsetLeft,
      y: node.offsetTop,
      width: node.offsetWidth,
      height: node.offsetHeight,
    }
    const at = Object.values(box).join(' ')
    if (at === ringAt.current) return
    // A ring that is still fading from the last pick glides on to the next one, so quick Backspaces read as one motion.
    if (!reduced && (ringAt.current || Number(getComputedStyle(ring).opacity) > 0.02))
      animate(
        ring,
        { ...box, opacity: 1, scale: 1 },
        { ...motionTokens.spring.morph, opacity: { duration: motionTokens.duration.fast } },
      )
    else
      animate(
        ring,
        { ...box, opacity: [0, 1], scale: [reduced ? 1 : 0.9, 1] },
        reduced
          ? { duration: 0, opacity: { duration: motionTokens.duration.instant } }
          : {
              duration: 0,
              opacity: { duration: motionTokens.duration.fast },
              scale: motionTokens.spring.snappy,
            },
      )
    ringAt.current = at
  })
  function say(message: string) {
    setNotice((previous) => (previous === message ? `${message}\u00A0` : message))
  }
  function update(next: string[]) {
    if (value === undefined) setInternal(next)
    onValueChange?.(next)
  }
  function pick(tag: string | null) {
    setPicked(tag)
    if (tag !== null) say(`${tag} selected. Press Backspace to remove it.`)
  }
  /** A duplicate pulses the tag that already exists, so the ignored Enter still gets an answer. */
  function pulse(existing: string) {
    const node = scope.current?.querySelector(`[data-tag="${CSS.escape(existing)}"]`)
    if (node && !reduced)
      animate(
        node,
        { scale: [1, 1.06, 1] },
        {
          duration: motionTokens.duration.standard + motionTokens.duration.instant,
          ease: [...motionTokens.ease.inOut],
        },
      )
    say(`${existing} is already added`)
  }
  /**
   * Adds what is valid and new; the first rejected tag stays in the field with its message, as the
   * one to fix.
   */
  function add(candidates = [draft.trim()]) {
    const next = [...tags]
    const added: string[] = []
    let rejected: { tag: string; problem: string } | null = null
    // Order: trim, normalize, then the duplicate check against the tags so far (this paste's included), then validate.
    for (const typed of candidates) {
      const tag = normalize ? normalize(typed.trim()).trim() : typed.trim()
      if (!tag) continue
      const existing = next.find((item) => item.toLowerCase() === tag.toLowerCase())
      if (existing) {
        if (candidates.length === 1) pulse(existing)
        continue
      }
      const wrong = validate?.(tag) ?? null
      if (wrong) {
        // The field keeps what was typed, so it can be corrected as written.
        rejected ??= { tag: typed, problem: wrong }
        continue
      }
      next.push(tag)
      added.push(tag)
    }
    if (added.length) {
      update(next)
      setPicked(null)
      say(added.length === 1 ? `Added ${added[0]}` : `Added ${added.length} tags`)
    }
    if (rejected) {
      setDraft(rejected.tag)
      setProblem(rejected.problem)
    } else if (added.length || candidates.length > 1) {
      // A single duplicate keeps its text in the field, as before.
      setDraft('')
      setProblem(null)
    }
  }
  function onPaste(event: ClipboardEvent<HTMLInputElement>) {
    const pasted = splitTags(event.clipboardData.getData('text'))
    if (pasted.length < 2) return
    event.preventDefault()
    add(pasted)
  }
  function remove(tag: string) {
    update(tags.filter((item) => item !== tag))
    setPicked(null)
    say(`Removed ${tag}`)
    inputRef.current?.focus()
  }
  function onKeyDown(event: KeyboardEvent<HTMLInputElement>) {
    const { key, currentTarget: input } = event
    const atStart = input.selectionStart === 0 && input.selectionEnd === 0
    const index = active === null ? tags.length : tags.indexOf(active)
    let handled = true
    if (key === 'Enter' || key === ',') add()
    else if ((key === 'Backspace' || key === 'Delete') && active !== null) remove(active)
    else if (key === 'Backspace' && atStart && tags.length) pick(tags.at(-1)!)
    else if (key === 'ArrowLeft' && (atStart || active !== null) && index > 0)
      pick(tags[index - 1]!)
    else if (key === 'ArrowRight' && active !== null) pick(tags[index + 1] ?? null)
    else if (key === 'Escape' && active !== null) pick(null)
    else handled = false
    if (handled) event.preventDefault()
  }
  // A click on a tag picks it without taking focus from the field. The remove button keeps its own press.
  function onTagPointer(event: MouseEvent<HTMLElement>, tag?: string) {
    if (disabled || (event.target as HTMLElement).closest('button')) return
    if (!tag) {
      event.preventDefault()
      return
    }
    pick(active === tag ? null : tag)
    inputRef.current?.focus()
  }
  const move = reduced ? { duration: 0 } : motionTokens.spring.morph
  const glide = reduced ? { duration: 0 } : motionTokens.spring.smooth
  return (
    <div className="grid w-full min-w-0">
      <label htmlFor={inputId} className="mb-2 text-(length:--text-sm) font-medium">
        {label}
      </label>
      <motion.div
        ref={scope}
        className={controlClass}
        initial={false}
        animate={{ height }}
        transition={glide}
      >
        {/* Equal 7px padding makes one row fill the minimum height exactly, so existing tags hold their line when a second row opens.
          A click on the empty area is a pointer shortcut to the input, which is itself the keyboard target. */}
        {/* oxlint-disable-next-line jsx-a11y/click-events-have-key-events, jsx-a11y/no-static-element-interactions -- pointer-only shortcut; keyboard users are already in the input */}
        <div
          ref={contentRef}
          className={cn(
            'relative box-border flex min-h-[calc(var(--control-height-md)-2px)] flex-wrap content-start items-center gap-1.5 p-[7px]',
            disabled ? 'cursor-not-allowed' : 'cursor-text',
          )}
          onClick={(event) => {
            if (!disabled && event.target === event.currentTarget) inputRef.current?.focus()
          }}
        >
          <span
            ref={ringRef}
            className="pointer-events-none absolute top-0 left-0 z-1 box-border rounded-full border border-accent bg-accent-tint opacity-0"
            aria-hidden="true"
          />
          <AnimatePresence initial={false}>
            {!draft && !tags.length && (
              <motion.span
                key="placeholder"
                className="pointer-events-none absolute inset-0 flex items-center overflow-hidden px-3 text-(length:--text-sm) whitespace-nowrap text-ink-3"
                aria-hidden="true"
                initial={
                  reduced
                    ? { opacity: 0 }
                    : { opacity: 0, y: '0.3em', filter: `blur(${motionTokens.blur.soft}px)` }
                }
                animate={{ opacity: 1, y: 0, filter: 'blur(0px)' }}
                exit={{ opacity: 0, transition: { duration: 0 } }}
                transition={
                  reduced
                    ? { duration: motionTokens.duration.instant }
                    : {
                        duration: motionTokens.duration.standard,
                        ease: [...motionTokens.ease.enter],
                      }
                }
              >
                {placeholder}
              </motion.span>
            )}
          </AnimatePresence>
          <AnimatePresence initial={false} mode="popLayout">
            {tags.map((tag) => (
              <motion.span
                layout={reduced ? false : 'position'}
                className={tagClass}
                key={tag}
                data-tag={tag}
                data-picked={tag === active || undefined}
                onMouseDown={(event) => onTagPointer(event)}
                onClick={(event) => onTagPointer(event, tag)}
                initial={
                  reduced
                    ? { opacity: 0 }
                    : { opacity: 0, scale: 0.9, filter: `blur(${motionTokens.blur.soft}px)` }
                }
                animate={{
                  opacity: 1,
                  scale: 1,
                  filter: 'blur(0px)',
                  transitionEnd: { filter: 'none' },
                }}
                exit={
                  reduced
                    ? { opacity: 0, transition: { duration: 0 } }
                    : {
                        opacity: 0,
                        scale: 0.9,
                        filter: `blur(${motionTokens.blur.subtle}px)`,
                        transition: {
                          duration: motionTokens.duration.instant,
                          ease: [...motionTokens.ease.standard],
                        },
                      }
                }
                transition={
                  reduced
                    ? { duration: motionTokens.duration.instant }
                    : {
                        ...motionTokens.spring.morph,
                        layout: move,
                        opacity: {
                          duration: motionTokens.duration.fast,
                          ease: [...motionTokens.ease.enter],
                        },
                        filter: {
                          duration: motionTokens.duration.standard,
                          ease: [...motionTokens.ease.enter],
                        },
                      }
                }
              >
                <span className="relative z-2">{tag}</span>
                <button
                  type="button"
                  className={cn(removeClass, tag === active && 'text-ink')}
                  disabled={disabled}
                  onClick={() => remove(tag)}
                  aria-label={`Remove ${tag}`}
                >
                  <Xmark width={14} height={14} aria-hidden="true" />
                </button>
              </motion.span>
            ))}
          </AnimatePresence>
          <motion.input
            className="box-border min-h-7 min-w-20 flex-[1_1_100px] border-0 bg-transparent px-[5px] py-0 text-(length:--text-sm) text-ink outline-none placeholder:text-transparent disabled:cursor-not-allowed"
            layout={reduced ? false : 'position'}
            transition={{ layout: move }}
            ref={inputRef}
            id={inputId}
            value={draft}
            disabled={disabled}
            onChange={(event) => {
              setDraft(event.currentTarget.value)
              setProblem(null)
              setPicked(null)
            }}
            onKeyDown={onKeyDown}
            onPaste={onPaste}
            onBlur={() => {
              add()
              setPicked(null)
            }}
            placeholder={tags.length ? '' : placeholder}
            aria-invalid={shownError ? true : undefined}
            aria-describedby={describedBy}
          />
        </div>
      </motion.div>
      <span className={srOnly} aria-live="polite">
        {notice}
      </span>
      <FieldMessage
        id={hintId}
        text={description}
        className="block pt-2 text-xs leading-body text-ink-2"
      />
      <FieldMessage
        id={errorId}
        text={shownError ?? undefined}
        className="block pt-2 text-xs leading-body text-red"
        alert
      />
    </div>
  )
}
