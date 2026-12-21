# CopyField

A read-only value in a well with a copy button, such as a token, an ID or a connection string; masked values reveal on request and hide again on their own.

## When to use

- Values people copy into another tool: API keys and project tokens, connection strings, webhook URLs, record IDs.
- `masked` for secrets that should not sit on screen.
- Not for values people type; use `Input` or `PasswordField`. For a command to run, use `PackageCommand`; for a block of code, `CodeBlock`.

## Usage

```js
const { CopyField } = window.Iris

h(CopyField, { label: 'Project token', value: token, masked: true, description: 'Keep it out of the repository.' })
```

## Props

| Prop          | Type           | Default | Description                                                                       |
| ------------- | -------------- | ------- | --------------------------------------------------------------------------------- |
| `value`       | `string`       | –       | The value shown and copied.                                                       |
| `label`       | `string`       | –       | Names the field and its copy button.                                              |
| `description` | `string`       | –       | A line under the field, linked with `aria-describedby`.                           |
| `masked`      | `boolean`      | `false` | Dots with a Show/Hide button; copying still copies the real value.                |
| `revealFor`   | `number`       | `20`    | Seconds a revealed value stays visible; `0` keeps it shown.                       |
| `copiedLabel` | `string`       | –       | Confirmation text after a copy.                                                   |
| `size`        | `"sm" \| "md"` | `"md"`  | Field height.                                                                     |
| `onCopied`    | `() => void`   | –       | Called after a successful copy.                                                   |
| `tooltip`     | `boolean`      | `false` | Shows the copy and reveal buttons' names in tooltips on hover and keyboard focus. |

## Notes

- The value sits in a well on `inset` with a `line` hairline and `control` radius, so it reads as something to take rather than fill in; long values truncate and still copy whole.
- Hidden values are not read out; screen readers hear "Value hidden" and the Show value toggle (`aria-pressed`). Copy feedback comes from `CopyButton`.
- Showing or hiding crossfades the value through a short blur; reduced motion swaps it in place.
