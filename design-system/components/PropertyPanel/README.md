# PropertyPanel

A record's properties as a compact row of pills that expands to a read-only card and, on Edit, to a typed control for each field.

## When to use

- The metadata of a document, task or record (status, priority, owner, due date, tags) shown above its content, where it should take one line until someone needs it.
- Editing several properties together with one save, driven by a schema of fields.
- Not for a single value edited in place; use `InlineEdit`. Not for a static summary with no editing; use `TextRow` rows. Not for a full form with validation and a submit flow; compose `Input`, `Select` and friends.

## Usage

```js
const { PropertyPanel } = window.Iris;

const fields = [
  {
    key: "status",
    label: "Status",
    type: "select",
    options: [
      { value: "todo", tone: "neutral" },
      { value: "doing", tone: "accent" },
      { value: "done", tone: "green" },
    ],
  },
  { key: "owner", label: "Owner", type: "text" },
  { key: "due", label: "Due", type: "date" },
  { key: "tags", label: "Tags", type: "tags" },
];

function Task() {
  const [values, setValues] = React.useState({ status: "doing", owner: "katerina", due: "2026-09-22", tags: ["auth"] });
  return h(PropertyPanel, { fields, values, onChange: setValues, summary: ["status", "due", "tags"] });
}
```

## Props

| Prop              | Type                                                                   | Default                         | Description                                                                                                    |
| ----------------- | ---------------------------------------------------------------------- | ------------------------------- | -------------------------------------------------------------------------------------------------------------- |
| `fields`          | `{ key; label; type; options? }[]`                                     | required                        | The known properties in order. `type` is `"select"`, `"checkbox"`, `"tags"`, `"date"`, `"number"` or `"text"`. |
| `values`          | `Record<string, string \| number \| boolean \| string[] \| undefined>` | required                        | The values by key. Dates are `YYYY-MM-DD`. Keys no field describes show as plain key and value.                |
| `onChange`        | `(next) => void`                                                       | —                               | Called once with every value when an edit is saved; empty values are left out. Without it, no Edit.            |
| `summary`         | `string[]`                                                             | first three fields with a value | Keys shown as pills on the collapsed row. The default skips checkboxes; tags show two and a count.             |
| `label`           | `string`                                                               | `"Properties"`                  | Name of the panel, on its toggle and as the section label.                                                     |
| `defaultExpanded` | `boolean`                                                              | `false`                         | Start with the card open.                                                                                      |
| `className`       | `string`                                                               | —                               | Extra classes on the panel.                                                                                    |

A `select` option is `{ value, label?, tone? }`; with a `tone` (`neutral`, `accent`, `green`, `orange`, `red`) the value shows as a `StatusPill`, otherwise as a `ValuePill`.

## Notes

- Controls: `select` uses `Select`, `checkbox` `Checkbox`, `tags` `TagInput`, `date` `DatePicker`, `number` `NumberField`, `text` `Input`. Each keeps its own visible label.
- Keyboard: Edit focuses the first control. Escape cancels and ⌘/Ctrl+Enter saves (Enter in a text field submits too); focus returns to Edit. Escape that closes an open list or calendar only closes it.
- Edits are a draft: nothing reaches `onChange` until Save. Keys outside `fields` are kept, shown while editing, and not editable here; there is no add or remove property.
- Motion: the panel grows and shrinks to fit each step with the `smooth` spring; reduced motion changes it at once.
- Reads `--surface`, `--line`, `--line-soft`, `--inset`, `--ink`, `--ink-2`, `--ink-3` and the tones of the pills.
