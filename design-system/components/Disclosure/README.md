# Disclosure

One section that shows and hides, with its trigger and panel placed anywhere inside it.

## When to use

- A "Show details" link under a summary, a card whose header opens it, a settings row with more options.
- When the trigger is not a full-width row: a disclosure lays out freely, where an accordion item is a fixed row.
- For a stack of sections that close each other, use `Accordion`. For text that clamps and expands, use `ExpandableText`.

## Usage

```js
const { Disclosure, DisclosureTrigger, DisclosureIndicator, DisclosurePanel } = window.Iris

h(
  Disclosure,
  { defaultOpen: false },
  h(DisclosureTrigger, null, 'Payment details', h(DisclosureIndicator)),
  h(DisclosurePanel, { className: 'pt-2' }, 'Pay by bank transfer to the account in your lease.'),
)
```

## Props

`Disclosure`

| Prop                  | Type                       | Default | Description                                      |
| --------------------- | -------------------------- | ------- | ------------------------------------------------ |
| `defaultOpen`         | `boolean`                  | `false` | Open at first (uncontrolled).                    |
| `open / onOpenChange` | `boolean / (open) => void` | –       | Open state (controlled).                         |
| `disabled`            | `boolean`                  | `false` | Keeps the panel shut and the trigger out of use. |
| `className`           | `string`                   | –       | Class on the wrapper, which carries `data-open`. |

`DisclosureTrigger` is a button with `aria-expanded` and `aria-controls`; it takes button attributes and `className`. `DisclosureIndicator` is a chevron that turns with the state. `DisclosurePanel` takes `className` for its content (padding goes here, so the collapse stays clean).

## Notes

- The panel is a `region` named by its trigger. Its height follows the content on the same spring as `Accordion`, and a closed panel leaves the accessibility tree once it has collapsed.
- The trigger defaults to a quiet text button; pass `className` to make it a full-width row or a card header.
- Reduced motion opens and closes in one step.
- Reads `--ink`, `--ink-2`, `--ink-3`.
