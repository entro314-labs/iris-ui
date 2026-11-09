# select

2026-11-09, transformation engine. Migrated to `@base-ui/react/select`; PropertyPanel, CaptureBuckets, FilterBuilder and LocaleSwitch cards match their baselines; open, pick, keyboard navigation and focus return probed in the browser.

## Changed

- `src/registry/components/select/select.tsx`: `import { Select as SelectPrimitive } from '@base-ui/react/select'`. The wrapper keeps its public contract (`value`/`defaultValue` as strings, `''` for none, `onValueChange(value: string)`) and maps it onto Base UI's `string | null` at the Root (`value={currentValue || null}`, `next ?? ''`), so no consumer changed. `items={options}` is passed to the Root so the screen-reader-only `Select.Value` reads the option's label (Base UI otherwise renders the raw value). `Content position="popper"` → `Portal > Positioner (alignItemWithTrigger={false}, sideOffset 4, collisionPadding 12, isolate z-1000) > Popup`; `Viewport` → `List` (now the scroll container, `max-h-[min(320px,var(--available-height))] overflow-y-auto scroll-py-7`); `ScrollUp/DownButton` → `ScrollUp/DownArrow` (Base UI positions them absolutely, so they get `top-0`/`bottom-0 w-full bg-surface z-1`); `Label` → `GroupLabel`. Vars: `--radix-select-trigger-width` → `--anchor-width`, `--radix-select-content-available-height` → `--available-height`, `--radix-select-content-transform-origin` → `--transform-origin`. Attributes: trigger `data-[state=open]:` → `data-popup-open:` (also on the chevron's `group-data-popup-open/select:`), popup `data-[state=closed]:animate-select-out` → `data-closed:animate-select-out`. `onCloseAutoFocus` → `Popup finalFocus={pointerFocus.content.finalFocus}`.
- `src/lib/use-pointer-focus.ts`: `content` gains Base UI-shaped `initialFocus(openType)` and `finalFocus(closeType)` (the Radix `onOpenAutoFocus`/`onCloseAutoFocus` pair stays until the last Radix consumer is migrated, then goes). A pointer close returns focus to the opener without a ring (Base UI's own return focus runs inside the click, which Chromium rings); a keyboard close is left to Base UI. New optional `popup` ref: on a pointer open the popup itself is focused instead of its first control, as the Radix handler did. Usage notes are in the doc comment.

Leftover scan: `grep -n "radix-ui\|@radix-ui" src/registry/components/select/select.tsx src/lib/use-pointer-focus.ts` → clean.

## Left alone

- `src/styles/animations.css` select keyframes (`select-in/out`, `select-fade-*`, `select-indicator-in`): still used here and by cascader and model-picker.
- Consumers `property-panel`, `capture-buckets`, `filter-builder`, `locale-switch`: unchanged (string contract preserved).
- `design-system/components/Select/preview.html`: unchanged. Its light-theme visual check differs by 0.24%: Base UI caps the list at the viewport (`--available-height`), so the open demo shows a scroll-down arrow over its last row where Radix let the popup run past the 380px frame. Not a defect; the frame is shorter than the open list.

## Behavior changes

- After the first open Base UI keeps the popup mounted but hidden (`Positioner hidden`), for closed-trigger typeahead. Nothing visible; `[role=listbox]` stays in the DOM.
- The popup is modal while open (scroll lock, outside presses only dismiss), as Radix's was.
- `Item` `data-state="checked"` is now `data-selected`; the indicator is unchanged.
- The list, not the popup, scrolls; keyboard navigation keeps the highlighted row clear of the scroll arrows (`scroll-py-7`).

## Verify by hand

1. Select card: Escape closes the open "Format" select; click "Purpose": the menu grows from the trigger edge, the chevron turns.
2. Click "Age check": it closes, the trigger shows the new label rolling up, and the trigger has focus without a ring.
3. Press Down: it reopens with "Age check" highlighted; Down, Enter picks the next one and the trigger rings (keyboard).
4. Type "r" with the menu open: typeahead jumps to "Rental …". Tab from the trigger moves on to the next control.
