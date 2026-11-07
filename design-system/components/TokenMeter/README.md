# TokenMeter

How full a model's context window is: prompt, history, tools and the room held for the reply, with a warning in words before older messages are dropped.

## When to use

- Chat and agent surfaces where long conversations run into the model's limit.
- Settings that trade history length against tools or a longer reply.
- Not for a plan's monthly allowance; use `UsageMeter` directly.

## Usage

```js
const { TokenMeter } = window.Iris

h(TokenMeter, {
  label: 'Context window · Balanced 2',
  window: 200000,
  prompt: 6400,
  history: 61200,
  tools: 12800,
  reply: 8000,
})
```

## Props

| Prop                                     | Type     | Default                    | Description                                        |
| ---------------------------------------- | -------- | -------------------------- | -------------------------------------------------- |
| `window`                                 | `number` | –                          | The context window, in tokens.                     |
| `prompt` / `history` / `tools` / `reply` | `number` | `0`                        | Tokens in each part; `reply` is what is held back. |
| `warnAt`                                 | `number` | `0.85`                     | Share of the window at which it warns.             |
| `label`                                  | `string` | `"Context window, tokens"` | The meter's name.                                  |

## Notes

- Built on `UsageMeter`: the same segments, legend, "Room left" and over-limit states, in thousands of tokens (shown as k).
- Near the limit a line says how many tokens are left before older messages are dropped; over it, how many will be. The line is a status in orange or red, so the warning never rests on the meter's colour.
