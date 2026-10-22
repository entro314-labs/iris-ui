# ContactSection

A contact page section in three forms: a validated message form that morphs into a confirmation, a list of support channels with a detail pane, or office cards with live local times and open status.

## When to use
- A contact or support page where people choose how to reach you.
- `form` to collect a message with a topic; `channels` to route people to chat, email, sales or community; `offices` to show where and when your team is reachable.
- Not for a sign up or lead form with many fields: build it from `Input` and friends, or use `SignupForm`.
- Not for in-app help; use a `Popover` or `Drawer` with your support widget.

## Usage
```js
const { ContactSection } = window.Arcade;

h(ContactSection, {
  variant: 'form',
  title: 'Talk to the Arcade team',
  description: 'Questions about plans, a security review, or an integration you need.',
  topics: ['Sales', 'Support', 'Security', 'Partnerships'],
  onSubmit: async ({ name, email, topic, message }) => { await api.contact({ name, email, topic, message }); },
});

h(ContactSection, {
  variant: 'offices',
  offices: [{ city: 'Lisbon', timeZone: 'Europe/Lisbon', address: ['Rua do Exemplo 10', '1000-000 Lisboa'], email: 'lisbon@example.com', hours: [9, 18] }],
});
```

## Props
| Prop | Type | Default | Description |
|---|---|---|---|
| `variant` | `"form" \| "channels" \| "offices"` | `"form"` | Which layout to show. |
| `title` / `description` | `string` | per variant | Heading and supporting text; each variant has its own sample copy. |
| `topics` | `string[]` | Sales, Support, Partnerships, Press | Topic chips in the form. |
| `onSubmit` | `(message: { name, email, topic, message }) => void \| Promise<void>` | none | Called with a valid message. Reject to keep the form and show an error; resolve to show the confirmation. |
| `channels` | `ContactChannel[]` | 4 sample channels | `{ value, label, meta, icon?, detail: ReactNode }`; `detail` fills the pane when selected. |
| `channel` / `defaultChannel` / `onChannelChange` | `string` | first channel | Selected channel (controlled / uncontrolled). |
| `offices` | `ContactOffice[]` | 3 sample offices | `{ city, timeZone (IANA), address: string[], email?, hours?: [open, close] }`; hours default to 9 to 18 local time, weekdays. |
| `className` | `string` | none | Extra class on the section. |

## Notes
- The message has a 500 character limit with a live counter; name, email and message are validated on submit and focus moves to the first problem.
- Pass your own `channels` before using the `channels` variant: the default chat channel shows a sample agent portrait from `/media/people/`, which is not shipped with Arcade (the avatar falls back to initials, with a failed request in the console).
- Office times refresh every 15 seconds and show Open or Closed from each office's own time zone.
- Reduced motion removes the morph between the form and the confirmation.

Source: arc-library `registry/blocks/contact-section`
