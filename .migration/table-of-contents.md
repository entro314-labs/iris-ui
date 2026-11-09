# table-of-contents

2026-11-09, transformation engine. Migrated to `@base-ui/react/popover` (the minimap's list); hover open, click-open, outside press and Escape probed in the browser. The TableOfContents visual check differs only by 10px of page height from body text metrics, the pre-existing typography drift seen on untouched cards.

## Changed

- `src/registry/components/table-of-contents/table-of-contents.tsx`: `import { Popover as PopoverPrimitive } from '@base-ui/react/popover'`. `Popover.Anchor asChild` around the dashes button is gone; the button renders plainly and the `Positioner` takes `anchor={trigger}`. `Content` → `Portal > Positioner (isolate z-60, side left, align start, sideOffset -48, collisionPadding 12) > Popup` with `initialFocus={() => { if (!hovered.current) focusEntry(); return false }}` (hover leaves focus alone, a click or key moves it into the list). `onInteractOutside` on the trigger → the root's `onOpenChange`: an `outside-press` inside the trigger is cancelled so the button's own click decides. Classes: `max-h-[min(50dvh,var(--available-height))]`, `starting:translate-x-2 starting:opacity-0` → `data-starting-style:translate-x-2 data-starting-style:opacity-0`. The button's own `data-state` attribute (set by the component) is unchanged.

Leftover scan: `grep -n "radix-ui\|@radix-ui" src/registry/components/table-of-contents/table-of-contents.tsx` → clean (`data-[state=open]:opacity-0` on the dashes button targets the component's own attribute).

## Left alone

- The list variant, the folded `<details>` and the scroll-spy: not Radix.

## Behavior changes

- No exit transition was added: the list still leaves at once (Base UI finds no animation and unmounts immediately, as Radix did).
- The list still covers the dashes (`sideOffset -48`), so a click on that spot hits a list entry, exactly as before.

## Verify by hand

1. TableOfContents card, minimap: rest on the dashes: the list slides in 8px from the right over them, focus does not move.
2. Leave to the article: the list closes after ~150ms; cross the gap back into the list: it stays.
3. Tab to the dashes and press Enter: the list opens with the current entry focused; Escape closes it and the dashes ring.
4. Click an entry: the article scrolls there, the list closes, the address gains the hash.
