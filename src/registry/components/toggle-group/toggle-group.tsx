'use client'

import { forwardRef, useRef, useState } from 'react'
import type { ButtonHTMLAttributes, KeyboardEvent, ReactNode } from 'react'

import { cn } from '@/lib/utils'

export type ToggleSize = 'sm' | 'md'
export type ToggleVariant = 'outline' | 'ghost'

export interface ToggleProps extends Omit<ButtonHTMLAttributes<HTMLButtonElement>, 'onChange'> {
  pressed?: boolean
  defaultPressed?: boolean
  onPressedChange?: (pressed: boolean) => void
  size?: ToggleSize
  variant?: ToggleVariant
}

const sizes: Record<ToggleSize, string> = {
  sm: 'h-control-sm min-w-control-sm px-2.5 text-xs',
  md: 'h-control-md min-w-control-md px-3 text-sm',
}
const base =
  'inline-flex flex-none cursor-pointer items-center justify-center gap-1.5 font-medium text-ink-2 transition-[background-color,color,border-color,box-shadow] duration-fast ease-standard [-webkit-tap-highlight-color:transparent] enabled:hover:text-ink disabled:cursor-not-allowed disabled:opacity-45 aria-pressed:text-ink motion-reduce:transition-none [&_svg]:size-4 [&_svg]:flex-none'

/** A button that stays pressed or not, such as Bold or Show archived. */
export const Toggle = forwardRef<HTMLButtonElement, ToggleProps>(function Toggle(
  {
    pressed,
    defaultPressed = false,
    onPressedChange,
    size = 'md',
    variant = 'outline',
    className,
    onClick,
    type = 'button',
    ...props
  },
  ref,
) {
  const [inner, setInner] = useState(defaultPressed)
  const on = pressed ?? inner
  return (
    <button
      {...props}
      ref={ref}
      // oxlint-disable-next-line react/button-has-type -- defaults to "button"
      type={type}
      aria-pressed={on}
      onClick={(event) => {
        onClick?.(event)
        if (event.defaultPrevented) return
        if (pressed === undefined) setInner(!on)
        onPressedChange?.(!on)
      }}
      className={cn(
        base,
        sizes[size],
        'rounded-button',
        variant === 'outline'
          ? 'border border-line bg-surface enabled:hover:bg-hover aria-pressed:border-line-strong aria-pressed:bg-[color-mix(in_oklab,var(--control-on)_12%,var(--surface))]'
          : 'border-0 bg-transparent enabled:hover:bg-hover aria-pressed:bg-[color-mix(in_oklab,var(--control-on)_12%,transparent)]',
        className,
      )}
    />
  )
})

export interface ToggleGroupItem {
  value: string
  label: string
  /** An icon before the label, or in place of it with `iconOnly`. */
  icon?: ReactNode
  disabled?: boolean
}

interface ToggleGroupBase {
  items: ToggleGroupItem[]
  /** Accessible name of the group. */
  label: string
  size?: ToggleSize
  variant?: ToggleVariant
  orientation?: 'horizontal' | 'vertical'
  /** Shows icons alone; labels become each button's accessible name and tooltip. */
  iconOnly?: boolean
  disabled?: boolean
  className?: string
}

export interface ToggleGroupSingleProps extends ToggleGroupBase {
  /** One value at most; pressing the pressed one releases it unless `required`. */
  type: 'single'
  value?: string | null
  defaultValue?: string | null
  onValueChange?: (value: string | null) => void
  /** Keeps one value pressed: pressing it again does nothing. */
  required?: boolean
}

export interface ToggleGroupMultipleProps extends ToggleGroupBase {
  /** Any number of values. */
  type: 'multiple'
  value?: string[]
  defaultValue?: string[]
  onValueChange?: (value: string[]) => void
}

export type ToggleGroupProps = ToggleGroupSingleProps | ToggleGroupMultipleProps

/**
 * A set of toggle buttons joined into one control: one pressed at most, or any number. One tab
 * stop; arrow keys move between buttons and Space or Enter presses.
 */
