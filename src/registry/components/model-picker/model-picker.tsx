'use client'

import { Popover as PopoverPrimitive } from '@base-ui/react/popover'
import { ArrowLeft, Check, ChevronDown, Columns3, Search } from 'lucide-react'
import { AnimatePresence, motion, useReducedMotion } from 'motion/react'
import { useId, useMemo, useRef, useState } from 'react'
import type { KeyboardEvent } from 'react'

import { motionTokens } from '@/lib/motion-tokens'
import { usePointerFocus } from '@/lib/use-pointer-focus'
import { cn } from '@/lib/utils'
import { Button } from '@/registry/components/button/button'
import SegmentedControl from '@/registry/components/segmented-control/segmented-control'

export type ModelSpeed = 'fast' | 'balanced' | 'slow'

/** One step of how long a model thinks before it answers. */
export interface ModelEffort {
  id: string
  label: string
  /** One line on the trade-off, shown under the levels. */
  hint?: string
}

export interface ModelOption {
  id: string
  name: string
  /** Context window in tokens. */
  context: number
  /** Price per million input tokens. */
  inputPrice: number
  /** Price per million output tokens. */
  outputPrice: number
  speed: ModelSpeed
  /** Capabilities such as "vision", "tools" or "reasoning". */
  tags?: string[]
  /** One line on what it is good at. */
  description?: string
  disabled?: boolean
  /** Effort levels the model supports, lowest first. Shows an effort switch while it is chosen. */
  efforts?: ModelEffort[]
  /** The level to land on when the model is chosen fresh. Defaults to the first. */
  defaultEffort?: string
}

export interface ModelPickerProps {
  models: ModelOption[]
  value?: string
  defaultValue?: string
  onValueChange?: (id: string, model: ModelOption) => void
  label?: string
  /** Currency of the prices. */
  currency?: string
  /** Opens the panel on first render. */
  defaultOpen?: boolean
  locale?: string
  /** The chosen effort level's id, for models with `efforts`. */
  effort?: string
  defaultEffort?: string
  /**
   * Called when the effort changes, by hand or because a newly chosen model lacks the old level and
   * the nearest one was taken.
   */
  onEffortChange?: (effort: string, model: ModelOption) => void
  className?: string
}

const speedLevel: Record<ModelSpeed, number> = { slow: 1, balanced: 2, fast: 3 }

/** Context sizes read as 128k or 1M. */
function tokens(count: number) {
  if (count >= 1_000_000) return `${Number((count / 1_000_000).toFixed(1))}M`
  return `${Math.round(count / 1000)}k`
}

/** Three bars, filled to the speed, beside the word, so it never rests on the bars alone. */
function Speed({ speed }: { speed: ModelSpeed }) {
  return (
    <span className="inline-flex items-center gap-1.5 text-ink-2">
      <span className="inline-flex items-end gap-px" aria-hidden="true">
        {[1, 2, 3].map((bar) => (
          <span
            key={bar}
            className={cn(
              'w-[3px] rounded-mark',
              bar <= speedLevel[speed] ? 'bg-ink-2' : 'bg-line',
            )}
            style={{ height: 4 + bar * 3 }}
          />
        ))}
      </span>
      {speed}
    </span>
  )
}

/** Rising bars filled to the effort, beside its word in the trigger. */
function EffortBars({ count, level }: { count: number; level: number }) {
  return (
    <span className="inline-flex h-3 items-end gap-px" aria-hidden="true">
      {Array.from({ length: count }, (_, bar) => (
        <span
          key={bar}
          className={cn(
            'w-[3px] rounded-mark transition-[background-color] duration-fast ease-standard motion-reduce:transition-none',
            bar <= level ? 'bg-ink-2' : 'bg-line',
          )}
          style={{ height: `${((bar + 1) / count) * 100}%` }}
        />
      ))}
    </span>
  )
}

/**
 * The effort to keep when switching models: the same level if the new model has it, otherwise the
 * one at the same height on its scale.
 */
function carryEffort(from: ModelOption | undefined, to: ModelOption, effort: string | undefined) {
  const levels = to.efforts ?? []
  if (levels.some((level) => level.id === effort)) return effort
  const before = from?.efforts ?? []
  const at = before.findIndex((level) => level.id === effort)
  if (at === -1 || before.length < 2) return to.defaultEffort ?? levels[0]?.id
  return levels[Math.round((at / (before.length - 1)) * (levels.length - 1))]?.id
}

/**
 * A picker for an AI model that shows what matters when choosing one: the context window, the price
 * per million tokens in and out, the speed and what it can do. Search narrows the list; Compare
 * swaps the list for a table of every model side by side.
 */
