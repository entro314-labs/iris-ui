# EnergyDial

A compact, escape-path-preserving selector for the five discrete Kumbatio cognitive energy levels (`100` Peak down to `0` Rest), built on Iris UI's neutral tokens, `LevelBars` and `Popover`.

## When to use

- Placing a persistent cognitive capacity control in a header, toolbar or settings panel so people can tune motion, notifications, undo windows and AI pacing at any moment.
- Use the default `popover` variant in dense app chrome and the `inline` variant in settings pages or onboarding steps.
- For a generic semicircle scale picker with custom steps and descriptions, use `LevelDial`. For a read-only bar meter without selection, use `LevelBars`.

## Usage

Both layouts use one native radio group. Arrow keys move and select within the group. Space or Enter accepts a selection and closes the popover. Escape dismisses it.

```js
const { EnergyDial } = window.Iris

h(EnergyDial, {
  defaultValue: 75,
  onValueChange: (level) => console.log(level),
})
```

Inside `<IrisEnergyProvider>` (from `@/components/iris/lib/energy`), omit `value` and `EnergyDial` binds directly to the shared energy engine, persistence and screen-reader announcements.

## Props

| Prop            | Type                                     | Default              | Description                                                                                               |
| --------------- | ---------------------------------------- | -------------------- | --------------------------------------------------------------------------------------------------------- |
| `value`         | `0 \| 25 \| 50 \| 75 \| 100`             | —                    | Controlled energy level. When omitted inside `IrisEnergyProvider`, reads and writes the provider's state. |
| `defaultValue`  | `0 \| 25 \| 50 \| 75 \| 100`             | `75`                 | Initial level when used standalone without a provider.                                                    |
| `onValueChange` | `(level: EnergyLevel) => void`           | —                    | Called whenever a level is selected.                                                                      |
| `variant`       | `'popover' \| 'inline'`                  | `'popover'`          | Compact pill trigger with 5-step popover panel, or horizontal inline radio strip.                         |
| `size`          | `'sm' \| 'md'`                           | `'md'`               | Control height and label size.                                                                            |
| `showValue`     | `boolean`                                | `true`               | Shows the numeric level (`100`–`0`) beside the label in tabular numerals.                                 |
| `label`         | `string`                                 | `'Cognitive energy'` | Accessible name for the trigger and radio group.                                                          |
| `defaultOpen`   | `boolean`                                | `false`              | Opens the popover on mount (uncontrolled).                                                                |
| `align`         | `'start' \| 'center' \| 'end'`           | `'end'`              | Horizontal alignment of the popover relative to the trigger.                                              |
| `side`          | `'top' \| 'bottom' \| 'left' \| 'right'` | `'bottom'`           | Side of the trigger where the popover opens.                                                              |
| `className`     | `string`                                 | —                    | Extra classes on the trigger or inline strip.                                                             |

## Notes

- Accessibility: stamps `data-energy-exempt="true"` and `.energy-exempt` on both trigger and panel (Kumbatio Pattern 7 — Escape Path Preservation) so the control never fades or hides. Options use `role="radiogroup"` and `role="radio"` with clear `aria-checked` states.
- Neutral framing: uses Iris UI's cool neutrals and `accent` only, never red/green traffic-light colours. Rest (`0`) renders zero lit bars.
- Reads `--surface`, `--canvas`, `--hover`, `--accent-tint`, `--accent-ink`, `--ink`, `--ink-2`, `--ink-3`, `--line`, `--radius-button`, `--radius-control`, `--shadow-btn` and `--shadow-floating`.
