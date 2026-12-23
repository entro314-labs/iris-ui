# ThinkingState

An expandable agent trace — steps, reasoning, a web search or tool calls — that runs once, settles into a one-line summary and stays expandable.

## When to use

- Show what the agent is doing before its answer arrives, then collapse it to "Thought for 4 seconds" or "Ran 3 tools".
- Pick a variant: `Steps` (a checklist with spinner then checks), `Reasoning` (short prose), `Search` (a query plus the sources read) or `Coding` (Read, Edit and Run calls with +/− counts).
- Not for the final answer — use `StreamingText`. Not for a compact list of tool calls with diffs — use `ToolChips`. Not for a bare busy indicator — use `LoadingState`.

## Usage

```js
const { ThinkingState } = window.Iris

h(ThinkingState, { variant: 'Steps', onSettled: () => showAnswer() })

// `working` follows your request: open while it runs, folded once it is done
h(ThinkingState, {
  variant: 'Search',
  working: search.isPending,
  active: 'Searching the docs',
  done: 'Searched the docs',
  query: 'point-in-time restore window',
  rows: [
    { primary: 'Restore points and backups', secondary: 'docs.capydb.example', href: '/docs/backups' },
    { primary: 'Preview databases', secondary: 'docs.capydb.example', href: '/docs/previews' },
  ],
})
```

## Props

| Prop        | Type                                                                                                                                | Default                                                                   | Description                                                                                                                                                                                                                                                                                                     |
| ----------- | ----------------------------------------------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `variant`   | `"Steps" \| "Reasoning" \| "Search" \| "Coding"`                                                                                    | `"Steps"`                                                                 | Trace style and built-in content.                                                                                                                                                                                                                                                                               |
| `working`   | `boolean`                                                                                                                           | —                                                                         | Whether the work is still going on. The trace is open while true and folds once false, with every row shown as it arrives. Left out, a built-in timeline plays once.                                                                                                                                            |
| `rows`      | `{ key?: string; primary: string; secondary?: string; mono?: boolean; add?: number; del?: number; href?: string; tone?: string }[]` | per-variant demo rows (a CapyDB agent preparing a migration)              | Overrides the trace lines. `secondary` is muted text after `primary`, and `mono` sets it in code font. `add`/`del` show +/− counts (Coding). `href` makes Search rows open in a new tab, and `tone` sets the utilities of their dot (`bg-green text-on-status`). `key` tells apart rows that share a `primary`. |
| `query`     | `string`                                                                                                                            | the demo's, with the demo rows                                            | What was searched for, above the rows.                                                                                                                                                                                                                                                                          |
| `note`      | `string`                                                                                                                            | —                                                                         | A quieter line under the query, such as the other terms that were tried.                                                                                                                                                                                                                                        |
| `more`      | `string`                                                                                                                            | the demo's, with the demo rows                                            | A line after the rows for what they leave out, such as "+7 more".                                                                                                                                                                                                                                               |
| `active`    | `string`                                                                                                                            | per variant (`Thinking`, `Searching the docs`, `Running tools`)           | Header label while working.                                                                                                                                                                                                                                                                                     |
| `done`      | `string`                                                                                                                            | per variant (`Thought for 4 seconds`, `Searched the docs`, `Ran 3 tools`) | Header label once settled.                                                                                                                                                                                                                                                                                      |
| `icon`      | `ReactNode`                                                                                                                         | sparkle                                                                   | Header glyph.                                                                                                                                                                                                                                                                                                   |
| `onSettled` | `() => void`                                                                                                                        | —                                                                         | Called once when the trace finishes, so you can sequence the answer after it.                                                                                                                                                                                                                                   |
| `className` | `string`                                                                                                                            | —                                                                         | Extra classes on the trace, for example to widen it past its 380px.                                                                                                                                                                                                                                             |

## Notes

- For `Search`, pass your own `rows`: the built-in results are placeholders on `.example` domains with `#` links. The built-in query line and "+7 more" show only with the built-in rows. Search rows underline their title on hover and focus.
- Without `working` the timeline is fixed: it expands at about 0.8s, reveals rows, settles at about 3.2s and auto-collapses at about 5.8s. Clicking the header toggles it at any time, and the header has `aria-expanded`.
- In `Coding`, rows are toggle buttons (`aria-pressed`).
- Reads `--ink`, `--ink-2`, `--ink-3`, `--line`, `--hover`, `--inset`, `--green`, `--red`, `--accent` and `--orange`.
