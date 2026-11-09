# menubar

2026-11-09, transformation engine. Rebuilt on `@base-ui/react/menubar` + `@base-ui/react/menu`; the Menubar card matches its visual baseline; arrow travel, wrap, hover hand-over, checkbox/radio rows and the submenu probed in the browser.

## Changed

- `src/registry/components/menubar/menubar.tsx`: the bar is Base UI's `<Menubar modal={false}>` with one `Menu.Root` per menu (`defaultOpen={menu.label === defaultOpen}`), so the hand-rolled orchestration is gone: the `open`/`focusIndex` state, trigger and content refs, `onBarKeyDown`, `onMenuKeyDown`, the `onFocusOutside` hand-over guard and `onCloseAutoFocus`, and the `[data-radix-menu-content]` lookups. Base UI's menubar gives triggers `role="menuitem"` and roving focus, moves between menus with ←/→ (also from inside an open menu, except when → opens a submenu), switches on hover while one is open, and returns focus to the right trigger. Parts: `Content`/`SubContent` → `Portal > Positioner > Popup` (main: `align="start" sideOffset={6} collisionPadding={12}`; submenu: `align="start" sideOffset={8} alignOffset={-5} collisionPadding={12}`, side defaults to `inline-end`); `Sub`/`SubTrigger` → `SubmenuRoot`/`SubmenuTrigger`; `ItemIndicator` → `CheckboxItemIndicator`/`RadioItemIndicator`; `Item onSelect` → `onClick`; the `onSelect={e => e.preventDefault()}` keep-open guards on checkbox and radio rows are dropped because Base UI's `closeOnClick` defaults to false there. `rowClass` `data-[state=open]:bg-hover` → `data-popup-open:bg-hover`; trigger `data-[state=open]:` → `data-popup-open:`.

Leftover scan: `grep -n "radix-ui\|@radix-ui" src/registry/components/menubar/menubar.tsx` → clean.

## Left alone

- `src/registry/components/dropdown-menu/dropdown-menu.tsx`: supplies `menuPanelClass`/`menuItemClass` (migrated in its own report).
- `design-system/components/Menubar/preview.html`: unchanged; its `defaultOpen: 'View'` still opens that menu.

## Behavior changes

- With `defaultOpen` and no focus yet in the bar, the first ←/→ press starts from the first menu name (Base UI's roving index), not from the open one; after any click or focus it travels from the focused name. Flagged, not patched.
- Base UI keeps a submenu open while the pointer moves toward it and closes sibling menus instantly (`data-instant`), where the Radix version re-ran the enter transition on each hand-over.
- The menubar is non-modal as before; the bar element no longer has `tabIndex={-1}` or `aria-orientation` set by hand (Base UI sets `data-orientation`).

## Verify by hand

1. Menubar card: "View" is open; move the pointer over "Edit" then "File": each opens as the pointer arrives and the previous closes at once.
2. Press → repeatedly: Help, then File (wrap); ← goes back. In File, arrow down to "New document" and press →: the submenu opens with "Task" focused; ← closes it.
3. In View, click "History": the check toggles and the menu stays open; pick a radio option: the dot moves and the menu stays open.
4. Escape closes the menu and the menu name keeps focus with a ring; Tab leaves the bar.
