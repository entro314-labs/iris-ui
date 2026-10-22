# SegmentedControl

A compact pill of equal-width segments with a sliding thumb, for switching between a few views or ranges.

## When to use
- Switching between two to five short, mutually exclusive views: Day, Week, Month; Grid, List.
- Toolbar and header controls where space is tight and labels are one word.
- Not for page-level navigation with panels; use `Tabs`.
- Not for billing periods with savings badges; use `BillingToggle`. For options that need descriptions, use `RadioCards`.

## Usage
```js
const { SegmentedControl } = window.Arcade;

const [range, setRange] = useState('Week');
h(SegmentedControl, { options: ['Day', 'Week', 'Month'], value: range, onChange: setRange });
```

## Props
| Prop | Type | Default | Description |
|---|---|---|---|
| `options` | `readonly string[]` | required | Segment labels; each string is also its value. |
| `value` | `string` | required | The selected option (controlled). |
| `onChange` | `(value: string) => void` | required | Called with the clicked option. |
| `className` | `string` | `""` | Appended to the root; use it to set a width, segments stay equal. |

## Notes
- Options are plain strings, so labels and values are the same; map them yourself if you need ids.
- Renders `role="tablist"` with `role="tab"` buttons and `aria-selected`. There is no arrow-key handling; each segment is its own tab stop and activates on click, Enter or Space.
- The thumb slides with a 200ms transform transition and has no reduced-motion override.
- 32px tall; reads the beautiful-ui `line`, `surface`, `ink`, `ink-2` and `ink-3` tokens and the hairline shadow, so it follows the theme.
- This is beautiful-ui's atom. arc-library's version is available separately as `ArcSegmentedControl`.

Source: beautiful-ui `components/atoms/SegmentedControl.tsx`
