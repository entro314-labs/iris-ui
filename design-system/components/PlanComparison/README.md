# PlanComparison

A two-plan comparison card with a monthly or yearly billing switch, animated prices, plan selection and a "show differences only" filter.

## When to use
- A pricing page that sells two paid tiers and needs to show what actually changes between them.
- When billing period changes the price and you want the number to tick rather than jump.
- Not for three or more plans side by side, or for comparing against competitors: use `ComparisonTable`.
- Not for a single upgrade prompt inside the app; use `CtaSection` (banner) or a `Card`.

## Usage
```js
const { PlanComparison } = window.Arcade;

h(PlanComparison);
```

## Props
PlanComparison takes no props. Its content is authored in the block source.

| Content | Value in the source |
|---|---|
| Plans | Team ($13 monthly, $10 yearly) and Studio ($27 monthly, $22 yearly), per seat per month |
| Features | 8 rows: active projects, shared workspaces, guest reviewers, version history, approval flows, custom roles, source exports, support |
| Copy | "Room for the way you work", billing notes, footer line about USD pricing |

To use your own plans, copy the block and edit the `features` and `pricing` constants.

## Notes
- The matrix uses `role="table"`, `row`, `columnheader`, `rowheader` and `cell`; prices are in a polite live region and the selected plan is announced.
- Select buttons are toggles with `aria-pressed`; a rail glides to the selected column.
- The layout responds to its own width (ResizeObserver, breakpoints at 720, 540 and 340 px), not the viewport: below 720 px the intro and footer stack and the padding tightens. Each value cell carries a visually hidden plan name for screen readers.
- Motion: prices count to the new value, rows open and close their height when filtering. Under reduced motion values swap instantly.
- Uses Arc `Button`, `SegmentedControl` and `Switch` (shown as `ArcButton`, `ArcSegmentedControl`, `ArcSwitch` on `window.Arcade`).

Source: arc-library `registry/blocks/plan-comparison`
