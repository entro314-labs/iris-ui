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

/** Conditions in brackets: they join with their own combinator and count as one condition outside. */
export interface FilterGroup {
  id: string
  combinator: FilterCombinator
  conditions: FilterItem[]
}

export type FilterItem = FilterCondition | FilterGroup

export interface FilterRule {
  combinator: FilterCombinator
  conditions: FilterItem[]
}

/** Whether an item is a group rather than a single condition. */
export function isFilterGroup(item: FilterItem): item is FilterGroup {
  return 'conditions' in item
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
  /** How deep groups can nest: 0 allows none, 1 allows groups, 2 allows a group inside a group. */
  maxDepth?: number
  /** Names the set of conditions for screen readers, such as "Task filters". */
  label?: string
  className?: string
}

const emptyRule: FilterRule = { combinator: 'and', conditions: [] }
const { spring, duration } = motionTokens

const inputClass =
  'min-h-control-sm w-full min-w-0 rounded-control border border-line bg-surface px-2.5 text-sm leading-body text-ink transition-[border-color] duration-fast ease-standard outline-none placeholder:text-ink-3 hover:border-line-strong focus-visible:border-line-strong motion-reduce:transition-none'

/**
 * The row grid: the joining word, field, operator, value and remove; a group spans the middle
 * three.
 */
const rowClass =
  'grid grid-cols-[4.5rem_minmax(0,1fr)_minmax(0,1fr)_minmax(0,1.2fr)_auto] items-center gap-2 max-sm:grid-cols-[4.5rem_minmax(0,1fr)_auto] max-sm:[&>*:nth-child(n+3):not(:last-child)]:col-start-2'

interface GroupProps {
  rule: FilterRule
  onChange: (rule: FilterRule) => void
  fields: FilterBuilderField[]
  depth: number
  maxDepth: number
  /** Numbering of this group's rows, such as "2." for the rows of the second item. */
  prefix: string
  newCondition: () => FilterCondition | null
  newId: () => string
}

/**
 * One level of the rule: its rows, each a condition or a nested group, and the buttons that add to
 * it. Groups render this again one level down.
 */
function RuleGroup({
  rule,
  onChange,
  fields,
  depth,
  maxDepth,
  prefix,
  newCondition,
  newId,
}: GroupProps) {
  const reduced = useReducedMotion()
  const patch = (id: string, change: Partial<FilterCondition>) =>
    onChange({
      ...rule,
      conditions: rule.conditions.map((item) =>
        item.id === id && !isFilterGroup(item) ? { ...item, ...change } : item,
      ),
    })
  const replace = (id: string, next: FilterItem) =>
    onChange({
      ...rule,
      conditions: rule.conditions.map((item) => (item.id === id ? next : item)),
    })
  const remove = (id: string) =>
    onChange({ ...rule, conditions: rule.conditions.filter((item) => item.id !== id) })
  const add = (item: FilterItem | null) => {
    if (item) onChange({ ...rule, conditions: [...rule.conditions, item] })
  }
  const groupLabel = prefix ? `group ${prefix.slice(0, -1)}` : 'filters'

  return (
    <>
      <ul className="m-0 grid list-none gap-2 p-0">
        <AnimatePresence initial={false}>
          {rule.conditions.map((item, index) => {
            const number = `${prefix}${index + 1}`
            const group = isFilterGroup(item)
            const rowLabel = group ? `Group ${number}` : `Condition ${number}`
            const lead =
              index === 0 ? (
                <span className="pl-1 text-sm text-ink-2">Where</span>
              ) : index === 1 ? (
                <Select
                  label={`Join the ${groupLabel} with`}
                  labelHidden
                  size="sm"
                  value={rule.combinator}
                  onValueChange={(next) =>
                    onChange({ ...rule, combinator: next === 'or' ? 'or' : 'and' })
                  }
                  options={[
                    { value: 'and', label: 'and' },
                    { value: 'or', label: 'or' },
                  ]}
                />
              ) : (
                <span className="pl-1 text-sm text-ink-2">{rule.combinator}</span>
              )
            const removeButton = (
              <Button
                variant="ghost"
                size="sm"
                aria-label={`Remove ${rowLabel.toLowerCase()}`}
                onClick={() => remove(item.id)}
              >
                <X size={15} strokeWidth={1.8} aria-hidden="true" />
              </Button>
            )
            return (
              <motion.li
                key={item.id}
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
                className={cn(rowClass, group && 'items-start [&>:first-child]:mt-3')}
              >
                {lead}
                {group ? (
                  // A group is a recessed tray, the same recess Frame uses, holding its own rows.
                  <div
                    role="group"
                    aria-label={rowLabel}
                    className="col-span-3 grid min-w-0 gap-2 rounded-card bg-canvas p-2 shadow-hairline max-sm:col-span-1"
                  >
                    <RuleGroup
                      rule={item}
                      onChange={(next) => replace(item.id, { ...item, ...next })}
                      fields={fields}
                      depth={depth + 1}
                      maxDepth={maxDepth}
                      prefix={`${number}.`}
                      newCondition={newCondition}
                      newId={newId}
                    />
                  </div>
                ) : (
                  <ConditionControls
                    condition={item}
                    fields={fields}
                    rowLabel={rowLabel}
                    onPatch={(change) => patch(item.id, change)}
                  />
                )}
                {group ? <span className="mt-2">{removeButton}</span> : removeButton}
              </motion.li>
            )
          })}
        </AnimatePresence>
      </ul>
      {rule.conditions.length === 0 && depth > 0 ? (
        <p className="m-0 px-1 text-sm text-ink-2">No conditions in this group.</p>
      ) : null}
      <div className="flex flex-wrap items-center gap-2">
        <Button
          variant="ghost"
          size="sm"
          onClick={() => add(newCondition())}
          disabled={fields.length === 0}
        >
          <Plus size={15} strokeWidth={1.8} aria-hidden="true" />
          Add filter
        </Button>
        {depth < maxDepth ? (
          <Button
            variant="ghost"
            size="sm"
            disabled={fields.length === 0}
            onClick={() => {
              const first = newCondition()
              if (first) add({ id: newId(), combinator: 'and', conditions: [first] })
            }}
          >
            <Plus size={15} strokeWidth={1.8} aria-hidden="true" />
            Add group
          </Button>
        ) : null}
        {depth === 0 && rule.conditions.length > 1 ? (
          <Button variant="ghost" size="sm" onClick={() => onChange({ ...rule, conditions: [] })}>
            Clear all
          </Button>
        ) : null}
      </div>
    </>
  )
}

