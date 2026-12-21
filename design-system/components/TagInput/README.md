# TagInput

A field that turns typed text into removable tags on Enter or comma, with keyboard picking and removal.

## When to use

- Free-form lists: tags, keywords, email recipients, allowed domains.
- When values are not known in advance. For picking from a fixed list use `MultiSelect`.

## Usage

```js
const { TagInput } = window.Iris
function NoteTags() {
  const [tags, setTags] = React.useState(['focus', 'reading'])
  return h(TagInput, {
    label: 'Tags',
    value: tags,
    onValueChange: setTags,
    description: 'Press Enter or comma to add a tag.',
  })
}
```

## Props

| Prop                   | Type                              | Default     | Description                                                                                                                                         |
| ---------------------- | --------------------------------- | ----------- | --------------------------------------------------------------------------------------------------------------------------------------------------- |
| `label`                | `string`                          | required    | Visible label tied to the text input.                                                                                                               |
| `value / defaultValue` | `string[]`                        | – / []      | Controlled or initial tags.                                                                                                                         |
| `onValueChange`        | `(value: string[]) => void`       | –           | Called with the full list after an add or remove.                                                                                                   |
| `placeholder`          | `string`                          | "Add a tag" | Shown while there are no tags.                                                                                                                      |
| `description`          | `string`                          | –           | Helper copy under the field.                                                                                                                        |
| `error`                | `string`                          | –           | What is wrong with the tags, such as "Add at least one topic". Shown under the field in `red`, announced, and marks the input `aria-invalid`.       |
| `validate`             | `(tag: string) => string \| null` | –           | What is wrong with a tag, or `null`. Runs before a tag is added by Enter, comma, paste or blur; a rejected tag stays in the field with the message. |
| `normalize`            | `(tag: string) => string`         | –           | Rewrites a tag before it is checked and added, such as lower-casing a domain or dropping a leading "@". A tag it empties is dropped.                |
| `disabled`             | `boolean`                         | `false`     | Turns the field and the remove buttons off.                                                                                                         |
| `id`                   | `string`                          | –           | Input id; generated when omitted.                                                                                                                   |

## Notes

- Enter or comma adds; blur also commits the draft. Duplicates (case-insensitive) are ignored and the existing tag pulses.
- A paste of several tags (separated by commas or new lines; spaces stay inside a tag) adds each valid new one, and the first one `validate` rejects stays in the field with its message. A single pasted value is typed in as usual.
- On Enter, comma, paste and blur each tag goes through the same steps, in this order: trimmed, then `normalize`, then the duplicate check (case-insensitive, against the tags so far and earlier tags in the same paste), then `validate`. So `@Capydb.com` and `capydb.com` count as one tag, and `validate` sees the normalized tag. A rejected tag stays in the field as it was typed.
- A `validate` message shows in place of `error` until the text in the field changes. Both are linked to the input with `aria-describedby`, like `Input`'s `error`.
- Backspace at the start picks the last tag, the next Backspace removes it; ArrowLeft/Right move the pick, Escape clears it. Each remove button is labelled "Remove <tag>". Changes are announced in a polite live region.
- The shell grows with wrapped rows on a spring. The text input needs about 100px on the last row, otherwise it wraps to a new line.
- Reads `--surface`, `--hover`, `--line`, `--line-strong`, `--accent`, `--accent-tint`, `--radius-control`, `--radius-button`.
