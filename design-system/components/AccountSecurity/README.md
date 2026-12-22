# AccountSecurity

The security page of an account: password, two-factor, passkeys, the places it is signed in and the accounts it is connected to. The block draws what it is given and calls a handler for every change.

## When to use

- The security tab of account settings, with as many of the six sections as your product has.
- Next to `SignIn`, `SignupForm` and `ResetPassword`, when the same backend is behind all four.
- Not for the profile (name, photo, email): that is your form, or `ProfileCard` and `InlineEdit`.

## Usage

Only one identity challenge can hold a change at a time. Cancelling it prevents a late proof from retrying the change. Passwords retain all whitespace.

```js
const { AccountSecurity } = window.Iris

h(AccountSecurity, {
  onChangePassword: (current, next) => api.changePassword(current, next), // throw an Error to show its message
  twoFactor: account.twoFactor,
  twoFactorMethods: ['totp', 'passkey'], // leave out for the authenticator app alone
  onEnableTwoFactor: (password, method) => api.startTwoFactor(password, method), // { uri?, backupCodes }
  onConfirmTwoFactor: (code, method) => api.confirmTwoFactor(code, method).then(reload),
  onDisableTwoFactor: (password) => api.stopTwoFactor(password).then(reload),
  sessions: account.sessions, // { id, device, detail?, current? }
  onRevokeSession: (id) => api.revokeSession(id).then(reload),
  onRevokeOtherSessions: () => api.revokeOtherSessions().then(reload),
  providers: ['Google', 'Facebook'],
  connections: account.connections, // { provider, account? }
  onConnect: (provider) => api.connect(provider),
  onDisconnect: (provider) => api.disconnect(provider).then(reload),
  identityWays: account.twoFactor ? ['totp', 'backup-code'] : ['password'],
  onConfirmIdentity: (way, value) => api.confirmIdentity(way, value), // then the waiting change is made again
  onDeleteAccount: (acknowledged) => api.deleteAccount(acknowledged), // nothing, { confirmByEmail: true } or { soleOwnerOf }
})
```

## Props

| Prop                                       | Type                                                                        | Description                                                                                                                                                                                                                                                                              |
| ------------------------------------------ | --------------------------------------------------------------------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `onChangePassword`                         | `(current, next) => Promise<void>`                                          | Change the password. Shows the password section.                                                                                                                                                                                                                                         |
| `minLength`                                | `number` (`8`)                                                              | The shortest new password the form accepts.                                                                                                                                                                                                                                              |
| `strengthRules`                            | `PasswordRule[]`                                                            | The strength meter's rules: other requirements, or the built-in ones with translated labels (`createPasswordRules`).                                                                                                                                                                     |
| `strengthMessages`                         | `PasswordStrengthMessagesInput`                                             | The strength meter's words, translated or reworded.                                                                                                                                                                                                                                      |
| `twoFactor`                                | `boolean`                                                                   | Whether two-factor is on. Shows the two-factor section.                                                                                                                                                                                                                                  |
| `twoFactorMethods`                         | `("totp" \| "passkey")[]` (`["totp"]`)                                      | The second steps that can be turned on. More than one shows a choice above the password.                                                                                                                                                                                                 |
| `onEnableTwoFactor`                        | `(password, method) => Promise<{ uri?, backupCodes }>`                      | Start turning it on: answer the backup codes and, for the app, the `otpauth://` address.                                                                                                                                                                                                 |
| `onConfirmTwoFactor`                       | `(code, method) => Promise<void>`                                           | Prove the second step: check the first code from the app, or run the passkey ceremony (the code is then empty). Without it the setup ends on a Done button.                                                                                                                              |
| `onDisableTwoFactor`                       | `(password) => Promise<void>`                                               | Turn it off.                                                                                                                                                                                                                                                                             |
| `passkeys`                                 | `{ id, name, detail? }[]`                                                   | The account's passkeys. Shows the passkeys section.                                                                                                                                                                                                                                      |
| `onAddPasskey`, `onRemovePasskey`          | `() => Promise<void>`, `(id) => Promise<void>`                              | Run the ceremony for a new passkey; remove one, after an inline confirmation.                                                                                                                                                                                                            |
| `sessions`                                 | `{ id, device, detail?, current? }[]`                                       | Where the account is signed in. Shows the sessions section.                                                                                                                                                                                                                              |
| `onRevokeSession`, `onRevokeOtherSessions` | `(id) => Promise<void>`, `() => Promise<void>`                              | Sign one device out, or every device but this one.                                                                                                                                                                                                                                       |
| `providers`                                | `("Google" \| "Apple" \| "GitHub" \| "Facebook")[]`                         | The providers an account can connect. Shows the connected accounts section.                                                                                                                                                                                                              |
| `connections`                              | `{ provider, account? }[]`                                                  | The providers it is connected to.                                                                                                                                                                                                                                                        |
| `onConnect`, `onDisconnect`                | `(provider) => Promise<void>`                                               | Connect or disconnect a provider.                                                                                                                                                                                                                                                        |
| `identityWays`                             | `("password" \| "email-code" \| "totp" \| "backup-code" \| "passkey")[]`    | How the account can answer "is it you?", the first way shown first. Empty or left out, the block does not ask.                                                                                                                                                                           |
| `onConfirmIdentity`                        | `(way, value) => Promise<void>`                                             | Prove it: check the password or the code, or run the passkey ceremony (the value is then empty). An `Error` it throws shows in the dialog.                                                                                                                                               |
| `onSendIdentityCode`                       | `() => Promise<void>`                                                       | Email a code to the account's own address, for the `email-code` way: what an account without a password has. Without it that way is not offered. The code goes out when the person presses the button, not when the question opens.                                                      |
| `onDeleteAccount`                          | `(acknowledged?) => Promise<void \| { confirmByEmail } \| { soleOwnerOf }>` | Delete the account. Shows the delete section, last and ruled in red. Resolve with nothing once it is deleted, `{ confirmByEmail: true }` when a link to confirm went to the account's address, or `{ soleOwnerOf: { id, name }[] }` when the account is the only owner of organizations. |
| `labels`                                   | `Partial<AccountSecurityLabels>`                                            | Every word the block draws or announces.                                                                                                                                                                                                                                                 |

