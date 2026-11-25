# Waitlist

A card that takes an email for a waitlist and confirms it: for a product that is not open to everyone yet. It runs as a simulation until you pass it `onJoin`.

## When to use

- The page a closed sign up sends people to, while accounts are by invitation.
- A launch page, where an address is all you ask for.
- Not for the invitation itself: the link you email opens your sign up (`SignupForm` with `email`, or `SignIn`).

## Usage

```js
const { Waitlist } = window.Iris

h(Waitlist, {
  onJoin: (email) => api.joinWaitlist(email), // throw an Error to show its message
  onSignIn: () => router.push('/sign-in'),
})
```

## Props

| Prop       | Type                       | Default   | Description                                                                          |
| ---------- | -------------------------- | --------- | ------------------------------------------------------------------------------------ |
| `onJoin`   | `(email) => Promise<void>` | simulated | Add the address to your list. Throw an `Error` to show its message under the field.  |
| `onSignIn` | `() => void`               | none      | Open your sign in. Adds "Already have an account? Sign in" under the card's content. |
| `labels`   | `Partial<WaitlistLabels>`  | English   | Every word the block draws or announces. See `WaitlistLabels`.                       |

## Notes

- The form refuses an empty field and anything that is not a full address before it calls `onJoin`.
- The confirmation names the address that joined. Answer the same from `onJoin` whether the address is new or already known, so the page does not say which addresses you hold.
- The handler follows `@/lib/auth-flow`, as the sign-in blocks do.
- After joining, the heading takes focus and the status is announced politely.
- Motion: the form and the confirmation cross over with a small rise and blur. Reduced motion keeps only the fade.
