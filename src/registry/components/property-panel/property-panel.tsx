'use client'

import { CalendarDays, ChevronRight, Pencil, SlidersHorizontal } from 'lucide-react'
import { AnimatePresence, motion, useReducedMotion } from 'motion/react'
import { useCallback, useEffect, useId, useRef, useState } from 'react'
import type { FormEvent, KeyboardEvent, ReactNode } from 'react'

import { motionTokens } from '@/lib/motion-tokens'
import { cn } from '@/lib/utils'
import { Button } from '@/registry/components/button/button'
import { Checkbox } from '@/registry/components/checkbox/checkbox'
import { DatePicker } from '@/registry/components/date-picker/date-picker'
import { Input } from '@/registry/components/input/input'
import { NumberField } from '@/registry/components/number-field/number-field'
import { Select } from '@/registry/components/select/select'
import { StatusPill } from '@/registry/components/status-pill/status-pill'
import type { StatusPillTone } from '@/registry/components/status-pill/status-pill'
import { TagInput } from '@/registry/components/tag-input/tag-input'
import { ValuePill } from '@/registry/components/value-pill/value-pill'

/** A property's value. Dates are `YYYY-MM-DD` strings; tags are a list of strings. */
export type PropertyValue = string | number | boolean | string[]
/** The values by key. Keys no field describes are shown as plain key and value. */
export type PropertyValues = Record<string, PropertyValue | undefined>
export type PropertyType = 'select' | 'checkbox' | 'tags' | 'date' | 'number' | 'text'

/** One choice of a `select` property. A `tone` shows the value as a status pill in that tone. */
export interface PropertyOption {
  value: string
  label?: string
  tone?: StatusPillTone
}

/** One known property: which key it reads, its label, and the control that edits it. */
export interface PropertyField {
  key: string
  label: string
  type: PropertyType
  /** The choices of a `select` property. */
  options?: PropertyOption[]
}

export interface PropertyPanelProps {
  /** The known properties, in the order they are listed and edited. */
  fields: PropertyField[]
  values: PropertyValues
  /**
   * Called once with every value when an edit is saved; empty values are left out. Without it the
   * panel only reads.
   */
  onChange?: (next: PropertyValues) => void
  /** Keys shown as pills on the collapsed row. Defaults to the first three fields that have a value. */
  summary?: string[]
  /** Name of the panel, on its toggle. */
  label?: string
  defaultExpanded?: boolean
  className?: string
}

const MONTHS = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec']
const DATE_KEY = /^(\d{4})-(\d{2})-(\d{2})$/

/** A value with nothing in it: missing, an empty string or an empty list. */
export function isEmptyValue(value: PropertyValue | undefined): value is undefined {
  return value === undefined || value === '' || (Array.isArray(value) && value.length === 0)
}

/** `2026-09-22` as `22 Sep 2026`, the same on server and client. Anything else is returned as it is. */
export function formatDateKey(key: string): string {
  const match = DATE_KEY.exec(key)
  const month = match ? MONTHS[Number(match[2]) - 1] : undefined
  return match && month ? `${Number(match[3])} ${month} ${match[1]}` : key
}

/** `YYYY-MM-DD` read as a local date, so it never moves a day across time zones. */
function dateFromKey(key: string): Date | undefined {
  const match = DATE_KEY.exec(key)
  return match ? new Date(Number(match[1]), Number(match[2]) - 1, Number(match[3])) : undefined
}

function keyFromDate(date: Date): string {
  return `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, '0')}-${String(date.getDate()).padStart(2, '0')}`
}

/**
 * Drops empty values, so a cleared property leaves the record instead of staying as an empty
 * string.
 */
function withoutEmpty(values: PropertyValues): PropertyValues {
  return Object.fromEntries(Object.entries(values).filter(([, value]) => !isEmptyValue(value)))
}

/** Every property type has a branch; a new type fails to compile here until it gets one. */
function unreachable(type: never): never {
  throw new Error(`PropertyPanel: unknown property type ${String(type)}`)
}

function plainText(value: PropertyValue): string {
  if (Array.isArray(value)) return value.join(', ')
  if (typeof value === 'boolean') return value ? 'Yes' : 'No'
  return String(value)
}

/**
 * A value as a fact: a pill for a choice, pills for tags, a written-out date, Yes or No, or the
 * text itself.
 */
