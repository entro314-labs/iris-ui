'use client'

import { Plus, X } from 'lucide-react'
import { AnimatePresence, motion, useReducedMotion } from 'motion/react'
import { useId, useRef, useState } from 'react'

import { motionTokens } from '@/lib/motion-tokens'
import { cn } from '@/lib/utils'
import { Button } from '@/registry/components/button/button'
import { Select } from '@/registry/components/select/select'

export type FilterFieldType = 'text' | 'number' | 'select' | 'date'

export interface FilterBuilderField {
  id: string
  label: string
  type: FilterFieldType
  /** The values to pick from, for a `select` field. */
  options?: Array<{ value: string; label: string }>
}

export interface FilterCondition {
  id: string
  field: string
  operator: FilterOperator
  value: string
}

export type FilterCombinator = 'and' | 'or'

export interface FilterRule {
  combinator: FilterCombinator
  conditions: FilterCondition[]
}

export type FilterOperator =
  | 'contains'
  | 'not_contains'
  | 'is'
  | 'is_not'
  | 'empty'
  | 'not_empty'
  | 'eq'
  | 'neq'
  | 'gt'
  | 'lt'
  | 'before'
  | 'after'

const operatorLabels: Record<FilterOperator, string> = {
  contains: 'contains',
  not_contains: 'does not contain',
  is: 'is',
  is_not: 'is not',
  empty: 'is empty',
  not_empty: 'is not empty',
  eq: '=',
  neq: '≠',
  gt: '>',
  lt: '<',
  before: 'is before',
  after: 'is after',
}

const operatorsByType: Record<FilterFieldType, FilterOperator[]> = {
  text: ['contains', 'not_contains', 'is', 'is_not', 'empty', 'not_empty'],
  number: ['eq', 'neq', 'gt', 'lt', 'empty', 'not_empty'],
  select: ['is', 'is_not', 'empty', 'not_empty'],
  date: ['is', 'before', 'after', 'empty', 'not_empty'],
}

/** Operators that need no value: the condition reads whole without one. */
const valueless = new Set<FilterOperator>(['empty', 'not_empty'])

export interface FilterBuilderProps {
  fields: FilterBuilderField[]
  value?: FilterRule
  defaultValue?: FilterRule
  onValueChange?: (rule: FilterRule) => void
  /** Names the set of conditions for screen readers, such as "Task filters". */
  label?: string
  className?: string
}

const emptyRule: FilterRule = { combinator: 'and', conditions: [] }
const { spring, duration } = motionTokens

const inputClass =
  'min-h-control-sm w-full min-w-0 rounded-control border border-line bg-surface px-2.5 text-sm leading-body text-ink transition-[border-color] duration-fast ease-standard outline-none placeholder:text-ink-3 hover:border-line-strong focus-visible:border-line-strong motion-reduce:transition-none'

/**
 * Conditions on a set of records, one row each: a field, an operator that fits the field's type,
 * and a value. The rows join with "and" or "or", set once on the second row. Operators that need no
 * value, such as "is empty", hide the value.
 */
