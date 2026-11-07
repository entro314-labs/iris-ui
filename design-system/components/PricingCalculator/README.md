# PricingCalculator

Usage sliders that recommend the cheapest plan whose limits cover them, with its monthly price, and say which limit each other plan misses.

## When to use

- Pricing pages where plans differ by limits people can estimate: storage, seats, projects.
- Next to `PlanComparison`, which lists every feature.
- Not for usage-based billing with per-unit overage; extend it with your own price formula.

## Usage

```js
const { PricingCalculator } = window.Iris

h(PricingCalculator, {
  metrics: [{ id: 'storage', label: 'Storage', min: 1, max: 30, defaultValue: 6, format: (v) => `${v} GiB` }],
  plans: [
    { id: 'vibe', name: 'Vibe', price: 3.99, limits: { storage: 2 } },
    { id: 'ship', name: 'Ship', price: 15.99, limits: { storage: 10 } },
  ],
})
```

## Props

| Prop                    | Type                  | Default             | Description                                                                                               |
| ----------------------- | --------------------- | ------------------- | --------------------------------------------------------------------------------------------------------- |
| `metrics`               | `PricingMetric[]`     | –                   | `{ id, label, min, max, step?, defaultValue, format? }`.                                                  |
| `plans`                 | `PricingPlan[]`       | –                   | Cheapest first: `{ id, name, price?, priceLabel?, limits }`; a metric missing from `limits` is unlimited. |
| `title` / `description` | `string`              | `"Find your plan"`  | The heading.                                                                                              |
| `action`                | `(plan) => ReactNode` | –                   | The call to action on the recommended plan.                                                               |
| `currency` / `locale`   | `string`              | `"USD"` / `"en-US"` | Formats prices.                                                                                           |

## Notes

- The recommendation is the first plan, in the order given, whose limits cover every slider. Its card lists each amount against the plan's limit; the other plans say "Also fits" or which limits they miss.
- The result is a polite live region, so the recommendation is read out as the sliders move.
