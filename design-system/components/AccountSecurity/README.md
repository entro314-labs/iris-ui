# AccountSecurity

The security page of an account: password, two-factor, passkeys, the places it is signed in and the accounts it is connected to. The block draws what it is given and calls a handler for every change.

## When to use

- The security tab of account settings, with as many of the five sections as your product has.
- Next to `SignIn`, `SignupForm` and `ResetPassword`, when the same backend is behind all four.
- Not for the profile (name, photo, email): that is your form, or `ProfileCard` and `InlineEdit`.

## Usage

```js
const { AccountSecurity } = window.Iris

h(AccountSecurity, {
  onChangePassword: (current, next) => api.changePassword(current, next), // throw an Error to show its message
  twoFactor: account.twoFactor,
  onEnableTwoFactor: (password) => api.startTwoFactor(password), // { uri, backupCodes }
  onConfirmTwoFactor: (code) => api.confirmTwoFactor(code).then(reload),
  onDisableTwoFactor: (password) => api.stopTwoFactor(password).then(reload),
  sessions: account.sessions, // { id, device, detail?, current? }
  onRevokeSession: (id) => api.revokeSession(id).then(reload),
  onRevokeOtherSessions: () => api.revokeOtherSessions().then(reload),
  providers: ['Google', 'Facebook'],
  connections: account.connections, // { provider, account? }
  onConnect: (provider) => api.connect(provider),
  onDisconnect: (provider) => api.disconnect(provider).then(reload),
})
```

## Props

| Prop                                       | Type                                                | Description                                                                    |
| ------------------------------------------ | --------------------------------------------------- | ------------------------------------------------------------------------------ |
| `onChangePassword`                         | `(current, next) => Promise<void>`                  | Change the password. Shows the password section.                               |
| `minLength`                                | `number` (`8`)                                      | The shortest new password the form accepts.                                    |
| `twoFactor`                                | `boolean`                                           | Whether two-factor is on. Shows the two-factor section.                        |
| `onEnableTwoFactor`                        | `(password) => Promise<{ uri, backupCodes }>`       | Start turning it on: answer the `otpauth://` address and the backup codes.     |
| `onConfirmTwoFactor`                       | `(code) => Promise<void>`                           | Check the first code from the app. Without it the setup ends on a Done button. |
| `onDisableTwoFactor`                       | `(password) => Promise<void>`                       | Turn it off.                                                                   |
| `qr`                                       | `(uri) => ReactNode`                                | Draw the setup address as a QR code, with the library of your choice.          |
| `passkeys`                                 | `{ id, name, detail? }[]`                           | The account's passkeys. Shows the passkeys section.                            |
| `onAddPasskey`, `onRemovePasskey`          | `() => Promise<void>`, `(id) => Promise<void>`      | Run the ceremony for a new passkey; remove one, after an inline confirmation.  |
| `sessions`                                 | `{ id, device, detail?, current? }[]`               | Where the account is signed in. Shows the sessions section.                    |
| `onRevokeSession`, `onRevokeOtherSessions` | `(id) => Promise<void>`, `() => Promise<void>`      | Sign one device out, or every device but this one.                             |
| `providers`                                | `("Google" \| "Apple" \| "GitHub" \| "Facebook")[]` | The providers an account can connect. Shows the connected accounts section.    |
| `connections`                              | `{ provider, account? }[]`                          | The providers it is connected to.                                              |
| `onConnect`, `onDisconnect`                | `(provider) => Promise<void>`                       | Connect or disconnect a provider.                                              |
| `labels`                                   | `Partial<AccountSecurityLabels>`                    | Every word the block draws or announces.                                       |

## Notes

- The block keeps no account data. After a handler resolves, pass it the new `twoFactor`, `passkeys`, `sessions` or `connections`; a section whose data did not change looks as it did.
- A section shows when its data or handler is passed, and a button shows when its handler is: leave out what your product does not have.
- Handlers follow `@/lib/auth-flow`: an `Error` a handler throws shows at the foot of its section. One action runs at a time per section.
- Two-factor: turning it on or off asks for the password first. The setup shows the key to type into an authenticator app, the backup codes to save, and a field for the first code. There is no QR code built in; pass `qr` to draw one.
- The current session carries a "This device" badge and cannot be signed out from here.
- Each section is a labelled region, and the rows are list items.
