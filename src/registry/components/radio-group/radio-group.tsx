'use client'
import { animate, motion, useReducedMotion } from 'motion/react'
import { useEffect, useId, useLayoutEffect, useRef, useState } from 'react'

import { motionTokens } from '@/lib/motion-tokens'
import { cn } from '@/lib/utils'
export interface RadioGroupProps {
  label: string
  options: Array<{ value: string; label: string; description?: string; disabled?: boolean }>
  /** The chosen option (controlled). */
  value?: string
  /** The option chosen at first when `value` is not controlled. */
  defaultValue?: string
  onValueChange?: (value: string) => void
  name?: string
  /** Disables every option. */
  disabled?: boolean
}

/**
 * Sizes the highlight to the chosen row. A new choice glides on the morph spring; the first paint
 * and resizes place it at once.
 */
function place(
  highlight: HTMLElement | null,
  row: HTMLElement | null | undefined,
  at: { current: string },
  glide: boolean,
) {
  const next = row ? `${row.offsetTop} ${row.offsetHeight}` : ''
  if (!highlight || next === at.current) return
  const visible = at.current !== ''
  at.current = next
  if (!row) {
    animate(highlight, { opacity: 0 }, { duration: 0 })
    return
  }
  const target = { y: row.offsetTop, height: row.offsetHeight, opacity: 1 }
  if (glide && visible) {
    animate(highlight, target, { ...motionTokens.spring.morph, opacity: { duration: 0 } })
    return
  }
  // Written to the element too, so the paint that drops the server fallback already shows the highlight in place.
  Object.assign(highlight.style, {
    transform: `translateY(${target.y}px)`,
    height: `${target.height}px`,
    opacity: '1',
  })
  animate(highlight, target, { duration: 0 })
}

/* Rows answer a press with color only; the mark is what moves. The mark sits centered on the left edge of the row, whether or not the
   option has a description. Until the highlight is placed (server paint or no script), the checked row carries the same look itself. */
const rowClass =
  'group/option relative flex cursor-pointer items-center gap-3 rounded-control border border-line p-3 transition-[background-color,border-color] duration-fast ease-standard [-webkit-tap-highlight-color:transparent] hover:bg-hover active:bg-hover motion-reduce:transition-none [:not([data-ready])>&]:has-checked:border-control-on [:not([data-ready])>&]:has-checked:bg-[color-mix(in_oklab,var(--control-on)_5%,transparent)]'
/* Rows are not stacking contexts, so their mark and copy rise above the highlight while their border and fill stay below it. A faint dot
   (7px keeps it on whole pixels inside the 15px interior) previews the choice while the pointer is down, then the real dot springs in on
   release; the mark alone answers a press with a quick dip and a spring back. */
const mark = [
  'relative z-2 grid size-[17px] flex-none place-items-center rounded-full border border-line-strong [transition:border-color_var(--duration-fast)_var(--ease-standard),background-color_var(--duration-fast)_var(--ease-standard),transform_var(--duration-spring)_var(--ease-spring)] group-has-checked/option:border-control-on group-has-checked/option:bg-control-on',
  "after:col-start-1 after:row-start-1 after:size-[7px] after:rounded-full after:bg-ink after:opacity-0 after:transition-opacity after:duration-instant after:ease-standard after:content-[''] [:active:not(:has(:checked))>&]:after:opacity-22",
  'group-active/option:transform-[scale(.88)] group-active/option:[transition:border-color_var(--duration-fast)_var(--ease-standard),background-color_var(--duration-fast)_var(--ease-standard),transform_var(--duration-instant)_var(--ease-standard)]',
  'motion-reduce:transition-none motion-reduce:group-active/option:transform-none motion-reduce:group-active/option:transition-none motion-reduce:after:transition-none',
].join(' ')

/**
 * One highlight travels to the chosen row while the new dot springs in and the old one shrinks
 * away, so a change reads as a single physical move. Arrow keys take the same path. Rows and text
 * never resize.
 */
export function RadioGroup({
  label,
  options,
  value: valueProp,
  defaultValue,
  onValueChange,
  name,
  disabled = false,
}: RadioGroupProps) {
  const [internal, setInternal] = useState(defaultValue)
  const value = valueProp ?? internal
  const choose = (next: string) => {
    if (valueProp === undefined) setInternal(next)
    onValueChange?.(next)
  }
  const id = useId()
  const reduced = useReducedMotion()
  const listRef = useRef<HTMLDivElement>(null)
  const highlightRef = useRef<HTMLSpanElement>(null)
  const rows = useRef<Array<HTMLLabelElement | null>>([])
  const shown = useRef<number | null>(null)
  const at = useRef('')
  const selected = options.findIndex((option) => option.value === value)
  useLayoutEffect(() => {
    place(
      highlightRef.current,
      rows.current[selected],
      at,
      shown.current !== null && shown.current !== selected && !reduced,
    )
    shown.current = selected
    if (listRef.current) listRef.current.dataset.ready = ''
  }, [selected, reduced])
  useEffect(() => {
    const list = listRef.current
    if (!list || typeof ResizeObserver === 'undefined') return
    const observer = new ResizeObserver(() =>
      place(highlightRef.current, rows.current[shown.current ?? -1], at, false),
    )
    observer.observe(list)
    rows.current.forEach((row) => row && observer.observe(row))
    return () => observer.disconnect()
  }, [options.length])
  // One highlight travels between the rows: above their borders and fills, below their text, so it never crosses a label.
  return (
    <fieldset className="m-0 grid min-w-0 border-0 p-0" disabled={disabled}>
      <legend className="mb-2 p-0 text-sm/[inherit] font-medium">{label}</legend>
      <div ref={listRef} className="relative grid gap-2">
        <span
          ref={highlightRef}
          className="pointer-events-none absolute top-0 right-0 left-0 z-1 box-border rounded-control border border-control-on bg-[color-mix(in_oklab,var(--control-on)_5%,transparent)] opacity-0"
          aria-hidden="true"
        />
        {options.map((option, index) => {
          const checked = value === option.value
          const off = disabled || option.disabled
          return (
            <label
              className={cn(
                rowClass,
                off && 'cursor-not-allowed opacity-50 hover:bg-transparent active:bg-transparent',
              )}
              key={option.value}
              ref={(node) => {
                rows.current[index] = node
              }}
            >
              <input
                className="absolute opacity-0"
                type="radio"
                name={name ?? id}
                value={option.value}
                checked={checked}
                disabled={off}
                onChange={() => choose(option.value)}
              />
              <span className={mark} aria-hidden="true">
                <motion.span
                  className="col-start-1 row-start-1 size-[7px] rounded-full bg-ink group-has-checked/option:bg-control-glyph"
                  initial={false}
                  animate={checked ? { scale: 1, opacity: 1 } : { scale: 0.4, opacity: 0 }}
                  transition={
                    reduced
                      ? { duration: 0 }
                      : {
                          ...motionTokens.spring.snappy,
                          opacity: {
                            duration: checked
                              ? motionTokens.duration.fast
                              : motionTokens.duration.instant,
                          },
                        }
                  }
                />
              </span>
              <span className="relative z-2">
                <strong className="block text-sm/[inherit] font-medium text-ink-2 transition-colors duration-standard ease-standard group-has-checked/option:text-ink motion-reduce:transition-none">
                  {option.label}
                </strong>
                {option.description && (
                  <small className="mt-0.5 block text-xs/[inherit] text-ink-3">
                    {option.description}
                  </small>
                )}
              </span>
            </label>
          )
        })}
      </div>
    </fieldset>
  )
}
