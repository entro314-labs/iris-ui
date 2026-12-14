'use client'

import { Check, ChevronDown } from 'lucide-react'
import { useId, useState } from 'react'

import {
  getEnergyLevel,
  getEnergyLevels,
  interactionForgivenessStrategy,
  notificationStrategy,
  useOptionalEnergyLevel,
} from '@/lib/energy'
import type { EnergyLevel } from '@/lib/energy'
import { cn } from '@/lib/utils'
import { LevelBars } from '@/registry/components/level-bars/level-bars'
import { Popover, PopoverContent, PopoverTrigger } from '@/registry/components/popover/popover'

export interface EnergyDialProps {
  /**
   * Controlled energy level. When omitted inside `<IrisEnergyProvider>`, reads and writes the
   * provider's energy level automatically.
   */
  value?: EnergyLevel
  /** Initial energy level when used standalone (outside `<IrisEnergyProvider>`). Defaults to `75`. */
  defaultValue?: EnergyLevel
  /** Called whenever the user picks a level. */
  onValueChange?: (level: EnergyLevel) => void
  /**
   * `popover` renders a compact pill trigger with a 5-step panel; `inline` renders all 5 discrete
   * levels in a horizontal strip.
   */
  variant?: 'popover' | 'inline'
  /** Size of the trigger or inline buttons. Defaults to `'md'`. */
  size?: 'sm' | 'md'
  /** Show the numeric value (`100`, `75`, `50`, `25`, `0`) beside the label. Defaults to `true`. */
  showValue?: boolean
  /** Accessible name for the control. Defaults to `'Cognitive energy'`. */
  label?: string
  /** Open the popover initially (uncontrolled). Useful for previews and onboarding. */
  defaultOpen?: boolean
  /** Popover alignment relative to the trigger. Defaults to `'end'`. */
  align?: 'start' | 'center' | 'end'
  /** Popover side relative to the trigger. Defaults to `'bottom'`. */
  side?: 'top' | 'bottom' | 'left' | 'right'
  className?: string
}

/** Maps the 5 discrete levels (0..100) to 0..4 lit bars so Rest is genuinely empty, never an alarm. */
const barsFor = (level: EnergyLevel) => Math.round(level / 25)

const triggerSizes = {
  sm: 'h-control-sm px-2.5 text-label-sm gap-2',
  md: 'h-control-md px-3 text-label gap-2.5',
} as const

const inlineSizes = {
  sm: 'h-7 px-2.5 text-xs',
  md: 'h-control-sm px-3 text-label-sm',
} as const

/**
 * Escape-path-preserving selector for the five discrete Kumbatio energy levels (`100` Peak down to
 * `0` Rest). Uses cool neutral surfaces and Iris's `LevelBars` with zero red/green status shaming,
 * and carries `data-energy-exempt="true"` so the control never fades or hides at low energy.
 */
