# button-group

2026-11-09, transformation engine. Migrated its overflow menu to `@base-ui/react/menu`; the ButtonGroup card matches its light baseline (dark differs only in caption text metrics, the pre-existing drift); open, arrow travel and Escape probed in the browser.

## Changed

- `src/registry/components/button-group/button-group.tsx`: `import { Menu as MenuPrimitive } from '@base-ui/react/menu'`. The chevron segment is `Menu.Trigger` with a ref so `usePointerFocus(menuTrigger)` can return focus to it on a pointer close (Base UI's menu popup has no `initialFocus` hook to record the opener). `Content` → `Portal > Positioner (isolate z-60, side bottom, align start|end, alignOffset -1, sideOffset 6, collisionPadding 12) > Popup finalFocus`; `loop` dropped. Link actions: `Item asChild` + `<a>` → `Item render={<a href/>}` (kept on `Item` rather than `LinkItem` so `disabled` and close-on-click behave as before); `onSelect` → `onClick`. Classes: `triggerClass` `data-[state=open]:` → `data-popup-open:`, chevron `group-data-[state=open]/seg:` → `group-data-popup-open/seg:`, `menuClass`/`itemClass` as in `split-button.md`.
- `src/styles/animations.css`: removed the no-op `button-group-menu-exit` keyframe and token (committed with split-button's removal).

Leftover scan: `grep -n "radix-ui\|@radix-ui" src/registry/components/button-group/button-group.tsx` → clean.

## Left alone

- The segments, roving focus (`onKeyDown`), press highlight and label announcements.
- `design-system/components/ButtonGroup/preview.html`: no Radix-only props.

## Behavior changes

- The menu is non-modal as before (`modal={false}`), so no scroll lock. A link row is an `<a role="menuitem">`; Enter and click navigate and close the menu.
- Base UI opens on mousedown and focuses the popup on a pointer open.

## Verify by hand

1. ButtonGroup card, "Outline with menu": click the chevron: the menu opens aligned to the group's end; Down highlights "Duplicate"; Escape returns focus to the chevron with a ring.
2. Click a row: the menu closes and the chevron has focus without a ring.
3. Vertical group: the menu aligns to the start edge.
