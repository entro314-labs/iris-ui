# Tabs

A tab list with a sliding selection that switches between related panels in the same place.

## When to use

- Two to six peer views of one object (overview, funnels, plan, webhooks).
- Content where people compare sections but only need one at a time.
- Not for sequential steps: use `Stepper`. Not for a compact two- or three-way value choice in a form: use `SegmentedControl`.

## Usage

```js
const { Tabs, TabsList, TabsTrigger, TabsContent } = window.Iris

h(
  Tabs,
  { defaultValue: 'overview' },
  h(
    TabsList,
    { 'aria-label': 'Website settings' },
    h(TabsTrigger, { value: 'overview' }, 'Overview'),
    h(TabsTrigger, { value: 'funnels' }, 'Funnels'),
  ),
  h(TabsContent, { value: 'overview' }, '18,240 visitors a week.'),
  h(TabsContent, { value: 'funnels' }, 'Visitors 12,847, signups 4,521.'),
)
```

## Props

**Tabs** (Base UI Tabs Root)

| Prop                    | Type                         | Default        | Description                                                                                                                                    |
| ----------------------- | ---------------------------- | -------------- | ---------------------------------------------------------------------------------------------------------------------------------------------- |
| `value`                 | `string`                     | —              | Controlled active tab.                                                                                                                         |
| `defaultValue`          | `string`                     | —              | Initial tab when uncontrolled.                                                                                                                 |
| `onValueChange`         | `(value: string) => void`    | —              | Called when a tab is chosen.                                                                                                                   |
| `variant`               | `"pill" \| "underline"`      | `"pill"`       | `pill`: a tray with the selection lifted onto the surface. `underline`: tabs on a hairline with an accent rule gliding under the selected one. |
| `orientation`           | `"horizontal" \| "vertical"` | `"horizontal"` | Vertical sets a 192px column of tabs beside the panel (pill tabs in a rounded tray, or underline tabs on a rule); arrow keys move up and down. |
| `orientation`           | Base UI                      |                | Passed through. Arrow keys select as they move (`activateOnFocus` is set on the list).                                                        |

**TabsList** — Base UI List; give it an `aria-label`. **TabsTrigger** — `value` (required) and label children. **TabsContent** — `value` (required), `keepMounted` to keep every panel mounted (disables the panel transition).

## Notes

- Base UI keyboard model: arrow keys move between tabs and select as they go, Home/End jump, and the panels are linked with `aria-controls`.
- When the tab list overflows, scroll buttons appear at the edges and the active tab is scrolled into view.
- `TabsGroup` and `TabsSection` (see Tab groups) sit inside the list to name and collapse runs of tabs; the list walks the arrow keys over their chips and describes each grouped tab by its label.
- The selection pill glides between triggers; incoming panels slide 8px in the direction of travel and the height morphs between panels. Reduced motion uses a short crossfade.
- Reads `--surface`, `--hover`, `--line`, `--ink`, `--ink-2`, `--ink-3`, `--radius-button` (the track, triggers and indicator) and `--radius-control` (the panel focus ring).
