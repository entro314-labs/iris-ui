# GhostSuggestion

A text field that shows an inline completion dimmed after the cursor: Tab takes it, or one word of it in word mode, Right arrow takes one word, Escape turns it down, and Tab only stays in the field while a suggestion shows.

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

// or let the field ask as you type: debounced, stale replies dropped
h(GhostSuggestion, {
  label: 'Decision',
  value: text,
  onValueChange: setText,
  suggest: (text) => complete(text), // string | null, or a promise of one
})
```

## Props

| Prop                                 | Type                                                  | Default | Description                                                                                 |
| ------------------------------------ | ----------------------------------------------------- | ------- | ------------------------------------------------------------------------------------------- |
| `label`                              | `string`                                              | –       | The field label.                                                                            |
| `value` / `onValueChange`            | `string` / `(value) => void`                          | –       | The text, controlled.                                                                       |
| `suggestion`                         | `string`                                              | `''`    | What would follow `value`; `''` for none. Ignored when `suggest` is set.                    |
| `suggest`                            | `(text) => string \| null \| Promise<string \| null>` | –       | Lets the field ask for the suggestion itself once typing pauses with the cursor at the end. |
| `delay`                              | `number`                                              | `400`   | How long typing pauses before `suggest` is asked, in ms.                                    |
| `acceptMode`                         | `"all" \| "word"`                                     | `"all"` | Tab takes the whole suggestion or its next word.                                            |
| `onAccept` / `onReject`              | `(text) => void` / `() => void`                       | –       | Called on Tab and on Escape.                                                                |
| `description`, `placeholder`, `rows` | –                                                     | –       | As for `Textarea`.                                                                          |

## Notes

- The suggestion is drawn in `ink-3` in a copy of the text laid exactly under a transparent-backed textarea, so it wraps where the text would. It shows only while the cursor sits at the end.
- Keys: Tab takes the suggestion (or the next word in word mode), → (alone or with Alt or Ctrl) takes one word, Escape turns it down. Without a suggestion Tab and → behave as usual.
- Touch screens have no Tab key: on a coarse pointer, Accept, Next word and Dismiss buttons show under the field while a suggestion is up. They keep the caret in the field.
- A new suggestion fades in word by word (a short stagger with a slight blur); typing through it or taking a word does not replay that. Reduced motion shows it at once.
- The hint line under the field reads the suggestion for screen readers once when it arrives, not again as typing eats into it, and says which key takes it.
- With `suggestion` you own it: clear it when the text no longer matches, and after a rejection until the next change.
- With `suggest` the field owns it: it asks after `delay` ms of quiet with the cursor at the end, drops a reply to text that has since changed, lets typing that matches the suggestion eat into it instead of asking again, asks again once it is used up, and drops it when the parent replaces `value` (after a send, say). A call that throws or rejects shows no suggestion and is passed to `reportError`.
- Reads `--surface`, `--line-strong`, `--ink`, `--ink-2` and `--ink-3`.
