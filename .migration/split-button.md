# split-button

2026-11-09, transformation engine. Migrated its menu to `@base-ui/react/menu`; the SplitButton card matches its baseline; open and pick probed in the browser.

## Changed

- `src/registry/components/split-button/split-button.tsx`: `import { Menu as MenuPrimitive } from '@base-ui/react/menu'`. `Content` → `Portal > Positioner (isolate z-60, sideOffset 4, align end, collisionPadding 12) > Popup`; `loop` dropped; `onCloseAutoFocus` → `Popup finalFocus={pointerFocus.content.finalFocus}` (opener: the chevron trigger); `Item onSelect` → `onClick`. Classes: `triggerClass` `data-[state=open]:` → `data-popup-open:`, chevron `group-data-[state=open]/trig:` → `group-data-popup-open/trig:`; `menuClass` vars → `--available-width`/`--transform-origin`, `data-[state=open]:starting:*` → `data-starting-style:*`, `data-[state=closed]:*` → `data-ending-style:*` + `data-closed:pointer-events-none`, `animate-split-button-menu-exit` dropped, `outline-none` added; `itemClass` stagger `group-data-[state=open]/menu:starting:*` → `group-data-starting-style/menu:*`.
- `src/styles/animations.css`: removed the no-op `split-button-menu-exit` keyframe and token (this commit also removes `button-group-menu-exit`, see `button-group.md`).

Leftover scan: `grep -n "radix-ui\|@radix-ui" src/registry/components/split-button/split-button.tsx` → clean.

## Left alone

- The primary half (a plain button) and its label morph.
- `design-system/components/SplitButton/preview.html`: no Radix-only props.

## Behavior changes

- Base UI opens the menu on mousedown (Radix: pointerdown) and focuses the popup itself on a pointer open; keyboard open highlights the first row. A pick returns focus to the chevron without a ring; Escape with one.

## Verify by hand

1. SplitButton card: click the chevron: the menu grows from the trigger's edge with rows staggering in; the chevron turns.
2. Click "Publish to…": the menu closes and the chevron has focus without a ring; the primary label morphs if the action changes it.
3. Open with Enter, arrow down, Escape: focus returns to the chevron with a ring.
