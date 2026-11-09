# hover-card

2026-11-09, transformation engine. Migrated to `@base-ui/react/popover` (the Radix code was Popover, not HoverCard); the HoverCard and SourceCitations cards match their baselines; hover open, warm switch between triggers, travel into the card, Escape dismissal and focus hold probed in the browser.

## Changed

- `src/registry/components/hover-card/hover-card.tsx`: `import { Popover as PopoverPrimitive } from '@base-ui/react/popover'`. `Popover.Anchor asChild` is gone: the trigger child gets the hover, press and focus handlers plus `aria-describedby`/`data-hover-card` merged in through `useRender` (`@base-ui/react/use-render`), and the `Positioner` takes it as `anchor={triggerRef}` (ref type widened to `HTMLElement`). `Portal forceMount` + `Content forceMount asChild` → `Portal keepMounted` > `Positioner (isolate z-60, side, align, sideOffset 8, collisionPadding 12, hidden={false})` > `Popup render={<Surface/>}` with `initialFocus={false}`/`finalFocus={false}` (the Radix handlers only prevented default). `onEscapeKeyDown` and `onInteractOutside` moved to the root's `onOpenChange(open, details)`: `escape-key` sets the dismissed flag, an `outside-press` whose target is inside the trigger is cancelled (`details.cancel()`), everything else hides. The `Positioner` gets `hidden={false}` because `Surface` fades on Motion values that Base UI cannot see (`getAnimations()` is empty), so Base UI would otherwise hide the layer the moment the card closes; the presence animation removes it, as before. Surface classes: `max-w-[min(18.5rem,var(--available-width,…))]`, `origin-(--transform-origin)`; `z-60` moved to the Positioner.

Leftover scan: `grep -n "radix-ui\|@radix-ui" src/registry/components/hover-card/hover-card.tsx` → clean.

## Left alone

- `src/registry/components/source-citations/source-citations.tsx`: consumes `HoverCard` with its own props only; unchanged.
- `design-system/components/HoverCard/preview.html`: passes nothing Radix-specific.

## Behavior changes

- Base UI marks the closed positioner `pointer-events: none` (its `inert` style) during the exit, which matches the previous `data-[state=closed]` intent.
- The `Popup` is `role="tooltip"` as before; Base UI no longer adds `data-state` to the trigger (the component's own `data-hover-card` is unchanged).

## Verify by hand

1. HoverCard card: rest on "@Stelios Antoniou" for half a second: the card grows 4px up from the trigger and fades in; move straight to the other mention: the first fades out while the second appears at once without travel.
2. Move the pointer down into an open card: it stays; leave the card: it closes after ~140ms; come back within 300ms: it reopens almost at once.
3. Press Escape while a card is open: it closes and stays closed while the pointer rests on the trigger; leave and return: it opens again after the delay.
4. Tab to a mention: the card opens on focus and stays while focused; Tab away: it closes. On touch, a tap toggles it.
