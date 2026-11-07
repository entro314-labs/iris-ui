# ApiKeyField

An API key shown once after creation with a reveal timer and copy, then only its prefix with scopes, dates and a Revoke button that confirms first.

## When to use

- API keys, project tokens and agent tokens in developer settings.
- Right after creating a key, when it must be copied before it disappears.
- Not for a list of many keys with sorting; put `ApiKeyField`s in a list or use a table.

## Usage

```js
const { ApiKeyField } = window.Iris

h(ApiKeyField, {
  name: 'docs-bot@agent',
  secret: justCreated ? key : undefined,
  prefix: 'nd_live_3Hd8',
  scopes: ['documents:read'],
  created: 'Created 14 Oct 2026',
  onSaved: () => setJustCreated(false),
  onRevoke: () => revoke(id),
})
```

## Props

| Prop                   | Type                          | Default | Description                                       |
| ---------------------- | ----------------------------- | ------- | ------------------------------------------------- |
| `name`                 | `string`                      | –       | What the key is for.                              |
| `secret`               | `string`                      | –       | The full key, only right after creation.          |
| `prefix`               | `string`                      | –       | The start of the key, shown from then on.         |
| `scopes`               | `string[]`                    | `[]`    | What the key can do, as chips.                    |
| `created` / `lastUsed` | `string`                      | –       | Already formatted dates.                          |
| `revealFor`            | `number`                      | `30`    | Seconds a revealed key stays visible.             |
| `onSaved`              | `() => void`                  | –       | The "I have saved it" button.                     |
| `onRevoke`             | `() => void \| Promise<void>` | –       | Shows Revoke, which opens an `AlertDialog` first. |

## Notes

- The new key sits in a `CopyField`, masked with a reveal that hides again after `revealFor` seconds, inside an orange note that says "Shown once" in words.
- Revoke is the `danger` button and asks through `AlertDialog`, naming the key and saying that anything using it stops at once.
