'use client'

import { useId, useMemo, useState } from 'react'

import { SERIES_HUES } from '@/lib/tiles'
import { cn } from '@/lib/utils'
import { Avatar } from '@/registry/components/avatar/avatar'
import SegmentedControl from '@/registry/components/segmented-control/segmented-control'

export type RentSplitMode = 'equal' | 'size' | 'custom'

export interface RentSplitPerson {
  id: string
  name: string
  /** Room size in square metres, for splitting by size. */
  roomSize?: number
}

export interface RentSplitProps {
  /** What is being split, such as "Electricity, October". */
  label: string
  /** The bill's total. */
  total: number
  people: RentSplitPerson[]
  currency?: string
  defaultMode?: RentSplitMode
  /** Called with each person's share whenever the split changes. */
  onChange?: (shares: Record<string, number>, mode: RentSplitMode) => void
  locale?: string
  className?: string
}

const modes = [
  { value: 'equal', label: 'Equal' },
  { value: 'size', label: 'By room size' },
  { value: 'custom', label: 'Custom' },
]

/**
 * Splits `total` by `weights` into whole cents that add up exactly: each share is rounded down, and
 * the cents left over go to the largest remainders.
 */
export function splitCents(total: number, weights: number[]): number[] {
  const cents = Math.round(total * 100)
  const sum = weights.reduce((acc, weight) => acc + weight, 0)
  if (!sum) return weights.map(() => 0)
  const raw = weights.map((weight) => (cents * weight) / sum)
  const floors = raw.map(Math.floor)
  let left = cents - floors.reduce((acc, value) => acc + value, 0)
  const order = raw
    .map((value, index) => ({ index, rest: value - Math.floor(value) }))
    .toSorted((a, b) => b.rest - a.rest)
  for (const { index } of order) {
    if (left <= 0) break
    floors[index] = (floors[index] ?? 0) + 1
    left -= 1
  }
  return floors.map((value) => value / 100)
}

/**
 * Splits a shared bill between flatmates: equally, by the size of each room, or by amounts typed
 * in. Every share is shown with its part of the total, the shares always add up to the cent, and a
 * custom split says how much is left to assign or over.
 */
export function RentSplit({
  label,
  total,
  people,
  currency = 'EUR',
  defaultMode = 'equal',
  onChange,
  locale = 'en-GB',
  className,
}: RentSplitProps) {
  const uid = useId()
  const [mode, setMode] = useState<RentSplitMode>(defaultMode)
  const [custom, setCustom] = useState<Record<string, string>>({})
  const money = useMemo(
    () => new Intl.NumberFormat(locale, { style: 'currency', currency }),
    [locale, currency],
  )
  const bySize = people.every((person) => (person.roomSize ?? 0) > 0)

  const shares: number[] =
    mode === 'custom'
      ? people.map((person) => {
          const value = Number((custom[person.id] ?? '').replace(',', '.'))
          return Number.isFinite(value) ? value : 0
        })
      : splitCents(
          total,
          people.map((person) => (mode === 'size' ? (person.roomSize ?? 0) : 1)),
        )
  const assigned = shares.reduce((sum, share) => sum + share, 0)
  const gap = Math.round((total - assigned) * 100) / 100

  const report = (next: number[], nextMode: RentSplitMode) =>
    onChange?.(
      Object.fromEntries(people.map((person, index) => [person.id, next[index] ?? 0])),
      nextMode,
    )

  return (
    <section
      aria-labelledby={`${uid}-label`}
      className={cn('grid min-w-0 gap-4 font-body text-ink', className)}
    >
      <div className="flex flex-wrap items-baseline justify-between gap-2">
        <h3 id={`${uid}-label`} className="m-0 text-sm font-medium">
          {label}
        </h3>
        <span className="text-lg font-medium tabular-nums">{money.format(total)}</span>
      </div>
      <SegmentedControl
        label="Split"
        options={bySize ? modes : modes.filter((option) => option.value !== 'size')}
        value={mode}
        onValueChange={(next) => {
          const nextMode = modes.find((option) => option.value === next)?.value
          if (nextMode !== 'equal' && nextMode !== 'size' && nextMode !== 'custom') return
          // Custom starts from the split on screen, so people adjust it rather than start over.
          if (nextMode === 'custom' && mode !== 'custom')
            setCustom(
              Object.fromEntries(
                people.map((person, index) => [person.id, (shares[index] ?? 0).toFixed(2)]),
              ),
            )
          setMode(nextMode)
          report(shares, nextMode)
        }}
      />
      <ul className="m-0 grid list-none gap-2 p-0">
        {people.map((person, index) => {
          const share = shares[index] ?? 0
          const part = total ? Math.max(0, Math.min(1, share / total)) : 0
          return (
            <li
              key={person.id}
              className="grid grid-cols-[auto_minmax(0,1fr)_auto] items-center gap-x-3 gap-y-1.5"
            >
              <Avatar name={person.name} size="sm" />
              <span className="grid min-w-0">
                <span className="truncate text-sm">{person.name}</span>
                {person.roomSize ? (
                  <span className="text-xs text-ink-2 tabular-nums">{person.roomSize} m² room</span>
                ) : null}
              </span>
              {mode === 'custom' ? (
                <label className="flex h-control-sm w-28 items-center gap-1 rounded-control border border-line bg-surface px-2.5 focus-within:border-line-strong hover:border-line-strong">
                  <span className="sr-only">Share for {person.name}</span>
                  <input
                    inputMode="decimal"
                    value={custom[person.id] ?? ''}
                    onChange={(event) => {
                      const next = { ...custom, [person.id]: event.target.value }
                      setCustom(next)
                      report(
                        people.map(
                          (other) => Number((next[other.id] ?? '').replace(',', '.')) || 0,
                        ),
                        'custom',
                      )
                    }}
                    className="w-full min-w-0 border-0 bg-transparent text-right text-sm text-ink tabular-nums outline-none"
                  />
                </label>
              ) : (
                <span className="text-sm font-medium tabular-nums">{money.format(share)}</span>
              )}
              <span
                className="col-span-3 h-2.5 overflow-hidden rounded-full bg-line"
                aria-hidden="true"
              >
                <span
                  className="block h-full rounded-full transition-[width] duration-standard ease-standard motion-reduce:transition-none"
                  style={{
                    backgroundColor: SERIES_HUES[index % SERIES_HUES.length],
                    width: `${part * 100}%`,
                  }}
                />
              </span>
            </li>
          )
        })}
      </ul>
      <p
        role="status"
        className={cn(
          'm-0 border-t border-line-soft pt-3 text-xs tabular-nums',
          gap === 0 ? 'text-ink-2' : 'text-orange',
        )}
      >
        {gap === 0
          ? `${people.length} shares add up to ${money.format(total)}.`
          : gap > 0
            ? `${money.format(gap)} left to assign.`
            : `${money.format(-gap)} over the total.`}
      </p>
    </section>
  )
}

export default RentSplit
