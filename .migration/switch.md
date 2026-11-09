# switch

2026-11-09, transformation engine. Migrated to `@base-ui/react/switch`; Switch, CookieConsent, FloorPlan, PlanComparison, NewsletterSignup and ComparisonTable cards match their visual baselines.

## Changed

- `src/registry/components/switch/switch.tsx`: `import { Switch as SwitchPrimitive } from '@base-ui/react/switch'`; `SwitchProps extends SwitchPrimitive.Root.Props`; the ref is `HTMLSpanElement` (Base UI renders a `<span role="switch">` with a hidden `<input>` beside it). `onCheckedChange` forwards `(checked, eventDetails)`. Class rewrites: `disabled:*` → `data-disabled:*`, `group-enabled/switch:` → `group-not-data-disabled/switch:`, `group-data-[state=checked|unchecked]/switch:` → `group-data-checked|unchecked/switch:`; the button resets (`border-0 bg-transparent p-0`) are gone. The pointer and key handlers that drive the thumb stretch are unchanged (they are plain DOM props on the span).

Leftover scan: `grep -n "radix-ui\|@radix-ui" src/registry/components/switch/switch.tsx` → clean.

## Left alone

- Consumers (`plan-comparison`, `newsletter-signup`, `comparison-table`, `records-table`, `cookie-consent`, `floor-plan`): they pass `checked`/`onCheckedChange` only; no call-site change. `records-table`'s visual diff is the pre-existing badge drift noted in `checkbox.md`.

## Behavior changes

- The root is a `<span>`: Space toggles, Enter does not. `props.disabled` still gates the thumb stretch.

## Verify by hand

1. Switch card: click a switch; the thumb stretches toward the far side, then travels on a spring; the track crossfades to the accent.
2. Press and hold: the thumb widens by the size's stretch and keeps its far edge; release: it settles without a second stretch.
3. Tab to a switch and press Space: it toggles with a ring; the disabled one is skipped and shows at 50% opacity.
4. With a description, the track centres on the label's first line.
