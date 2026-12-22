# ResetPassword

The page a password reset link opens: a new password with its strength, then the way back to sign in. It runs as a simulation until you pass it `onSubmit`.

## When to use

- The page your reset email links to, after "Forgot password?" in `SignIn`.
- When the link can be stale: `expired` says so and points back to sign in.
- Not for changing a password while signed in, where the current password is asked for too.

## Usage

```js
const { ResetPassword } = window.Iris

const token = new URLSearchParams(location.search).get('token')

h(ResetPassword, {
  expired: !token,
  onSubmit: (password) => api.resetPassword(token, password), // throw an Error to show its message
  onSignIn: () => router.push('/sign-in'),
})
```

## Props

| Prop               | Type                            | Default   | Description                                                                                                                |
| ------------------ | ------------------------------- | --------- | -------------------------------------------------------------------------------------------------------------------------- |
| `onSubmit`         | `(password) => Promise<void>`   | simulated | Store the new password. Throw an `Error` to show its message under the field.                                              |
| `expired`          | `boolean`                       | `false`   | The link no longer works: the block says so, with the way back to sign in.                                                 |
| `onSignIn`         | `() => void`                    | none      | Open your sign in, once the password is changed or to ask for a new link. Without it the buttons only announce themselves. |
| `minLength`        | `number`                        | `8`       | The shortest password the form accepts.                                                                                    |
| `strengthRules`    | `PasswordRule[]`                | –         | The strength meter's rules: other requirements, or the built-in ones with translated labels (`createPasswordRules`).       |
| `strengthMessages` | `PasswordStrengthMessagesInput` | –         | The strength meter's words, translated or reworded.                                                                        |
| `labels`           | `Partial<ResetPasswordLabels>`  | English   | Every word the block draws or announces. See `ResetPasswordLabels`.                                                        |

## Notes

- The field is `PasswordStrength`: a meter, a strength word and the rule checklist. The form refuses an empty password and one shorter than `minLength`; anything stricter is your server's to refuse, by throwing from `onSubmit`.
- The handler follows `@/lib/auth-flow`, as the sign-in blocks do.
- After the change the heading takes focus and the status is announced politely.
- Motion: the form and the confirmation cross over with a small rise and blur. Reduced motion keeps only the fade.
