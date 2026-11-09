'use client'

import { Popover as PopoverPrimitive } from '@base-ui/react/popover'
import { Check, ChevronDown, ChevronRight } from 'lucide-react'
import { motion, useReducedMotion } from 'motion/react'
import { Fragment, useId, useRef, useState } from 'react'
import type { KeyboardEvent } from 'react'

import { motionTokens } from '@/lib/motion-tokens'
import { usePointerFocus } from '@/lib/use-pointer-focus'
import { cn } from '@/lib/utils'

export interface CascaderOption {
  value: string
  label: string
  /** Options one level down. An option without children is a leaf that can be chosen. */
  children?: CascaderOption[]
  disabled?: boolean
}

export interface CascaderProps {
  label: string
  description?: string
  options: CascaderOption[]
  /** The chosen path, from the top level down to a leaf. */
  value?: string[]
  defaultValue?: string[]
  onValueChange?: (path: string[]) => void
  placeholder?: string
  /** Shown between the levels of the chosen path. */
  separator?: string
  disabled?: boolean
  /** Opens the panel on first render. */
  defaultOpen?: boolean
  id?: string
  className?: string
}

/** The options at each level along `path`: the top level, then the children of each step. */
function columnsFor(options: CascaderOption[], path: string[]) {
  const columns = [options]
  for (const value of path) {
    const children = columns.at(-1)?.find((option) => option.value === value)?.children
    if (!children?.length) break
    columns.push(children)
  }
  return columns
}

function labelsFor(options: CascaderOption[], path: string[]) {
  const labels: string[] = []
  let level: CascaderOption[] | undefined = options
  for (const value of path) {
    const option: CascaderOption | undefined = level?.find((item) => item.value === value)
    if (!option) break
    labels.push(option.label)
    level = option.children
  }
  return labels
}

const { spring } = motionTokens
const noPath: string[] = []

/**
 * A select for a choice that sits in a hierarchy, such as a region inside a country or a document
 * inside a project. The panel shows one column per level; pointing at an option or pressing → opens
 * the next column, and only a leaf can be chosen.
 */
