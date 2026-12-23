# ApprovalCard

A human-in-the-loop card that asks one question at a time before an agent acts, with single-choice, multi-select and free-text answers.

## When to use

- Collect the decisions an agent needs before it does something with side effects, such as which story to draft or who signs it off.
- Walk through a short set of questions (2–5) in sequence. Single-choice answers advance on their own and multi-select answers wait for Continue.
- Not for confirming one destructive action — use `Dialog`, or `HoldToConfirm` for an inline guard. Not for proposing a single best option with a confidence level — use `RecommendationCard`.

## Usage

```js
const { ApprovalCard } = window.Iris

h(ApprovalCard, {
  questions: [
    {
      q: 'Which story should I draft first?',
      type: 'radio',
      options: ['Greek bond yields', 'ECB rate signals', 'Ferry strike'],
    },
    { q: 'Which formats should I compose?', type: 'check', options: ['Quick brief', 'Full story', 'Digest block'] },
  ],
  onSubmitted: (answers, typed) => composeDrafts(answers, typed),
})

// A form with a fixed set of answers: no typed row, and nothing is sent until every question is answered.
h(ApprovalCard, {
  customAnswer: false,
  requireAll: true,
  dismissible: false,
  skippable: false,
  confirmation: false,
  submitting: busy,
  questions: [
    { q: 'Do you hold a public office?', hint: 'Such as minister or judge.', type: 'radio', options: ['No', 'Yes'] },
    { q: 'Where does the money come from?', type: 'check', options: ['Salary', 'Savings', 'Pension'] },
  ],
  onSubmitted: (answers) => declare(answers),
})

// One long question at a time, as the main thing on a page: nothing is sent until the button,
// what is typed stays beside the pick, and the caller shows what follows.
h(ApprovalCard, {
  size: 'lg',
  className: 'max-w-none',
  autoAdvance: false,
  customAlongside: true,
  customMultiline: true,
  dismissible: false,
  skippable: false,
  confirmation: false,
  submitting: busy,
  labels: { send: 'Answer', customPlaceholder: 'Or in your own words…', customLabel: 'In your own words' },
  questions: [
    {
      q: 'Who is the first person who would use it?',
      type: 'radio',
      options: ['Just me', 'A few people', 'Strangers'],
    },
  ],
  onSubmitted: (answers, typed) => send(answers[0], typed[0]),
})
```

## Props

| Prop              | Type                                                                                                                       | Default                                         | Description                                                                                                                                                                                              |
| ----------------- | -------------------------------------------------------------------------------------------------------------------------- | ----------------------------------------------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `questions`       | `{ q: ReactNode; type: "radio" \| "check"; options: string[]; hint?: ReactNode }[]`                                        | 3 newsroom questions (story, formats, sign-off) | Questions shown in order. `radio` is single choice and, with `autoAdvance`, moves on 480ms after a pick. `check` is multi-select. `q` is a string or your own markup; `hint` is a quieter line under it. |
| `labels`          | `Partial<{ skip, continue, send, customPlaceholder, customLabel, sentMessage, dismiss, previous, next, open, startOver }>` | English                                         | Every word the card shows or announces.                                                                                                                                                                  |
| `onSubmitted`     | `(answers: Record<number, number[]>, custom: Record<number, string>) => void`                                              | —                                               | Called on Send with the option indexes picked and the text typed, each keyed by question index.                                                                                                          |
| `onAnswerChange`  | `(questionIndex: number, answer: number[]) => void`                                                                        | —                                               | Called whenever a selection changes.                                                                                                                                                                     |
| `resettable`      | `boolean`                                                                                                                  | `true`                                          | Shows "Start over" after the answers are sent.                                                                                                                                                           |
| `autoAdvance`     | `boolean`                                                                                                                  | `true`                                          | A single choice moves on by itself. `false` waits for the button.                                                                                                                                        |
| `customAlongside` | `boolean`                                                                                                                  | `false`                                         | Keeps what is typed beside a picked option, as one answer of both. By default typing replaces a single choice.                                                                                           |
| `customMultiline` | `boolean`                                                                                                                  | `false`                                         | The typed answer grows over several lines: Enter adds a line, ⌘ or Ctrl with Enter sends.                                                                                                                |
| `customAnswer`    | `boolean`                                                                                                                  | `true`                                          | The row for a typed answer. `false` leaves only the listed options.                                                                                                                                      |
| `requireAll`      | `boolean`                                                                                                                  | `false`                                         | Holds Send until every question has an answer. A last single choice then waits for the button.                                                                                                           |
| `dismissible`     | `boolean`                                                                                                                  | `true`                                          | The close button in the corner.                                                                                                                                                                          |
| `skippable`       | `boolean`                                                                                                                  | `true`                                          | The quiet Skip beside the main button.                                                                                                                                                                   |
| `submitting`      | `boolean`                                                                                                                  | `false`                                         | Shows the main button busy and holds every control while the caller sends the answers on.                                                                                                                |
| `confirmation`    | `boolean`                                                                                                                  | `true`                                          | After Send the card gives way to the "sent" line. `false` leaves the card; the caller shows what follows.                                                                                                |
| `counter`         | `string`                                                                                                                   | `"1 / 3"`                                       | The counter's own text, such as a place in a longer run. It rolls when it changes. Shown for one question only when given.                                                                               |
| `size`            | `"md" \| "lg"`                                                                                                             | `"md"`                                          | `lg` sets the question and options at reading size, for a card that is the page's main thing.                                                                                                            |
| `className`       | `string`                                                                                                                   | —                                               | Sizes the card (320px wide at most by default).                                                                                                                                                          |
| `variant`         | `string`                                                                                                                   | —                                               | Accepted for gallery parity. It has no effect.                                                                                                                                                           |

## Notes

- Every question has a free-text "Something else…" row unless `customAnswer` is `false`. Typing in it clears a radio selection unless `customAlongside` is set, and Enter submits once there is an answer.
- `onSubmitted` receives the option indexes and, as its second argument, the typed text of each question.
- With one question the previous and next arrows are left out, and the counter shows only when `counter` is given.
- The dismiss (×) button collapses the card to an "Open approval" button. Skip on the last question does the same.
- The question region is `aria-live="polite"`. Options are buttons with `aria-pressed` in a group named by the question, focus moves to a question when it takes over from the one that had it, and inactive questions are `aria-hidden` and removed from the tab order.
- The stack slides and the step counter rolls like an odometer. Under `prefers-reduced-motion` the slide is skipped.
- Reads `--surface`, `--ink`, `--ink-2`, `--ink-3`, `--line-strong`, `--hover`, `--green`/`--green-tint` and the `Button` (ghost Skip, accent Continue/Send).
