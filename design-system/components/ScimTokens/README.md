# ScimTokens

Directory sync over SCIM: the base URL to copy, tokens that are shown once when created, when each was last used, and revoking one. The block draws what it is given and calls a handler for every change.

## When to use

- The directory sync tab of an organization's settings, for its owners and admins.
- Beside `SsoConnections`, when the people the directory creates sign in through the organization's identity provider.
- Not for API keys a person makes for their own scripts: use `ApiKeyField` for one key.

## Usage

```js
const { ScimTokens } = window.Iris

h(ScimTokens, {
  baseUrl: 'https://app.example.com/api/auth/scim/v2',
  tokens: org.tokens, // { id, name?, hint?, createdAt, expiresAt?, lastUsedAt?, state }
  onCreate: (input) => api.createToken(input), // resolve { token }: shown once, then dropped
  onRevoke: (id) => api.revokeToken(id).then(reload),
})
```

A backend that keeps one connection per directory, each with a token that is replaced and never listed, uses `mode="connections"`:

```js
h(ScimTokens, {
  mode: 'connections',
  baseUrl,
  tokens: org.connections, // { id, createdAt, state: 'active' | 'removing' }
  onCreate: () => api.connect(), // nothing is asked; resolve { token, expiresAt? }
  onRotate: (id) => api.newToken(id), // resolve { token, expiresAt? }: shown once
  onRevoke: (id) => api.remove(id), // resolve { done: false } while the server is still at it
})
```

## Props

| Prop                     | Type                                                                | Description                                                                                                                                                                                                |
| ------------------------ | ------------------------------------------------------------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `baseUrl`                | `string`                                                            | The address the directory sends its requests to, shown to copy in a first section.                                                                                                                         |
| `tokens`                 | `{ id, name?, hint?, createdAt, expiresAt?, lastUsedAt?, state }[]` | The tokens, never the secrets. `hint` is a part safe to show, such as a prefix. `expiresAt: null` never expires. `lastUsedAt: null` reads "Never used"; leave it out when your backend does not record it. |
| `mode`                   | `"tokens" \| "connections"` (`"tokens"`)                            | What the list holds. A connection is made at once, without a form (`onCreate` gets `{ expiresInDays: null }`: the server sets the expiry), and the block's words come from `defaultScimConnectionsLabels`. |
| `loading`                | `boolean`                                                           | A placeholder stands in for the list while the tokens load.                                                                                                                                                |
| `loadError`, `onRetry`   | `string`, `() => void`                                              | The tokens could not be read: the message, with a Try again button.                                                                                                                                        |
| `names`                  | `boolean` (`true`)                                                  | Ask a name for a new token. Turn it off for a backend that keeps none: tokens then read by their `hint`.                                                                                                   |
| `expiryOptions`          | `number[]` (`[30, 90, 365]`)                                        | How many days a new token can work for, the first chosen first.                                                                                                                                            |
| `neverExpires`           | `boolean` (`true`)                                                  | Offer a token that never expires. Turn it off for a backend that requires an expiry.                                                                                                                       |
| `onCreate`               | `({ name?, expiresInDays }) => Promise<{ token, expiresAt? }>`      | Make a token and answer it whole. Shows Create a token. `expiresInDays` is `null` for one that never expires. Answer `expiresAt` to say under the token when it stops working.                             |
| `onRotate`               | `(id) => Promise<{ token, expiresAt? }>`                            | Replace the token of an active item and answer the new one, shown once. Shows New token on each, after a confirmation that says the old one stops working.                                                 |
| `onRevoke`               | `(id) => Promise<void \| { done: boolean }>`                        | Revoke an active token, or remove a connection, after a confirmation. `{ done: false }` says the removal is not finished: the block says to press again, and offers it on an item that is `removing`.      |
| `allowedDomains`         | `string[]`                                                          | The email domains the directory may create people at. Shows that setting; leave it out when your backend has none.                                                                                         |
| `onChangeAllowedDomains` | `(domains) => Promise<void>`                                        | Save them. Without it the domains are read-only.                                                                                                                                                           |
| `locale`, `timeZone`     | `string` (`"en-GB"`, `"UTC"`)                                       | How dates are written.                                                                                                                                                                                     |
| `labels`                 | `Partial<ScimTokensLabels>`                                         | Every word the block draws or announces.                                                                                                                                                                   |

## Notes

- A new token lives in the block's state only while it is shown. The panel takes focus, is ruled in orange with a warning icon, and says it will not be shown again; Done stays off until "I have stored the token" is ticked, and the browser asks before the page is left while it is up. Done drops the token: nothing can show it again, and `tokens` never carries it.
- The create button and every New token button are hidden while a token is on show, so a second one cannot replace it unseen.
- A handler shows a message under the name or the expiry by throwing an `Error` named `FieldError` with `field: 'name'` or `'expiry'`; any other error shows under the form.
- Revoking asks in an `AlertDialog` and says it cannot be undone; only active tokens can be revoked.
- `state: 'removing'` reads "Being removed" in orange: the server is still taking the connection out. It keeps its remove button and has no New token.
- In `connections` mode a failed connect shows its message above the list.
- Each section is a labelled region and the rows are list items; the revoke button is named after its token.
