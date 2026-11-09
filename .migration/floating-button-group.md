# floating-button-group

2026-11-09, transformation engine. Migrated its side tooltips to `@base-ui/react/tooltip`; the FloatingButtonGroup card matches its baseline; delay, instant hand-over between neighbours and close probed in the browser.

## Changed

- `src/registry/components/floating-button-group/floating-button-group.tsx`: `import { Tooltip as TooltipPrimitive } from '@base-ui/react/tooltip'`. `SideTip`: `Trigger asChild` → `Trigger render={children}`; `Content` → `Portal > Positioner (isolate z-90, side, sideOffset 10, collisionPadding 12) > Popup`; `Root disableHoverablePopup` replaces the provider's `disableHoverableContent`. The vertical group's `Provider delayDuration={250} skipDelayDuration={300}` → `Provider delay={250} timeout={300}` (Base UI's provider opens a neighbour instantly within the timeout and marks the popup `data-instant="delay"`). `sideTipClass`: `--radix-tooltip-content-transform-origin` → `--transform-origin`, `data-[state$=-open]:starting:*` → `data-starting-style:*`, `data-[state=closed]:*` → `data-ending-style:*`, `animate-floating-button-group-tip-exit` dropped, `z-90` moved to the Positioner.
- `src/styles/animations.css`: removed the no-op `floating-button-group-tip-exit` keyframe and token.

Leftover scan: `grep -n "radix-ui\|@radix-ui" src/registry/components/floating-button-group/floating-button-group.tsx` → clean.

## Left alone

- The top/bottom tips use the library `Tooltip` (see `tooltip.md`); the tray, highlight and press mechanics are untouched.

## Behavior changes

- Base UI's tooltip popup carries no `role="tooltip"` and does not set `aria-describedby` on the trigger; each button keeps its own `aria-label`, so its name is unchanged for assistive tech (the tip's shortcut hint was already visual only).
- Instant hand-over between neighbours is now Base UI's provider `timeout` (300ms) instead of Radix's skip delay; visually the same.

## Verify by hand

1. FloatingButtonGroup card, vertical rail: rest on "Move": after ~250ms the tip slides 3px out from the rail; move to "Text": it swaps at once.
2. Leave the rail: the tip fades in ~100ms; return within that time: it fades back in from where it was.
3. Horizontal tray: rest on an icon-only button: the library tooltip opens above with the shortcut hint.
4. Press and drag across the tray: the highlight follows and tips stay closed while pressing.
