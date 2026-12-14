# CapacityWorkspace

An interactive capacity-aware workspace block that wires `IrisEnergyProvider`, `EnergyDial`, `EnergyCheckIn`, `ToastStack`, `NotificationCenter` and `ApprovalCard` to `@kumbatio/energy-system`.

## When to use

- As a working reference or starter shell for AI-native applications that adapt motion, alert deferral, Undo lifetimes and agent approval pacing to self-reported cognitive capacity.
- Use `EnergyDial` and `@/components/iris/lib/energy` directly when wiring an existing application shell.

## Usage

A held alert enters the inbox immediately with the level at arrival. Release clears the pending summary and keeps the inbox row. Dismissal removes it from both lists.

```js
const { CapacityWorkspace } = window.Iris

h(CapacityWorkspace, {
  defaultLevel: 75,
  persist: true,
})
```

## Props

| Prop           | Type                         | Default                      | Description                                                                                 |
| -------------- | ---------------------------- | ---------------------------- | ------------------------------------------------------------------------------------------- |
| `defaultLevel` | `0 \| 25 \| 50 \| 75 \| 100` | `75`                         | Starting energy level (`100` Peak down to `0` Rest).                                        |
| `persist`      | `boolean`                    | `false`                      | Persists the selected level to localStorage and projects `data-energy-level` onto `<html>`. |
| `title`        | `string`                     | `'Capacity-aware workspace'` | Heading displayed in the workspace header.                                                  |
| `className`    | `string`                     | —                            | Extra classes on the outer container.                                                       |

## Notes

- Motion: `IrisEnergyProvider` bridges `sensoryStrategy` into Motion's `<MotionConfig>`, automatically calming springs, blurs and toast countdown bars across every child component at Low (`25`) and Rest (`0`).
- The workspace adds held alerts to `NotificationCenter` at Steady/Low/Rest. `useEnergyToast` collects the pending summary and widens Undo toasts from 5 s at Peak to 20 s at Rest.
- AI pacing: `useEnergyAiPolicy` disables `ApprovalCard` auto-advance below Active, caps visible choices to the active choice budget with an explicit "Show all" override (Pattern 8), and switches to a prompt-free Rest sanctuary at `0`.
