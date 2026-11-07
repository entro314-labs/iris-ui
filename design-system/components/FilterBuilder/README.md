# Filter builder

Conditions on a set of records, one row each: a field, an operator that fits its type and a value, joined by and or or, with groups that bracket conditions under their own and or or; operators such as is empty hide the value.

## When to use

- A table, board or list where people combine several conditions: tasks that are not done, due before a date, with an owner.
- Saved views and segments, where the rule itself is the thing being edited.
- Not for one or two quick filters; use `FilterToolbar` chips. Not for search; use `SearchField`.

## Usage

```js
const { FilterBuilder } = window.Iris

h(FilterBuilder, {
  label: 'Task filters',
  fields: [
    { id: 'status', label: 'Status', type: 'select', options: statuses },
    { id: 'title', label: 'Title', type: 'text' },
    { id: 'due', label: 'Due', type: 'date' },
  ],
  value: rule,
  onValueChange: setRule,
})
```

## Props

| Prop            | Type                         | Default     | Description                                                                      |
| --------------- | ---------------------------- | ----------- | -------------------------------------------------------------------------------- |
| `fields`        | `FilterBuilderField[]`       | –           | `{ id, label, type, options? }`; `type` is `text`, `number`, `select` or `date`. |
| `value`         | `FilterRule`                 | –           | `{ combinator: 'and' \| 'or', conditions }`. Controlled.                         |
| `defaultValue`  | `FilterRule`                 | no rows     | The rule on first render.                                                        |
| `onValueChange` | `(rule: FilterRule) => void` | –           | Called on every change.                                                          |
| `maxDepth`      | `number`                     | `2`         | How deep groups nest: `0` allows none, `1` groups, `2` a group inside a group.   |
| `label`         | `string`                     | `"Filters"` | Names the group for screen readers.                                              |

An item in `conditions` is a condition `{ id, field, operator, value }` or a group `{ id, combinator, conditions }`; `isFilterGroup(item)` tells them apart. A condition is `{ id, field, operator, value }`, with the value as a string (`2026-09-30` for a date). Operators by type: text `contains`, `not_contains`, `is`, `is_not`; number `eq`, `neq`, `gt`, `lt`; select `is`, `is_not`; date `is`, `before`, `after`; and `empty`, `not_empty` for every type.

## Notes

- Each row reads as a sentence: "Where Status is not done", "and Due is before 30 Sep 2026". The second row holds the and/or choice; later rows repeat it as text, so a rule is all and or all or.
- A group is a recessed tray (the `Frame` recess: `canvas`, hairline, `card` radius) spanning the field, operator and value columns, with its own rows, its own and/or on its second row, and its own Add filter and Add group. Its × removes the whole group. Rows are numbered by position for screen readers: "Condition 2.1 field", "Group 2".
- Changing a row's field keeps its operator when it still fits and clears a value of another type.
- Built on `Select` at `size="sm"` with hidden labels; every control is named by its row ("Condition 2 operator").
- Rows enter with a 4px drop on the `snappy` spring and fade out; under reduced motion they appear and leave at once.
- The builder edits the rule; applying it to the records is up to you.
