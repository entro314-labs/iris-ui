# TokenMeter

How full a model's context window is: prompt, history, tools and the room held for the reply, with a warning in words before older messages are dropped.

## When to use

- Chat and agent surfaces where long conversations run into the model's limit.
- Settings that trade history length against tools or a longer reply.
- In a prompt bar's footer, use `variant: 'ring'`: a small ring and percentage that opens the full meter in a popover.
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

| Prop                                     | Type                 | Default                    | Description                                                                                                                                                                            |
| ---------------------------------------- | -------------------- | -------------------------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `window`                                 | `number`             | –                          | The context window, in tokens.                                                                                                                                                         |
| `prompt` / `history` / `tools` / `reply` | `number`             | `0`                        | Tokens in each part; `reply` is what is held back.                                                                                                                                     |
| `warnAt`                                 | `number`             | `0.85`                     | Share of the window at which it warns.                                                                                                                                                 |
| `label`                                  | `string`             | `"Context window, tokens"` | The meter's name.                                                                                                                                                                      |
| `variant`                                | `"meter" \| "ring"`  | `"meter"`                  | `ring` shows a 16px ring and the percentage used; pressing it opens the full meter in a popover.                                                                                       |
| `defaultOpen`                            | `boolean`            | `false`                    | Opens the `ring` variant's popover on first render.                                                                                                                                    |
| `onCompact`                              | `() => void`         | –                          | Shows a Compact now button that summarizes older turns; it is off while `history` is 0.                                                                                                |
| `surface`                                | `'plain' \| 'flood'` | `'plain'`                  | `flood` puts the meter and the lines under it on one card, in the ramp colour of how full the window is, with the data in white. With the `ring` variant the popover's panel takes it. |
| `className`                              | `string`             | –                          | On the meter, or on the ring's trigger.                                                                                                                                                |

## Notes

- Built on `UsageMeter`: the same segments, legend, "Room left" and over-limit states, in thousands of tokens (shown as k).
- The ring takes `accent` under the warning, `orange` near the limit and `red` over it; the percentage beside it rolls to each new value (it jumps with reduced motion). The trigger is named "{label}: 92% full, almost full. Show breakdown", so the state never rests on the ring's colour.
- The popover is the Iris `Popover` (Base UI): it opens below the trigger and flips above when there is no room, so it works at the foot of a prompt bar. Opening it puts focus on the panel itself, so no focus ring is drawn; Tab moves into the legend and the Compact now button. Escape or a press outside closes it and returns focus to the trigger.
- `onCompact` is up to the app: summarize older turns, then pass the smaller `history`; the meter re-flows on its springs.
- Near the limit a line says how many tokens are left before older messages are dropped; over it, how many will be. The line is a status in orange or red, so the warning never rests on the meter's colour.
- `surface: 'flood'` colours the card by the whole window's fill (cool when empty, warm when full) and holds it while a category is looked at.
