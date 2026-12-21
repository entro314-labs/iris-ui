# BellButton

A subscribe toggle whose bell rings when notifications turn on and is struck through when they turn off, with an optional subscriber count that rolls by one.

## When to use

- Following something that will send updates: a release, an incident, a document, a price drop.
- When the count of people already following helps the decision.
- Not for a plain on/off setting in a list; use `Switch`. For a bell that opens a list of notifications, use `NotificationCenter`; for a bell glyph inside your own button, `IconMorph` (`name="bell"`).

## Usage

```js
const { BellButton } = window.Iris

h(BellButton, {
  label: 'Notify me',
  subscribedLabel: 'Subscribed',
  count: 318,
  subscribed: following,
  onSubscribedChange: setFollowing,
})

// The bell alone, as a round button.
h(BellButton, { label: 'Incident updates', iconOnly: true })
```

## Props

| Prop                 | Type                            | Default        | Description                                                                                                          |
| -------------------- | ------------------------------- | -------------- | -------------------------------------------------------------------------------------------------------------------- |
| `label`              | `string`                        | –              | What subscribing does. Shown while off, and the accessible name in both states.                                      |
| `subscribedLabel`    | `string`                        | `"Subscribed"` | Shown while on.                                                                                                      |
| `subscribed`         | `boolean`                       | –              | Controls the state; leave it undefined to let the button keep its own.                                               |
| `defaultSubscribed`  | `boolean`                       | `false`        | The starting state when uncontrolled.                                                                                |
| `onSubscribedChange` | `(subscribed: boolean) => void` | –              | Called with the new state on each press.                                                                             |
| `count`              | `number`                        | –              | People already subscribed, not counting this one. Shows a count that rolls by one.                                   |
| `iconOnly`           | `boolean`                       | `false`        | Shows the bell alone in a round button named by `label`.                                                             |
| `className`          | `string`                        | –              | Extra classes on the button.                                                                                         |
| `tooltip`            | `boolean`                       | `false`        | Shows `label`, or `subscribedLabel` once subscribed, in a tooltip on hover and keyboard focus. Meant for `iconOnly`. |
| `ref`                | `Ref<HTMLButtonElement>`        | —              | The button.                                                                                                          |

## Notes

- Other button attributes and handlers (and `ref`) go to the button, so the library `Tooltip`, or any Base UI trigger, can wrap it: `h(Tooltip, { content: '…' }, h(BellButton, …))`. Handlers you pass run before the component's own.
- Built on `Button`: `secondary` while off, `primary` (accent) while on, as the chosen state. Mind the one-primary-per-view rule: keep it away from another primary button, or pass a `className` that quiets it.
- The bell and its clapper are two pendulums on one pivot, simulated on `requestAnimationFrame` at a fixed step: turning on swings the bell, the clapper strikes its sides, and a short arc flares on the side it hits (with a haptic tap on phones). A mouse brushing past a live bell sways it a little. Turning off draws the slash and gives the bell a dull shake with the clapper held still. The loop stops when the bell comes to rest.
- `aria-pressed` carries the state, so the accessible name stays `label` in both states; the two labels share one grid cell, so the button keeps its width.
- The count rolls with `SlotText`, on `hover` while off and a tint of `on-accent` while on.
- Reduced motion: the bell does not swing; turning on fades both arcs once, and the slash and labels switch without motion.
- Reads `--accent`, `--on-accent`, `--surface`, `--line`, `--hover`, `--ink`, `--ink-2`, `--radius-button`, `--text-caption`.
