# AgentTrace

One agent run as an expandable trace of reasoning and tool calls, driven by your data: it opens and shimmers while the run goes, then folds into a one-line summary such as "Read 2 documents · searched once".

## When to use

- Showing what a real agent did or is doing, step by step, from your own run data: each tool call with what it worked on, how long it took, the tokens it used, whether it failed, and its result on demand.
- Pick `ThinkingState` for a scripted, self-playing trace in a demo or marketing page (it runs on a fixed timeline and ignores real progress). Pick `ToolChips` for a compact recap of a coding run with file-diff chips. Pick `TaskRows` for task status, not an agent run.
- Not for the answer itself; use `StreamingText` or `StreamText` below the trace.

## Usage

```js
const { AgentTrace } = window.Iris;
const docs = { one: "document", other: "documents" };

h(AgentTrace, {
  items: [
    { kind: "reasoning", id: "r1", text: "The Search spec is still a draft. I should read it first." },
    { kind: "tool", id: "t1", verb: "Searched", chip: "hosted index", status: "done", durationMs: 412 },
    {
      kind: "tool",
      id: "t2",
      verb: "Read",
      activeLabel: "Reading a document",
      chip: "docs/specs/search.md",
      noun: docs,
      status: "running",
    },
  ],
});
```

Map each event of your agent stream to one item and re-render as it changes; the trace works out the header, the step numbers and the fold.

## Props

| Prop          | Type               | Default                    | Description                                                                                                                 |
| ------------- | ------------------ | -------------------------- | --------------------------------------------------------------------------------------------------------------------------- |
| `items`       | `AgentTraceItem[]` | required                   | The run's reasoning and tool calls in order. Each needs a stable `id`.                                                      |
| `running`     | `boolean`          | any step running/streaming | Whether the run is still going. Pass `true` to keep the trace open and shimmering in the gap between two steps.             |
| `defaultOpen` | `boolean`          | —                          | Start open or closed regardless of the run, as if the reader had chosen. By default it opens while running and folds after. |
| `className`   | `string`           | —                          | Extra classes on the root.                                                                                                  |

A reasoning item is `{ kind: "reasoning", id, text, streaming? }`; while `streaming` the header says "Thinking".

A tool item is:

| Field         | Type                              | Description                                                                                                      |
| ------------- | --------------------------------- | ---------------------------------------------------------------------------------------------------------------- |
| `kind`        | `"tool"`                          | —                                                                                                                |
| `id`          | `string`                          | Stable key.                                                                                                      |
| `verb`        | `string`                          | Past-tense verb before the chip, such as `"Read"`; steps with the same verb are counted together in the summary. |
| `activeLabel` | `string`                          | What the header says while this step runs, such as `"Reading a document"`. Defaults to `"Working"`.              |
| `chip`        | `string`                          | What the step worked on (a path, a query), shown in a `Chip` and truncated to the row.                           |
| `noun`        | `{ one: string; other: string }`  | Counts the step with a noun ("read 2 documents"); without one the summary counts times ("searched once").        |
| `status`      | `"running" \| "done" \| "failed"` | A running step shows a spinning `ProgressRing` with its step number; a failed one an alert glyph.                |
| `error`       | `string`                          | Why a failed step failed, shown under the row.                                                                   |
| `durationMs`  | `number`                          | Shown as `308 ms` or `1.4 s`.                                                                                    |
| `tokens`      | `number`                          | Shown as `2,310 tokens`.                                                                                         |
| `detail`      | `ReactNode`                       | The step's result. When set, the row becomes a button that expands it.                                           |

`summarizeTrace(items)` is exported from the component file: it returns `{ activity, summary }`, the header's running label (or `null`) and the settled sentence. Failed steps are counted as "1 step failed", never under their verb.

## Notes

- Accessibility: the header is a disclosure button with `aria-expanded`, and its label sits in an `<output>`, so the step in flight and the final summary are announced. Each row says its state to screen readers ("running, step 3 of 5", "failed", "done"); failure shows as an alert glyph and the error text as well as red. Rows with a result are buttons with `aria-expanded`; a reasoning row cut off at three lines becomes a button that shows the rest.
- Folding: the trace opens itself while the run goes and folds when it settles, unless the reader opened it by hand; a new run opens it again.
- Motion: the header shimmers with `TextShimmer` while running and settles to solid text; the trace and each result open on a spring that never overshoots; steps that arrive while it is on screen rise in, while steps present on the first render are simply there, so server and client output match. Under reduced motion the shimmer stops, the ring holds still as a partial arc, and opening is instant.
- Reads `--ink`, `--ink-2`, `--ink-3`, `--line`, `--hover-2`, `--inset`, `--red` and `--accent`.
