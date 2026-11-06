# CheckboxGroup

Several related checkboxes under one legend, holding the checked values as one list, with an optional select-all parent, a horizontal layout and an error message.

## When to use

- A question with several answers that can all be true: which emails to receive, which features a room must have.
- With `selectAll` when people often want all or none of a long set.
- Not for one choice among several; use `RadioGroup` or `RadioCards`. Not for filters that apply instantly above a list; use `ChipGroup`. For one on/off setting, use `Switch` or `Checkbox`.

## Usage

```js
const { CheckboxGroup } = window.Iris;
function EmailPrefs() {
  const [value, setValue] = React.useState(["matches"]);
  return h(CheckboxGroup, {
    label: "Email me about",
    selectAll: "All MyRoomie emails",
    value,
    onValueChange: setValue,
    options: [
      { value: "matches", label: "New matches", description: "When a match passes 80% compatibility." },
      { value: "viewings", label: "Viewing requests" },
    ],
  });
}
```

## Props

| Prop                   | Type                                                                           | Default      | Description                                                                                    |
| ---------------------- | ------------------------------------------------------------------------------ | ------------ | ---------------------------------------------------------------------------------------------- |
| `label`                | `string`                                                                       | –            | The legend.                                                                                    |
| `description`          | `ReactNode`                                                                    | –            | A line under the legend, linked to the group with `aria-describedby`.                          |
| `options`              | `{ value: string; label: string; description?: string; disabled?: boolean }[]` | –            | The checkboxes, in order.                                                                      |
| `value / defaultValue` | `string[]`                                                                     | – / `[]`     | Checked values, controlled or initial. The list keeps option order.                            |
| `onValueChange`        | `(value: string[]) => void`                                                    | –            | Called with the new list on every change.                                                      |
| `orientation`          | `"vertical" \| "horizontal"`                                                   | `"vertical"` | Stacked, or a wrapping row.                                                                    |
| `selectAll`            | `boolean \| string`                                                            | `false`      | A parent checkbox that checks or clears every open option and shows a dash when only some are. |
| `name`                 | `string`                                                                       | –            | Form name; each checked option submits its value under it.                                     |
| `disabled`             | `boolean`                                                                      | `false`      | Disables the whole group.                                                                      |
| `error`                | `string`                                                                       | –            | Shown in red under the options; the group gets `aria-invalid` and the message is linked to it. |

## Notes

- A `fieldset` with a `legend`, so screen readers announce the question with each checkbox. The select-all checkbox names the options it controls with `aria-controls`.
- Select all skips disabled options: it only changes the ones a person can.
- Each box is an Iris `Checkbox`, so the check morphs into the dash and reduced motion is respected.
