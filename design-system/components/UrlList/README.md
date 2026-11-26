# UrlList

An editable list of URLs, such as OAuth redirect URIs, allowed origins or webhook endpoints: rows edit in place, a pasted list adds every line, and invalid or repeated URLs are called out on their row.

## When to use

- Settings that hold a handful of addresses compared exactly: OAuth redirect URIs, CORS origins, webhook endpoints, IP allowlist hosts.
- Not for free-form tags or short labels; use `TagInput`. For key and value pairs, use `KeyValueEditor`.

## Usage

```js
const { UrlList } = window.Iris

h(UrlList, {
  label: 'Redirect URIs',
  value: uris,
  onChange: setUris,
  description: 'Where sign-ins return to. Compared exactly.',
  max: 10,
})
```

## Props

| Prop          | Type                              | Default                              | Description                                                         |
| ------------- | --------------------------------- | ------------------------------------ | ------------------------------------------------------------------- |
| `value`       | `string[]`                        | –                                    | The URLs, in order.                                                 |
| `onChange`    | `(urls: string[]) => void`        | –                                    | Called with the whole list after every add, edit or removal.        |
| `label`       | `string`                          | `"Redirect URIs"`                    | Names the list.                                                     |
| `description` | `string`                          | –                                    | A line under the list, linked with `aria-describedby`.              |
| `placeholder` | `string`                          | `"https://app.example.com/callback"` | Placeholder of the add field.                                       |
| `validate`    | `(url: string) => string \| null` | `httpsUrlProblem`                    | What is wrong with a URL, or `null`. The default asks for https.    |
| `max`         | `number`                          | –                                    | Most URLs the list takes; the add field hides at the limit.         |
| `addLabel`    | `string`                          | `"Add"`                              | Text of the add button.                                             |
| `disabled`    | `boolean`                         | `false`                              | Turns every field and button off, for a viewer without edit rights. |

## Notes

- Enter in the add field adds the URL. A paste of several URLs (one per line, or separated by spaces or commas) adds each valid new one and leaves the first problem in the field.
- Rows edit in place and are checked as you type: an empty row, a repeat of an earlier row and whatever `validate` returns show under the row in `red`, and the field gets `aria-invalid`.
- `httpsUrlProblem` is exported for a form to check the list before it saves: an absolute https URL without a fragment, as OAuth 2.0 requires of redirect URIs. Pass your own `validate` to accept `http://localhost` in development.
- URLs are set in the code font so similar addresses are easy to tell apart; long ones scroll inside their field.
