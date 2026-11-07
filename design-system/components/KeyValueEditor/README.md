# KeyValueEditor

Environment variables and secrets as key and value rows: secrets masked until held to reveal, a pasted .env file split into rows, and empty, invalid or repeated keys called out.

## When to use

- A project's or a deployment's environment variables, API settings or feature flags.
- Anywhere people paste a `.env` file and need to see what will be set.
- Not for one secret on its own; use `CopyField` or `ApiKeyField`.

## Usage

```js
const { KeyValueEditor } = window.Iris

h(KeyValueEditor, { label: 'Environment variables', value: entries, onChange: setEntries })
```

## Props

| Prop              | Type                            | Default                   | Description                           |
| ----------------- | ------------------------------- | ------------------------- | ------------------------------------- |
| `value`           | `{ id, key, value, secret? }[]` | –                         | The rows, controlled.                 |
| `onChange`        | `(entries) => void`             | –                         | Called with every change.             |
| `label`           | `string`                        | `"Environment variables"` | Names the list.                       |
| `secretByDefault` | `boolean`                       | `true`                    | New and pasted rows start as secrets. |

`parseEnv(text)` is exported too: it reads `KEY=value` lines, dropping `export`, quotes and comments.

## Notes

- Secret values are masked; the eye button reveals the value only while it is held (pointer, or Space or Enter held). The lock toggles a row between secret and plain.
- Pasting text with `=` into any field reads it as a `.env` file: existing keys are updated and new ones added.
- Problems show under their row in red words and mark the key field invalid: a value without a key, characters other than letters, digits and `_`, or a key repeated from an earlier row ("only one is used").
