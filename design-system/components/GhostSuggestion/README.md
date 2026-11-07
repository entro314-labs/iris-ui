# GhostSuggestion

A text field that shows an inline completion dimmed after the cursor: Tab takes it, or one word of it in word mode, Escape turns it down, and Tab only stays in the field while a suggestion shows.

## When to use

- Writing surfaces with an AI or rule-based completion: notes, replies, document bodies.
- When a suggestion should never get in the way of typing: it only shows at the end of the text and only takes Tab while it is there.
- Not for choosing from options; use `Combobox` or `MentionInput`. Not for a full AI draft; use `ChatThread` or a composer.

## Usage

```js
const { GhostSuggestion } = window.Iris

h(GhostSuggestion, {
  label: 'Decision',
  value: text,
  onValueChange: setText,
  suggestion: completion, // the rest of the sentence for the current text, or ''
  onReject: () => setCompletion(''),
})
```

## Props

| Prop                                 | Type                            | Default | Description                                      |
| ------------------------------------ | ------------------------------- | ------- | ------------------------------------------------ |
| `label`                              | `string`                        | –       | The field label.                                 |
| `value` / `onValueChange`            | `string` / `(value) => void`    | –       | The text, controlled.                            |
| `suggestion`                         | `string`                        | –       | What would follow `value`; `''` for none.        |
| `acceptMode`                         | `"all" \| "word"`               | `"all"` | Tab takes the whole suggestion or its next word. |
| `onAccept` / `onReject`              | `(text) => void` / `() => void` | –       | Called on Tab and on Escape.                     |
| `description`, `placeholder`, `rows` | –                               | –       | As for `Textarea`.                               |

## Notes

- The suggestion is drawn in `ink-3` in a copy of the text laid exactly under a transparent-backed textarea, so it wraps where the text would. It shows only while the cursor sits at the end.
- Keys: Tab takes the suggestion (or the next word in word mode), Alt or Ctrl with → always takes one word, Escape turns it down. Without a suggestion Tab moves focus as usual.
- The hint line under the field reads the suggestion for screen readers and says which key takes it.
- You own the suggestion: clear it when the text no longer matches, and after a rejection until the next change.