export function ToggleGroup(props: ToggleGroupProps) {
  const {
    items,
    label,
    size = 'md',
    variant = 'outline',
    orientation = 'horizontal',
    iconOnly = false,
    disabled = false,
    className,
  } = props
  const [innerSingle, setInnerSingle] = useState(
    props.type === 'single' ? (props.defaultValue ?? null) : null,
  )
  const [innerMultiple, setInnerMultiple] = useState(
    props.type === 'multiple' ? (props.defaultValue ?? []) : [],
  )
  const pressed = new Set(
    props.type === 'single'
      ? [props.value === undefined ? innerSingle : props.value].filter((v): v is string => !!v)
      : (props.value ?? innerMultiple),
  )
  const [focus, setFocus] = useState<string | null>(null)
  const refs = useRef(new Map<string, HTMLButtonElement>())
  const open = items.filter((item) => !item.disabled && !disabled)
  const stop =
    open.find((item) => item.value === focus) ??
    open.find((item) => pressed.has(item.value)) ??
    open[0]

  const toggle = (value: string) => {
    if (props.type === 'single') {
      const next = pressed.has(value) ? (props.required ? value : null) : value
      if (props.value === undefined) setInnerSingle(next)
      props.onValueChange?.(next)
    } else {
      const set = new Set(pressed)
      if (set.has(value)) set.delete(value)
      else set.add(value)
      const next = items.filter((item) => set.has(item.value)).map((item) => item.value)
      if (props.value === undefined) setInnerMultiple(next)
      props.onValueChange?.(next)
    }
  }

  const onKeyDown = (event: KeyboardEvent<HTMLButtonElement>, value: string) => {
    const back = orientation === 'horizontal' ? 'ArrowLeft' : 'ArrowUp'
    const forward = orientation === 'horizontal' ? 'ArrowRight' : 'ArrowDown'
    const at = open.findIndex((item) => item.value === value)
    const target =
      event.key === forward
        ? open[(at + 1) % open.length]
        : event.key === back
          ? open[(at - 1 + open.length) % open.length]
          : event.key === 'Home'
            ? open[0]
            : event.key === 'End'
              ? open.at(-1)
              : undefined
    if (!target) return
    event.preventDefault()
    setFocus(target.value)
    refs.current.get(target.value)?.focus()
  }

  return (
    <div
      role="group"
      aria-label={label}
      className={cn(
        'inline-flex max-w-full',
        orientation === 'vertical' ? 'flex-col' : 'flex-row',
        variant === 'outline' ? 'rounded-button border border-line bg-hover p-[3px]' : 'gap-0.5',
        className,
      )}
    >
      {items.map((item) => {
        const on = pressed.has(item.value)
        const off = disabled || item.disabled
        return (
          <button
            key={item.value}
            ref={(node) => {
              if (node) refs.current.set(item.value, node)
              else refs.current.delete(item.value)
            }}
            type="button"
            aria-pressed={on}
            aria-label={iconOnly ? item.label : undefined}
            title={iconOnly ? item.label : undefined}
            disabled={off}
            tabIndex={stop?.value === item.value ? 0 : -1}
            onFocus={() => setFocus(item.value)}
            onClick={() => toggle(item.value)}
            onKeyDown={(event) => onKeyDown(event, item.value)}
            className={cn(
              base,
              sizes[size],
              'rounded-button border',
              variant === 'outline'
                ? // Pressed segments lift onto the surface like SegmentedControl's highlight.
                  'border-transparent bg-transparent aria-pressed:border-line aria-pressed:bg-surface aria-pressed:shadow-resting'
                : 'border-transparent bg-transparent enabled:hover:bg-hover aria-pressed:bg-[color-mix(in_oklab,var(--control-on)_12%,transparent)]',
              // Inside the outline tray the buttons sit 3px in, so they are 6px shorter than a control.
              variant === 'outline' &&
                (size === 'sm' ? 'h-[26px] min-w-[26px]' : 'h-[30px] min-w-[30px]'),
              iconOnly &&
                (variant === 'outline'
                  ? size === 'sm'
                    ? 'w-[26px] px-0'
                    : 'w-[30px] px-0'
                  : size === 'sm'
                    ? 'w-control-sm px-0'
                    : 'w-control-md px-0'),
            )}
          >
            {item.icon}
            {iconOnly ? null : item.label}
          </button>
        )
      })}
    </div>
  )
}

export default ToggleGroup