export function EnergyDial({
  value,
  defaultValue = 75,
  onValueChange,
  variant = 'popover',
  size = 'md',
  showValue = true,
  label = 'Cognitive energy',
  defaultOpen = false,
  align = 'end',
  side = 'bottom',
  className,
}: EnergyDialProps) {
  const provider = useOptionalEnergyLevel()
  const [inner, setInner] = useState<EnergyLevel>(defaultValue)
  const [open, setOpen] = useState(defaultOpen)
  const groupId = useId()

  const current: EnergyLevel = value ?? provider?.[0] ?? inner
  const def = getEnergyLevel(current)
  const levels = getEnergyLevels()
  const forgiveness = interactionForgivenessStrategy.resolve(current)
  const notifications = notificationStrategy.resolve(current)

  function select(next: EnergyLevel) {
    if (value === undefined) {
      if (provider) provider[1](next, 'manual')
      else setInner(next)
    }
    onValueChange?.(next)
  }

  const radio = (level: EnergyLevel) => (
    <input
      className="absolute inset-0 m-0 cursor-pointer appearance-none opacity-0"
      type="radio"
      name={groupId}
      value={level}
      checked={level === current}
      onChange={() => select(level)}
      onClick={(event) => {
        // Arrow navigation also dispatches a click with detail zero.
        if (event.detail > 0) setOpen(false)
      }}
      onKeyDown={(event) => {
        if (event.key === 'Enter' || event.key === ' ') {
          event.preventDefault()
          if (level !== current) select(level)
          setOpen(false)
        }
      }}
    />
  )
  if (variant === 'inline') {
    return (
      <div
        role="radiogroup"
        aria-label={label}
        data-energy-exempt="true"
        className={cn(
          'energy-exempt inline-flex flex-wrap items-center gap-1 rounded-button border border-line bg-canvas p-1',
          className,
        )}
      >
        {levels.map((item) => {
          const active = item.value === current
          return (
            <label
              key={item.value}
              className={cn(
                'relative has-focus-visible:[outline:var(--focus-outline-width,2px)_solid_var(--focus-outline)] has-focus-visible:outline-offset-2',
                'inline-flex cursor-pointer items-center gap-1.5 rounded-button font-medium tabular-nums transition-[background-color,color,box-shadow] duration-fast ease-standard motion-reduce:transition-none',
                inlineSizes[size],
                active
                  ? 'bg-surface text-ink shadow-btn'
                  : 'text-ink-2 hover:bg-hover hover:text-ink',
              )}
            >
              {radio(item.value)}
              <span>{item.label}</span>
              {showValue ? (
                <span className={cn('text-caption', active ? 'text-accent-ink' : 'text-ink-2')}>
                  {item.value}
                </span>
              ) : null}
            </label>
          )
        })}
      </div>
    )
  }

  const notificationSummary =
    notifications.priorityThreshold === 'none'
      ? 'Alerts held quietly'
      : notifications.priorityThreshold === 'critical'
        ? 'Urgent alerts only'
        : notifications.priorityThreshold === 'high'
          ? 'Important alerts batched'
          : 'Alerts arrive right away'

  return (
    <Popover open={open} onOpenChange={setOpen}>
      <PopoverTrigger
        type="button"
        data-energy-exempt="true"
        aria-label={`${label}: ${def.label} (${def.value})`}
        className={cn(
          'energy-exempt inline-flex cursor-pointer items-center rounded-button border border-line bg-surface font-medium text-ink shadow-btn transition-[background-color,border-color,box-shadow] duration-fast ease-standard hover:bg-hover hover:shadow-resting motion-reduce:transition-none',
          triggerSizes[size],
          className,
        )}
      >
        <LevelBars
          value={barsFor(current)}
          max={4}
          size="sm"
          tone={current === 0 ? 'neutral' : 'accent'}
          label={label}
          valueText={`${def.label} (${def.value})`}
        />
        <span className="leading-none">{def.label}</span>
        {showValue ? (
          <span className="text-caption leading-none text-ink-2 tabular-nums">{def.value}</span>
        ) : null}
        <ChevronDown
          size={14}
          strokeWidth={1.75}
          aria-hidden="true"
          className={cn(
            'text-ink-3 transition-transform duration-fast ease-standard motion-reduce:transition-none',
            open && 'rotate-180',
          )}
        />
      </PopoverTrigger>

      <PopoverContent
        align={align}
        side={side}
        data-energy-exempt="true"
        className="energy-exempt w-72 p-2"
        aria-labelledby={groupId}
      >
        <div className="flex items-baseline justify-between px-2.5 pt-1 pb-2">
          <span id={groupId} className="text-label font-medium text-ink">
            {label}
          </span>
          <span className="text-caption text-ink-3">Self-reported</span>
        </div>

        <div role="radiogroup" aria-labelledby={groupId} className="grid gap-0.5">
          {levels.map((item) => {
            const active = item.value === current
            return (
              <label
                key={item.value}
                className={cn(
                  'relative has-focus-visible:[outline:var(--focus-outline-width,2px)_solid_var(--focus-outline)] has-focus-visible:outline-offset-2',
                  'flex w-full cursor-pointer items-start gap-2.5 rounded-control px-2.5 py-2 text-left transition-[background-color,color] duration-fast ease-standard motion-reduce:transition-none',
                  active ? 'bg-accent-tint text-ink' : 'text-ink hover:bg-hover',
                )}
              >
                {radio(item.value)}
                <span className="pt-0.5">
                  <LevelBars
                    value={barsFor(item.value)}
                    max={4}
                    size="sm"
                    tone={item.value === 0 ? 'neutral' : 'accent'}
                    label={item.label}
                    valueText={`${item.label} (${item.value})`}
                  />
                </span>
                <span className="min-w-0 flex-1">
                  <span className="flex items-center gap-1.5 text-label leading-tight font-medium">
                    <span>{item.label}</span>
                    <span className="text-caption font-normal text-ink-2 tabular-nums">
                      {item.value}
                    </span>
                  </span>
                  <span className="mt-0.5 block text-xs leading-snug text-ink-2">
                    {item.description}
                  </span>
                </span>
                <span className="mt-0.5 flex size-4 shrink-0 items-center justify-center text-accent-ink">
                  {active ? <Check size={14} strokeWidth={2} aria-hidden="true" /> : null}
                </span>
              </label>
            )
          })}
        </div>

        <div className="mt-1.5 flex items-center justify-between border-t border-line px-2.5 pt-2 pb-1 text-caption text-ink-2 tabular-nums">
          <span>{notificationSummary}</span>
          <span>Undo {Math.round(forgiveness.undoWindowMs / 1000)} s</span>
        </div>
      </PopoverContent>
    </Popover>
  )
}

export default EnergyDial
