# Switch

A small on/off toggle with an ink track and a sliding white thumb, for settings that apply immediately.

## When to use
- Turning a setting on or off where the change takes effect right away (web search, memory, notifications).
- Settings lists, with the visible title and description beside the switch.
- Not for choices submitted later with a form; use `Checkbox`.
- Not for choosing between two named modes; use `SegmentedControl`.

## Usage
```js
const { Switch } = window.Arcade;

const [on, setOn] = useState(true);
h('div', { className: 'setting-row' },
  h('span', null, 'Web search'),
  h(Switch, { checked: on, onChange: setOn, label: 'Web search' })
);
```

## Props
| Prop | Type | Default | Description |
|---|---|---|---|
| `checked` | `boolean` | required | Current state (controlled). |
| `onChange` | `(checked: boolean) => void` | required | Called with the next state on click. |
| `label` | `string` | – | Accessible name (`aria-label`). It is not rendered visibly. |

## Notes
- Renders a `button` with `role="switch"` and `aria-checked`; Space and Enter toggle it. Always pass `label`, and show the visible text yourself.
- There is no `disabled` prop.
- 40 x 24px. The track is `ink` when on and `line-strong` when off; the thumb is always white. In dark theme the on-track is light, so the thumb reads as a subtle shift rather than a contrast jump.
- The thumb slides with a 200ms transform transition and has no reduced-motion override.
- This is beautiful-ui's atom. arc-library's version is available separately as `ArcSwitch`.

Source: beautiful-ui `components/atoms/Switch.tsx`
