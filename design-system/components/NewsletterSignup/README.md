# NewsletterSignup

An email signup framed by a stack of recent issues; subscribing drops the next issue, addressed to the new reader, onto the front of the stack and ticks the reader count up by one.

## When to use
- A newsletter or release-notes signup section on a blog, docs or landing page.
- `inline` as a page section beside the stack; `card` as a self-contained card with the stack in a tray on top.
- Not for a one-field signup inside a footer: use `SiteFooter` with `newsletter`.
- Not for account creation: use `SignupForm`.

## Usage
```js
const { NewsletterSignup } = window.Arcade;

h(NewsletterSignup, {
  variant: 'inline',
  title: 'Five minutes on building with AI, every Friday',
  description: 'Three links and one short essay.',
  readers: { count: 8420, faces: [] },
  publication: {
    name: 'Arcade Notes',
    upcoming: { number: 42, date: 'Friday, October 23', subject: 'Prompts that hold up after the demo', stories: [{ title: 'Reusable prompts', image: '/thumbs/1.png', minutes: 5 }] },
    recent: [/* newest first; the first three form the stack */],
  },
  onSubscribe: (email) => api.subscribe(email), // reject to show an error and keep the email
});
```

## Props
| Prop | Type | Default | Description |
|---|---|---|---|
| `variant` | `"inline" \| "card"` | `"inline"` | Copy and form beside the stack, or a card with the stack on top. |
| `title` / `description` | `string` | per variant | Heading and supporting text. |
| `placeholder` | `string` | `"you@company.com"` | Email field placeholder. |
| `buttonLabel` | `string` | `"Subscribe"` | Submit label. |
| `privacyNote` | `ReactNode` | sample line | Short line under the form about frequency and privacy. |
| `privacyLink` | `{ label, href } \| null` | Privacy policy | Link after the note. `null` hides it. |
| `readers` | `{ count, faces: string[] } \| null` | 12,480 with 3 faces | Reader count and up to three face URLs. `null` hides it. |
| `publication` | `NewsletterPublication \| null` | "Margins" sample | `{ name, upcoming: Issue, recent: Issue[] }`, where an issue is `{ number, date, subject, stories: { title, image, minutes }[] }` (up to three stories, square thumbnails). `null` gives a form without the stack. |
| `onSubscribe` | `(email: string) => void \| Promise<void>` | none | Called with a valid, trimmed email. Reject to show an error; resolve to show success. |
| `className` | `string` | none | Extra class. |

## Notes
- Pass your own `publication` and `readers`: the defaults use story thumbnails and reader faces from `/media/`, which are not shipped with Arcade. The preview uses inline `data:` SVG thumbnails and `faces: []`.
- Validation messages: an empty field asks for an address, a malformed one asks for "name@company.com", a rejected `onSubscribe` keeps the email and asks to try again. The field shakes on error unless reduced motion is on.
- On success focus moves to the "Use a different email" button, the confirmation names the address for screen readers, and the reader line adds ", including you".

Source: arc-library `registry/blocks/newsletter-signup`
