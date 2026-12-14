# EnergyCheckIn

A quiet, dismissible staleness check-in banner (Kumbatio Pattern 10) that asks once after a capacity reading ages past its threshold whether it still feels right.

## When to use

- Pairing with `IrisEnergyProvider` so long sessions offer a single gentle check-in after 2–4 hours without nagging or changing the level automatically.
- Not for system errors or urgent alerts; use `Alert` or `ToastStack`. Never shown during Rest (`0`).

## Usage

```js
const { EnergyCheckIn } = window.Iris

h(EnergyCheckIn, {
  open: true,
  level: 75,
  message: 'You set your energy about 3 hours ago. Still feels right?',
  onConfirm: () => {},
  onChangeLevel: (next) => console.log(next),
  onDismiss: () => {},
})
```

Inside `<IrisEnergyProvider>`, render `<EnergyCheckIn />` with no props to bind automatically to the provider's `createStalenessMonitor` lifecycle.

## Props

| Prop            | Type                          | Default               | Description                                                                                     |
| --------------- | ----------------------------- | --------------------- | ----------------------------------------------------------------------------------------------- |
| `open`          | `boolean`                     | —                     | Controlled visibility. When omitted inside `IrisEnergyProvider`, follows the staleness monitor. |
| `message`       | `string`                      | Monitor message       | Non-judgmental check-in prompt shown to the user.                                               |
| `level`         | `0 \| 25 \| 50 \| 75 \| 100`  | Provider level / `75` | Current energy level displayed in the card.                                                     |
| `onConfirm`     | `() => void`                  | Refreshes timestamp   | Called when the person clicks "Still feels right".                                              |
| `onChangeLevel` | `(next: EnergyLevel) => void` | Updates provider      | Called when the person switches directly to another level.                                      |
| `onDismiss`     | `() => void`                  | Dismisses prompt      | Called when the check-in is dismissed without changing state.                                   |
| `allowAtRest`   | `boolean`                     | `false`               | Keeps the check-in silent at Rest (`0`) unless explicitly overridden.                           |
| `className`     | `string`                      | —                     | Extra classes on the card.                                                                      |

## Notes

- Accessibility: rendered as a labelled `region` (`Energy check-in`) with `data-energy-exempt="true"` and an explicit `Dismiss check-in` icon button.
- Motion: enters and exits on `--duration-fast` and collapses to an opacity-only fade under reduced motion or when `IrisEnergyProvider` calms motion at Low.
- Reads `--surface`, `--line`, `--ink`, `--ink-2`, `--ink-3`, `--radius-card` and `--shadow-card`.