export function FilterBuilder({
  fields,
  value: valueProp,
  defaultValue = emptyRule,
  onValueChange,
  label = 'Filters',
  className,
}: FilterBuilderProps) {
  const reduced = useReducedMotion()
  const baseId = useId()
  const counter = useRef(0)
  const [uncontrolled, setUncontrolled] = useState(defaultValue)
  const rule = valueProp ?? uncontrolled

  const update = (next: FilterRule) => {
    if (valueProp === undefined) setUncontrolled(next)
    onValueChange?.(next)
  }
  const patch = (id: string, change: Partial<FilterCondition>) =>
    update({
      ...rule,
      conditions: rule.conditions.map((condition) =>
        condition.id === id ? { ...condition, ...change } : condition,
      ),
    })

  const add = () => {
    const field = fields[0]
    if (!field) return
    counter.current += 1
    update({
      ...rule,
      conditions: [
        ...rule.conditions,
        {
          id: `${baseId}-${counter.current}`,
          field: field.id,
          operator: operatorsByType[field.type][0] ?? 'is',
          value: '',
        },
      ],
    })
  }

  return (
    <div role="group" aria-label={label} className={cn('grid min-w-0 gap-2', className)}>
      {rule.conditions.length === 0 ? (
        <p className="m-0 text-sm text-ink-2">No filters. Every record is shown.</p>
      ) : null}
      <ul className="m-0 grid list-none gap-2 p-0">
        <AnimatePresence initial={false}>
          {rule.conditions.map((condition, index) => {
            const field = fields.find((item) => item.id === condition.field) ?? fields[0]
            if (!field) return null
            const operators = operatorsByType[field.type]
            const rowLabel = `Condition ${index + 1}`
            return (
              <motion.li
                key={condition.id}
                layout={reduced ? false : 'position'}
                initial={reduced ? false : { opacity: 0, y: -4 }}
                animate={{ opacity: 1, y: 0 }}
                exit={
                  reduced
                    ? { opacity: 0, transition: { duration: 0 } }
                    : { opacity: 0, transition: { duration: duration.exit } }
                }
                transition={spring.snappy}
                aria-label={rowLabel}
                className="grid grid-cols-[4.5rem_minmax(0,1fr)_minmax(0,1fr)_minmax(0,1.2fr)_auto] items-center gap-2 max-sm:grid-cols-[4.5rem_minmax(0,1fr)_auto] max-sm:[&>*:nth-child(n+3):not(:last-child)]:col-start-2"
              >
                {index === 0 ? (
                  <span className="pl-1 text-sm text-ink-2">Where</span>
                ) : index === 1 ? (
                  <Select
                    label="Join conditions with"
                    labelHidden
                    size="sm"
                    value={rule.combinator}
                    onValueChange={(next) =>
                      update({ ...rule, combinator: next === 'or' ? 'or' : 'and' })
                    }
                    options={[
                      { value: 'and', label: 'and' },
                      { value: 'or', label: 'or' },
                    ]}
                  />
                ) : (
                  <span className="pl-1 text-sm text-ink-2">{rule.combinator}</span>
                )}
                <Select
                  label={`${rowLabel} field`}
                  labelHidden
                  size="sm"
                  value={field.id}
                  onValueChange={(next) => {
                    const nextField = fields.find((item) => item.id === next)
                    if (!nextField) return
                    // A new field keeps the operator when it still fits, and drops a value that no longer does.
                    const nextOperators = operatorsByType[nextField.type]
                    patch(condition.id, {
                      field: next,
                      operator: nextOperators.includes(condition.operator)
                        ? condition.operator
                        : (nextOperators[0] ?? 'is'),
                      value: nextField.type === field.type ? condition.value : '',
                    })
                  }}
                  options={fields.map((item) => ({ value: item.id, label: item.label }))}
                />
                <Select
                  label={`${rowLabel} operator`}
                  labelHidden
                  size="sm"
                  value={condition.operator}
                  onValueChange={(next) => {
                    const operator = operators.find((item) => item === next)
                    if (operator) patch(condition.id, { operator })
                  }}
                  options={operators.map((item) => ({ value: item, label: operatorLabels[item] }))}
                />
                {valueless.has(condition.operator) ? (
                  <span aria-hidden="true" />
                ) : field.type === 'select' ? (
                  <Select
                    label={`${rowLabel} value`}
                    labelHidden
                    size="sm"
                    placeholder="Choose"
                    value={condition.value}
                    onValueChange={(next) => patch(condition.id, { value: next })}
                    options={field.options ?? []}
                  />
                ) : (
                  <input
                    aria-label={`${rowLabel} value`}
                    type={
                      field.type === 'number' ? 'number' : field.type === 'date' ? 'date' : 'text'
                    }
                    inputMode={field.type === 'number' ? 'decimal' : undefined}
                    placeholder={field.type === 'date' ? undefined : 'Value'}
                    value={condition.value}
                    onChange={(event) => patch(condition.id, { value: event.target.value })}
                    className={inputClass}
                  />
                )}
                <Button
                  variant="ghost"
                  size="sm"
                  aria-label={`Remove condition ${index + 1}`}
                  onClick={() =>
                    update({
                      ...rule,
                      conditions: rule.conditions.filter((item) => item.id !== condition.id),
                    })
                  }
                >
                  <X size={15} strokeWidth={1.8} aria-hidden="true" />
                </Button>
              </motion.li>
            )
          })}
        </AnimatePresence>
      </ul>
      <div className="flex items-center gap-2">
        <Button variant="ghost" size="sm" onClick={add} disabled={fields.length === 0}>
          <Plus size={15} strokeWidth={1.8} aria-hidden="true" />
          Add filter
        </Button>
        {rule.conditions.length > 1 ? (
          <Button variant="ghost" size="sm" onClick={() => update({ ...rule, conditions: [] })}>
            Clear all
          </Button>
        ) : null}
      </div>
    </div>
  )
}

export default FilterBuilder
