# cascader

2026-11-09, transformation engine. Migrated to `@base-ui/react/popover`; the Cascader card matches its baseline; open, keyboard travel across columns, Escape and option clicks probed in the browser.

## Changed

- `src/registry/components/cascader/cascader.tsx`: `import { Popover as PopoverPrimitive } from '@base-ui/react/popover'`. `Content` → `Portal > Positioner (isolate z-1000, align start, sideOffset 4, collisionPadding 12) > Popup`; `onOpenAutoFocus` → `Popup initialFocus={() => { focusOption(…); return false }}` (focus goes to the chosen option, else the first); `onCloseAutoFocus={pointerFocus.content.onCloseAutoFocus}` → `finalFocus={pointerFocus.content.finalFocus}`. Classes: `origin-(--transform-origin)`, `data-[state=closed]:animate-select-out` → `data-closed:animate-select-out` (same for the reduced-motion fade), column `max-h-[min(288px,var(--available-height))]`; trigger `data-[state=open]:*` → `data-popup-open:*` and the chevron `group-data-popup-open/cascader:`.

Leftover scan: `grep -n "radix-ui\|@radix-ui" src/registry/components/cascader/cascader.tsx` → clean.

## Left alone

- The column `motion.div`s, option rows and the arrow-key logic: the component's own.
- `src/styles/animations.css` `select-*` keyframes: still used here, by select and by model-picker.

## Behavior changes

- None observed: the panel is keyframe-animated on `data-open`/`data-closed`, and Base UI keeps it mounted until `select-out` ends, as Radix did.

## Verify by hand

1. Cascader card: press Escape on the open panel, then click the trigger: the panel grows from the trigger edge and the chosen (or first) option has focus without a ring.
2. Down/Up move within a column, Right opens the next column with its first option focused, Left goes back.
3. Escape closes and the trigger has focus with a ring; click a leaf: the path shows in the trigger and it has focus without a ring.
