# spotlight-tour

2026-11-09, transformation engine. Migrated to `@base-ui/react/dialog`; the SpotlightTour card matches its visual baseline; initial focus on Next, ← → stepping and Escape probed in the browser.

## Changed

- `src/registry/blocks/spotlight-tour/spotlight-tour.tsx`: `import { Dialog as DialogPrimitive } from '@base-ui/react/dialog'`. `Overlay asChild <svg>` → `Backdrop render={<svg …/>}` with the mask as children (Base UI adds `role="presentation"` to the svg); `Content` → `Popup` with `ref`, `onKeyDown`, classes and style unchanged; `onOpenAutoFocus` → `initialFocus={() => card.current?.querySelector('[data-tour-next]') ?? null}` (null falls back to Base UI's first tab stop); the `aria-describedby={undefined}` override is gone; `Close asChild` → `render={<Button …/>}`.

Leftover scan: `grep -n "radix-ui\|@radix-ui" src/registry/blocks/spotlight-tour/spotlight-tour.tsx` → clean.

## Left alone

- The cutout measurement, card placement and step logic are unchanged.
- `design-system/components/SpotlightTour/preview.html`: nothing Radix-specific.

## Behavior changes

- A press outside the card (on the dimmed page) closes the tour, as with Radix's modal dialog; Base UI's internal backdrop blocks the press from reaching the page.
- Focus return after Escape uses Base UI's default (trigger with a ring after keyboard).

## Verify by hand

1. SpotlightTour card: the tour is open on step 2 with "Next" focused; press →: step 3, "Done" focused; ←: back.
2. The cutout and its accent frame glide between targets; the card sits under the cutout, or above it near the bottom edge.
3. Press Escape: the tour closes; Tab stays within the card while it is open.
4. "Done" on the last step closes it and calls `onFinish`.
