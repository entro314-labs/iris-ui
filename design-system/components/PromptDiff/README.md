# PromptDiff

Two versions of a prompt side by side as a diff, with what each produced for the same input underneath.

## When to use

- Reviewing a prompt change by its effect, in prompt tooling or an AI product's admin.
- Pair it with `EvalScorecard` when the change runs on many cases.

## Usage

```js
const { PromptDiff } = window.Iris

h(PromptDiff, {
  input: 'Write a LinkedIn post about our Q3 launch.',
  before: { label: 'v3', prompt: oldPrompt, output: oldOutput, meta: '96 words' },
  after: { label: 'v4', prompt: newPrompt, output: newOutput, meta: '88 words · 1 flag' },
})
```

## Props

| Prop               | Type            | Default    | Description                         |
| ------------------ | --------------- | ---------- | ----------------------------------- |
| `before` / `after` | `PromptVersion` | –          | `{ label, prompt, output, meta? }`. |
| `input`            | `string`        | –          | The input both versions ran on.     |
| `title`            | `string`        | `"Prompt"` | Heads the diff.                     |

## Notes

- The prompts are a split `DiffViewer`, so word-level highlights and folding come with it. The outputs sit in two cards below, marked before and after.
