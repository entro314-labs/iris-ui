# swipe-actions

2026-11-09, transformation engine. Migrated its row menu to `@base-ui/react/menu`; the SwipeActions card differs from its baseline only in text metrics (pre-existing drift); press-vs-click open, keyboard open, Escape and a row action probed in the browser.

## Changed

- `src/registry/components/swipe-actions/swipe-actions.tsx`: `import { Menu } from '@base-ui/react/menu'`. The "More actions" trigger keeps opening on click rather than on press so a swipe that starts on it still drags the row: Base UI's own mousedown open is stopped with `onMouseDown={(e) => e.preventBaseUIHandler()}`, the existing `onClick` toggle handles pointer clicks (`event.detail > 0`) and keyboard presses are left to Base UI. `Content` → `Portal > Positioner (isolate z-60, align end, sideOffset 6, collisionPadding 12) > Popup`; `loop` dropped; `onCloseAutoFocus` → `finalFocus`: the neighbour hand-off after a row-removing action returns `false` after moving focus, otherwise `pointerFocus.content.finalFocus` (opener: the trigger ref). `Item onSelect` → `onClick`. Classes: `moreClass` `data-[state=open]:` → `data-popup-open:`; `menuClass` `origin-(--radix-…)` → `origin-(--transform-origin)`, keyframes keyed on `data-open:`/`data-closed:`, `outline-none` added; `itemClass` `group-data-[state=open]/menu:` → `group-data-open/menu:`.

Leftover scan: `grep -n "radix-ui\|@radix-ui" src/registry/components/swipe-actions/swipe-actions.tsx` → clean.

## Left alone

- The swipe mechanics, action commit and row removal.
- `src/styles/animations.css` `swipe-actions-menu-*` keyframes: still used (keyframe animations, not transitions).
- `design-system/components/SwipeActions/preview.html`: no Radix-only props.

## Behavior changes

- None intended; the click-not-press open is preserved through `preventBaseUIHandler` instead of Radix's `preventDefault` on pointerdown.

## Verify by hand

1. SwipeActions card: press and hold the "…" button, then drag left: the row swipes and no menu opens; release and click it: the menu rises in with rows staggering.
2. Pick "Archive": the row leaves and focus moves to the next row's button; pick "Snooze" (keeps the row): the trigger has focus without a ring.
3. Tab to a "…" button, Enter, Escape: focus returns with a ring.
