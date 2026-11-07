# ProductShowcase

A landing hero over tabs that switch a framed stage between live demos built from real components.

## When to use

- A product's landing page, when showing it working says more than screenshots.
- Feature pages with two to four views of the same product.
- Not for static marketing art; use `HeroSection`.

## Usage

```js
const { ProductShowcase, QueryConsole, LogStream } = window.Iris

h(ProductShowcase, {
  eyebrow: 'CapyDB',
  title: 'Postgres in its own cell, with the tools beside it',
  tabs: [
    {
      value: 'query',
      label: 'Query',
      description: 'Run SQL against any project.',
      content: h(QueryConsole, queryProps),
    },
    { value: 'logs', label: 'Logs', content: h(LogStream, logProps) },
  ],
})
```

## Props

| Prop           | Type            | Default   | Description                                |
| -------------- | --------------- | --------- | ------------------------------------------ |
| `eyebrow`      | `string`        | –         | The line over the title.                   |
| `title`        | `string`        | –         | The headline.                              |
| `description`  | `string`        | –         | One or two sentences under it.             |
| `actions`      | `ReactNode`     | –         | Buttons under the description.             |
| `tabs`         | `ShowcaseTab[]` | –         | `{ value, label, description?, content }`. |
| `defaultValue` | `string`        | first tab | The tab shown first.                       |

## Notes

- The tabs are a `SegmentedControl`; the stage is the `Frame` recess with a raised panel, and its demo cross-fades with a short rise and blur, or only fades under reduced motion.
- Demos are live: keep their data small and their actions harmless.
