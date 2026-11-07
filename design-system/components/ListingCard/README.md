# ListingCard

A rental listing: a photo strip to swipe or step through, rent per month, area, rooms and move-in date, a compatibility match, and save and compare toggles; the title opens the listing from anywhere on the card.

## When to use

- Search results and saved lists of rooms, flats and studios, in a grid or a row.
- Beside `CompatibilityScore`, when a match explains why a listing is shown.
- Not for a listing's own page; compose `Carousel`, `CompatibilityScore` and the details there. Not for non-rental records; use `Card`.

## Usage

```js
const { ListingCard } = window.Iris

h(ListingCard, {
  title: 'Bright double room in Pangrati',
  location: 'Pangrati, Athens',
  price: 420,
  area: 14,
  rooms: 3,
  availableFrom: '2026-11-01',
  photos: [{ src: '/rooms/pangrati-1.jpg', alt: 'The room with its window and bed' }],
  match: 84,
  status: { label: 'verified', tone: 'success' },
  href: '/listings/pangrati-double',
  saved,
  onSavedChange: setSaved,
})
```

## Props

| Prop                            | Type                                                 | Default                 | Description                                            |
| ------------------------------- | ---------------------------------------------------- | ----------------------- | ------------------------------------------------------ |
| `title` / `location`            | `string`                                             | –                       | The listing's name and its neighbourhood and city.     |
| `price` / `currency` / `period` | `number` / `string` / `"month" \| "week" \| "night"` | – / `"EUR"` / `"month"` | Rent per period, formatted for `locale`.               |
| `area` / `rooms`                | `number`                                             | –                       | Square metres and bedrooms.                            |
| `availableFrom`                 | `string`                                             | –                       | Move-in day as `YYYY-MM-DD`, shown as "From 1 Nov".    |
| `photos`                        | `{ src, alt }[]`                                     | –                       | The strip, first photo first.                          |
| `match`                         | `number`                                             | –                       | 0–100; shows "84 % match", green from 80.              |
| `status`                        | `{ label, tone? }`                                   | –                       | A state word beside the title, on a `Badge`.           |
| `href` / `onOpen`               | `string` / `(event) => void`                         | –                       | Makes the title a link whose hit area covers the card. |
| `saved` / `onSavedChange`       | `boolean` / `(saved) => void`                        | –                       | Shows the heart toggle.                                |
| `compared` / `onComparedChange` | `boolean` / `(compared) => void`                     | –                       | Shows the Compare toggle.                              |
| `locale`                        | `string`                                             | `"en-GB"`               | Formats the rent and the date.                         |

## Notes

- The photo strip scrolls with native snap, so it swipes on touch; the arrow buttons appear on hover or keyboard focus and step one photo, smoothly unless reduced motion is on. Dots under the photos show the position and are decoration; each photo is named "2 of 3".
- The card is the `card` radius on `shadow-card`. Save and Compare sit above the stretched title link, so they never open the listing; Compare uses the pressed tint while on.
- A lighter strip than `Carousel` on purpose: a card holds one photo at a time and has no room for a controls row.
