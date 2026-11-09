# model-picker

2026-11-09, transformation engine. Migrated to `@base-ui/react/popover`; open, search, pick and focus return probed in the browser. The ModelPicker visual check differs only in the tag chips and footer caption text metrics, the pre-existing typography drift also seen on the untouched Badge card.

## Changed

- `src/registry/components/model-picker/model-picker.tsx`: `import { Popover as PopoverPrimitive } from '@base-ui/react/popover'`. `Content` → `Portal > Positioner (isolate z-1000, align start, sideOffset 6, collisionPadding 12) > Popup finalFocus={pointerFocus.content.finalFocus}`. Classes: `origin-(--transform-origin)`, `data-[state=closed]:animate-select-out` → `data-closed:animate-select-out` (same for the reduced-motion fade); trigger `data-[state=open]:*` → `data-popup-open:*` and chevron `group-data-popup-open/model:`.

Leftover scan: `grep -n "radix-ui\|@radix-ui" src/registry/components/model-picker/model-picker.tsx` → clean.

## Left alone

- The search field (`autoFocus`, combobox semantics), the list and the compare table: the component's own.
- `src/styles/animations.css` `select-*` keyframes: still used.

## Behavior changes

- Initial focus is Base UI's default (first tab stop: the search field, which also has `autoFocus`), the same place Radix landed.

## Verify by hand

1. ModelPicker card: press Escape, click the trigger: the panel grows from the trigger edge and the search field has the caret.
2. Type "deep": the list narrows to one model; click it: the panel closes, the trigger shows "Deep 2" and has focus without a ring.
3. Open with Enter on the trigger, Down/Up move the highlight, Enter picks and the trigger rings.
4. Compare: the table replaces the list with the Back button focused; a model name in the table picks it.
