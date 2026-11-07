'use client'

import { createContext, forwardRef, useContext, useId, useRef } from 'react'
import type {
  ButtonHTMLAttributes,
  HTMLAttributes,
  InputHTMLAttributes,
  MouseEvent,
  ReactNode,
  TextareaHTMLAttributes,
} from 'react'

import { cn } from '@/lib/utils'

export type InputGroupSize = 'sm' | 'md' | 'lg'

export interface InputGroupProps extends Omit<HTMLAttributes<HTMLDivElement>, 'children'> {
  /** The field's label, linked to its input. */
  label?: string
  /** A quieter line under the field that helps fill it in. */
  description?: string
  /** An error under the field; the field turns red and is marked invalid. */
  error?: string
  size?: InputGroupSize
  disabled?: boolean
  children: ReactNode
}

interface FieldContext {
  id: string
  describedBy?: string
  invalid: boolean
  disabled: boolean
  size: InputGroupSize
}
const Field = createContext<FieldContext | null>(null)
const useField = (part: string) => {
  const field = useContext(Field)
  if (!field) throw new Error(`${part} must be inside an InputGroup.`)
  return field
}

const heights: Record<InputGroupSize, string> = {
  sm: 'min-h-control-sm',
  md: 'min-h-control-md',
  lg: 'min-h-control-lg',
}

/** Presses on an addon's empty space or text go to the field; controls in the addon keep theirs. */
const INTERACTIVE = 'button, a, input, select, textarea, [role=button], [tabindex]'

/**
 * A text field with addons around it: a currency or unit, an icon, a key hint, a button. The frame
 * answers focus, error and disabled for the whole group, and a press on an addon's text focuses the
 * field.
 */
export function InputGroup({
  label,
  description,
  error,
  size = 'md',
  disabled = false,
  className,
  children,
  ...props
}: InputGroupProps) {
  const id = useId()
  const frame = useRef<HTMLDivElement>(null)
  const hintId = description ? `${id}-description` : undefined
  const errorId = error ? `${id}-error` : undefined
  const describedBy = [hintId, errorId].filter(Boolean).join(' ') || undefined

  const focusField = (event: MouseEvent<HTMLDivElement>) => {
    const target = event.target
    if (!(target instanceof Element) || target.closest(INTERACTIVE)) return
    const field = frame.current?.querySelector<HTMLElement>('input, textarea')
    if (!field || target === field) return
    event.preventDefault()
    field.focus()
  }

  return (
    <Field.Provider value={{ id, describedBy, invalid: Boolean(error), disabled, size }}>
      <div className={cn('grid min-w-0', className)} {...props}>
        {label ? (
          <label className="mb-2 text-sm leading-body font-medium text-ink" htmlFor={id}>
            {label}
          </label>
        ) : null}
        {/* oxlint-disable-next-line jsx-a11y/no-noninteractive-element-interactions -- a pointer convenience: the field inside stays the keyboard target */}
        <div
          ref={frame}
          role="group"
          onMouseDown={focusField}
          data-invalid={error ? '' : undefined}
          data-disabled={disabled ? '' : undefined}
          className={cn(
            'flex w-full min-w-0 flex-wrap items-stretch overflow-hidden rounded-control border border-line-strong bg-surface text-sm leading-body text-ink transition-[border-color,background-color] duration-fast ease-standard motion-reduce:transition-none',
            'hover:not-data-disabled:not-data-invalid:border-ink has-[:focus-visible]:border-ink',
            'data-disabled:cursor-not-allowed data-disabled:bg-hover data-disabled:opacity-50 data-invalid:border-red',
            heights[size],
          )}
        >
          {children}
        </div>
        {description ? (
          <span id={hintId} className="block pt-2 text-xs leading-body text-ink-3">
            {description}
          </span>
        ) : null}
        {error ? (
          <span id={errorId} role="alert" className="block pt-2 text-xs leading-body text-red">
            {error}
          </span>
        ) : null}
      </div>
    </Field.Provider>
  )
}

