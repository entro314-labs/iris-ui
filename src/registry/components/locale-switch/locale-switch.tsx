'use client'

import { useMemo } from 'react'

import { cn } from '@/lib/utils'
import { Select } from '@/registry/components/select/select'

export interface LocaleSwitchProps {
  /** BCP 47 tags such as `en-GB`, `el-GR` or `pt-PT`. */
  locales: string[]
  value: string
  onValueChange: (locale: string) => void
  /** The currency shown in the preview. */
  currency?: string
  /** The date shown in the preview, so the page never depends on the clock. */
  sampleDate?: Date
  label?: string
  className?: string
}

const defaultSample = new Date(Date.UTC(2026, 9, 22, 9, 41))

/** A locale's name in its own language and region, such as "Ελληνικά (Ελλάδα)". */
function nativeName(locale: string) {
  try {
    const name = new Intl.DisplayNames([locale], { type: 'language' }).of(locale)
    return name ? name.charAt(0).toLocaleUpperCase(locale) + name.slice(1) : locale
  } catch {
    return locale
  }
}

/**
 * A language and region switch that previews what changes with it: how a date, a number and a price
 * are written. Each option is named in its own language, so people find theirs.
 */
export function LocaleSwitch({
  locales,
  value,
  onValueChange,
  currency = 'EUR',
  sampleDate = defaultSample,
  label = 'Language and region',
  className,
}: LocaleSwitchProps) {
  const options = useMemo(
    () => locales.map((locale) => ({ value: locale, label: nativeName(locale) })),
    [locales],
  )
  const rows = [
    {
      name: 'Date',
      text: new Intl.DateTimeFormat(value, {
        dateStyle: 'full',
        timeStyle: 'short',
        timeZone: 'UTC',
      }).format(sampleDate),
    },
    { name: 'Number', text: new Intl.NumberFormat(value).format(1_284_567.89) },
    {
      name: 'Price',
      text: new Intl.NumberFormat(value, { style: 'currency', currency }).format(1420),
    },
  ]

  return (
    <div className={cn('grid min-w-0 gap-3 font-body text-ink', className)}>
      <Select label={label} options={options} value={value} onValueChange={onValueChange} />
      <dl
        lang={value}
        aria-live="polite"
        className="m-0 grid gap-2 rounded-control bg-inset p-3 text-sm"
      >
        {rows.map((row) => (
          <div
            key={row.name}
            className="grid grid-cols-[4.5rem_minmax(0,1fr)] items-baseline gap-3"
          >
            <dt lang="en" className="text-xs text-ink-2">
              {row.name}
            </dt>
            <dd className="m-0 tabular-nums">{row.text}</dd>
          </div>
        ))}
      </dl>
    </div>
  )
}

export default LocaleSwitch
