# tooltip

2026-11-09, transformation engine. Migrated to `@base-ui/react/tooltip`; the Tooltip card matches its visual baseline.

## Changed

- `src/registry/components/tooltip/tooltip.tsx`: `import { Tooltip as TooltipPrimitive } from '@base-ui/react/tooltip'`. The per-instance `Provider` is gone (it only carried `delayDuration`/`skipDelayDuration`); the open delay now sits on the Trigger as `delay={isWarm ? 0 : DELAY}`. The module-level warmth store (skip window shared across every tooltip on the page) stays, since each Tooltip is its own root. `Trigger asChild` → `Trigger render={children}`. `Content` became `Portal > Positioner (isolate z-90, side, sideOffset 8, collisionPadding 12) > Popup`. Classes: `origin-(--radix-tooltip-content-transform-origin)` → `origin-(--transform-origin)`; `starting:data-[state$=-open]:*` → `data-starting-style:*`; `data-[state=closed]:*` → `data-ending-style:*`; `data-[state=closed]:animate-tooltip-exit` dropped. The project's own instant flag was renamed from `data-instant` to `data-warm` because Base UI sets its own `data-instant` on the Popup.
- `design-system/components/Tooltip/preview.html`: the demo's hover simulation dispatched a `pointermove`; Base UI opens on `mouseenter`/`mousemove`, so it now dispatches `pointerenter`, `mouseenter` and `mousemove`.
- `src/styles/animations.css`: removed the no-op `tooltip-exit` keyframe and `--animate-tooltip-exit`.

Leftover scan: `grep -n "radix-ui\|@radix-ui" src/registry/components/tooltip/tooltip.tsx` → clean.

## Left alone

- `src/registry/components/floating-button-group/floating-button-group.tsx`: has its own Radix tooltip for the side tips; separate report.
- `src/registry/components/chip-row/chip-row.tsx`: consumes `Tooltip` with a `Badge` child; no call-site change needed. Its visual check fails on page height, as do `Badge` and `Avatar`, which this migration does not touch: pre-existing baseline drift, not from this change.

## Behavior changes

- Base UI's tooltip popup has no `role="tooltip"` and the trigger gets no `aria-describedby`; the tooltip is visual only, so triggers must carry their own accessible name (the Tooltip card and ChipRow do).

- Radix `skipDelayDuration={0}` had no Base UI equivalent needed: the warmth store already handles the skip window. Base UI's own `data-instant` now also appears on the Popup (`focus`, `dismiss`): unstyled, so no visual effect.
- A trigger that is not a `<button>` (chip-row's Badge span) still works: the Base UI tooltip trigger does not use button semantics.
- Hover close delay is Base UI's default `closeDelay` 0, as before (Radix closed on leave immediately).
- A `Button` wrapped in `Tooltip` now press-scales while the tooltip is closed: Radix always put `data-state` on tooltip triggers, which held Button's no-scale guard; Base UI marks the trigger only while open (`data-popup-open`). The tooltip closes on press, so nothing measures a scaled anchor; it is a feel change only.

## Verify by hand

1. Tooltip card: rest on "Bold"; after ~250ms the bubble rises 3px into place. Move straight to "Insert wikilink": it opens at once, fading only (no travel).
2. Leave and return within ~100ms: the fade-out reverses instead of restarting.
3. Tab to a control: the tooltip opens on focus; press Escape: it closes.
4. Change the content string while open (ChipRow "+N" when resizing): the bubble springs to the new size and the text crossfades.
