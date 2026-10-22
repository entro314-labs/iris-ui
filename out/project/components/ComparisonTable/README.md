# ComparisonTable

An "us versus them" feature table with a sticky header, a highlighted column for your product, grouped rows, a differences-only switch and a stacked two-column view on narrow screens.

## When to use
- A pricing or "why us" page comparing your product with alternatives or categories of tools.
- When values mix yes/no, partial support with a note, and plain text limits or prices.
- Not for comparing your own plans with a billing switch: use `PlanComparison`.
- Not for general data tables with sorting and selection; use a data table.

## Usage
```js
const { ComparisonTable } = window.Arcade;

h(ComparisonTable, {
  title: 'How Arcade compares',
  columns: [
    { id: 'arcade', name: 'Arcade', caption: '$18 per seat', highlight: true },
    { id: 'chat', name: 'Generic chat tools', caption: '$20 per seat' },
  ],
  sections: [{ id: 'answers', title: 'Answers', rows: [
    { id: 'sources', feature: 'Cites the exact passage', values: { arcade: true, chat: false } },
    { id: 'perms', feature: 'Respects permissions', hint: 'People only see what they could open', values: { arcade: true, chat: { value: 'partial', note: 'Admin only' } } },
  ] }],
  cta: { label: 'Start free trial', href: '/signup' },
});
```

## Props
| Prop | Type | Default | Description |
|---|---|---|---|
| `title` / `description` | `string` | sample copy about "Relay" | Heading and supporting text. |
| `columns` | `ComparisonColumn[]` | 4 sample columns | `{ id, name, caption?, highlight? }`. The `highlight` column is your product: tinted band, CTA, always visible on phones. |
| `sections` | `ComparisonSection[]` | 3 sample sections | `{ id, title, rows: { id, feature, hint?, values: Record<columnId, ComparisonValue> }[] }`. |
| `differencesOnly` / `defaultDifferencesOnly` / `onDifferencesOnlyChange` | `boolean` | `false` | Hide rows where every visible column has the same value. |
| `compareWith` / `onCompareWithChange` | `string` | first other column | Competitor shown beside yours in the stacked phone layout. |
| `cta` | `{ label, href?, onClick?, doneLabel? }` | none | Call to action at the foot of your column. |
| `stickyTop` | `number` | `0` | Offset for the sticky header, such as a fixed site header's height. |
| `maxHeight` | `number \| string` | none | Caps the height and scrolls inside the block, with the header sticking to its top. |
| `stackBelow` | `number` | `640` | Container width below which the table stacks into a two-column comparison. |
| `className` | `string` | none | Extra class. |

A `ComparisonValue` is `true` (included), `false` (not included), `"partial"`, a string printed as text, or `{ value, note }` to add a small note under the mark.

## Notes
- Pass your own `columns` and `sections`; the defaults describe a fictional product named "Relay" against generic categories.
- Marks have text equivalents for screen readers and a legend explains them.
- Rows hidden by the differences switch collapse their height; reduced motion removes the animation.

Source: arc-library `registry/blocks/comparison-table`
