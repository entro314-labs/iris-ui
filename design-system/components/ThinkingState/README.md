# ThinkingState

An expandable agent trace — steps, reasoning, a web search or tool calls — that runs once, settles into a one-line summary and stays expandable.

## When to use
- Show what the agent is doing before its answer arrives, then collapse it to "Thought for 4 seconds" or "Ran 3 tools".
- Pick a variant: `Steps` (a checklist with spinner then checks), `Reasoning` (short prose), `Search` (a query plus the sources read) or `Coding` (Read, Edit and Run calls with +/− counts).
- Not for the final answer — use `StreamingText`. Not for a compact list of tool calls with diffs — use `ToolChips`. Not for a bare busy indicator — use `LoadingState`.

## Usage
```js
const { ThinkingState } = window.Arcade;

h(ThinkingState, { variant: 'Steps', onSettled: () => showAnswer() });

h(ThinkingState, {
  variant: 'Search',
  rows: [
    { primary: 'Fernway Cone Co.', secondary: 'fernway.example.com', href: 'https://fernway.example.com' },
    { primary: 'Ostra Bakery Supply', secondary: 'ostra.example.com', href: 'https://ostra.example.com' },
  ],
});
```

## Props
| Prop | Type | Default | Description |
|---|---|---|---|
| `variant` | `"Steps" \| "Reasoning" \| "Search" \| "Coding"` | `"Steps"` | Trace style and built-in content. |
| `rows` | `{ primary: string; secondary?: string; mono?: boolean; add?: number; del?: number; href?: string }[]` | per-variant demo rows | Overrides the trace lines. `secondary` is muted text after `primary`, and `mono` sets it in code font. `add`/`del` show +/− counts (Coding). `href` makes Search rows open in a new tab. |
| `active` | `string` | per variant (`Thinking`, `Searching the web`, `Running tools`) | Header label while working. |
| `done` | `string` | per variant (`Thought for 4 seconds`, `Searched the web`, `Ran 3 tools`) | Header label once settled. |
| `icon` | `ReactNode` | sparkle | Header glyph. |
| `onSettled` | `() => void` | — | Called once when the trace finishes, so you can sequence the answer after it. |

## Notes
- Always pass `rows` for `Search`. The built-in results name and link to real third-party retailers. The search query line ("best waffle cone supplier") and the "+7 more" note are hard-coded and cannot be changed by props.
- The timeline is fixed: it expands at about 0.8s, reveals rows, settles at about 3.2s and auto-collapses at about 5.8s. Clicking the header toggles it at any time, and the header has `aria-expanded`.
- In `Coding`, rows are toggle buttons (`aria-pressed`).
- Reads `--ink`, `--ink-2`, `--ink-3`, `--line`, `--hover`, `--inset`, `--green`, `--red`, `--accent` and `--orange`.

Source: beautiful-ui `components/primitives/ThinkingState.tsx`
