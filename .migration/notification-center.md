# notification-center

2026-11-09, transformation engine. Migrated to `@base-ui/react/popover`; the NotificationCenter card matches its baseline; open, Escape, close button and focus placement probed in the browser.

## Changed

- `src/registry/components/notification-center/notification-center.tsx`: `import { Popover as PopoverPrimitive } from '@base-ui/react/popover'`. `Trigger asChild` + `<button>` → `Trigger` with the button's class and label (Base UI renders the button). `Content` → `Portal > Positioner (isolate z-90, align center, side bottom, sideOffset 12, collisionPadding 12) > Popup ref={popup} initialFocus/finalFocus from usePointerFocus(undefined, popup)` (was `{...pointerFocus.content}`). The `avoidCollisions` prop maps to `collisionAvoidance`: `{ side: 'flip', align: 'shift', fallbackAxisSide: 'none' }` when true (Radix flipped on the main axis and shifted along the trigger; Base UI's default would also fall back to the trigger's sides, which moved the demo panel to the right), `{ side: 'none', align: 'none', fallbackAxisSide: 'none' }` when false. Classes: `origin-(--transform-origin)`, `data-[state=closed]:animate-notification-center-panel-close data-[state=open]:animate-notification-center-panel-open motion-reduce:data-state:animate-none` → `data-closed:…-close data-open:…-open motion-reduce:data-open:animate-none motion-reduce:data-closed:animate-none`; trigger `data-[state=open]:*` → `data-popup-open:*`.

Leftover scan: `grep -n "radix-ui\|@radix-ui" src/registry/components/notification-center/notification-center.tsx` → clean.

## Left alone

- The list, read/dismiss choreography and the `pointerFocus.focus` calls for moving focus between rows: unchanged.
- `src/styles/animations.css` `notification-center-panel-*` keyframes: still used.

## Behavior changes

- Collision handling is pinned to the Radix shape (flip top/bottom, shift sideways) instead of Base UI's default cross-axis fallback; stated above.
- A click open focuses the panel itself; a keyboard open focuses its first control (the "All" tab); a pointer close returns focus to the bell without a ring, Escape with one.

## Verify by hand

1. NotificationCenter card: Escape closes the open panel and the bell rings; click the bell: the panel drops in 6px below it and the bell tilts.
2. Click the × in the panel: it closes and the bell has focus without a ring.
3. Shrink the window height: the panel flips above the bell rather than moving to its side; narrow the window: it shifts to stay 12px from the edge.
4. Mark a row read in the Unread view: focus moves to the next row; "Mark all read" moves focus to the tab.