const control =
  'min-w-0 flex-1 border-0 bg-transparent px-3 text-sm leading-body tracking-body text-ink outline-none placeholder:text-ink-3 disabled:cursor-not-allowed'

export const InputGroupInput = forwardRef<HTMLInputElement, InputHTMLAttributes<HTMLInputElement>>(
  function InputGroupInput({ className, ...props }, ref) {
    const field = useField('InputGroupInput')
    return (
      <input
        {...props}
        ref={ref}
        id={props.id ?? field.id}
        disabled={props.disabled ?? field.disabled}
        aria-invalid={field.invalid || props['aria-invalid']}
        aria-describedby={
          [props['aria-describedby'], field.describedBy].filter(Boolean).join(' ') || undefined
        }
        className={cn(control, className)}
      />
    )
  },
)

export const InputGroupTextarea = forwardRef<
  HTMLTextAreaElement,
  TextareaHTMLAttributes<HTMLTextAreaElement>
>(function InputGroupTextarea({ className, rows = 3, ...props }, ref) {
  const field = useField('InputGroupTextarea')
  return (
    <textarea
      {...props}
      ref={ref}
      rows={rows}
      id={props.id ?? field.id}
      disabled={props.disabled ?? field.disabled}
      aria-invalid={field.invalid || props['aria-invalid']}
      aria-describedby={
        [props['aria-describedby'], field.describedBy].filter(Boolean).join(' ') || undefined
      }
      className={cn(control, '[field-sizing:content] basis-full resize-none py-2.5', className)}
    />
  )
})

export interface InputGroupAddonProps extends HTMLAttributes<HTMLDivElement> {
  /**
   * `start` and `end` sit beside the field; `block-start` and `block-end` take a full row above or
   * below it, for a textarea's toolbar or count.
   */
  align?: 'start' | 'end' | 'block-start' | 'block-end'
}

/** Text, an icon, a key hint or a small button beside or around the field. */
export function InputGroupAddon({ align = 'start', className, ...props }: InputGroupAddonProps) {
  const block = align === 'block-start' || align === 'block-end'
  return (
    <div
      {...props}
      data-align={align}
      className={cn(
        'flex flex-none cursor-text items-center gap-1.5 text-ink-2 select-none [&_svg]:size-4 [&_svg]:flex-none [&_svg]:text-ink-3',
        block ? 'basis-full px-3 py-2' : 'px-3',
        align === 'start' && 'order-first pr-0',
        // A button at the end sits closer to the edge than text does.
        align === 'end' && 'order-last pl-0 has-[button]:pr-1',
        align === 'block-start' && 'order-[-10000] border-b border-line-soft',
        align === 'block-end' && 'order-[10000] border-t border-line-soft',
        className,
      )}
    />
  )
}

/** A compact button inside an addon, such as Clear, Paste or Send. */
export const InputGroupButton = forwardRef<
  HTMLButtonElement,
  ButtonHTMLAttributes<HTMLButtonElement>
>(function InputGroupButton({ className, type = 'button', ...props }, ref) {
  const field = useField('InputGroupButton')
  return (
    <button
      {...props}
      ref={ref}
      // oxlint-disable-next-line react/button-has-type -- defaults to "button"; a send button may pass "submit"
      type={type}
      disabled={props.disabled ?? field.disabled}
      className={cn(
        'inline-flex h-7 cursor-pointer items-center justify-center gap-1.5 rounded-[calc(var(--radius-control)-3px)] border-0 bg-transparent px-2 text-xs font-medium text-ink-2 transition-[background-color,color] duration-fast ease-standard enabled:hover:bg-hover enabled:hover:text-ink disabled:cursor-not-allowed disabled:opacity-50 motion-reduce:transition-none [&_svg]:size-4',
        field.size === 'sm' && 'h-6',
        className,
      )}
    />
  )
})

export default InputGroup
