# ProfileCard

A person's card with a large picture, name and role, handle and presence, and a contact button, which leans toward a mouse pointer with a glare that follows it.

## When to use

- Team and about pages, a speaker or contributor spotlight, a reviewer's card beside their work.
- Where one person is the subject and a little delight fits; in dense product UI use `Avatar` with a name, or `HoverCard` for a quick look on hover.
- Not for a content summary with a quick look; use `Card`.

## Usage

```js
const { ProfileCard } = window.Iris

h(ProfileCard, {
  name: 'Katerina Vlachou',
  role: 'Product lead',
  handle: 'katerina',
  status: 'online',
  onContact: () => openMail('katerina@studio.example'),
})
```

## Props

| Prop           | Type                    | Default     | Description                                                                                           |
| -------------- | ----------------------- | ----------- | ----------------------------------------------------------------------------------------------------- |
| `name`         | `string`                | —           | Required. The person's full name, the card's heading.                                                 |
| `role`         | `string`                | —           | What they do, under the name.                                                                         |
| `handle`       | `string`                | —           | Shown with an @ in the footer.                                                                        |
| `status`       | `"online" \| "offline"` | —           | Presence: a word with a dot in the footer, and a dot on the initials.                                 |
| `photo`        | `string`                | —           | A portrait that fills a 4:5 picture. Without one, a 4:3 picture shows the person's initials.          |
| `contactLabel` | `string`                | `"Contact"` | Label of the contact button; assistive technology hears "Contact Katerina Vlachou".                   |
| `onContact`    | `() => void`            | —           | Called by the contact button. The button shows only when this is set.                                 |
| `tilt`         | `boolean`               | `true`      | Leans the card toward a mouse pointer with a moving glare, foil and shade.                            |
| …`div` props   |                         |             | `className`, `style`, `aria-*`. The card is 320px wide by default and never wider than its container. |

## Notes

- Tilt follows a mouse only: touch and pen leave the card flat, and so does reduced motion, where the glare, foil and shade are not drawn at all.
- The lean, portrait shift and light all ride one gentle spring, so the card settles back without overshoot when the pointer leaves.
- The heading is an `h3`; the initials are decorative (`aria-hidden`), as is the portrait, whose subject is the name beside it. Presence is a word, never the dot alone.
- Reads `surface` (frame), `canvas` (picture), `ink`/`ink-2`, `green`/`ink-3` (presence), `series-1`–`series-3` (foil, mixed with transparency), `scrim-soft` (shade) and a glare mixed from `surface` in light and `ink` in dark. Uses `Avatar` and `Button`.
