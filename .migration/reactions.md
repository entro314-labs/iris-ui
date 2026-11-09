# reactions

2026-11-09, transformation engine. Migrated to `@base-ui/react/popover`; the Reactions card matches its baseline; open, Escape, outside press and pick probed in the browser.

## Changed

- `src/registry/components/reactions/reactions.tsx`: `import { Popover as PopoverPrimitive } from '@base-ui/react/popover'`. `Trigger asChild` → `Trigger render={<motion.button …/>}` with the glyph as the trigger's children. `Portal forceMount` + `Content forceMount asChild` → `Portal keepMounted` > `Positioner (isolate z-60, side top, align center, sideOffset 8, collisionPadding 12)` > `Popup finalFocus={false} render={<motion.div …/>}` (Base UI detects the Motion opacity exit and keeps the tray until it ends). `onEscapeKeyDown` → the root's `onOpenChange`: `escape-key` focuses the trigger by hand, as before. The invisible `Popover.Arrow` is gone: Base UI already moves `--transform-origin` to the trigger's centre once the tray shifts to stay on screen (it positions with a fake arrow), so the tray still grows out of the button. Classes: `origin-(--transform-origin)`, `data-[state=closed]:pointer-events-none` → `data-closed:pointer-events-none`; add-button `data-[state=open]:*` → `data-popup-open:*`.

Leftover scan: `grep -n "radix-ui\|@radix-ui" src/registry/components/reactions/reactions.tsx` → clean.

## Left alone

- The pills, rolling counts, kick icons and the picker grid: not Radix.
- `design-system/components/Reactions/preview.html`: nothing Radix-specific.

## Behavior changes

- Focus return is unchanged (by hand after a pick or Escape, none after an outside press); Base UI's `finalFocus={false}` replaces the prevented `onCloseAutoFocus`.
- An outside press is detected on pointer down (Base UI's sloppy mode), as Radix did.

## Verify by hand

1. Reactions card: click the add button: the tray scales up from the button with a soft blur; the first emoji has focus (no ring after a click).
2. Press Escape: the tray shrinks away and the add button has focus with a ring.
3. Open, click elsewhere: the tray closes and nothing takes focus.
4. Open, pick an emoji: the tray closes, the pill appears or its count rolls, and the add button has focus without a ring.
