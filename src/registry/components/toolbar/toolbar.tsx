'use client'

import { createContext, forwardRef, useContext, useLayoutEffect, useRef } from 'react'
import type { ButtonHTMLAttributes, HTMLAttributes, KeyboardEvent, ReactNode } from 'react'

import { cn } from '@/lib/utils'
import { Divider } from '@/registry/components/divider/divider'

export interface ToolbarProps extends HTMLAttributes<HTMLDivElement> {
  /** Accessible name, such as "Formatting". */
  label: string
  orientation?: 'horizontal' | 'vertical'
  /** Sits on a raised surface; `false` leaves the tools on whatever is behind them. */
  framed?: boolean
  children?: ReactNode
}

/**
 * What arrow keys move between: enabled controls, except fields that need the arrows for their own
 * caret.
 */
const ITEMS =
  'button:not(:disabled), a[href], [role=button]:not([aria-disabled=true]), select:not(:disabled), input:not(:disabled):not([type=text]):not([type=search]):not([type=email]):not([type=url]):not([type=number]):not([type=password])'
const TEXT_FIELD = 'input, textarea, [contenteditable=true]'

const OrientationContext = createContext<'horizontal' | 'vertical'>('horizontal')

/**
 * A row (or column) of tools that is one tab stop: arrow keys move between its controls, Home and
 * End jump to the ends, and Tab leaves it. Focus comes back to the control used last.
 */
export function Toolbar({
  label,
  orientation = 'horizontal',
  framed = true,
  className,
  onKeyDown,
  onFocus,
  children,
  ...props
}: ToolbarProps) {
  const root = useRef<HTMLDivElement>(null)
  const current = useRef<HTMLElement | null>(null)
  const items = () => Array.from(root.current?.querySelectorAll<HTMLElement>(ITEMS) ?? [])

  // Roving tab stop over whatever controls the children render: the last one used, else the first.
  useLayoutEffect(() => {
    const list = items()
    const stop = current.current && list.includes(current.current) ? current.current : list[0]
    for (const item of list) item.tabIndex = item === stop ? 0 : -1
  })

  const move = (event: KeyboardEvent<HTMLDivElement>) => {
    const target = event.target
    if (!(target instanceof Element) || target.closest(TEXT_FIELD)) return
    const list = items()
    const index = list.findIndex((item) => item === target || item.contains(target))
    if (index === -1) return
    const back = orientation === 'horizontal' ? 'ArrowLeft' : 'ArrowUp'
    const forward = orientation === 'horizontal' ? 'ArrowRight' : 'ArrowDown'
    const rtl =
      orientation === 'horizontal' && getComputedStyle(event.currentTarget).direction === 'rtl'
    const step = event.key === forward ? (rtl ? -1 : 1) : event.key === back ? (rtl ? 1 : -1) : 0
    const next =
      event.key === 'Home'
        ? list[0]
        : event.key === 'End'
          ? list.at(-1)
          : step
            ? list[(index + step + list.length) % list.length]
            : undefined
    if (!next) return
    event.preventDefault()
    for (const item of list) item.tabIndex = item === next ? 0 : -1
    current.current = next
    next.focus()
  }

  return (
    <OrientationContext.Provider value={orientation}>
      {/* oxlint-disable-next-line jsx-a11y/interactive-supports-focus -- a composite widget: focus lives on its controls through a roving tab stop, not on the toolbar itself */}
      <div
        {...props}
        ref={root}
        role="toolbar"
        aria-label={label}
        aria-orientation={orientation}
        onKeyDown={(event) => {
          onKeyDown?.(event)
          if (!event.defaultPrevented) move(event)
        }}
        onFocus={(event) => {
          onFocus?.(event)
          const item = items().find((candidate) => candidate === event.target)
          if (item) current.current = item
        }}
        className={cn(
          'inline-flex max-w-full gap-0.5',
          orientation === 'horizontal'
            ? 'flex-row flex-wrap items-center'
            : 'flex-col items-stretch',
          framed && 'rounded-button bg-surface p-1 shadow-card',
          className,
        )}
      >
        {children}
      </div>
    </OrientationContext.Provider>
  )
}

/** A set of related tools inside a toolbar, named for screen readers when `label` is given. */
export function ToolbarGroup({
  label,
  className,
  ...props
}: HTMLAttributes<HTMLDivElement> & { label?: string }) {
  const orientation = useContext(OrientationContext)
  return (
    <div
      {...props}
      role="group"
      aria-label={label}
      className={cn(
        'flex gap-0.5',
        orientation === 'horizontal' ? 'flex-row items-center' : 'flex-col',
        className,
      )}
    />
  )
}

/** A hairline between groups, across the toolbar's direction. */
export function ToolbarSeparator({ className }: { className?: string }) {
  const orientation = useContext(OrientationContext)
  return (
    <Divider
      vertical={orientation === 'horizontal'}
      className={cn(
        orientation === 'horizontal' ? 'mx-1 my-1.5 min-h-5' : 'mx-1.5 my-1 w-auto',
        className,
      )}
    />
  )
}

export interface ToolbarButtonProps extends ButtonHTMLAttributes<HTMLButtonElement> {
  /** Accessible name; also shown as the button's text when it has no children. */
  label: string
  /** Makes it a toggle (`aria-pressed`) shown filled while on, such as Bold. */
  pressed?: boolean
  /** An icon; with no children the button is a square of the icon alone. */
  icon?: ReactNode
}

/** A compact tool: an icon, a short label, or both, optionally a toggle. */
export const ToolbarButton = forwardRef<HTMLButtonElement, ToolbarButtonProps>(
  function ToolbarButton(
    { label, pressed, icon, className, children, type = 'button', ...props },
    ref,
  ) {
    const iconOnly = Boolean(icon) && children == null
    return (
      <button
        {...props}
        ref={ref}
        // oxlint-disable-next-line react/button-has-type -- defaults to "button"; a caller may pass "submit" for a form's toolbar
        type={type}
        aria-pressed={pressed}
        aria-label={iconOnly ? label : props['aria-label']}
        title={iconOnly ? (props.title ?? label) : props.title}
        className={cn(
          'inline-flex h-8 min-w-8 flex-none cursor-pointer items-center justify-center gap-1.5 rounded-button border-0 bg-transparent text-sm font-medium text-ink-2 transition-[background-color,color,scale] duration-fast ease-standard [-webkit-tap-highlight-color:transparent] enabled:hover:bg-hover enabled:hover:text-ink enabled:active:scale-[.96] disabled:cursor-default disabled:opacity-40 motion-reduce:transition-none [&_svg]:size-4 [&_svg]:flex-none',
          iconOnly ? 'w-8 px-0' : 'px-2.5',
          // The pressed tint every Iris toggle shares: the control colour at 12%, so on reads apart from hover.
          pressed &&
            'bg-[color-mix(in_oklab,var(--control-on)_12%,transparent)] text-ink enabled:hover:bg-[color-mix(in_oklab,var(--control-on)_12%,transparent)]',
          className,
        )}
      >
        {icon}
        {iconOnly ? null : (children ?? label)}
      </button>
    )
  },
)

export default Toolbar
