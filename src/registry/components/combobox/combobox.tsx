'use client'

import { Check, ChevronDown, Plus, Search, X } from 'lucide-react'
import { animate, AnimatePresence, motion, useReducedMotion } from 'motion/react'
import { forwardRef, useEffect, useId, useImperativeHandle, useMemo, useRef, useState } from 'react'
import type {
  InputHTMLAttributes,
  KeyboardEvent,
  MouseEvent as ReactMouseEvent,
  ReactNode,
} from 'react'

import { motionTokens } from '@/lib/motion-tokens'
import { cn } from '@/lib/utils'

export interface ComboboxOption {
  value: string
  label: string
  disabled?: boolean
  keywords?: string[]
}

export interface ComboboxProps extends Omit<
  InputHTMLAttributes<HTMLInputElement>,
  'value' | 'defaultValue' | 'onChange' | 'placeholder'
> {
  label: string
  options: ComboboxOption[]
  value?: string
  defaultValue?: string
  onValueChange?: (value: string) => void
  description?: string
  placeholder?: string
  emptyMessage?: string
  /**
   * Offers a "Create" row when the typed text matches no option's label. It receives the trimmed
   * text; return the new option's value to select it (after adding it to `options`), or nothing to
   * leave the selection as it is.
   */
  onCreate?: (query: string) => string | void
  /** The create row's text. */
  createLabel?: (query: string) => string
  className?: string
}

/* Arrow keys move the highlight often, so it changes almost instantly. */
const optionClass =
  'flex min-h-9 cursor-pointer items-center justify-between gap-3 rounded-[calc(var(--radius-panel)-5px)] px-3 text-(length:--text-sm) text-ink outline-none select-none [transition:background-color_80ms_var(--ease-standard),color_80ms_var(--ease-standard)] data-[active=true]:bg-hover data-[disabled=true]:cursor-not-allowed data-[disabled=true]:opacity-[.42] motion-reduce:transition-none [&>span:first-child]:min-w-0 [&>span:first-child]:truncate'

/** Follows the listbox height with a critically damped spring, so filtering never snaps the menu. */
function AutoHeight({
  children,
  reduceMotion,
}: {
  children: ReactNode
  reduceMotion: boolean | null
}) {
  const innerRef = useRef<HTMLDivElement>(null)
  const [height, setHeight] = useState<number | 'auto'>('auto')
  useEffect(() => {
    const inner = innerRef.current
    if (!inner) return
    const observer = new ResizeObserver(() => setHeight(inner.offsetHeight))
    observer.observe(inner)
    return () => observer.disconnect()
  }, [])
  return (
    <motion.div
      className="overflow-hidden"
      initial={false}
      animate={{ height }}
      transition={reduceMotion ? { duration: 0 } : motionTokens.spring.smooth}
    >
      <div ref={innerRef}>{children}</div>
    </motion.div>
  )
}

const DEFAULT_CREATE_LABEL: NonNullable<ComboboxProps['createLabel']> = (text: string) =>
  `Create “${text}”`