/** The field, operator and value of one condition. */
function ConditionControls({
  condition,
  fields,
  rowLabel,
  onPatch,
}: {
  condition: FilterCondition
  fields: FilterBuilderField[]
  rowLabel: string
  onPatch: (change: Partial<FilterCondition>) => void
}) {
  const field = fields.find((item) => item.id === condition.field) ?? fields[0]
  if (!field) return <span className="col-span-3" />
  const operators = operatorsByType[field.type]
  return (
    <>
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
          onPatch({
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
          if (operator) onPatch({ operator })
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
          onValueChange={(next) => onPatch({ value: next })}
          options={field.options ?? []}
        />
      ) : (
        <input
          aria-label={`${rowLabel} value`}
          type={field.type === 'number' ? 'number' : field.type === 'date' ? 'date' : 'text'}
          inputMode={field.type === 'number' ? 'decimal' : undefined}
          placeholder={field.type === 'date' ? undefined : 'Value'}
          value={condition.value}
          onChange={(event) => onPatch({ value: event.target.value })}
          className={inputClass}
        />
      )}
    </>
  )
}

/**
 * Conditions on a set of records, one row each: a field, an operator that fits the field's type,
 * and a value. The rows join with "and" or "or", set once on the second row. A group brackets
 * conditions under their own "and" or "or", nested up to `maxDepth`. Operators that need no value,
 * such as "is empty", hide the value.
 */
export function FilterBuilder({
  fields,
  value: valueProp,
  defaultValue = emptyRule,
  onValueChange,
  maxDepth = 2,
  label = 'Filters',
  className,
}: FilterBuilderProps) {
  const baseId = useId()
  const counter = useRef(0)
  const [uncontrolled, setUncontrolled] = useState(defaultValue)
  const rule = valueProp ?? uncontrolled

  const update = (next: FilterRule) => {
    if (valueProp === undefined) setUncontrolled(next)
    onValueChange?.(next)
  }
  const newId = () => {
    counter.current += 1
    return `${baseId}-${counter.current}`
  }
  const newCondition = (): FilterCondition | null => {
    const field = fields[0]
    if (!field) return null
    return {
      id: newId(),
      field: field.id,
      operator: operatorsByType[field.type][0] ?? 'is',
      value: '',
    }
  }

  return (
    <div role="group" aria-label={label} className={cn('grid min-w-0 gap-2', className)}>
      {rule.conditions.length === 0 ? (
        <p className="m-0 text-sm text-ink-2">No filters. Every record is shown.</p>
      ) : null}
      <RuleGroup
        rule={rule}
        onChange={update}
        fields={fields}
        depth={0}
        maxDepth={Math.max(0, maxDepth)}
        prefix=""
        newCondition={newCondition}
        newId={newId}
      />
    </div>
  )
}

export default FilterBuilder
