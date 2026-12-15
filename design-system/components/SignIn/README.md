# SignIn

A compact sign in card that morphs from an email field to a six digit code to a signed-in confirmation, with passkey and single sign-on shortcuts. It runs as a simulation until you pass it handlers, then it runs your auth.

## When to use

- Passwordless sign in by emailed code, in a modal or a narrow column of a page.
- When you want typo help on the email domain ("Did you mean gmail.com?") and a resend countdown built in.
- Not for a full-page, passkey-first screen: use `LoginCentered`.
- Not for creating accounts: use `SignupForm`.

## Usage

A resumed second factor only offers Start over when a first step is configured. Live sessions show Sign out only with `onSignOut` and show retention only with `labels.remembered`. A rejected sign-out leaves the signed-in step open for retry.

```js
const { SignIn } = window.Iris

// A simulation: the code is 123456.
h(SignIn, { demoCode: '123456' })

// Your backend. A handler throws an Error to show its message.
h(SignIn, {
  providers: ['Google', 'Facebook'],
  labels: { title: 'Sign in to Acme', member: 'Acme member' },
  onPassword: async (identifier, password) => {
    const user = await api.signIn(identifier, password)
    return { account: { name: user.name, email: user.email } }
  },
  onForgotPassword: (email) => api.sendReset(email),
  onSendCode: (email) => api.sendCode(email),
  onVerifyCode: async (email, code) => {
    await api.verifyCode(email, code)
  },
  onProvider: async (provider) => {
    location.assign(api.providerUrl(provider)) // resolve with nothing: the browser is leaving
  },
  onSignIn: (account, method) => router.push('/dashboard'),
})
```

## Props

| Prop                 | Type                                                                                                      | Default                         | Description                                                                                                                             |
| -------------------- | --------------------------------------------------------------------------------------------------------- | ------------------------------- | --------------------------------------------------------------------------------------------------------------------------------------- |
| `demoCode`           | `string`                                                                                                  | `"123456"`                      | The code the simulated email contains.                                                                                                  |
| `onSignIn`           | `(account: { name, email, photo? }, method: "Email code" \| "Password" \| "Passkey" \| provider) => void` | none                            | Called once the sign in succeeds, simulated or real.                                                                                    |
| `providers`          | `("Google" \| "Apple" \| "GitHub" \| "Facebook")[]`                                                       | `["Google", "Apple", "GitHub"]` | The single sign-on buttons, in order. An empty list leaves the row out.                                                                 |
| `passkey`            | `boolean`                                                                                                 | `true`                          | Offer a passkey.                                                                                                                        |
| `onSendCode`         | `(email) => Promise<void>`                                                                                | none                            | Send the code. Also called to resend. Goes with `onVerifyCode`.                                                                         |
| `onVerifyCode`       | `(email, code) => Promise<AuthResult>`                                                                    | none                            | Check the code.                                                                                                                         |
| `onPassword`         | `(identifier, password) => Promise<AuthResult>`                                                           | none                            | Check a password. The step after the email then asks for it, and the emailed code becomes the other way in.                             |
| `username`           | `boolean`                                                                                                 | `false`                         | The first field also takes a username. Needs `onPassword`.                                                                              |
| `onForgotPassword`   | `(email) => Promise<void>`                                                                                | none                            | Send the email that resets a password. Adds "Forgot password?" to the password step.                                                    |
| `onSendLink`         | `(email) => Promise<void>`                                                                                | none                            | Send a sign-in link. Adds "Email me a link instead" beside the password and the code.                                                   |
| `onPasskey`          | `() => Promise<AuthResult>`                                                                               | none                            | Run the passkey ceremony.                                                                                                               |
| `onProvider`         | `(provider) => Promise<AuthResult>`                                                                       | none                            | Start single sign-on. Resolve with nothing when the browser is leaving; the button stays busy.                                          |
| `onSecondFactor`     | `(code, method: "totp" \| "otp" \| "backup-code" \| "passkey") => Promise<AuthResult>`                    | none                            | Check the second step a handler asked for.                                                                                              |
| `onSendSecondFactor` | `() => Promise<void>`                                                                                     | none                            | Send the code of the `otp` second step. Called when that step opens.                                                                    |
| `onSignOut`          | `() => Promise<void>`                                                                                     | none                            | End the session from the signed-in step.                                                                                                |
| `onSignUp`           | `() => void`                                                                                              | none                            | Open your sign up. Without it the link only announces itself.                                                                           |
| `labels`             | `Partial<SignInLabels>`                                                                                   | English                         | Every word the block draws or announces: `title`, `intro`, `member`, `remembered`, the errors and the status lines. See `SignInLabels`. |

## Handlers

The handlers follow `@/lib/auth-flow`, shared by the sign-in blocks:

- The block simulates sign-in only when both `resume` and the sign-in handlers are absent. In live mode it offers only configured methods. no `onPasskey`, no passkey button; no `onProvider`, no single sign-on row; no code handlers, no emailed code. With `onSendLink` and neither a code nor a password, Continue sends the link. Nothing is simulated beside a real handler.
- A handler throws an `Error` to refuse; the block shows its message beside the field it belongs to.
- `AuthResult` is `{ account }` when signed in (leave `account` out to keep the name the block made from the address), or `{ secondFactor: ["totp", "otp", "backup-code", "passkey"] }` to ask for one more step. The block then opens the first method, offers the others, and calls `onSecondFactor`. The `passkey` step has a button and no field: its handler is called with an empty code and runs the ceremony.
- `onForgotPassword` and `onSendLink` finish outside the block, in the email they send: the block says where to look and offers the way back.

## Notes

- Steps: email (validated on submit, with a domain typo suggestion), then a password or a code (`OtpInput`, 30 second resend countdown), an optional second step, done (avatar and account). Focus moves to the field or heading of each step and status is announced politely.
- The simulation shows sample copy for CapyDB: the heading reads "Sign in to CapyDB", the code expires "in 10 minutes", a nameless account is a "CapyDB member" and the browser is "Remembered for 30 days". Once a sign-in handler (or `resume`) is passed, the defaults are neutral: "Sign in", "Enter the 6 digit code we sent.", "Member", and no remembered row. `onSignIn`, `onSignOut`, `onSignUp` and `labels` alone keep the simulation. Set `labels.title` and `labels.member` for your product, and `labels.remembered` to the session length your server keeps.
- While simulated, addresses that start with a sample teammate's first name (stelios@, katerina@…) resolve to that full name. With a handler the name comes from the address until a handler returns an account. Avatars show initials unless the account has a `photo`.
- The Google mark keeps its four colours; the other provider marks take the text colour.
- Motion: steps slide and blur across, the avatar morphs between steps. Reduced motion keeps only fades.
