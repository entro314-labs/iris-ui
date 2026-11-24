# SignIn

A compact sign in card that morphs from an email field to a six digit code to a signed-in confirmation, with passkey and single sign-on shortcuts. It runs as a simulation until you pass it handlers, then it runs your auth.

## When to use

- Passwordless sign in by emailed code, in a modal or a narrow column of a page.
- When you want typo help on the email domain ("Did you mean gmail.com?") and a resend countdown built in.
- Not for a full-page, passkey-first screen: use `LoginCentered`.
- Not for creating accounts: use `SignupForm`.

## Usage

```js
const { SignIn } = window.Iris

// A simulation: the code is 123456.
h(SignIn, { demoCode: '123456' })

// Your backend. A handler throws an Error to show its message.
h(SignIn, {
  providers: ['Google', 'GitHub'],
  labels: { title: 'Sign in to Acme', member: 'Acme member' },
  onSendCode: async (email) => {
    await api.sendCode(email)
  },
  onVerifyCode: async (email, code) => {
    const user = await api.verifyCode(email, code)
    return { account: { name: user.name, email: user.email } }
  },
  onProvider: async (provider) => {
    location.assign(api.providerUrl(provider)) // resolve with nothing: the browser is leaving
  },
  onSignIn: (account, method) => router.push('/dashboard'),
})
```

## Props

| Prop                 | Type                                                                                        | Default                         | Description                                                                                                                             |
| -------------------- | ------------------------------------------------------------------------------------------- | ------------------------------- | --------------------------------------------------------------------------------------------------------------------------------------- |
| `demoCode`           | `string`                                                                                    | `"123456"`                      | The code the simulated email contains. Used only while `onVerifyCode` is absent.                                                        |
| `onSignIn`           | `(account: { name, email, photo? }, method: "Email code" \| "Passkey" \| provider) => void` | none                            | Called once the sign in succeeds, simulated or real.                                                                                    |
| `providers`          | `("Google" \| "Apple" \| "GitHub" \| "Facebook")[]`                                         | `["Google", "Apple", "GitHub"]` | The single sign-on buttons, in order. An empty list leaves the row out.                                                                 |
| `passkey`            | `boolean`                                                                                   | `true`                          | Offer a passkey.                                                                                                                        |
| `onSendCode`         | `(email) => Promise<void>`                                                                  | simulated                       | Send the code. Also called to resend.                                                                                                   |
| `onVerifyCode`       | `(email, code) => Promise<AuthResult>`                                                      | simulated                       | Check the code.                                                                                                                         |
| `onPasskey`          | `() => Promise<AuthResult>`                                                                 | simulated                       | Run the passkey ceremony.                                                                                                               |
| `onProvider`         | `(provider) => Promise<AuthResult>`                                                         | simulated                       | Start single sign-on. Resolve with nothing when the browser is leaving; the button stays busy.                                          |
| `onSecondFactor`     | `(code, method: "totp" \| "otp" \| "backup-code") => Promise<AuthResult>`                   | none                            | Check the second step a handler asked for.                                                                                              |
| `onSendSecondFactor` | `() => Promise<void>`                                                                       | none                            | Send the code of the `otp` second step. Called when that step opens.                                                                    |
| `onSignOut`          | `() => Promise<void>`                                                                       | none                            | End the session from the signed-in step.                                                                                                |
| `onSignUp`           | `() => void`                                                                                | none                            | Open your sign up. Without it the link only announces itself.                                                                           |
| `labels`             | `Partial<SignInLabels>`                                                                     | English                         | Every word the block draws or announces: `title`, `intro`, `member`, `remembered`, the errors and the status lines. See `SignInLabels`. |

## Handlers

The handlers follow `@/lib/auth-flow`, shared by the sign-in blocks:

- A handler throws an `Error` to refuse; the block shows its message beside the field it belongs to.
- `AuthResult` is `{ account }` when signed in (leave `account` out to keep the name the block made from the address), or `{ secondFactor: ["totp", "otp", "backup-code"] }` to ask for one more step. The block then opens the first method, offers the others, and calls `onSecondFactor`.
- A handler you leave out stays simulated, so pass every one your screen offers, and set `passkey={false}` or `providers={[]}` for what you do not support.

## Notes

- Steps: email (validated on submit, with a domain typo suggestion), code (`OtpInput`, 30 second resend countdown), an optional second step, done (avatar and account). Focus moves to the field or heading of each step and status is announced politely.
- The sample product is CapyDB: the heading reads "Sign in to CapyDB" and a nameless account is a "CapyDB member". Set `labels.title` and `labels.member` for yours.
- While simulated, addresses that start with a sample teammate's first name (stelios@, katerina@…) resolve to that full name. With `onSendCode` the name comes from the address until a handler returns an account. Avatars show initials unless the account has a `photo`.
- The Google mark keeps its four colours; the other provider marks take the text colour.
- Motion: steps slide and blur across, the avatar morphs between steps. Reduced motion keeps only fades.
