# LoginCentered

A full-page, passkey-first login screen: a centered card on a quiet ring backdrop that morphs through email, a six digit code and a welcome step, with a sign in / sign up switch in the top bar.

## When to use

- The dedicated login page of an app, where the screen holds nothing but the login.
- When passkeys are the primary method and email codes and single sign-on are fallbacks.
- Not inside a modal or a side column: use `SignIn`, which is a compact card.
- Not for collecting a name and password at sign up: use `SignupForm`.

## Usage

Live sessions show Sign out only with `onSignOut` and show retention only with `labels.remembered`. A rejected sign-out leaves the signed-in step open for retry.

```js
const { LoginCentered } = window.Iris

// A simulation: the code is 482913.
h(LoginCentered, { demoCode: '482913' })

// Your backend. A handler throws an Error to show its message.
h(LoginCentered, {
  fullScreen: true,
  providers: ['Google', 'Facebook'],
  labels: { brand: 'Acme', title: 'Sign in to Acme', welcome: 'Welcome to Acme' },
  onPasskey: () => api.signInWithPasskey(),
  onSendCode: (email) => api.sendCode(email),
  onVerifyCode: (email, code) => api.verifyCode(email, code),
  onProvider: async (provider) => {
    location.assign(api.providerUrl(provider)) // resolve with nothing: the browser is leaving
  },
  onSignIn: (email, method, mode) => router.push('/'), // mode: "sign-in" | "sign-up"
})
```

## Props

| Prop                       | Type                                                                                           | Default                         | Description                                                                                                                                          |
| -------------------------- | ---------------------------------------------------------------------------------------------- | ------------------------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------- |
| `demoCode`                 | `string`                                                                                       | `"482913"`                      | The code the simulated email contains.                                                                                                               |
| `demoEmail`                | `string`                                                                                       | `"katerina@studio.example"`     | The account a simulated passkey or single sign-on resolves to.                                                                                       |
| `fullScreen`               | `boolean`                                                                                      | `false`                         | Fill the viewport (100dvh, no frame) when the block is the whole page. Otherwise it is a framed 640 px tall screen that fills its container's width. |
| `termsHref`, `privacyHref` | `string`                                                                                       | `"#terms"`, `"#privacy"`        | The links in the bottom bar.                                                                                                                         |
| `onSignIn`                 | `(email, method: "Passkey" \| "Email code" \| provider, mode: "sign-in" \| "sign-up") => void` | none                            | Called once the sign in or sign up succeeds, simulated or real.                                                                                      |
| `providers`                | `("Google" \| "Apple" \| "GitHub" \| "Facebook")[]`                                            | `["Google", "Apple", "GitHub"]` | The single sign-on buttons, in order. An empty list leaves the row out.                                                                              |
| `passkey`                  | `boolean`                                                                                      | `true`                          | Offer a passkey, as the first way in.                                                                                                                |
| `onPasskey`                | `() => Promise<AuthResult>`                                                                    | none                            | Run the passkey ceremony.                                                                                                                            |
| `onSendCode`               | `(email) => Promise<void>`                                                                     | none                            | Send the code. Also called to resend. Goes with `onVerifyCode`.                                                                                      |
| `onVerifyCode`             | `(email, code) => Promise<AuthResult>`                                                         | none                            | Check the code.                                                                                                                                      |
| `onProvider`               | `(provider) => Promise<AuthResult>`                                                            | none                            | Start single sign-on. Resolve with nothing when the browser is leaving; the button stays busy.                                                       |
| `onSignOut`                | `() => Promise<void>`                                                                          | none                            | End the session from the signed-in step.                                                                                                             |
| `labels`                   | `Partial<LoginCenteredLabels>`                                                                 | English                         | Every word the block draws or announces: `brand`, `title`, `intro`, `welcome`, the errors and the status lines. See `LoginCenteredLabels`.           |
| `className`                | `string`                                                                                       | none                            | Extra class on the screen.                                                                                                                           |

## Handlers

The handlers are `SignIn`'s, from `@/lib/auth-flow`:

- Without a sign-in handler (`onPasskey`, `onSendCode`, `onVerifyCode`, `onProvider`) the block is a simulation. With one it runs your auth and offers only the ways in that have a handler. Without `onPasskey` the first step leads with "Continue with email"; without the code handlers there is no email step and no sign up.
- A handler throws an `Error` to refuse; the block shows its message where the person is looking.
- Signing up here is signing in by emailed code with a new address, so it calls the same two handlers. `onSignIn` tells you which it was.
- The block has no password and no second step. A handler that answers `{ secondFactor }` is refused; use `SignIn` for those.
- Cancelling a passkey request, or moving to another step, drops the answer of a call still under way.

## Notes

- Steps: passkey, email, code (with resend countdown), done. The top bar switch flips between sign in and sign up wording without leaving the page. Focus moves to each step's field or heading.
- The simulation shows sample copy for Polaris with the workspace Launch desk: `labels.brand`, `title`, `intro`, `introNoPasskey`, `welcome` and the `signedIn…` lines carry those names, and the device is "Remembered for 30 days". Once a sign-in handler is passed, the defaults are neutral: no brand in the top bar, "Sign in", "Welcome", "You are signed in as", and no remembered row. `onSignIn`, `onSignOut` and `labels` alone keep the simulation. Set `labels.brand` and `title` for your product, and `labels.remembered` to the session length your server keeps. The Google mark keeps its four colours; the other provider marks take the text colour.
- Focus moves to the code field when the code step opens. Status changes are announced through a polite live region.
- Under reduced motion the ring backdrop stays still and steps cross-fade only.