## Notes

- The block keeps no account data. After a handler resolves, pass it the new `twoFactor`, `passkeys`, `sessions` or `connections`; a section whose data did not change looks as it did.
- A section shows when its data or handler is passed, and a button shows when its handler is: leave out what your product does not have.
- Handlers follow `@/lib/auth-flow`: an `Error` a handler throws shows at the foot of its section. One action runs at a time per section.
- Two-factor: turning it on or off asks for the password first. The app setup shows a `QrCode` of the address to scan, the same key to type in for people who cannot scan, the backup codes to save, and a field for the first code.
- With `'passkey'` among `twoFactorMethods`, the setup shows the backup codes and a button that runs the passkey ceremony; two-factor is on only once `onConfirmTwoFactor` resolves. Offer it only to an account that has a passkey: the block does not check. An empty `twoFactorMethods` hides the Turn on button.
- "Is it you?": a server can refuse a change because the session signed in too long ago. When a handler says so by throwing an `Error` whose `name` is `IdentityRequired`, and `onConfirmIdentity` and `identityWays` are passed, the block asks in a dialog over the page: the password, the authenticator's code, a backup code or a passkey, with links to the other ways the account has. Once `onConfirmIdentity` resolves the change is made again, once; the button that asked stays busy meanwhile. Given up, or refused a second time, the change fails with the handler's own message at the foot of its section. `isIdentityRequired` in `@/lib/auth-flow` is the check.
- Each ownership response requires a fresh confirmation, including when the list of organizations changes. The button opens an `AlertDialog` that says it cannot be undone. When `onDeleteAccount` answers `{ soleOwnerOf }`, nothing is deleted yet: a second question lists those organizations, says they will be left with nobody to manage them, and keeps its button off until `labels.deleteOrganizationsPhrase` is typed. Confirming it calls `onDeleteAccount` again with the organizations' ids, for the handler to record that they were accepted. Each question closes before the handler runs, so the section's button carries the wait, and "is it you?" can open alone when the server wants it.
- After a deletion the block shows `labels.accountDeleted` in place of the button; send the person somewhere that needs no session. After `{ confirmByEmail }` it shows `labels.deleteEmailSent`.
- The current session carries a "This device" badge and cannot be signed out from here.
- Each section is a labelled region, and the rows are list items.