function ReadValue({ field, value }: { field: PropertyField; value: PropertyValue | undefined }) {
  if (field.type === 'checkbox') return <span>{value === true ? 'Yes' : 'No'}</span>
  if (isEmptyValue(value)) return <span className="text-ink-3">Not set</span>
  switch (field.type) {
    case 'select': {
      const option = field.options?.find((item) => item.value === value)
      const text = option?.label ?? plainText(value)
      return option?.tone ? (
        <StatusPill tone={option.tone}>{text}</StatusPill>
      ) : (
        <ValuePill className="mx-0 h-6 px-2">{text}</ValuePill>
      )
    }
    case 'tags':
      return (
        <span className="flex flex-wrap gap-1">
          {(Array.isArray(value) ? value : [plainText(value)]).map((tag) => (
            <ValuePill key={tag} className="mx-0 h-6 px-2">
              {tag}
            </ValuePill>
          ))}
        </span>
      )
    case 'date':
      return typeof value === 'string' ? (
        <time dateTime={value} className="tabular-nums">
          {formatDateKey(value)}
        </time>
      ) : (
        <span>{plainText(value)}</span>
      )
    case 'number':
      return <span className="tabular-nums">{plainText(value)}</span>
    case 'text':
      return <span className="wrap-break-word">{plainText(value)}</span>
    default:
      return unreachable(field.type)
  }
}

/**
 * A value for the collapsed row: like the read card, but tags show two and a count, and every pill
 * names its property for assistive technology.
 */
function SummaryPill({ field, value }: { field: PropertyField; value: PropertyValue }) {
  const name = <span className="sr-only">{field.label}: </span>
  if (field.type === 'select') {
    const option = field.options?.find((item) => item.value === value)
    const text = option?.label ?? plainText(value)
    return option?.tone ? (
      <StatusPill tone={option.tone}>
        {name}
        {text}
      </StatusPill>
    ) : (
      <ValuePill className="mx-0 h-6 px-2">
        {name}
        {text}
      </ValuePill>
    )
  }
  if (field.type === 'tags' && Array.isArray(value)) {
    const rest = value.length - 2
    return (
      <span className="flex items-center gap-1">
        <span className="sr-only">{field.label}: </span>
        {value.slice(0, 2).map((tag) => (
          <ValuePill key={tag} className="mx-0 h-6 px-2">
            {tag}
          </ValuePill>
        ))}
        {rest > 0 && (
          <span className="text-xs text-ink-3 tabular-nums">
            <span aria-hidden="true">+{rest}</span>
            <span className="sr-only">and {rest} more</span>
          </span>
        )}
      </span>
    )
  }
  return (
    <ValuePill className="mx-0 h-6 gap-1 px-2 tabular-nums">
      {field.type === 'date' && (
        <CalendarDays size={12} strokeWidth={1.75} aria-hidden="true" className="text-ink-3" />
      )}
      {name}
      {field.type === 'date' && typeof value === 'string' ? formatDateKey(value) : plainText(value)}
    </ValuePill>
  )
}

/** The control that edits one property, by its type. Each brings its own visible label. */
function FieldControl({
  field,
  value,
  onValue,
}: {
  field: PropertyField
  value: PropertyValue | undefined
  onValue: (next: PropertyValue | undefined) => void
}) {
  switch (field.type) {
    case 'select':
      return (
        <Select
          label={field.label}
          placeholder="Not set"
          value={typeof value === 'string' ? value : ''}
          onValueChange={onValue}
          options={(field.options ?? []).map((option) => ({
            value: option.value,
            label: option.label ?? option.value,
          }))}
        />
      )
    case 'checkbox':
      return (
        <Checkbox
          label={field.label}
          checked={value === true}
          onCheckedChange={(next) => onValue(next === true)}
        />
      )
    case 'tags':
      return (
        <TagInput
          label={field.label}
          value={Array.isArray(value) ? value : []}
          onValueChange={(next) => onValue(next)}
        />
      )
    case 'date':
      return (
        <DatePicker
          label={field.label}
          placeholder="Not set"
          value={typeof value === 'string' ? dateFromKey(value) : undefined}
          onChange={(date) => onValue(date ? keyFromDate(date) : undefined)}
        />
      )
    case 'number':
      return (
        <NumberField
          label={field.label}
          value={typeof value === 'number' ? value : 0}
          min={Number.MIN_SAFE_INTEGER}
          onValueChange={onValue}
        />
      )
    case 'text':
      return (
        <Input
          label={field.label}
          placeholder="Not set"
          value={isEmptyValue(value) ? '' : plainText(value)}
          onChange={(event) => onValue(event.target.value)}
        />
      )
    default:
      return unreachable(field.type)
  }
}

