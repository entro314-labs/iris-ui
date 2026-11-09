# TextType

Types a phrase character by character behind an accent caret, holds it, deletes it and types the next, with optional typos that get noticed and fixed.

## When to use

- The changing end of a hero line or the placeholder of a search or prompt field, where the typing itself sells "someone is asking this".
- A single line typed once on arrival (`loop={false}` with one phrase).
- For a calm swap between phrases without typing, use `TextSwap`. For streamed model output, use `StreamText`. Not for content people must read quickly: each phrase takes seconds to appear.

## Usage

```js
const { TextType } = window.Iris

h('h2', null, 'Polaris drafts ', h(TextType, { text: ['blog posts', 'campaign briefs', 'newsletters'], mistakes: 0.8 }))
h(TextType, { text: ['Room in Pangrati under €450/month', 'Studio near Koukaki metro'], deleteMode: 'select' })
```

## Props

| Prop            | Type                                             | Default       | Description                                                                |
| --------------- | ------------------------------------------------ | ------------- | -------------------------------------------------------------------------- |
| `text`          | `string \| string[]`                             | –             | One phrase, or several typed in turn.                                      |
| `typingSpeed`   | `number`                                         | `50`          | Milliseconds per typed character.                                          |
| `deletingSpeed` | `number`                                         | `30`          | Milliseconds per deleted character.                                        |
| `pauseDuration` | `number`                                         | `2000`        | Milliseconds a finished phrase stays before it goes.                       |
| `loop`          | `boolean`                                        | `true`        | Starts over after the last phrase; when false the last phrase stays.       |
| `deleteMode`    | `"backspace" \| "select"`                        | `"backspace"` | Delete one character at a time, or select the phrase and clear it at once. |
| `mistakes`      | `number`                                         | `0`           | Typo chance from 0 to 1; each slip hits a neighbouring key and is fixed.   |
| `caret`         | `boolean`                                        | `true`        | Shows the accent caret: solid while typing, blinking while it waits.       |
| `as`            | `"span" \| "p" \| "div" \| "h1" \| "h2" \| "h3"` | `"span"`      | Element rendered.                                                          |

## Notes

- Screen readers get the whole current phrase from a visually hidden copy, which only changes when the next phrase starts; the typed characters and the caret are `aria-hidden`. There is no live region, so cycling is not announced.
- Typing starts once the text is on screen. The server renders an empty line with the caret; the first client render matches it.
- Typos use a QWERTY neighbour map; the pause before noticing (260–580 ms) and before typing on (90–230 ms) are fixed human timings.
- Reduced motion shows each phrase whole, holds it for `pauseDuration` and switches; the caret stays solid.
- Tokens read: `accent` for the caret, `accent-tint` for the selection in `select` mode, `radius-mark`. Text style comes from the context or `className`.
