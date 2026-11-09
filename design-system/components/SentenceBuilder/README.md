# SentenceBuilder

A sentence whose words and numbers are the fields: pick a word from its list, drag a number sideways or step it, and a line underneath answers the sentence as it changes.

## When to use

- Searches, alerts and rules with a handful of settings that read better as one sentence: “Show me a private room in Athens under €450 a month”.
- Onboarding questions and preference panels where the answer should read back in plain words.
- Not for long forms or free text; use `Input`, `Select` and `NumberField` in a form. Not for combining many conditions; use `FilterBuilder`.

## Usage

```js
const { SentenceBuilder } = window.Iris

h(SentenceBuilder, {
  title: 'Room search',
  parts: [
    'Show me ',
    { id: 'type', label: 'Room type', options: ['a private room', 'a studio'] },
    ' in ',
    { id: 'city', label: 'City', options: ['Athens', 'Thessaloniki'] },
    ' under ',
    { id: 'rent', label: 'Rent', min: 200, max: 2000, step: 10, format: (n) => `€${n}` },
    ' a month.',
  ],
  defaultValue: { rent: 450 },
  onValueChange: (values) => search(values),
  summary: (values) => `${count(values)} listings match`,
})
```

## Props

| Prop            | Type                               | Default | Description                                                                                                                       |
| --------------- | ---------------------------------- | ------- | --------------------------------------------------------------------------------------------------------------------------------- |
| `parts`         | `SentencePart[]`                   | —       | Required. The sentence in order: strings, choices `{ id, label, options }` and numbers `{ id, label, min, max, step?, format? }`. |
| `value`         | `Record<string, string \| number>` | —       | Every value by part `id`, controlled.                                                                                             |
| `defaultValue`  | `Record<string, string \| number>` | —       | Values on first render. Missing ones start at the first option or `min`.                                                          |
| `onValueChange` | `(values) => void`                 | —       | Called with all values whenever one changes.                                                                                      |
| `title`         | `ReactNode`                        | —       | A heading above the sentence.                                                                                                     |
| `aside`         | `ReactNode`                        | —       | Quiet text at the end of the heading row.                                                                                         |
| `summary`       | `(values) => ReactNode`            | —       | A line under the sentence that answers it; announced politely when it changes.                                                    |
| `className`     | `string`                           | —       | The card fills its container's width.                                                                                             |

A number's `label` names it for screen readers and its − and + buttons (“Less rent”, “More rent”); `format` sets its shown text and `aria-valuetext`, and defaults to a grouped number.

## Notes

- A choice is a select: Enter, Space or the arrow keys open its list, which positions itself inside the viewport. The new word rises in through a short blur and the word box springs to its width, so the sentence reflows smoothly; the well follows the sentence's height when it wraps.
- A number is a slider: drag sideways (7px a step), or focus it and use the arrow keys (Shift for 10 steps), Page Up and Page Down, Home and End. A press without a drag opens − and + buttons for touch; focus stays on the number. Its digits roll in the direction it moved.
- Reduced motion swaps words with a short fade, snaps widths and heights, and lands digits at once.
- Reads `surface` (card), `canvas` (well), `ink` (words and numbers), `ink-2` (the sentence and summary), `line-strong` (dotted underline), `hover` (open word), `line` and `shadow-floating` (menus), `shadow-card`. Uses `Button`.
