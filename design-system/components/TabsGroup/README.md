# Tab groups

Named groups and labelled sections inside a tab strip. A group is a coloured chip followed by its tabs, which collapse behind the chip; a section is a label and a hairline. `TabsGroup` and `TabsSection` go inside a `TabsList`, `ArcTabsGroup` inside an `ArcTabsList`.

## When to use

- A strip of six or more tabs that fall into a few named sets: a workspace's products, a document's chapters, the services behind one dashboard.
- Strips of open items where whole sets are put away and brought back without closing them.
- Two or three tabs need no grouping: use `Tabs` or `ArcTabs` alone. Not for a second level of navigation: nest a `Tabs` inside the panel instead.

## Usage

```js
const { Tabs, TabsList, TabsTrigger, TabsContent, TabsGroup } = window.Iris

h(
  Tabs,
  { defaultValue: 'notes' },
  h(
    TabsList,
    { 'aria-label': 'Workspace' },
    h(TabsTrigger, { value: 'inbox' }, 'Inbox'),
    h(
      TabsGroup,
      { label: 'Anasa' },
      h(TabsTrigger, { value: 'notes' }, 'Notes'),
      h(TabsTrigger, { value: 'tasks' }, 'Tasks'),
    ),
    h(
      TabsGroup,
      { label: 'CapyDB', color: 'green' },
      h(TabsTrigger, { value: 'tables' }, 'Tables'),
    ),
  ),
  h(TabsContent, { value: 'inbox' }, '4 unread.'),
  h(TabsContent, { value: 'notes' }, '212 notes across 9 notebooks.'),
  h(TabsContent, { value: 'tasks' }, '7 open, 3 due this week.'),
  h(TabsContent, { value: 'tables' }, '14 tables, 2.1 GB.'),
)
```

## Props

**TabsGroup** and **ArcTabsGroup** (a `div`)

| Prop                | Type                                         | Default    | Description                                                                                                   |
| ------------------- | -------------------------------------------- | ---------- | ------------------------------------------------------------------------------------------------------------- |
| `label`             | `string`                                     | —          | Required. The group's name on its chip; each tab in the group is described by it.                             |
| `color`             | `"accent" \| "green" \| "orange" \| "red"`  | `"accent"` | Colour of the chip and, for pill tabs, the group's tray; for arc tabs, the rail along the seam under the group. |
| `collapsed`         | `boolean`                                    | —          | Controlled collapsed state.                                                                                   |
| `defaultCollapsed`  | `boolean`                                    | `false`    | Initial collapsed state when uncontrolled.                                                                    |
| `onCollapsedChange` | `(collapsed: boolean) => void`               | —          | Called when the chip is pressed.                                                                              |

**TabsSection** (a `div`) — `label` (required); nothing collapses.

## Notes

- Pill tabs: the group is a tinted tray inside the list's tray, its tabs a step shorter so the two trays stay concentric. Underline tabs get the chip alone, with no tray. Vertical strips stack the chip above its tabs and collapse them in height.
- Arc tabs: a 2px rail in the group colour runs along the seam under the group's tabs; the selected tab's card sits over it. Designed for the `filled` appearance; in `flat`, the hairlines between tabs stop at the group's edges.
- Collapsing the group that holds the selected tab keeps its panel showing and turns the chip solid. With arc tabs the panel closes its top with a hairline and rounds both corners while no card bridges the seam.
- Keyboard: the strip keeps one tab stop. Arrow keys move across tabs and chips alike, Home and End work from a chip, and Enter or Space on a chip collapses or expands its tabs; collapsed tabs leave the arrow order. In automatic activation a tab is selected as it takes focus, as before.
- Accessibility: the chip is a button with `aria-expanded` and the name "Label, n tabs" inside the tab list, and the wrapper is presentational. A tab list's owned elements are meant to be tabs only, so screen readers may announce the chip's position oddly; it is kept in the list because moving it out would break the grouping it announces. Each grouped tab carries `aria-describedby` to its label.
- Reads `--accent`, `--green`, `--orange`, `--red` and their `-tint` pairs, `--on-accent` for the solid chip, `--line-strong` for section hairlines and `--ink-3` for section labels.