export function ModelPicker({
  models,
  value: valueProp,
  defaultValue,
  onValueChange,
  label = 'Model',
  currency = 'USD',
  defaultOpen = false,
  locale = 'en-US',
  effort: effortProp,
  defaultEffort,
  onEffortChange,
  className,
}: ModelPickerProps) {
  const uid = useId()
  const reduced = useReducedMotion()
  const trigger = useRef<HTMLButtonElement | null>(null)
  const pointerFocus = usePointerFocus(trigger)
  const [open, setOpen] = useState(defaultOpen)
  const [inner, setInner] = useState(defaultValue ?? models[0]?.id)
  const value = valueProp ?? inner
  const current = models.find((model) => model.id === value)
  const [innerEffort, setInnerEffort] = useState(defaultEffort)
  const efforts = current?.efforts ?? []
  const wanted = effortProp ?? innerEffort
  const effort =
    efforts.find((level) => level.id === wanted) ??
    efforts.find((level) => level.id === current?.defaultEffort) ??
    efforts[0]
  const level = effort ? efforts.indexOf(effort) : -1
  const setEffort = (id: string, model: ModelOption) => {
    if (effortProp === undefined) setInnerEffort(id)
    onEffortChange?.(id, model)
  }
  const [query, setQuery] = useState('')
  const [view, setView] = useState<'list' | 'compare'>('list')
  // The highlight starts on the chosen model.
  const [active, setActive] = useState(() =>
    Math.max(
      0,
      models.findIndex((model) => model.id === (valueProp ?? defaultValue)),
    ),
  )

  const price = useMemo(
    () =>
      new Intl.NumberFormat(locale, {
        style: 'currency',
        currency,
        minimumFractionDigits: 2,
        maximumFractionDigits: 2,
      }),
    [locale, currency],
  )
  const words = query.trim().toLowerCase().split(/\s+/).filter(Boolean)
  const shown = models.filter((model) =>
    words.every((word) =>
      [model.name, model.speed, ...(model.tags ?? [])].some((text) =>
        text.toLowerCase().includes(word),
      ),
    ),
  )

  // A model with effort levels keeps the panel open, so the effort can be set next.
  const choose = (model: ModelOption) => {
    if (model.disabled) return
    if (valueProp === undefined) setInner(model.id)
    onValueChange?.(model.id, model)
    if (!model.efforts?.length) {
      setOpen(false)
      return
    }
    const carried = carryEffort(current, model, effort?.id)
    if (carried && carried !== effort?.id) setEffort(carried, model)
    setView('list')
  }

  const onSearchKeyDown = (event: KeyboardEvent<HTMLInputElement>) => {
    const enabled = shown.filter((model) => !model.disabled)
    if (!enabled.length) return
    const at = Math.max(0, enabled.indexOf(shown[active] ?? enabled[0]!))
    const next = (index: number) => {
      event.preventDefault()
      const model = enabled[(index + enabled.length) % enabled.length]
      if (!model) return
      const position = shown.indexOf(model)
      setActive(position)
      document.getElementById(`${uid}-option-${position}`)?.scrollIntoView({ block: 'nearest' })
    }
    if (event.key === 'ArrowDown') next(at + 1)
    else if (event.key === 'ArrowUp') next(at - 1)
    else if (event.key === 'Home') next(0)
    else if (event.key === 'End') next(enabled.length - 1)
    else if (event.key === 'Enter') {
      event.preventDefault()
      const model = shown[active]
      if (model) choose(model)
    }
  }

  return (
    <div className={cn('grid min-w-0 gap-2', className)}>
      <label className="text-sm/[inherit] font-medium" htmlFor={`${uid}-trigger`}>
        {label}
      </label>
      <PopoverPrimitive.Root
        open={open}
        onOpenChange={(next) => {
          setOpen(next)
          if (next) {
            setQuery('')
            setView('list')
            setActive(
              Math.max(
                0,
                models.findIndex((model) => model.id === value),
              ),
            )
          }
        }}
      >
        <PopoverPrimitive.Trigger
          ref={trigger}
          id={`${uid}-trigger`}
          type="button"
          aria-haspopup="listbox"
          className="group/model relative box-border flex min-h-control-md w-full cursor-pointer items-center justify-between gap-3 rounded-control border border-line bg-surface px-3 text-left text-sm/[inherit] text-ink transition-[border-color,background-color] duration-fast ease-standard hover:border-line-strong hover:bg-hover data-popup-open:border-line-strong data-popup-open:bg-hover motion-reduce:transition-none"
        >
          <span className="flex min-w-0 items-baseline gap-2">
            <span className="truncate font-medium">{current?.name ?? 'Choose a model'}</span>
            {effort ? (
              <span className="inline-flex flex-none items-center gap-1.5 self-center text-xs text-ink-2">
                <EffortBars count={efforts.length} level={level} />
                {effort.label}
              </span>
            ) : null}
            {current ? (
              <span className="truncate text-xs text-ink-2 tabular-nums">
                {tokens(current.context)} context
              </span>
            ) : null}
          </span>
          <ChevronDown
            size={16}
            strokeWidth={1.75}
            aria-hidden="true"
            className="flex-none text-ink-3 [transition:transform_var(--duration-spring)_var(--ease-spring)] group-data-popup-open/model:rotate-180 motion-reduce:transition-none"
          />
        </PopoverPrimitive.Trigger>
        <PopoverPrimitive.Portal>
          <PopoverPrimitive.Positioner
            className="isolate z-1000"
            align="start"
            sideOffset={6}
            collisionPadding={12}
          >
            <PopoverPrimitive.Popup
              finalFocus={pointerFocus.content.finalFocus}
              className="grid w-[min(28rem,calc(100vw-24px))] origin-(--transform-origin) animate-select-in gap-1 rounded-panel border border-line bg-surface p-[5px] text-ink shadow-floating [--menu-x:0px] [--menu-y:-6px] data-closed:animate-select-out data-[side=top]:[--menu-y:6px] motion-reduce:animate-select-fade-in motion-reduce:data-closed:animate-select-fade-out"
            >
              {view === 'list' ? (
                <>
                  <div className="flex items-center gap-2 border-b border-line-soft px-2.5 pt-1 pb-1.5">
                    <Search
                      size={15}
                      strokeWidth={1.8}
                      className="flex-none text-ink-2"
                      aria-hidden="true"
                    />
                    <input
                      // The panel opens to search, as a combobox does.
                      // oxlint-disable-next-line jsx-a11y/no-autofocus
                      autoFocus
                      role="combobox"
                      aria-expanded
                      aria-controls={`${uid}-list`}
                      aria-activedescendant={shown.length ? `${uid}-option-${active}` : undefined}
                      aria-label={`Search ${label.toLowerCase()}s`}
                      value={query}
                      placeholder="Search by name or capability"
                      onChange={(event) => {
                        setQuery(event.target.value)
                        setActive(0)
                      }}
                      onKeyDown={onSearchKeyDown}
                      className="h-8 w-full min-w-0 border-0 bg-transparent text-sm text-ink outline-none placeholder:text-ink-3"
                    />
                  </div>
                  <div
                    id={`${uid}-list`}
                    role="listbox"
                    aria-label={label}
                    className="max-h-[min(320px,45vh)] overflow-y-auto overscroll-contain"
                  >
                    {shown.length === 0 ? (
                      <p className="m-0 px-3 py-5 text-center text-sm text-ink-2">
                        No model matches “{query.trim()}”.
                      </p>
                    ) : null}
                    {shown.map((model, index) => {
                      const selected = model.id === value
                      return (
                        // The search field drives the list by aria-activedescendant; options take the pointer only.
                        // oxlint-disable-next-line jsx-a11y/click-events-have-key-events
                        <div
                          key={model.id}
                          id={`${uid}-option-${index}`}
                          role="option"
                          tabIndex={-1}
                          aria-selected={selected}
                          aria-disabled={model.disabled || undefined}
                          onPointerMove={() => setActive(index)}
                          onClick={() => choose(model)}
                          className={cn(
                            'grid cursor-default grid-cols-[minmax(0,1fr)_auto] items-start gap-x-4 gap-y-1 rounded-[calc(var(--radius-panel)-6px)] px-2.5 py-2',
                            index === active && 'bg-hover',
                            model.disabled && 'opacity-45',
                          )}
                        >
                          <span className="flex min-w-0 items-center gap-1.5 text-sm font-medium">
                            <span className="truncate">{model.name}</span>
                            {selected ? (
                              <Check
                                size={15}
                                strokeWidth={2}
                                aria-hidden="true"
                                className="flex-none"
                              />
                            ) : null}
                          </span>
                          <span className="text-right text-xs text-ink-2 tabular-nums">
                            {tokens(model.context)} context
                          </span>
                          {model.description ? (
                            <span className="col-span-2 text-xs text-ink-2">
                              {model.description}
                            </span>
                          ) : null}
                          <span className="flex min-w-0 flex-wrap items-center gap-1">
                            {(model.tags ?? []).map((tag) => (
                              <span
                                key={tag}
                                className="rounded-chip border border-line px-1.5 py-px text-caption text-ink-2"
                              >
                                {tag}
                              </span>
                            ))}
                          </span>
                          <span className="flex items-center justify-end gap-3 text-xs tabular-nums">
                            <span className="text-ink-2">
                              {price.format(model.inputPrice)} / {price.format(model.outputPrice)}
                            </span>
                            <Speed speed={model.speed} />
                          </span>
                        </div>
                      )
                    })}
                  </div>
                  {current && effort ? (
                    <div className="grid gap-2 border-t border-line-soft px-2.5 pt-2.5 pb-1">
                      <span className="text-xs font-medium text-ink">Effort</span>
                      <SegmentedControl
                        label={`Effort for ${current.name}`}
                        options={efforts.map((option) => ({
                          value: option.id,
                          label: option.label,
                        }))}
                        value={effort.id}
                        onValueChange={(id) => setEffort(id, current)}
                        className="justify-self-start"
                      />
                      {/* A fixed height, so the panel holds still while hints of different lengths swap. */}
                      <div className="relative h-8" aria-live="polite">
                        <AnimatePresence initial={false} mode="popLayout">
                          <motion.p
                            key={`${current.id}-${effort.id}`}
                            className="absolute inset-x-0 top-0 m-0 text-xs leading-4 text-ink-2"
                            initial={{
                              opacity: 0,
                              filter: reduced ? 'none' : `blur(${motionTokens.blur.subtle}px)`,
                            }}
                            animate={{ opacity: 1, filter: reduced ? 'none' : 'blur(0px)' }}
                            exit={{
                              opacity: 0,
                              filter: reduced ? 'none' : `blur(${motionTokens.blur.subtle}px)`,
                            }}
                            transition={{
                              duration: reduced
                                ? motionTokens.duration.instant
                                : motionTokens.duration.fast,
                              ease: [...motionTokens.ease.standard],
                            }}
                          >
                            {effort.hint}
                          </motion.p>
                        </AnimatePresence>
                      </div>
                    </div>
                  ) : null}
                  <div className="flex items-center justify-between border-t border-line-soft px-2.5 pt-1.5 pb-0.5 text-caption text-ink-2">
                    <span>Prices per 1M tokens, in / out</span>
                    <Button
                      type="button"
                      variant="ghost"
                      size="xs"
                      className="px-2"
                      onClick={() => setView('compare')}
                    >
                      <Columns3 size={14} strokeWidth={1.8} aria-hidden="true" />
                      Compare
                    </Button>
                  </div>
                </>
              ) : (
                <div className="grid gap-1">
                  <div className="flex items-center gap-1 px-1 pt-0.5">
                    <Button
                      type="button"
                      variant="ghost"
                      size="xs"
                      // oxlint-disable-next-line jsx-a11y/no-autofocus -- the view swaps under the pointer, so focus moves with it
                      autoFocus
                      aria-label="Back to the list"
                      onClick={() => setView('list')}
                    >
                      <ArrowLeft size={15} strokeWidth={1.8} aria-hidden="true" />
                    </Button>
                    <span className="text-sm font-medium">Compare models</span>
                  </div>
                  <div className="overflow-x-auto">
                    <table className="w-full border-separate border-spacing-0 text-left text-xs">
                      <caption className="sr-only">Models side by side</caption>
                      <thead>
                        <tr className="text-ink-2">
                          {['Model', 'Context', 'In', 'Out', 'Speed'].map((head, index) => (
                            <th
                              key={head}
                              scope="col"
                              className={cn(
                                'h-8 border-b border-line-soft px-2.5 font-medium',
                                index > 0 && index < 4 && 'text-right',
                              )}
                            >
                              {head}
                            </th>
                          ))}
                        </tr>
                      </thead>
                      <tbody>
                        {models.map((model) => {
                          const selected = model.id === value
                          return (
                            <tr key={model.id} className={cn(selected && 'bg-accent-tint')}>
                              <th scope="row" className="h-9 px-2.5 font-medium">
                                <button
                                  type="button"
                                  disabled={model.disabled}
                                  aria-pressed={selected}
                                  onClick={() => choose(model)}
                                  className="cursor-pointer border-0 bg-transparent p-0 text-left text-xs font-medium text-ink hover:underline disabled:cursor-default disabled:opacity-45"
                                >
                                  {model.name}
                                </button>
                              </th>
                              <td className="px-2.5 text-right tabular-nums">
                                {tokens(model.context)}
                              </td>
                              <td className="px-2.5 text-right tabular-nums">
                                {price.format(model.inputPrice)}
                              </td>
                              <td className="px-2.5 text-right tabular-nums">
                                {price.format(model.outputPrice)}
                              </td>
                              <td className="px-2.5">
                                <Speed speed={model.speed} />
                              </td>
                            </tr>
                          )
                        })}
                      </tbody>
                    </table>
                  </div>
                </div>
              )}
            </PopoverPrimitive.Popup>
          </PopoverPrimitive.Positioner>
        </PopoverPrimitive.Portal>
      </PopoverPrimitive.Root>
    </div>
  )
}

export default ModelPicker
