# tabs

2026-11-09, transformation engine. Migrated to `@base-ui/react/tabs`; Tabs and TabsGroup cards match their visual baselines; arrow-key activation and panel swap probed in the browser.

## Changed

- `src/registry/components/tabs/tabs.tsx`: `import { Tabs as TabsPrimitive } from '@base-ui/react/tabs'`. `Trigger` → `Tab`, `Content` → `Panel`; prop types from `TabsPrimitive.Root|List|Tab|Panel.Props`. `handleChange` forwards Base UI's `(value, eventDetails)`. DOM queries: `[role="tab"][data-state="active"]` → `[role="tab"][data-active]`, `[role="tabpanel"][data-state="active"]` → `[role="tabpanel"]:not([data-hidden])`. Tab classes: `disabled:*` → `data-disabled:*` (Base UI keeps a disabled tab in the composite list with `aria-disabled`), `data-[state=active]:` → `data-active:`. Panel: `data-[state=inactive]:pointer-events-none` → `data-hidden:pointer-events-none`; the public `forceMount` prop is now `keepMounted`, and both the kept branch and the animated branch pass `hidden={false}` so Base UI never hides a panel the wrapper is still showing (the leaving panel is kept by `AnimatePresence`, the kept panel by the consumer). `asChild` + `motion.div` → `render={<motion.div …/>}`. Both `List`s set `activateOnFocus` (see below).
- `src/lib/tab-strip.tsx:38`: the arrow-key walk now skips `[aria-disabled="true"]` as well as `[disabled]`, because Base UI marks disabled tabs with `aria-disabled` and keeps them focusable.
- `src/registry/components/tab-groups/tab-groups.tsx:32,211`: `has-[[data-state=active]]` → `has-[[data-active]]`; `**:data-[state]:min-h-7` → `**:data-orientation:min-h-7` (every Base UI tab carries `data-orientation`; group chips do not).

Leftover scan: `grep -n "radix-ui\|@radix-ui"` on the three files → clean.

## Left alone

- `src/registry/components/arc-tabs/arc-tabs.tsx` and `src/registry/blocks/page-header/page-header.tsx`: own Radix tabs imports; separate reports.
- `src/registry/components/conflict-resolver/conflict-resolver.tsx`: consumes the wrapper with string values only; no call-site change. Its visual check fails inside the Badge and mono diff text, the same drift the untouched `Badge` card shows (pre-existing).

## Behavior changes

- Base UI defaults tabs to manual activation (arrow keys move focus only). The wrapper sets `activateOnFocus` on the list on purpose, so arrow keys keep selecting as they move, matching the Radix default this library's tab strips (`stripKeyDown`, TabsGroup chips) were designed around. Deliberate choice, stated here rather than left to the Base UI default.
- A disabled tab is focusable (`aria-disabled`) instead of removed from the tab order (`disabled` attribute). The tab-strip walk skips it as before.
- `TabsContent forceMount` is renamed `keepMounted`; no consumer in this repo passed it.

## Verify by hand

1. Tabs card: click "Overview", press Right: "Funnels" takes focus with a ring and its panel slides in from the right while the old one slides out left; the content below glides to the new height.
2. Click "Webhooks" then "Overview": the panel enters from the left.
3. Vertical set: Up/Down move and select; the panel sits beside the list with no top margin.
4. TabsGroup card: arrow across a group chip and back; a collapsed group whose tab is active tints its chip.