export function Cascader({
  label,
  description,
  options,
  value: valueProp,
  defaultValue = noPath,
  onValueChange,
  placeholder = 'Choose',
  separator = '/',
  disabled = false,
  defaultOpen = false,
  id,
  className,
}: CascaderProps) {
  const generatedId = useId()
  const controlId = id ?? generatedId
  const hintId = description ? `${controlId}-description` : undefined
  const reduced = useReducedMotion()
  const trigger = useRef<HTMLButtonElement | null>(null)
  const pointerFocus = usePointerFocus(trigger)
  const panel = useRef<HTMLDivElement>(null)

  const [uncontrolled, setUncontrolled] = useState(defaultValue)
  const value = valueProp ?? uncontrolled
  const [open, setOpen] = useState(defaultOpen)
  // The highlighted path while the panel is open; it starts on the chosen one.
  const [active, setActive] = useState<string[]>(value)
  const columns = columnsFor(options, active)
  const labels = labelsFor(options, value)

  const focusOption = (column: number, optionValue: string | undefined) => {
    requestAnimationFrame(() => {
      const list = panel.current?.querySelector(`[data-column="${column}"]`)
      const target =
        (optionValue &&
          list?.querySelector<HTMLElement>(`[data-value="${CSS.escape(optionValue)}"]`)) ||
        list?.querySelector<HTMLElement>('[role="option"]:not([aria-disabled="true"])')
      target?.focus()
    })
  }

  const choose = (path: string[]) => {
    if (valueProp === undefined) setUncontrolled(path)
    onValueChange?.(path)
    setOpen(false)
  }

  const onOptionKeyDown =
    (column: number, option: CascaderOption) => (event: KeyboardEvent<HTMLDivElement>) => {
      const list = columns[column] ?? []
      const enabled = list.filter((item) => !item.disabled)
      const position = enabled.findIndex((item) => item.value === option.value)
      const path = [...active.slice(0, column), option.value]
      const move = (next: CascaderOption | undefined) => {
        if (!next) return
        event.preventDefault()
        setActive([...active.slice(0, column), next.value])
        focusOption(column, next.value)
      }
      switch (event.key) {
        case 'ArrowDown':
          move(enabled[(position + 1) % enabled.length])
          break
        case 'ArrowUp':
          move(enabled[(position - 1 + enabled.length) % enabled.length])
          break
        case 'Home':
          move(enabled[0])
          break
        case 'End':
          move(enabled.at(-1))
          break
        case 'ArrowRight':
          if (!option.children?.length) break
          event.preventDefault()
          setActive(path)
          focusOption(column + 1, undefined)
          break
        case 'ArrowLeft':
          if (column === 0) break
          event.preventDefault()
          setActive(active.slice(0, column))
          focusOption(column - 1, active[column - 1])
          break
        case 'Enter':
        case ' ':
          event.preventDefault()
          if (option.children?.length) {
            setActive(path)
            focusOption(column + 1, undefined)
          } else choose(path)
          break
        default:
          break
      }
    }

  return (
    <div className={cn('grid min-w-0 gap-2', className)}>
      <label className="text-sm/[inherit] font-medium" htmlFor={controlId}>
        {label}
      </label>
      <PopoverPrimitive.Root
        open={open}
        onOpenChange={(next) => {
          if (next) setActive(value)
          setOpen(next)
        }}
      >
        <PopoverPrimitive.Trigger
          ref={trigger}
          id={controlId}
          type="button"
          disabled={disabled}
          aria-haspopup="listbox"
          aria-describedby={hintId}
          className={cn(
            'group/cascader relative box-border flex min-h-control-md w-full cursor-pointer items-center justify-between gap-3 rounded-control border border-line bg-surface px-3 text-left text-sm/[inherit] text-ink transition-[border-color,background-color,box-shadow] duration-fast ease-standard motion-reduce:transition-none',
            'focus-visible:border-line-strong hover:enabled:border-line-strong hover:enabled:bg-hover disabled:cursor-not-allowed disabled:opacity-50 data-popup-open:border-line-strong data-popup-open:bg-hover',
          )}
        >
          <span className="min-w-0 flex-1 truncate">
            {labels.length ? (
              labels.map((text, index) => (
                // A path may repeat a label at different levels, so the level is part of the key.
                // oxlint-disable-next-line react/no-array-index-key
                <Fragment key={`${index}-${text}`}>
                  {index > 0 ? (
                    <span className="px-1.5 text-ink-3" aria-hidden="true">
                      {separator}
                    </span>
                  ) : null}
                  <span className={index < labels.length - 1 ? 'text-ink-2' : undefined}>
                    {text}
                  </span>
                </Fragment>
              ))
            ) : (
              <span className="text-ink-3">{placeholder}</span>
            )}
          </span>
          <ChevronDown
            size={16}
            strokeWidth={1.75}
            aria-hidden="true"
            className="flex-none text-ink-3 [transition:transform_var(--duration-spring)_var(--ease-spring)] group-data-popup-open/cascader:transform-[rotate(180deg)] motion-reduce:transition-none"
          />
        </PopoverPrimitive.Trigger>
        <PopoverPrimitive.Portal>
          <PopoverPrimitive.Positioner
            className="isolate z-1000"
            align="start"
            sideOffset={4}
            collisionPadding={12}
          >
            {/* Focus lands on the chosen option (or the first) rather than the panel's first tab stop. */}
            <PopoverPrimitive.Popup
              ref={panel}
              initialFocus={() => {
                focusOption(Math.max(0, value.length - 1), value.at(-1))
                return false
              }}
              finalFocus={pointerFocus.content.finalFocus}
              className="flex max-w-[calc(100vw-20px)] origin-(--transform-origin) animate-select-in overflow-x-auto rounded-panel border border-line bg-surface text-ink shadow-floating [--menu-x:0px] [--menu-y:-6px] data-closed:animate-select-out data-[side=top]:[--menu-y:6px] motion-reduce:animate-select-fade-in motion-reduce:data-closed:animate-select-fade-out"
            >
              {columns.map((list, column) => (
                <motion.div
                  // A column is replaced when its parent changes, so it can enter afresh.
                  key={active.slice(0, column).join('\u0000') || 'root'}
                  role="listbox"
                  aria-label={column === 0 ? label : labelsFor(options, active).at(column - 1)}
                  data-column={column}
                  className="max-h-[min(288px,var(--available-height))] w-48 flex-none overflow-y-auto p-1.5 not-first:border-l not-first:border-line-soft"
                  initial={reduced || column === 0 ? false : { opacity: 0, x: -6 }}
                  animate={{ opacity: 1, x: 0 }}
                  transition={spring.snappy}
                >
                  {list.map((option) => {
                    const highlighted = active[column] === option.value
                    const chosen = value[column] === option.value && value.length === column + 1
                    const branch = Boolean(option.children?.length)
                    return (
                      <div
                        key={option.value}
                        role="option"
                        tabIndex={highlighted ? 0 : -1}
                        data-value={option.value}
                        aria-selected={chosen}
                        aria-disabled={option.disabled || undefined}
                        className={cn(
                          'relative flex min-h-9 cursor-default items-center gap-2 rounded-[calc(var(--radius-panel)-6px)] pr-2 pl-[11px] text-sm/[inherit] text-ink transition-[background-color] duration-instant ease-standard outline-none select-none hover:bg-hover focus-visible:bg-hover motion-reduce:transition-none',
                          highlighted && branch && 'bg-hover',
                          option.disabled && 'pointer-events-none opacity-45',
                        )}
                        onPointerEnter={() => {
                          if (!option.disabled)
                            setActive([...active.slice(0, column), option.value])
                        }}
                        onClick={() => {
                          if (option.disabled) return
                          const path = [...active.slice(0, column), option.value]
                          if (branch) setActive(path)
                          else choose(path)
                        }}
                        onKeyDown={onOptionKeyDown(column, option)}
                      >
                        <span className="min-w-0 flex-1 truncate">{option.label}</span>
                        {branch ? (
                          <ChevronRight
                            size={15}
                            strokeWidth={1.75}
                            aria-hidden="true"
                            className="flex-none text-ink-2"
                          />
                        ) : chosen ? (
                          <Check size={16} strokeWidth={1.75} aria-hidden="true" />
                        ) : null}
                      </div>
                    )
                  })}
                </motion.div>
              ))}
            </PopoverPrimitive.Popup>
          </PopoverPrimitive.Positioner>
        </PopoverPrimitive.Portal>
      </PopoverPrimitive.Root>
      {description ? (
        <span id={hintId} className="text-xs/[inherit] text-ink-3">
          {description}
        </span>
      ) : null}
    </div>
  )
}

export default Cascader
