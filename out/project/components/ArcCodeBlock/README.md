# ArcCodeBlock

A framed code sample with a filename/language header, lightweight syntax colouring, a copy button and optional collapse to a set number of lines.

## When to use
- Showing a snippet people will read or copy: install commands, config, API requests.
- Long samples in docs or settings, collapsed with `maxLines` and expandable in place.
- This is arc-library's code block; beautiful-ui's **CodeBlock** is the line-numbered listing with a Code/Diff view. Use **Chip** for a single inline token and **JsonViewer** for exploring large JSON payloads.

## Usage
```js
const { ArcCodeBlock } = window.Arcade;

h(ArcCodeBlock, {
  filename: "request.json",
  language: "json",
  maxLines: 6,
  code: JSON.stringify(body, null, 2)
});
```

## Props
| Prop | Type | Default | Description |
|---|---|---|---|
| `code` | `string` | — (required) | Source shown in the block and copied by the action. |
| `filename` | `string` | — | Shown in the header and used in the accessible name. |
| `language` | `string` | `"tsx"` | Header label and highlighting mode (e.g. `tsx`, `jsx`, `json`, `css`, `html`). A leading dot is ignored. |
| `maxLines` | `number` | — | Collapse sources longer than this, with a "Show all N lines" toggle that expands in place. |

## Notes
- The `section` is labelled "{filename} source code" (or "{language} source code"); the expand toggle uses `aria-expanded` / `aria-controls`.
- The copy action is the library's **CopyButton** ("Copy code") and confirms in place.
- Highlighting is a small tokenizer (strings, keywords, numbers, properties, tags, functions), not a full grammar; token colours are fixed OKLCH values with separate light and dark sets (keyed off `data-theme="dark"`); the frame uses `--surface`, `--border`, `--radius-panel`.
- Expand/collapse animates the height; instant under reduced motion.

Source: arc-library `registry/components/code-block`
