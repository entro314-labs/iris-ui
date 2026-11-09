# card

2026-11-09, transformation engine. Migrated the quick look to `@base-ui/react/dialog`; open, Escape return, close-button return and reduced motion probed in the browser. The Card visual check differs by the pre-existing Avatar drift (5px of page height; the untouched Avatar card drifts the same way).

## Changed

- `src/registry/components/card/card.tsx`: `import * as Dialog` (which would collide with Base UI's named `Dialog` export) → `import { Dialog as DialogPrimitive } from '@base-ui/react/dialog'`. `Trigger asChild <button>` → `render={<button …/>}` with a `triggerRef`; `Portal forceMount` → `keepMounted`; `Overlay`/`Content` → `Backdrop`/`Popup`, each `render={<motion.div …/>}` with `hidden={false}`: the quick look's exit is a shared-layout morph back to the card (no opacity animation Base UI can see), so the layers keep themselves visible through the `returning` phase and the kept-mounted portal holds them. `Title`/`Description`/`Close` `asChild` → `render={<motion.h2/>}`, `render={<motion.p/>}`, `render={<motion.button/>}` with the classes on the part. The `aria-describedby: undefined` override is gone. Return focus is done by the card: `finalFocus={false}` on the Popup, and the title button is focused (via `usePointerFocus`, so a click close shows no ring and Escape does) a frame after the returning surface lands, or at once when there is no morph. Base UI's own return focus would run while the card is the hidden half of the shared layout (`visibility: hidden`), find nothing to land on, and focus would fall to the body when the panel unmounts; probed before and after.

Leftover scan: `grep -n "radix-ui\|@radix-ui" src/registry/components/card/card.tsx` → clean.

## Left alone

- The shared-layout morph, landing geometry and status animation are unchanged.
- `design-system/components/Card/preview.html`: uses the wrapper's own props; nothing Radix-specific.

## Behavior changes

- Focus returns to the title ~300ms after a close (when the surface has landed) instead of at unmount; with reduced motion it returns at once.
- A click on the quick look's close button shows a transient ring on that button for the frame before it leaves; the title then gets focus without a ring (probed).

## Verify by hand

1. Card card: click "Seat-based pricing": the surface grows into the quick look over the scrim and the details rise in beneath.
2. Press Escape: the surface travels back to the card's box and hands over; the title has focus with a ring.
3. Open again and click the close control: same return, title focused without a ring. Click the scrim: same.
4. Hover the first card: it lifts 2px and the photo drifts; the plain card (no details) has no trigger.
