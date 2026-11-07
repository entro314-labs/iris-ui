# EvalScorecard

Eval cases across model or prompt versions as pass, fail or error cells with their words, pass rates per version, and a diff of expected and actual output for any cell.

## When to use

- Comparing prompt or model versions on a fixed set of cases before shipping one.
- Regression checks in an AI product's admin, where a case that used to pass now fails.
- Not for one run's trace; use `AgentTrace`.

## Usage

```js
const { EvalScorecard } = window.Iris

h(EvalScorecard, {
  versions: [
    { id: 'v12', label: 'compose v12' },
    { id: 'v13', label: 'compose v13' },
  ],
  cases: [
    {
      id: 'brief',
      name: 'Quick brief stays within 80–160 words',
      results: { v12: { status: 'pass' }, v13: { status: 'fail', expected, actual } },
    },
  ],
})
```

## Props

| Prop       | Type              | Default   | Description                                                                              |
| ---------- | ----------------- | --------- | ---------------------------------------------------------------------------------------- |
| `versions` | `{ id, label }[]` | –         | Columns, oldest first.                                                                   |
| `cases`    | `EvalCase[]`      | –         | `{ id, name, results }`; results by version id: `{ status, expected?, actual?, note? }`. |
| `label`    | `string`          | `"Evals"` | Names the table.                                                                         |

## Notes

- Each cell is a button with its word and icon: Pass in green, Fail in red, Error in orange; a case that did not run says "Not run". Arrow keys move between cells.
- Opening a cell shows its note and, when it has expected and actual output, a split `DiffViewer` of the two. The footer gives each version's pass rate over the cases it ran.
