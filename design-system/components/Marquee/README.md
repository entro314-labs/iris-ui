# Marquee

A row of any content travelling sideways in a seamless loop, either way, holding on hover, fading into its edges, and standing still with the items wrapped under reduced motion.

## When to use

- Social proof and breadth: product names, testimonials, integrations, release headlines.
- Content that is fine to skim; every item is also in the page for screen readers.
- Not for content people must read or act on in order; use a list or `Carousel`. For brand marks with a title and a Pause control, use the `LogoMarquee` block, which runs on this.

## Usage

```js
const { Marquee, Badge } = window.Iris

h(
  Marquee,
  { duration: 30, gap: 10, 'aria-label': 'Products' },
  products.map((name) => h(Badge, { key: name }, name)),
)
```

## Props

| Prop           | Type                | Default  | Description                                                    |
| -------------- | ------------------- | -------- | -------------------------------------------------------------- |
| `children`     | `ReactNode`         | –        | One run of the content; it is repeated once to close the loop. |
| `duration`     | `number`            | `40`     | Seconds per loop.                                              |
| `direction`    | `"left" \| "right"` | `"left"` | Travel direction.                                              |
| `pauseOnHover` | `boolean`           | `true`   | Holds the row under the pointer.                               |
| `paused`       | `boolean`           | `false`  | Stops the row, for a Pause control nearby.                     |
| `fade`         | `boolean`           | `true`   | Fades the row into both edges.                                 |
| `gap`          | `number`            | `56`     | Space after each item, in px.                                  |

## Notes

- The repeated run is `aria-hidden` and `inert`, so screen readers and the keyboard meet each item once.
- Reduced motion stops the row, drops the repeat and wraps the items centred, with 20px between rows.
- Moving content should have a way to stop it: hover holds it, and `paused` lets you add a Pause button as `LogoMarquee` does. Keyframes `marquee-travel` live in the foundation's `animations.css`.
