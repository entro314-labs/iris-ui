# CodeBlock

A light editor panel that shows code as a line-numbered listing or as a unified diff with word-level highlights.

## When to use
- Show a snippet the agent wrote or read, with a filename header and Copy.
- Review an agent's proposed change as a diff, with old and new line numbers, green and red row tints, and inline add and delete highlights.
- Not for multi-file change summaries — use `ToolChips`. For arc-library's tabbed code sample with its own theme, use `ArcCodeBlock`.

## Usage
```js
const { CodeBlock } = window.Arcade;

h(CodeBlock, { variant: 'Code', filename: 'rotateKey.ts', lines: source.split('\n') });

h(CodeBlock, {
  variant: 'Diff',
  filename: 'rotateKey.ts',
  diff: [
    { old: 4, cur: null, type: 'del', pieces: [{ text: '  revoke(key, { after: ' }, { text: '"1h"', change: 'del' }, { text: ' });' }] },
    { old: null, cur: 4, type: 'add', pieces: [{ text: '  revoke(key, { after: ' }, { text: '"24h"', change: 'add' }, { text: ' });' }] },
  ],
});
```

## Props
| Prop | Type | Default | Description |
|---|---|---|---|
| `variant` | `"Code" \| "Diff"` | `"Code"` | Which view to render. |
| `lines` | `string[]` | demo listing | Lines for the Code view. |
| `code` | `string` | `lines.join("\n")` | Raw text that Copy places on the clipboard. |
| `diff` | `{ old: number \| null; cur: number \| null; type: "ctx" \| "add" \| "del"; pieces: { text: string; change?: "add" \| "del" }[] }[]` | demo diff | Rows for the Diff view. A `change` on a piece gives it the word-level highlight. |
| `filename` | `string` | `"churn.ts"` | Shown in the header. |
| `labels` | `Partial<{ copy: string; copied: string }>` | `Copy` / `Copied` | Copy button text. |
| `onCopy` | `(text: string) => void` | — | Called after a successful copy. |

## Notes
- The syntax colouring is a lightweight JS/TS tokenizer that covers keywords, strings, numbers and function calls. Other languages render mostly as plain ink.
- Long lines wrap instead of scrolling. Keep lines short for a clean listing.
- The Diff header shows +/− counts, and deleted rows have a hatched red gutter.
- Copy uses `navigator.clipboard`, which needs a secure context.
- Reads `--surface`, `--ink`, `--ink-3`, `--accent-ink` (keywords), `--orange` (strings), and `--green`/`--red` with their tints for the diff.
- beautiful-ui's CodeBlock keeps the plain name. arc-library's version is `ArcCodeBlock`.

Source: beautiful-ui `components/primitives/CodeBlock.tsx`
