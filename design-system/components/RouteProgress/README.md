# RouteProgress

A two-pixel bar at the top of the window that creeps while a route change is pending, then completes and fades, so no click looks ignored.

## When to use

- App-wide feedback for client-side navigation that can take longer than a blink: a dynamic route without a `loading.js`, a slow data fetch before the next page renders.
- Once per app, near the root layout. Use `position: "absolute"` inside a positioned panel that loads on its own.
- Not for a task with a known share complete; use `Progress`. Not for a loading area inside the page; use `Skeleton` or `LoadingState`.

## Usage

```js
const { RouteProgress } = window.Iris

h(RouteProgress, { pending: isNavigating })
```

### Wiring it to Next.js

The bar is controlled; it takes no router dependency. In the App Router there are no router events, so collect the pending state from the two places a navigation starts:

- Programmatic navigation: run `router.push(href)` inside `startTransition` from `useTransition`; `isPending` is true until the next route has rendered.
- Links: `useLinkStatus()` from `next/link` reports `{ pending }` only inside a descendant of a `<Link>`. Render a small child component in each link that adds itself to a shared count (a context) while its `pending` is true.

Pass `pending={isPending || pendingLinks > 0}` to the one `RouteProgress` in your root layout. A prefetched route skips the pending phase, so the bar only shows when the wait is real.

## Props

| Prop         | Type                                  | Default                                    | Description                                                                                      |
| ------------ | ------------------------------------- | ------------------------------------------ | ------------------------------------------------------------------------------------------------ |
| `pending`    | `boolean`                             | required                                   | A route change is under way. The bar creeps while true, completes and fades when it turns false. |
| `label`      | `string`                              | `"Loading the next page"`                  | Accessible name while the bar shows.                                                             |
| `valueTexts` | `{ loading: string; loaded: string }` | `{ loading: "Loading", loaded: "Loaded" }` | `aria-valuetext` while pending and while completing.                                             |
| `position`   | `"fixed" \| "absolute"`               | `"fixed"`                                  | `fixed` pins it to the top of the window; `absolute` to the nearest positioned ancestor.         |
| `className`  | `string`                              | —                                          | Extra classes, such as a different `z-index`.                                                    |

## Notes

- Accessibility: while it shows, the bar is a `role="progressbar"` with the label and `aria-valuetext` "Loading", then "Loaded" as it completes (`valueTexts`); it has no value, since the length of a navigation is unknown. Idle, it is `aria-hidden` and has no role.
- Motion: it creeps quickly to 40%, slows toward 85% over 2.4s and waits there; finishing runs it to the end and fades it out. Under reduced motion it is a still, full-width bar while pending and disappears at once. A bar that is already pending on its first render (as on the server) starts at 85%, so server and client output match.
- Reads `--accent`. It sits at `z-index` 70 and never takes pointer events.
