# InputGroup

A text field or textarea with addons around it (a unit, an icon, a key hint, a button, a toolbar row) sharing one frame that answers focus, error and disabled.

## When to use

- A value with a unit or prefix: a currency, `/month`, a domain, a path.
- A field with a leading icon or a trailing key hint, Clear or Paste button.
- A textarea with a row of actions or a character count under it.
- Not for a search with results; use `SearchField` or `Combobox`. For money with formatting, use `MoneyInput`; for numbers with steppers, `NumberField`.

## Usage

```js
const { InputGroup, InputGroupAddon, InputGroupInput } = window.Iris

h(
  InputGroup,
  { label: 'Monthly rent', description: 'Greek listings range from €200 to €2,000.' },
  h(InputGroupAddon, null, '€'),
  h(InputGroupInput, { inputMode: 'numeric', defaultValue: '420' }),
  h(InputGroupAddon, { align: 'end' }, '/month'),
)
```

## Props

**InputGroup**

| Prop          | Type                   | Default | Description                                                                       |
| ------------- | ---------------------- | ------- | --------------------------------------------------------------------------------- |
| `label`       | `string`               | –       | Label linked to the input inside.                                                 |
| `description` | `string`               | –       | Helper line, linked with `aria-describedby`.                                      |
| `error`       | `string`               | –       | Error line (`role="alert"`); the frame turns red and the field is `aria-invalid`. |
| `size`        | `"sm" \| "md" \| "lg"` | `"md"`  | Minimum height of the frame: 32, 36 or 40px.                                      |
| `disabled`    | `boolean`              | `false` | Disables the field and the buttons inside.                                        |

**InputGroupInput / InputGroupTextarea**: the native element's props; id, invalid state and description come from the group. The textarea grows with its content.

**InputGroupAddon**: `align` is `"start"`, `"end"`, `"block-start"` or `"block-end"`; block addons take a full row above or below the field. **InputGroupButton**: a compact button for addons.

## Notes

- A press on an addon's text or icon focuses the field; buttons and links in the addon keep their own press.
- The frame shows focus by its border, like `Input`, and only for keyboard focus (`:focus-visible`).
- No motion beyond colour transitions.
