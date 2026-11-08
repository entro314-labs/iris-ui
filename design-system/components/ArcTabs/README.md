# ArcTabs

Tabs whose selected tab flares into its panel through concave corners, so the tab and the content below it read as one shape, like a browser's tab strip.

## When to use

- Two to six peer views of one object where the selected one should feel attached to its content: a document with its sections, a profile with its posts, settings and activity.
- Strips of open items, where tabs carry their own controls (close, pin) and sometimes none of them is selected.
- For a plain set of views in a row, use `Tabs`. Not for sequential steps: use `Stepper`. Not for a compact two- or three-way value choice in a form: use `SegmentedControl`.

## Usage

```js
const { ArcTabs, ArcTabsList, ArcTabsTrigger, ArcTabsContent } = window.Iris

h(
  ArcTabs,
  { defaultValue: 'profile' },
  h(
    ArcTabsList,
    { 'aria-label': 'Account' },
    h(ArcTabsTrigger, { value: 'profile' }, 'Profile'),
    h(ArcTabsTrigger, { value: 'settings' }, 'Settings'),
  ),
  h(ArcTabsContent, { value: 'profile' }, '13 posts, 37 followers, 18 following.'),
  h(ArcTabsContent, { value: 'settings' }, 'Email, password and notifications.'),
)
```

## Props

**ArcTabs** (Radix Tabs Root)

| Prop                         | Type                      | Default    | Description                                                                                                |
| ---------------------------- | ------------------------- | ---------- | ---------------------------------------------------------------------------------------------------------- |
| `value`                      | `string`                  | —          | Controlled active tab. A value that matches no tab selects nothing: the strip closes and no panel shows.   |
| `defaultValue`               | `string`                  | —          | Initial tab when uncontrolled.                                                                             |
| `onValueChange`              | `(value: string) => void` | —          | Called when a tab is chosen.                                                                               |
| `appearance`                 | `"filled" \| "flat"`      | `"filled"` | `filled` gives every tab its own box. `flat` leaves unselected tabs as labels with hairlines between them. |
| `radius`                     | `number`                  | `14`       | Outer radius of the frame in px.                                                                           |
| `stripPadding`               | `number`                  | `4`        | Space between the frame and the tabs in px. Tab radius is `radius - stripPadding`.                         |
| `notch`                      | `number`                  | —          | Radius of the concave curve in px. Defaults to half the tab radius, kept between 6 and 12.                 |
| `activationMode`, `dir`, ... | Radix                     |            | Passed through.                                                                                            |

**ArcTabsList** — Radix List; give it an `aria-label`. **ArcTabsTrigger** — `value` (required) and label children; pass `asChild` with a `div` when the label holds its own buttons. **ArcTabsContent** — `value` (required); the panel is the bordered box, so only the active one is mounted.

## Notes

- Radix keyboard model: arrow keys move between tabs, Home/End jump, Enter and Space select in `manual` mode, and the panels are linked with `aria-controls`.
- Concentric geometry: the tab corners sit `stripPadding` inside the frame's, and the panel's inner corners `stripPadding` inside those, so all three curves share a centre. The panel squares the corner under the selected tab when it is first or last in the strip, and rounds it otherwise.
- The selection card glides between triggers and takes its two concave corners with it; incoming panel content rises 6px into the fixed frame. Reduced motion swaps the card and fades the content in place.
- A long strip scrolls sideways under the fixed panel.
- `ArcTabsGroup` (see Tab groups) sits inside the list to name and collapse runs of tabs; while the selected tab is hidden in a collapsed group the panel rounds both top corners and closes its top with a hairline.
- Reads `--surface`, `--hover`, `--hover-2`, `--line`, `--ink` and `--ink-2`; the radii come from the props, not the radius tokens.
