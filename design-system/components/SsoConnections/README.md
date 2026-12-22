# SsoConnections

An organization's connections to its identity provider, over OpenID Connect or SAML: add one with the app's own values to copy beside the form, prove the domain with a DNS record, test and remove. The block draws what it is given and calls a handler for every change.

## When to use

- The single sign-on tab of an organization's settings, for its owners and admins.
- With `ScimTokens` beside it when the same directory also provisions the people who sign in.
- Not for a person connecting their own Google or GitHub account: that is `AccountSecurity`'s connected accounts.

## Usage

```js
const { SsoConnections } = window.Iris

h(SsoConnections, {
  connections: org.connections, // { id, domain, type: 'oidc' | 'saml', provider?, domainVerified?, detail? }
  loading: !org.loaded,
  appValues: (key, type) => api.ssoValues(key, type), // { redirectUrl } or { acsUrl, entityId, metadataUrl }
  onAdd: (input) => api.addConnection(input).then(reload), // throw a FieldError to show it under a field
  onRequestDomainVerification: (id) => api.dnsRecords(id), // [{ type, name, value }], one per domain
  onVerifyDomain: (id) => api.verifyDomain(id).then(reload),
  onRemove: (id) => api.removeConnection(id).then(reload),
})
```

A handler shows a message under one field by throwing an `Error` named `FieldError` with a `field` (one of `SsoConnectionField`):

```js
const error = new Error('This app does not trust that issuer yet.')
error.name = 'FieldError'
error.field = 'issuer'
throw error
```

## Props

| Prop                          | Type                                                                | Description                                                                                                                                                                                                                                                                                     |
| ----------------------------- | ------------------------------------------------------------------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `connections`                 | `{ id, domain, type, provider?, domainVerified?, detail? }[]`       | The connections. `domainVerified` shows Verified or "Domain not verified"; leave it out when your backend asks for no proof.                                                                                                                                                                    |
| `loading`                     | `boolean`                                                           | A placeholder stands in for the list while the connections load.                                                                                                                                                                                                                                |
| `loadError`, `onRetry`        | `string`, `() => void`                                              | The connections could not be read: the message, with a Try again button.                                                                                                                                                                                                                        |
| `types`                       | `("oidc" \| "saml")[]` (both)                                       | The protocols a new connection can use, the first chosen first. One hides the choice.                                                                                                                                                                                                           |
| `appValues`                   | `(key, type) => { redirectUrl?, acsUrl?, entityId?, metadataUrl? }` | The app's own addresses for the connection being added, shown beside the form to copy into the provider. `key` is made when the form opens and sent with it, so the addresses hold before the connection exists.                                                                                |
| `onAdd`                       | `(input) => Promise<void \| { id, dnsRecords? }>`                   | Add a connection. Shows the form. `input` is `{ key, type: 'oidc', domain, issuer, clientId, clientSecret }`, or `{ key, type: 'saml', domain, source: 'metadata', metadata }`, or `{ …, source: 'manual', signInUrl, idpEntityId, certificate }`. Answer the DNS records to open them at once. |
| `onRequestDomainVerification` | `(id) => Promise<{ type, name, value }[]>`                          | The records that prove a connection's domains, one per domain. Shows Verify domain on one whose `domainVerified` is `false`.                                                                                                                                                                    |
| `onVerifyDomain`              | `(id) => Promise<void>`                                             | Look for the records now: resolve once the domain is verified, throw when it is not found yet.                                                                                                                                                                                                  |
| `onTest`                      | `(id) => Promise<void>`                                             | Try a connection. Shows Test; resolve when it works, throw what went wrong. Leave it out when your backend cannot test one.                                                                                                                                                                     |
| `onRemove`                    | `(id) => Promise<void>`                                             | Remove a connection, once its domain is typed to confirm.                                                                                                                                                                                                                                       |
| `labels`                      | `Partial<SsoConnectionsLabels>`                                     | Every word the block draws or announces.                                                                                                                                                                                                                                                        |

## Notes

- The block keeps no connection data. After a handler resolves, pass it the new `connections`.
- The client secret lives in the form only until the connection is made or the form is cancelled; the list never shows a secret.
- The form checks what it can before sending: an empty field, a domain that is not a bare domain (`@` and `https://` are dropped as you type them), an issuer or sign-in URL that is not an http(s) address. A comma separates several domains.
- Remove asks for the domain to be typed, in an `AlertDialog`; a handler that throws keeps the dialog open with its message.
- Each section is a labelled region and the rows are list items. Every action button is named after its connection's domain, and the verification panel's button reports `aria-expanded`.
