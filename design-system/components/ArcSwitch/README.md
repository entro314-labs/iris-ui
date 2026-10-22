# ArcSwitch

A Radix switch whose thumb stretches under a press and glides to the other side, for settings that take effect immediately.

## When to use
- Instant on/off settings: auto-save, notifications, streaming, feature flags.
- Lists of preferences where each row applies without a Save button.
- If the choice is only applied when a form is submitted, use `Checkbox`. beautiful-ui's simpler `Switch` is also available; this is arc's version.

## Usage
```js
const { ArcSwitch } = window.Arcade;
function AutoSave() {
  const [on, setOn] = React.useState(true);
  return h(ArcSwitch, { label: "Auto-save drafts", checked: on, onCheckedChange: setOn });
}
```

## Props
| Prop | Type | Default | Description |
|---|---|---|---|
| `label` | `string` | – | Text after the track, inside the button; also used as `aria-label` when none is given. |
| `checked / defaultChecked` | `boolean` | – / false | Controlled or initial state. |
| `onCheckedChange` | `(checked: boolean) => void` | – | Called on toggle. |
| `disabled` | `boolean` | – | Dims to 50% and blocks input. |
| `...props` | `Radix Switch.Root props` | – | name, value, required, id, className, ref, pointer and key handlers (composed, not replaced). |

## Notes
- `role="switch"` from Radix; Space and Enter toggle. The thumb stretches on pointer down or Space and does not double-stretch on release.
- Motion is critically damped (no overshoot); reduced motion removes the stretch and the travel animation.
- Reads `--control-track`, `--control-track-hover`, `--control-on`, `--control-thumb`, `--control-thumb-on`, `--control-thumb-shadow`.

Source: arc-library `registry/components/switch`
