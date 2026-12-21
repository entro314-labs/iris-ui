# RecordPage

The page of one entity (a company, a customer, an order, a project) as parts you compose: a top bar with a back link and a stepper, a header card, a lead, a facts grid with copyable and locked values, and titled sections beside an aside, with a loading state.

## When to use

- The detail page behind a row of a list or table: what the record is, the few values people come for, and everything else in sections.
- When people step through a list one record at a time (`RecordTopBar` with `position`).
- When some values are withheld until the viewer unlocks, reveals or upgrades (`RecordLocked`).
- Not for a page of many records: use `DataGrid`, `RecordsTable` or `CollectionViews`. Not for a page title with tabs: use `PageHeader`.

## Usage

```js
const {
  RecordPage,
  RecordTopBar,
  RecordHeader,
  RecordFacts,
  RecordFact,
  RecordBody,
  RecordSection,
  RecordLocked,
  StatusPill,
  Badge,
  Button,
  TextRow,
} = window.Iris

// No props: a complete demo (a CapyDB project).
h(RecordPage)

// Your record: leave out any part you do not have.
h(
  RecordPage,
  { loading: isLoading, loadingLabel: 'Loading customer' },
  h(RecordTopBar, {
    back: { href: '/customers', label: 'Customers' },
    position: { index: 2, total: 50, previous: '/customers/41', next: '/customers/43' },
  }),
  h(RecordHeader, {
    name: 'Katerina Vlachou',
    status: h(StatusPill, { tone: 'green' }, 'Active'),
    badges: h(Badge, null, 'Team plan'),
    subtitle: 'katerina@studio.example',
    actions: h(Button, { variant: 'secondary' }, 'Send invoice'),
  }),
  h(
    RecordFacts,
    null,
    h(RecordFact, { label: 'Customer ID', copy: 'cus_8812', code: true }, 'cus_8812'),
    h(RecordFact, { label: 'Phone' }, h(RecordLocked, { inline: true }, 'Hidden until the customer agrees')),
  ),
  h(
    RecordBody,
    {
      aside: h(RecordSection, { title: 'Billing' }, h(TextRow, { label: 'Balance', value: '€0' })),
      asideLabel: 'Billing',
    },
    h(RecordSection, { title: 'Invoices', count: '12' }, '…'),
  ),
)
```

## Props

**RecordPage**

| Prop           | Type        | Default            | Description                                                                                           |
| -------------- | ----------- | ------------------ | ----------------------------------------------------------------------------------------------------- |
| `children`     | `ReactNode` | the demo           | The parts. Leave out to render the demo.                                                              |
| `loading`      | `boolean`   | `false`            | Shows skeletons in the page's shape (bar, header card, lead, four facts, two columns) instead.        |
| `loadingLabel` | `string`    | `"Loading record"` | Announced while loading; the rest of the skeleton is hidden from assistive technology.                |
| `className`    | `string`    | —                  | On the root `article`, which is an inline-size container (max 1120px) that every part's layout reads. |

**RecordTopBar**: `back?: { href, label }`; `position?: { index, total, previous?, next? }` (the stepper shows when `total` is above 1; a missing `previous` or `next` keeps its button in place, disabled); `children` (more controls at the end); `labels?: Partial<RecordTopBarLabels>` with `navigation` ("Record navigation"), `previous` ("Previous record"), `next` ("Next record"), `position(index, total)` ("2 / 50"). Links render through the `IrisProvider` link component.

**RecordHeader**: `name` (the `h1`); `media` (a neutral disc with the name's first letter by default when `name` is text; pass an avatar or `null`); `status` (usually a `StatusPill`); `badges` (usually `Badge`s); `subtitle` (one line under the name); `actions` (up to three, at most one primary).

**RecordLead**: `children`, a sentence or two under the header.

**RecordFacts** / **RecordFact**: a hairline grid, two columns and four from 768px. `RecordFact` takes `label`, `children` (the value; it wraps, never truncates), `detail` (a quiet line under it), `copy` (text to copy, adds an icon-only `CopyButton`), `copyLabel` ("Copy {label}" by default), `copiedLabel` ("Copied") and `failedLabel` ("Failed"), which the button says once the clipboard has answered, `code` (the code face, for identifiers) and `tooltip` (names the copy button in a tooltip on hover and keyboard focus).

**RecordLocked**: `children` (what is withheld and what opens it, in words), `action` (the control that unlocks it), `inline` (one quiet line for inside a fact or row, instead of an inset panel).

**RecordBody**: `children` (the main column, two thirds from 896px), `aside` (drops under the main column below 896px), `asideLabel`.

**RecordSection**: `title`, `count` (beside the title), `action` (one control at the end of the title line), `children`.

**RecordSkeleton**: `label`; what `loading` renders, exported for a route's own loading screen.

## Notes

- Layout follows the page's own width through container queries on the root, not the viewport, so the block works inside a shell with a sidebar. Checked from 360px to 1280px.
- One `h1` (the name) and `h2` section titles; the top bar is a `nav` with its own name; the stepper's arrows are links named "Previous record" and "Next record", and an end of the list keeps the arrow without a link.
- A locked value is never blurred or invented: a lock icon and a sentence, with the action beside it.
- Uses `Surface`, `Monogram`, `Badge`, `StatusPill`, `CopyButton`, `TextRow`, `Skeleton` and `Button`; reads `--surface`, `--inset`, `--line`, `--line-soft`, `--ink`, `--ink-2`, `--ink-3`.
