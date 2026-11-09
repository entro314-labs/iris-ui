# PullCord

A lamp on a card with a cord you pull to switch it on and off; underneath it is a real switch that Tab reaches and Space or Enter toggles.

## When to use

- One setting that deserves a moment of play on a settings or onboarding screen: the dark theme, a focus light, quiet hours.
- Where the setting stands alone and has room for a 288 by 360 card.
- Not in a list of settings, where people scan and flip many at once; use `Switch`. For the theme toggle in a header, use `ThemeSwitch`.

## Usage

```js
const { PullCord } = window.Iris

h(PullCord, {
  label: 'Dark theme',
  checked: theme === 'dark',
  onCheckedChange: (on) => setTheme(on ? 'dark' : 'light'),
})
```

## Props

| Prop              | Type                         | Default           | Description                                                              |
| ----------------- | ---------------------------- | ----------------- | ------------------------------------------------------------------------ |
| `label`           | `string`                     | –                 | What the cord switches, shown on the card; the switch's accessible name. |
| `checked`         | `boolean`                    | –                 | Controls the state; leave it undefined to let the cord keep its own.     |
| `defaultChecked`  | `boolean`                    | `false`           | The starting state when uncontrolled.                                    |
| `onCheckedChange` | `(checked: boolean) => void` | –                 | Called with the new state each time the switch clicks.                   |
| `description`     | `ReactNode`                  | `"On"` or `"Off"` | The line under the label.                                                |
| `className`       | `string`                     | –                 | Extra classes on the card.                                               |

## Notes

- Grab the cord or its bead and pull down: past its length the cord stretches with growing resistance and the switch clicks once, as soon as it is far enough, not on release. It re-arms when the cord eases back, so one pull is one toggle. Phones tap the haptic on the click.
- The cord is a small chain simulated on `requestAnimationFrame` at a fixed step; the loop stops when it comes to rest.
- The drawing is `aria-hidden`; a visually hidden `role="switch"` button carries the state and the name. Tab reaches it, Space or Enter toggles it, and its keyboard focus is drawn as a 2px `accent` ring round the bead. A key press gives the bead a small tug.
- Reduced motion: letting go drops the cord straight to rest without swinging, and keys skip the tug.
- When on, the card sits on `surface`, the bulb fills with `accent` and a faint light falls from the shade (an `accent` fade, decoration only); when off, the card sits on `canvas` and the bulb on `line-strong`. Also reads `--ink`, `--ink-2`, `--ink-3`, `--line`, `--radius-card`.