export const Combobox = forwardRef<HTMLInputElement, ComboboxProps>(function Combobox(
  {
    label,
    options,
    value: controlledValue,
    defaultValue = '',
    onValueChange,
    description,
    placeholder = 'Search or select…',
    emptyMessage = 'No matches found',
    onCreate,
    createLabel = DEFAULT_CREATE_LABEL,
    id,
    className,
    disabled,
    onFocus,
    ...inputProps
  },
  forwardedRef,
) {
  const generatedId = useId()
  const controlId = id ?? generatedId
  const listboxId = `${controlId}-listbox`
  const hintId = description ? `${controlId}-description` : undefined
  const rootRef = useRef<HTMLDivElement>(null)
  const inputRef = useRef<HTMLInputElement>(null)
  const optionRefs = useRef<Record<string, HTMLDivElement | null>>({})
  const createRef = useRef<HTMLDivElement>(null)
  const reduceMotion = useReducedMotion()
  const [uncontrolledValue, setUncontrolledValue] = useState(defaultValue)
  const [open, setOpen] = useState(false)
  const [query, setQuery] = useState('')
  const [activeIndex, setActiveIndex] = useState(-1)
  const selectedValue = controlledValue ?? uncontrolledValue
  const selectedOption = options.find((option) => option.value === selectedValue)

  useImperativeHandle(forwardedRef, () => inputRef.current!)

  // A chosen label settles into the field: it rises in from below with a soft blur. Clearing fades the
  // placeholder in instead of snapping from the old label.
  const settledValue = useRef(selectedValue)
  useEffect(() => {
    if (settledValue.current === selectedValue) return
    settledValue.current = selectedValue
    const input = inputRef.current
    if (!input || reduceMotion || (selectedValue && open)) return
    const controls = selectedValue
      ? animate(
          input,
          {
            opacity: [0, 1],
            y: ['0.35em', '0em'],
            filter: [`blur(${motionTokens.blur.soft}px)`, 'blur(0px)'],
          },
          { duration: motionTokens.duration.standard, ease: [...motionTokens.ease.enter] },
        )
      : animate(
          input,
          { opacity: [0, 1] },
          { duration: motionTokens.duration.fast, ease: [...motionTokens.ease.enter] },
        )
    return () => controls.complete()
  }, [selectedValue, reduceMotion, open])

  const filteredOptions = useMemo(() => {
    const normalizedQuery = query.trim().toLocaleLowerCase()
    if (!normalizedQuery) return options
    return options.filter((option) =>
      [option.label, ...(option.keywords ?? [])].some((term) =>
        term.toLocaleLowerCase().includes(normalizedQuery),
      ),
    )
  }, [options, query])

  // The create row sits after the matches, at index filteredOptions.length, and moves with the arrow keys like them.
  const typed = query.trim()
  const canCreate =
    Boolean(onCreate) &&
    typed !== '' &&
    !options.some((option) => option.label.toLocaleLowerCase() === typed.toLocaleLowerCase())
  const createIndex = canCreate ? filteredOptions.length : -1
  const enabledIndices = filteredOptions.reduce<number[]>((indices, option, index) => {
    if (!option.disabled) indices.push(index)
    return indices
  }, [])
  if (canCreate) enabledIndices.push(createIndex)

  useEffect(() => {
    if (!open) return
    const activeOption = activeIndex >= 0 ? filteredOptions[activeIndex] : undefined
    const option = activeOption
      ? optionRefs.current[activeOption.value]
      : activeIndex === createIndex
        ? createRef.current
        : null
    const listbox = option?.parentElement
    if (option && listbox) {
      const top = option.offsetTop
      const bottom = top + option.offsetHeight
      if (top < listbox.scrollTop) listbox.scrollTop = top
      else if (bottom > listbox.scrollTop + listbox.clientHeight)
        listbox.scrollTop = bottom - listbox.clientHeight
    }
  }, [activeIndex, filteredOptions, open, createIndex])

  useEffect(() => {
    const handlePointerDown = (event: PointerEvent) => {
      if (rootRef.current && !rootRef.current.contains(event.target as Node)) {
        setOpen(false)
        setQuery('')
      }
    }
    document.addEventListener('pointerdown', handlePointerDown)
    return () => document.removeEventListener('pointerdown', handlePointerDown)
  }, [])

  const choose = (option: ComboboxOption) => {
    if (option.disabled) return
    setUncontrolledValue(option.value)
    onValueChange?.(option.value)
    setQuery('')
    setOpen(false)
    inputRef.current?.focus()
  }

  const create = () => {
    if (!onCreate || !typed) return
    const created = onCreate(typed)
    if (typeof created === 'string') {
      setUncontrolledValue(created)
      onValueChange?.(created)
    }
    setQuery('')
    setOpen(false)
    inputRef.current?.focus()
  }

  const clear = (event: ReactMouseEvent<HTMLButtonElement>) => {
    event.preventDefault()
    setUncontrolledValue('')
    onValueChange?.('')
    setQuery('')
    setOpen(true)
    inputRef.current?.focus()
  }

  const openMenu = () => {
    if (disabled) return
    setOpen(true)
    setQuery('')
    setActiveIndex(-1)
  }

  const handleKeyDown = (event: KeyboardEvent<HTMLInputElement>) => {
    if (disabled) return
    if (event.key === 'ArrowDown' || event.key === 'ArrowUp') {
      event.preventDefault()
      if (!open) {
        openMenu()
        return
      }
      if (!enabledIndices.length) return
      const currentPosition = enabledIndices.indexOf(activeIndex)
      const nextPosition =
        event.key === 'ArrowDown'
          ? (currentPosition + 1) % enabledIndices.length
          : (currentPosition - 1 + enabledIndices.length) % enabledIndices.length
      setActiveIndex(enabledIndices[nextPosition]!)
      return
    }
    if (event.key === 'Enter' && open && activeIndex >= 0) {
      event.preventDefault()
      if (activeIndex === createIndex) {
        create()
        return
      }
      const option = filteredOptions[activeIndex]
      if (option) choose(option)
      return
    }
    if (event.key === 'Escape' && open) {
      event.preventDefault()
      setOpen(false)
      setQuery('')
      return
    }
  }

  const inputValue = open ? query : (selectedOption?.label ?? '')
  const activeOption = activeIndex >= 0 ? filteredOptions[activeIndex] : undefined
  const activeId = activeOption
    ? `${controlId}-option-${activeOption.value}`
    : activeIndex === createIndex && canCreate
      ? `${controlId}-create`
      : undefined

  return (
    <div ref={rootRef} className="relative grid min-w-0 gap-2">
      <label htmlFor={controlId} className="text-(length:--text-sm) font-medium">
        {label}
      </label>
      {/* Open keeps the strong border and fill over the focus border, as long as the menu shows. */}
      <div
        className={cn(
          'relative z-2 flex min-h-control-md items-center gap-2 rounded-control border border-line bg-surface px-3 text-ink [transition:border-color_var(--duration-fast)_var(--ease-standard),background-color_var(--duration-fast)_var(--ease-standard),box-shadow_var(--duration-fast)_var(--ease-standard)] focus-within:shadow-[0_0_0_3px_var(--focus-ring)] motion-reduce:transition-none',
          open ? 'border-line-strong bg-hover' : 'focus-within:border-accent',
          !disabled && 'hover:border-line-strong hover:bg-hover',
          disabled && 'cursor-not-allowed opacity-50',
          className,
        )}
      >
        <Search
          className="flex-[0_0_auto] text-ink-3"
          size={16}
          strokeWidth={1.75}
          aria-hidden="true"
        />
        <input
          {...inputProps}
          ref={inputRef}
          id={controlId}
          type="text"
          className="w-full min-w-0 border-0 bg-transparent p-0 text-(length:--text-sm) text-ink outline-none placeholder:text-ink-3"
          role="combobox"
          value={inputValue}
          // While searching, the chosen label stays in place as muted placeholder copy instead of vanishing.
          placeholder={selectedOption?.label ?? placeholder}
          disabled={disabled}
          aria-describedby={hintId}
          aria-expanded={open}
          aria-controls={open ? listboxId : undefined}
          aria-autocomplete="list"
          aria-activedescendant={open ? activeId : undefined}
          onFocus={(event) => {
            onFocus?.(event)
            openMenu()
          }}
          onClick={openMenu}
          onChange={(event) => {
            setQuery(event.target.value)
            setOpen(true)
            setActiveIndex(-1)
          }}
          onKeyDown={handleKeyDown}
        />
        <AnimatePresence initial={false}>
          {selectedOption && !disabled && (
            <motion.button
              type="button"
              className="grid size-[22px] flex-[0_0_auto] place-items-center rounded-button border-0 bg-transparent text-ink-3 [transition:background-color_var(--duration-fast)_var(--ease-standard),color_var(--duration-fast)_var(--ease-standard)] hover:bg-hover hover:text-ink focus-visible:[--focus-outline-offset:1px] motion-reduce:transition-none"
              aria-label="Clear selection"
              onMouseDown={(event) => event.preventDefault()}
              onClick={clear}
              initial={
                reduceMotion
                  ? { opacity: 0 }
                  : { opacity: 0, scale: 0.6, filter: `blur(${motionTokens.blur.subtle}px)` }
              }
              animate={{
                opacity: 1,
                scale: 1,
                filter: 'blur(0px)',
                transition: reduceMotion
                  ? { duration: motionTokens.duration.instant }
                  : {
                      ...motionTokens.spring.snappy,
                      opacity: { duration: motionTokens.duration.fast },
                    },
              }}
              exit={{
                opacity: 0,
                ...(reduceMotion
                  ? {}
                  : { scale: 0.6, filter: `blur(${motionTokens.blur.subtle}px)` }),
                transition: {
                  duration: motionTokens.duration.instant,
                  ease: [...motionTokens.ease.standard],
                },
              }}
              whileTap={{
                scale: reduceMotion ? 1 : 0.96,
                transition: {
                  duration: motionTokens.duration.instant,
                  ease: [...motionTokens.ease.standard],
                },
              }}
            >
              <X size={16} strokeWidth={1.75} aria-hidden="true" />
            </motion.button>
          )}
        </AnimatePresence>
        <ChevronDown
          className={cn(
            'flex-[0_0_auto] text-ink-3 transition-transform duration-spring ease-spring motion-reduce:transition-none',
            open && 'rotate-180',
          )}
          size={16}
          strokeWidth={1.75}
          aria-hidden="true"
        />
      </div>
      {description && (
        <span id={hintId} className="text-(length:--text-xs) text-ink-3">
          {description}
        </span>
      )}
      <AnimatePresence initial={false}>
        {open && (
          <motion.div
            className="absolute top-[calc(100%+8px)] right-0 left-0 z-80 origin-top overflow-hidden rounded-panel border border-line bg-surface p-[5px] text-ink shadow-floating will-change-[transform,opacity]"
            initial={reduceMotion ? { opacity: 0 } : { opacity: 0, y: -6, scale: 0.97 }}
            animate={{
              opacity: 1,
              y: 0,
              scale: 1,
              transition: reduceMotion
                ? { duration: motionTokens.duration.instant }
                : {
                    ...motionTokens.spring.snappy,
                    opacity: {
                      duration: motionTokens.duration.fast,
                      ease: [...motionTokens.ease.enter],
                    },
                  },
            }}
            exit={{
              opacity: 0,
              ...(reduceMotion ? {} : { y: -4, scale: 0.98 }),
              transition: {
                duration: motionTokens.duration.instant,
                ease: [...motionTokens.ease.standard],
              },
            }}
            role="presentation"
          >
            <AutoHeight reduceMotion={reduceMotion}>
              <div
                id={listboxId}
                className="max-h-[min(300px,40vh)] overflow-y-auto overscroll-contain"
                role="listbox"
                aria-label={`${label} options`}
              >
                {filteredOptions.length || canCreate
                  ? filteredOptions.map((option, index) => (
                      // oxlint-disable-next-line jsx-a11y/click-events-have-key-events, jsx-a11y/interactive-supports-focus -- options are reached through aria-activedescendant; the input handles the keys
                      <div
                        key={option.value}
                        ref={(element) => {
                          optionRefs.current[option.value] = element
                        }}
                        id={`${controlId}-option-${option.value}`}
                        className={optionClass}
                        data-active={index === activeIndex ? 'true' : undefined}
                        data-disabled={option.disabled ? 'true' : undefined}
                        role="option"
                        aria-selected={option.value === selectedValue}
                        aria-disabled={option.disabled || undefined}
                        onMouseDown={(event) => event.preventDefault()}
                        onMouseEnter={() => !option.disabled && setActiveIndex(index)}
                        onClick={() => choose(option)}
                      >
                        <span>{option.label}</span>
                        {option.value === selectedValue && (
                          <Check
                            className="flex-[0_0_auto] text-ink"
                            size={16}
                            strokeWidth={1.75}
                            aria-hidden="true"
                          />
                        )}
                      </div>
                    ))
                  : null}
                {canCreate ? (
                  // oxlint-disable-next-line jsx-a11y/click-events-have-key-events, jsx-a11y/interactive-supports-focus -- reached through aria-activedescendant like the options; the input handles the keys
                  <div
                    ref={createRef}
                    id={`${controlId}-create`}
                    className={cn(
                      optionClass,
                      'justify-start text-ink-2 data-[active=true]:text-ink',
                    )}
                    data-active={activeIndex === createIndex ? 'true' : undefined}
                    role="option"
                    aria-selected={false}
                    onMouseDown={(event) => event.preventDefault()}
                    onMouseEnter={() => setActiveIndex(createIndex)}
                    onClick={create}
                  >
                    <Plus
                      className="flex-[0_0_auto] text-ink-3"
                      size={16}
                      strokeWidth={1.75}
                      aria-hidden="true"
                    />
                    <span>{createLabel(typed)}</span>
                  </div>
                ) : filteredOptions.length ? null : (
                  <motion.div
                    className="p-3 text-(length:--text-sm) text-ink-3"
                    role="status"
                    initial={
                      reduceMotion
                        ? false
                        : { opacity: 0, y: 4, filter: `blur(${motionTokens.blur.soft}px)` }
                    }
                    animate={{ opacity: 1, y: 0, filter: 'blur(0px)' }}
                    transition={{
                      duration: motionTokens.duration.standard,
                      ease: [...motionTokens.ease.enter],
                    }}
                  >
                    {emptyMessage}
                  </motion.div>
                )}
              </div>
            </AutoHeight>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  )
})

Combobox.displayName = 'Combobox'