/** Follows an element's height, so the panel can animate to it when its content changes. */
function useMeasuredHeight() {
  const [height, setHeight] = useState<number | null>(null)
  const observer = useRef<ResizeObserver | null>(null)
  const ref = useCallback((node: HTMLDivElement | null) => {
    observer.current?.disconnect()
    observer.current = null
    if (!node) {
      setHeight(null)
      return
    }
    setHeight(node.offsetHeight)
    observer.current = new ResizeObserver(() => setHeight(node.offsetHeight))
    observer.current.observe(node)
  }, [])
  return [ref, height] as const
}

/**
 * A record's properties in three steps. A compact row shows how many are set and a few key ones as
 * pills; it expands to a read-only card of every property; Edit swaps the card for typed controls
 * driven by `fields`, which save together (Save or ⌘/Ctrl+Enter) or are discarded (Cancel or
 * Escape). Keys that no field describes stay visible as plain key and value. The panel grows and
 * shrinks to fit each step; with reduced motion it changes at once.
 */
export function PropertyPanel({
  fields,
  values,
  onChange,
  summary,
  label = 'Properties',
  defaultExpanded = false,
  className,
}: PropertyPanelProps) {
  const reduced = useReducedMotion()
  const bodyId = useId()
  const [expanded, setExpanded] = useState(defaultExpanded)
  const [draft, setDraft] = useState<PropertyValues | null>(null)
  const [clipped, setClipped] = useState(false)
  const [measure, height] = useMeasuredHeight()
  const formRef = useRef<HTMLFormElement>(null)
  const editRef = useRef<HTMLButtonElement>(null)
  /** Set when an edit ends, so focus goes back to Edit once it is shown again. */
  const returnFocus = useRef(false)
  const editing = draft !== null

  const known = new Set(fields.map((field) => field.key))
  const extra = Object.entries(values).filter(
    (entry): entry is [string, PropertyValue] => !known.has(entry[0]) && !isEmptyValue(entry[1]),
  )
  const count = fields.filter((field) => !isEmptyValue(values[field.key])).length + extra.length
  const pills = (
    summary
      ? summary.flatMap((key) => fields.filter((field) => field.key === key))
      : fields
          .filter((field) => field.type !== 'checkbox' && !isEmptyValue(values[field.key]))
          .slice(0, 3)
  ).filter((field) => !isEmptyValue(values[field.key]))

  useEffect(() => {
    if (editing) {
      formRef.current
        ?.querySelector<HTMLElement>(
          "input:not([type=hidden]), button, [tabindex]:not([tabindex='-1'])",
        )
        ?.focus()
    } else if (returnFocus.current) {
      returnFocus.current = false
      editRef.current?.focus()
    }
  }, [editing])

  const stopEditing = () => {
    returnFocus.current = true
    setDraft(null)
  }
  const save = (event?: FormEvent) => {
    event?.preventDefault()
    if (draft) onChange?.(withoutEmpty(draft))
    stopEditing()
  }
  // Keys pressed inside a portaled menu bubble here through React, so only keys from the form itself count;
  // a control that used Escape itself (closing a list or a calendar) has already marked it handled.
  const onKeyDown = (event: KeyboardEvent<HTMLFormElement>) => {
    if (
      event.defaultPrevented ||
      !(event.target instanceof Node) ||
      !formRef.current?.contains(event.target)
    )
      return
    if (event.key === 'Escape') {
      event.preventDefault()
      stopEditing()
    } else if (event.key === 'Enter' && (event.metaKey || event.ctrlKey)) {
      event.preventDefault()
      save()
    }
  }

  const transition = reduced ? { duration: 0 } : motionTokens.spring.smooth

  return (
    <section
      aria-label={label}
      className={cn(
        'rounded-card border border-line bg-surface text-sm text-ink shadow-card',
        className,
      )}
    >
      <div className="flex min-h-11 items-center gap-2 px-2">
        <button
          type="button"
          aria-expanded={expanded}
          aria-controls={bodyId}
          onClick={() => setExpanded((open) => !open)}
          className="flex h-8 shrink-0 cursor-pointer items-center gap-1.5 rounded-control border-0 bg-transparent px-2 text-sm font-medium text-ink-2 transition-colors duration-fast ease-standard hover:bg-hover hover:text-ink motion-reduce:transition-none"
        >
          <SlidersHorizontal
            size={15}
            strokeWidth={1.75}
            aria-hidden="true"
            className="text-ink-3"
          />
          {label}
          <span className="rounded-full bg-inset px-1.5 text-xs leading-5 text-ink-2 tabular-nums">
            <span className="sr-only">, </span>
            {count}
            <span className="sr-only"> set</span>
          </span>
          <ChevronRight
            size={15}
            strokeWidth={1.75}
            aria-hidden="true"
            className={cn(
              'text-ink-3 transition-transform duration-standard ease-standard motion-reduce:transition-none',
              expanded && 'rotate-90',
            )}
          />
        </button>
        {!expanded && pills.length > 0 && (
          <span className="flex min-w-0 flex-1 items-center gap-1.5 overflow-hidden *:shrink-0">
            {pills.map((field) => {
              const value = values[field.key]
              return value === undefined ? null : (
                <SummaryPill key={field.key} field={field} value={value} />
              )
            })}
          </span>
        )}
        {expanded && !editing && onChange && (
          <Button
            ref={editRef}
            variant="ghost"
            size="sm"
            className="ml-auto"
            onClick={() => setDraft({ ...values })}
          >
            <Pencil size={14} strokeWidth={1.75} aria-hidden="true" />
            Edit
          </Button>
        )}
      </div>

      <AnimatePresence initial={false}>
        {expanded && (
          <motion.div
            key="body"
            id={bodyId}
            initial={{ height: 0, opacity: 0 }}
            animate={{ height: height ?? 'auto', opacity: 1 }}
            exit={{ height: 0, opacity: 0 }}
            transition={transition}
            onAnimationStart={() => setClipped(true)}
            onAnimationComplete={() => setClipped(false)}
            // Clipped only while it moves, so an open calendar can reach past the panel's edge.
            style={{ overflow: clipped ? 'hidden' : 'visible' }}
          >
            <div ref={measure} className="border-t border-line-soft">
              {draft ? (
                // oxlint-disable-next-line jsx-a11y/no-noninteractive-element-interactions -- Escape and ⌘/Ctrl+Enter delegated from the controls inside
                <form
                  ref={formRef}
                  aria-label={`Edit ${label.toLowerCase()}`}
                  onSubmit={save}
                  onKeyDown={onKeyDown}
                  className="grid gap-4 p-4"
                >
                  <div className="grid grid-flow-row-dense grid-cols-[repeat(auto-fill,minmax(12rem,1fr))] items-end gap-x-4 gap-y-3.5">
                    {fields.map((field) => (
                      <div
                        key={field.key}
                        className={cn('min-w-0', field.type === 'tags' && 'col-span-full')}
                      >
                        <FieldControl
                          field={field}
                          value={draft[field.key]}
                          onValue={(next) =>
                            setDraft((current) => current && { ...current, [field.key]: next })
                          }
                        />
                      </div>
                    ))}
                  </div>
                  {extra.length > 0 && <ExtraRows entries={extra} />}
                  <div className="flex justify-end gap-2">
                    <Button
                      variant="ghost"
                      size="sm"
                      aria-keyshortcuts="Escape"
                      onClick={stopEditing}
                    >
                      Cancel
                    </Button>
                    <Button type="submit" size="sm" aria-keyshortcuts="Meta+Enter Control+Enter">
                      Save
                    </Button>
                  </div>
                </form>
              ) : (
                <motion.dl
                  initial={{ opacity: 0 }}
                  animate={{ opacity: 1 }}
                  transition={{ duration: reduced ? 0 : motionTokens.duration.fast }}
                  className="m-0 px-4 py-1.5 motion-reduce:opacity-100!"
                >
                  {fields.map((field) => (
                    <Row key={field.key} label={field.label}>
                      <ReadValue field={field} value={values[field.key]} />
                    </Row>
                  ))}
                  {extra.map(([key, value]) => (
                    <Row key={key} label={<span className="font-mono text-xs">{key}</span>}>
                      <span className="wrap-break-word">{plainText(value)}</span>
                    </Row>
                  ))}
                </motion.dl>
              )}
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </section>
  )
}

function Row({ label, children }: { label: ReactNode; children: ReactNode }) {
  return (
    <div className="grid min-h-10 grid-cols-[minmax(5rem,8rem)_minmax(0,1fr)] items-center gap-4 py-1 [&+&]:border-t [&+&]:border-line-soft">
      <dt className="min-w-0 truncate text-ink-2">{label}</dt>
      <dd className="m-0 flex min-w-0 items-center">{children}</dd>
    </div>
  )
}

/**
 * Keys no field describes, kept in view while editing so nothing an agent or script wrote goes
 * unseen. They are not edited here.
 */
function ExtraRows({ entries }: { entries: Array<[string, PropertyValue]> }) {
  return (
    <dl className="m-0 rounded-control bg-inset px-3 py-1">
      {entries.map(([key, value]) => (
        <Row key={key} label={<span className="font-mono text-xs">{key}</span>}>
          <span className="wrap-break-word">{plainText(value)}</span>
        </Row>
      ))}
    </dl>
  )
}

export default PropertyPanel
