# dropdown-menu

2026-11-09, transformation engine. Migrated to `@base-ui/react/menu`; DropdownMenu, CaptureBuckets and KanbanBoard cards match their baselines; hover highlight, keyboard travel, click-close and focus return probed in the browser.

## Changed

- `src/registry/components/dropdown-menu/dropdown-menu.tsx`: `import { Menu as MenuPrimitive } from '@base-ui/react/menu'`. `Content` → `Portal > Positioner (isolate z-60, sideOffset 6, align end, collisionPadding 12) > Popup`; `loop` dropped (Base UI `loopFocus` defaults on); `onCloseAutoFocus` → `Popup finalFocus={pointerFocus.content.finalFocus}`; `Item onSelect` → `onClick` (the wrapper's own `DropdownItem.onSelect` name is unchanged for consumers). Classes shared with menubar: `triggerClass`/`iconOnlyClass` `data-[state=open]:` → `data-popup-open:` (chevron `group-data-popup-open/trig:`); `menuPanelClass` vars `--radix-dropdown-menu-content-available-width` → `--available-width`, `…-transform-origin` → `--transform-origin`, `data-[state=open]:starting:*` → `data-starting-style:*`, `data-[state=closed]:*` → `data-ending-style:*` plus `data-closed:pointer-events-none`, the no-op `animate-dropdown-menu-exit` dropped, `outline-none` added (Base UI's popup is focusable); `menuItemClass` stagger `group-data-[state=open]/menu:starting:*` → `group-data-starting-style/menu:*`.
- `src/styles/animations.css`: removed `dropdown-menu-exit` and `--animate-dropdown-menu-exit`.

Leftover scan: `grep -n "radix-ui\|@radix-ui" src/registry/components/dropdown-menu/dropdown-menu.tsx` → clean.

## Left alone

- `src/registry/components/menubar/menubar.tsx`: imports `menuPanelClass`/`menuItemClass`; migrated right after this (own report), since the class hooks now target Base UI attributes.
- Consumers `share-menu`, `capture-buckets`, `kanban-board`: use the wrapper's `items` API; unchanged. ShareMenu's visual diff is in its heading weight (pre-existing typography drift, see `checkbox.md`).

## Behavior changes

- Base UI highlights and focuses an item on hover, like Radix; when the pointer leaves the items the highlight overlay fades after the same 70ms grace. A pointer open focuses the menu popup itself, a keyboard open the first item.
- `Item` gains Base UI's `closeOnClick` (default true here, matching Radix). Disabled items are `aria-disabled` + `data-disabled`.
- Base UI adds `data-instant` on the popup for instant switches between sibling menus; unstyled.

## Verify by hand

1. DropdownMenu card: the menu is open; move across the rows: one highlight glides between them and turns red-tinted on the destructive row; hover the gap between rows: it fades after a beat.
2. Press Down/Up: the highlight jumps instantly with a focus ring on the item; End/Home jump to the last/first.
3. Click a row: the menu closes with a short fade and the trigger has focus without a ring; the trigger label rolls to the new value and its width springs.
4. Click the trigger: the menu grows from the trigger edge with the rows staggering in; press Escape: it closes and the trigger rings.
