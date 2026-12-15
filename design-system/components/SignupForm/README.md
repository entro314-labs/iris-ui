# SignupForm

An account creation card with single sign-on buttons, inline field validation, a password strength meter and a confirmation step it morphs into after a successful submit.

## When to use

- The sign up page or modal of a product, where name, email and password are all you collect up front.
- When you want validation that waits until a field is touched, and a clear "account created" state without a page change.
- Not for returning users: use `SignIn` (email code) or `LoginCentered` (passkey first, full page).
- Not for multi-step onboarding with extra questions; follow the done state with `OnboardingChecklist` or your own flow.

## Usage

In live mode the email form requires `onSubmit`. A provider must return an account or redirect. Only email signup can request confirmation here. Code confirmation requires `onConfirmCode`. Missing verification shows `labels.confirmUnavailable` and leaves signup incomplete. Set `labels.readyBefore` to include an address on the live success screen.

```js
const { SignupForm } = window.Iris

h(SignupForm, {
  providers: ['Google', 'Facebook'],
  labels: { region: 'Create an Acme account', intro: 'Start your workspace.' },
  onSubmit: async ({ name, email, password, productUpdates }) => {
    await api.createAccount({ name, email, password, productUpdates }) // throw to show an error
    return { confirmEmail: 'code' } // or nothing, when the account is ready
  },
  onConfirmCode: (email, code) => api.confirmEmail(email, code),
  onResendConfirmation: (email) => api.resendConfirmation(email),
  onProvider: async (provider) => {
    location.assign(api.providerUrl(provider)) // resolve with nothing: the browser is leaving
  },
  onSignUp: () => router.push('/welcome'),
  onSignIn: () => router.push('/sign-in'),
})
```

An account with a passkey and no password: the code proves the address, and the passkey is made in the session it opens.

```js
h(SignupForm, {
  credential: 'passkey',
  onSubmit: async ({ name, email }) => {
    await api.sendSignInCode(email)
    return { confirmEmail: 'code' }
  },
  onConfirmCode: (email, code) => api.signInWithCode(email, code), // creates the account
  onCreatePasskey: () => api.addPasskey(),
  onSignUp: () => router.push('/welcome'),
})
```

## Props

| Prop                               | Type                                                              | Default                         | Description                                                                                                                                                                                                                                                                              |
| ---------------------------------- | ----------------------------------------------------------------- | ------------------------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `onSubmit`                         | `(details: SignupDetails) => void \| Promise<SignUpResult>`       | none                            | Called once every field is valid with `{ name, email, password, productUpdates }`. Throw or reject to show the message above the button. Resolve with nothing to show the done step, or with `{ confirmEmail: "link" \| "code" }` to ask for the confirmation first.                     |
| `serverError`                      | `string \| null`                                                  | none                            | An error from your API, shown above the submit button.                                                                                                                                                                                                                                   |
| `email`                            | `string`                                                          | none                            | The address the form starts with: the one an invitation was sent to, for the page its link opens. The person can still change it.                                                                                                                                                        |
| `providers`                        | `("Google" \| "Apple" \| "GitHub" \| "Facebook")[]`               | `["Google", "Apple", "GitHub"]` | The single sign-on buttons, in order. An empty list leaves the row out.                                                                                                                                                                                                                  |
| `onProvider`                       | `(provider) => Promise<SignUpResult>`                             | none                            | Start single sign-on. Resolve with nothing when the browser is leaving; the button stays busy.                                                                                                                                                                                           |
| `onConfirmCode`                    | `(email, code) => Promise<void>`                                  | none                            | Check the code of a `{ confirmEmail: "code" }` answer.                                                                                                                                                                                                                                   |
| `credential`                       | `"password" \| "passkey"`                                         | `"password"`                    | What the account signs in with. With `"passkey"` the form asks for no password, `onSubmit` gets `password: ""`, and a last step offers to create a passkey. That step can be skipped, so your sign in has to offer another way in, such as an emailed code. Single sign-on goes past it. |
| `onCreatePasskey`                  | `() => Promise<void>`                                             | none                            | Create the passkey, for `credential: "passkey"`. Called from the button's own press, which is what lets a browser open its passkey sheet. Throw to show a message and offer the button again.                                                                                            |
| `onResendConfirmation`             | `(email) => Promise<void>`                                        | none                            | Send the confirmation again. Adds the button that asks for it.                                                                                                                                                                                                                           |
| `onSignUp`                         | `(account: { name, email }, method: "Email" \| provider) => void` | none                            | Called once the account is ready: created, confirmed when that was asked for, and past the passkey step when there is one. Go on to your app from here.                                                                                                                                  |
| `onSignIn`, `onTerms`, `onPrivacy` | `() => void`                                                      | none                            | Open your sign in, terms and privacy policy. Without them the links only announce themselves.                                                                                                                                                                                            |
| `labels`                           | `Partial<SignupFormLabels>`                                       | English                         | Every word the block draws or announces: `region`, `title`, `intro`, the field names and errors, `strength`, the confirmation and done steps. See `SignupFormLabels`.                                                                                                                    |

## Handlers

The handlers follow `@/lib/auth-flow`, shared by the sign-in blocks:

- The last step shows "Start over" only while the block is a simulation. With a handler it is where a person waits for your `onSignUp` to take them on.
- Without `onSubmit` or `onProvider` the block is a simulation. With one it runs your auth, and the single sign-on row shows only when `onProvider` is there: nothing is simulated beside a real handler.
- A handler throws an `Error` to refuse; the block shows its message.
- With `credential: "passkey"` the step after the form, or after the code, offers "Create a passkey" beside "Not now". `onSignUp` is called after it either way, and the last step says whether a passkey was added. A live block shows the step only when `onCreatePasskey` is there.
- `{ confirmEmail: "link" }` opens a step that says where the link went. `{ confirmEmail: "code" }` opens a six digit field and calls `onConfirmCode`. Both offer "Use a different email", which returns to the form with the details kept.

## Notes

- Fields: full name (2+ characters), email (pattern check), password (8+ characters, strength scored 1 to 4 on length, mixed case and digits or symbols). Errors appear on blur once a field has a value, or for every field on submit, and focus moves to the first invalid field.
- The confirmation and done steps' headings receive focus; status changes are announced through a polite live region. The password feedback line is wired with `aria-describedby` and becomes `role="alert"` on error.
- Motion: steps cross-fade sideways with a small blur and the card height springs between steps. Under reduced motion the steps only fade and the height jumps.
- The simulation shows sample copy for MyRoomie: the section's accessible name is "Create a MyRoomie account" and the intro reads "Find a room or a flatmate". Once a handler is passed, the defaults are neutral: "Create an account" and "Enter your details to get started." Set `labels.region` and `labels.intro` for your product. The done step says a confirmation was sent (`labels.readyBefore`); reword it when your flow sends none. The Google mark keeps its four colours; the other provider marks take the text colour.
- Reads `--surface`, `--line`, `--ink` and the button, input, checkbox and password field tokens. The strength meter fills red, orange, accent and green for scores 1 to 4.
