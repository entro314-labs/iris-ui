# PlanComparison

A plan comparison card: plans side by side over the features that tell them apart, with a "show differences only" filter, and optionally a monthly or yearly billing switch with animated prices, select toggles and a marked current plan.

## When to use

- A pricing page that sells a few paid tiers and needs to show what actually changes between them; any number of plans, though two to four read best.
- When billing period changes the price and you want the number to tick rather than jump (give plans numeric `prices`).
- An account page that marks the plan someone is on (`current`).
- Not for comparing against competitors, or for long feature lists grouped into sections: use `ComparisonTable`.
- Not for a single upgrade prompt inside the app; use `CtaSection` (banner) or a `Card`.

## Usage

```js
const { PlanComparison, Button } = window.Iris

// No props: the Anasa demo (two plans, billing switch, select toggles).
h(PlanComparison)

// Your plans: text prices, a control per plan, the current one marked.
h(PlanComparison, {
  title: 'Your notdocs plan',
  plans: [
    { id: 'free', name: 'Free', price: '€0', period: 'per month' },
    { id: 'solo', name: 'Solo', price: '€12', period: 'per month' },
    {
      id: 'team',
      name: 'Team',
      price: '€39',
      period: 'per month',
      action: h(Button, { variant: 'secondary', className: 'w-full' }, 'Upgrade'),
    },
  ],
  features: [
    { label: 'Seats', values: { free: '1', solo: '3', team: '10' } },
    { label: 'Custom domain', values: { free: false, solo: false, team: true } },
  ],
  current: 'solo',
  selectable: false,
  footer: 'Prices in EUR.',
})
```

## Props

| Prop               | Type                            | Default                 | Description                                                                                                                                                                                                                                                                                                                                                 |
| ------------------ | ------------------------------- | ----------------------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `plans`            | `PlanComparisonPlan[]`          | the Anasa demo          | `{ id, name, note?, price?, period?, prices?, action? }`. `price` is text shown as given ("€19") with `period` after it; `prices` is `{ monthly, yearly }` as numbers, which count when billing switches. `action` replaces the plan's select toggle. Leave `plans` out to render the demo; every content prop then defaults to the demo's.                 |
| `features`         | `PlanComparisonFeature[]`       | demo rows, else `[]`    | `{ label, values }`, `values` by plan id: text, or `true` / `false` for included / not included. Rows whose values are the same for every plan hide under "Show differences only".                                                                                                                                                                          |
| `title`            | `string`                        | demo title              | The heading. Without one, the section is named by `labels.table`.                                                                                                                                                                                                                                                                                           |
| `description`      | `ReactNode`                     | demo line               | Under the title.                                                                                                                                                                                                                                                                                                                                            |
| `current`          | `string`                        | —                       | Id of the plan to mark: its column is tinted, an accent rule runs under it and "Current plan" sits under its name.                                                                                                                                                                                                                                          |
| `footer`           | `ReactNode`                     | demo line               | The line under the matrix: currency, terms.                                                                                                                                                                                                                                                                                                                 |
| `billing`          | `boolean`                       | every plan has `prices` | The monthly / yearly switch, with a note under it ("Billed yearly, save up to 33 %", the largest saving computed from `prices`).                                                                                                                                                                                                                            |
| `defaultBilling`   | `'monthly' \| 'yearly'`         | `'monthly'`             | Billing period on first render.                                                                                                                                                                                                                                                                                                                             |
| `currency`         | `string`                        | `"€"`                   | Written before numeric prices, which keep two decimals.                                                                                                                                                                                                                                                                                                     |
| `selectable`       | `boolean`                       | `true`                  | Select toggles under plans without an `action`; a rail glides to the chosen column and the choice is announced.                                                                                                                                                                                                                                             |
| `condensed`        | `boolean`                       | `false`                 | In the narrow layout, drop the plans' notes and controls and show included / not included as a check and a dash, as the block always does below 120px per plan. For three or more plans with long labels.                                                                                                                                                   |
| `onSelectedChange` | `(id: string \| null) => void`  | —                       | Called with the chosen plan, or `null` when it is unchosen.                                                                                                                                                                                                                                                                                                 |
| `labels`           | `Partial<PlanComparisonLabels>` | English                 | `compare`, `count(shown, all)` ("5 of 8 features"), `differencesOnly`, `features` (the name column header), `included`, `notIncluded`, `current`, `table(names)` and `plan(name)` (accessible names), `billing`, `monthly`, `yearly`, `billedMonthly`, `billedYearly(saving)`, `perMonth`, `perYear`, `select(name)`, `selected`, `announceSelected(name)`. |
| `className`        | `string`                        | —                       | Extra classes on the section.                                                                                                                                                                                                                                                                                                                               |

## Notes

- The matrix uses `role="table"`, `row`, `columnheader`, `rowheader` and `cell`; numeric prices are in a polite live region and a chosen plan is announced. Each value cell carries a visually hidden plan name.
- Select toggles are buttons with `aria-pressed`.
- The layout responds to its own width (ResizeObserver), not the viewport: below 720 px the intro and footer stack and the padding tightens; two plans go narrow (each feature name above its values) at 540 px and more plans at the same width per column; below 120 px per plan the notes and controls leave the columns, and included / not included become a check and a dash with the words kept for screen readers.
- Motion: numeric prices count to the new value, rows open and close their height when filtering. Under reduced motion values swap instantly.
- Uses `Button`, `SegmentedControl` and `Switch`.
