'use client'

import { useId, useState } from 'react'
import type { ReactNode } from 'react'

import { cn } from '@/lib/utils'
import { Checkbox } from '@/registry/components/checkbox/checkbox'

export interface CheckboxGroupOption {
  value: string
  label: string
  description?: string
  disabled?: boolean
}

export interface CheckboxGroupProps {
  /** The question the group answers, shown as its legend. */
  label: string
  /** A line under the legend that helps answer it. */
  description?: ReactNode
  options: CheckboxGroupOption[]
  value?: string[]
  defaultValue?: string[]
  onValueChange?: (value: string[]) => void
  /** Stack the options, or set them in a wrapping row. */
  orientation?: 'vertical' | 'horizontal'
  /**
   * Adds a parent checkbox above the options that checks or clears every open one, and shows a dash
   * when some are. Pass a string to name it.
   */
  selectAll?: boolean | string
  /** Form field name: each checked option submits its value under it. */
  name?: string
  disabled?: boolean
  /** An error message: shown under the options in red, and the group is marked invalid. */
  error?: string
  className?: string
}

const DEFAULT_DEFAULT_VALUE: NonNullable<CheckboxGroupProps['defaultValue']> = []

/**
 * Several related checkboxes under one legend, holding the checked values as one list. Option order
 * is kept in the value whatever order they are checked in.
 */
export function CheckboxGroup({
  label,
  description,
  options,
  value,
  defaultValue = DEFAULT_DEFAULT_VALUE,
  onValueChange,
  orientation = 'vertical',
  selectAll = false,
  name,
  disabled = false,
  error,
  className,
}: CheckboxGroupProps) {
  const id = useId()
  const [internal, setInternal] = useState(defaultValue)
  const checked = new Set(value ?? internal)
  const commit = (next: Set<string>) => {
    const list = options.filter((option) => next.has(option.value)).map((option) => option.value)
    if (value === undefined) setInternal(list)
    onValueChange?.(list)
  }
  const toggle = (option: string, on: boolean) => {
    const next = new Set(checked)
    if (on) next.add(option)
    else next.delete(option)
    commit(next)
  }
  // Select all leaves disabled options as they are: it only checks or clears the ones a person can change.
  const open = options.filter((option) => !option.disabled && !disabled)
  const openChecked = open.filter((option) => checked.has(option.value)).length
  const parent = openChecked > 0 && openChecked === open.length
  const partial = openChecked > 0 && !parent
  const describedBy = [description ? `${id}-description` : null, error ? `${id}-error` : null]
    .filter(Boolean)
    .join(' ')

  return (
    <fieldset
      className={cn('m-0 min-w-0 border-0 p-0', className)}
      aria-describedby={describedBy || undefined}
      aria-invalid={error ? true : undefined}
      disabled={disabled}
    >
      <legend className="p-0 text-sm leading-body font-medium text-ink">{label}</legend>
      {description ? (
        <p id={`${id}-description`} className="m-0 mt-0.5 text-xs leading-body text-ink-2">
          {description}
        </p>
      ) : null}
      <div className="mt-1.5 grid [--inset:calc((var(--control-height-md)-18px)/2)]">
        {selectAll ? (
          <div className="mb-0.5 border-b border-line-soft pb-0.5 *:-ml-(--inset)">
            <Checkbox
              label={typeof selectAll === 'string' ? selectAll : 'Select all'}
              checked={parent}
              indeterminate={partial}
              disabled={disabled || open.length === 0}
              aria-controls={options.map((option) => `${id}-${option.value}`).join(' ')}
              onCheckedChange={() => {
                const next = new Set(checked)
                for (const option of open) {
                  if (parent) next.delete(option.value)
                  else next.add(option.value)
                }
                commit(next)
              }}
            />
          </div>
        ) : null}
        <div
          className={cn(
            // Pulled back by the checkbox's hit-area inset, so the squares line up with the legend.
            '-ml-(--inset)',
            orientation === 'horizontal' ? 'flex flex-wrap gap-x-5' : 'grid',
            selectAll && orientation === 'vertical' && 'pl-4',
          )}
        >
          {options.map((option) => (
            <Checkbox
              key={option.value}
              id={`${id}-${option.value}`}
              label={option.label}
              description={option.description}
              name={name}
              value={option.value}
              checked={checked.has(option.value)}
              disabled={disabled || option.disabled}
              onCheckedChange={(next) => toggle(option.value, next)}
            />
          ))}
        </div>
      </div>
      {error ? (
        <p id={`${id}-error`} className="m-0 mt-1 text-xs leading-body text-red">
          {error}
        </p>
      ) : null}
    </fieldset>
  )
}

export default CheckboxGroup
