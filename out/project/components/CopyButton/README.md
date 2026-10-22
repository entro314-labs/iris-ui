# CopyButton

Copy a value to the clipboard with immediate, quiet confirmation: the icon becomes a drawn check and the label reads "Copied" without the button changing width.

## When to use
- API keys, invite links, install commands, IDs — anything people paste elsewhere.
- Inside fields and code rows as an icon-only `plain` button; as a labelled outline button in toolbars.
- For copying a whole code block with its own header, use the code block component's built-in copy. For a copy action inside a group of actions, use `ButtonGroup` with a `reserve` label.

## Usage
```jsx
const { CopyButton } = window.Arcade;

<div className="key-field">
  <code>{apiKey}</code>
  <CopyButton value={apiKey} label="Copy API key" iconOnly variant="plain" />
</div>
```

## Props
| Prop | Type | Default | Description |
|---|---|---|---|
| `value` | `string` | — | Text written to the clipboard (required). |
| `label` | `string` | `"Copy"` | Visible label and accessible name. |
| `iconOnly` | `boolean` | `false` | Hides the label; the button keeps `aria-label={label}`. |
| `variant` | `"outline" \| "plain"` | `"outline"` | Bordered or borderless. |
| `disabled` | `boolean` | — | Native disabled. |
| `onCopied` | `() => void` | — | Called after a successful copy. |
| `className` | `string` | — | Extra class on the button. |

## Notes
- Uses `navigator.clipboard.writeText`, which needs a secure context (HTTPS or localhost) and user activation. On failure the button shows "Failed" with an alert icon.
- The feedback lasts about 1.9s. A sibling `role="status"` live region announces "`{label}`: Copied" or "Could not copy".
- `data-copy-state="idle" | "copied" | "error"` is exposed for styling.
- The label cell reserves its widest state ("Copied"/"Failed"), so nothing around it shifts. Reduced motion drops the scale and slide.

Source: arc-library `registry/components/copy-button`
