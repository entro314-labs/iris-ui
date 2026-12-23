# StreamingText

A streamed assistant answer in which words resolve one by one, an inline source chip appears in context, and then the response actions, a sources list and follow-up prompts become usable.

## When to use

- Render an agent's answer with citations as it arrives, followed by copy, retry and feedback actions.
- Offer follow-up prompts under a finished answer.
- Not for the agent's intermediate reasoning — use `ThinkingState`. Not for retrieved passages shown as cards — use `ContextCards`. For a simple text reveal effect, use `TextReveal` or `StreamText`.

## Usage

```js
const { StreamingText } = window.Iris

const words = (s) => s.split(' ').map((text) => ({ text }))

h(StreamingText, {
  loop: false,
  content: [
    ...words('Six sources cover the ECB story, and five agree on the rate path.'),
    { text: '', cite: 0 }, // the index of the source
    { text: '', break: true }, // a new paragraph
    ...words('One quotes an older inflation figure.'),
  ],
  sources: [{ name: 'Wire', domain: 'wire.example', href: '/sources/wire', image: '/icons/wire.svg' }],
  followUps: ['Which source disagrees on inflation'],
  onFollowUp: (text) => ask(text),
  onRetry: () => askAgain(),
  onFeedback: (rating) => rate(rating),
})
```

## Props

| Prop         | Type                                                                                   | Default                                                             | Description                                                                                                                                                                                                                                                                                                                                                                                                                              |
| ------------ | -------------------------------------------------------------------------------------- | ------------------------------------------------------------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `content`    | `{ text: string; cite?: boolean \| number; break?: boolean }[]`                        | an Entrolytics answer about weekly traffic                          | Tokens streamed one every `wordMs`. `cite` renders an inline chip for a source: its index in `sources`, or `true` for the first. `break` starts a new paragraph.                                                                                                                                                                                                                                                                         |
| `sources`    | `{ name: string; domain: string; href: string; image?: string; tone?: string }[]`      | 3 demo sources                                                      | Shown in the inline chips, the stack on the toggle (up to four) and the expandable list. `domain` is the short text on the chip: a domain, or a citation such as "GDPR Art. 17". `image` is a small square icon URL, rendered through the provider's image component (`IrisProvider`), a plain `<img>` by default; without it the source shows a dot in `tone`, a background utility such as `bg-green`. An empty list hides the toggle. |
| `followUps`  | `string[]`                                                                             | 2 demo prompts                                                      | Follow-up buttons shown once the stream completes. Pass an empty list for none.                                                                                                                                                                                                                                                                                                                                                          |
| `labels`     | `Partial<{ sources, followUps, copy, copied, copyFailed, retry, helpful, unhelpful }>` | the number of sources, `Follow-ups`, `Copy the answer`, `Copied`, … | The sources toggle, the follow-ups heading and the names of the action buttons.                                                                                                                                                                                                                                                                                                                                                          |
| `loop`       | `boolean`                                                                              | `true`                                                              | Restarts the stream after a 3.4s hold. Set it to `false` in a real thread.                                                                                                                                                                                                                                                                                                                                                               |
| `fill`       | `boolean`                                                                              | `false`                                                             | Fills the parent's width instead of the 380px measure and the minimum height.                                                                                                                                                                                                                                                                                                                                                            |
| `wordMs`     | `number`                                                                               | `55`                                                                | Milliseconds per word. Lower it for long answers.                                                                                                                                                                                                                                                                                                                                                                                        |
| `onDone`     | `() => void`                                                                           | —                                                                   | Called when the stream finishes (only when `loop` is `false`).                                                                                                                                                                                                                                                                                                                                                                           |
| `onFollowUp` | `(text: string, index: number) => void`                                                | —                                                                   | Called when a follow-up is chosen.                                                                                                                                                                                                                                                                                                                                                                                                       |
| `onRetry`    | `() => void`                                                                           | —                                                                   | Adds a button that asks for the answer again.                                                                                                                                                                                                                                                                                                                                                                                            |
| `onFeedback` | `(rating: 'up' \| 'down') => void`                                                     | —                                                                   | Adds the two rating buttons.                                                                                                                                                                                                                                                                                                                                                                                                             |
| `variant`    | `string`                                                                               | —                                                                   | Accepted for gallery parity. It has no effect.                                                                                                                                                                                                                                                                                                                                                                                           |

## Notes

- The default sources are placeholders on `.example` domains with `#` links. Pass your own `sources`.
- Source links open in a new tab (`target="_blank"`, `rel="noreferrer"`).
- Copy puts the answer on the clipboard as plain text, with its citations as [1]. The retry and rating buttons show only when you pass their handlers.
- With reduced motion and `loop={false}`, the whole answer is there at once.
- The sources toggle has `aria-expanded`. Actions and follow-ups stay non-interactive (`pointer-events: none`) until the stream completes.
- Reads `--ink`, `--ink-2`, `--ink-3`, `--inset`, `--hover`, `--hover-2`, `--line` and `--canvas`.
