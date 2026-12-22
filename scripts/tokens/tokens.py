import json, datetime
def C(name, light, dark=None, usage=""):
    v = light if dark is None else {"light": light, "dark": dark}
    return {"name": name, "value": v, "usage": usage}
SX = "0 0 4px 0 rgba(0, 0, 0, 0.04)"
SS = "0 18px 47px 0 rgba(0, 0, 0, 0.03), 0 7.5px 19px 0 rgba(0, 0, 0, 0.02), 0 4px 10.5px 0 rgba(0, 0, 0, 0.02), 0 2.3px 5.8px 0 rgba(0, 0, 0, 0.01), 0 1.2px 3.1px 0 rgba(0, 0, 0, 0.01), 0 0.5px 1.3px 0 rgba(0, 0, 0, 0.01)"
SM = "0 17.54px 23.39px 0 rgba(0, 0, 0, 0.04), 0 9.4px 12.5px 0 rgba(0, 0, 0, 0.03), 0 5.25px 7px 0 rgba(0, 0, 0, 0.02), 0 2.79px 3.72px -2px rgba(0, 0, 0, 0.01), 0 1.16px 1.5px 0 rgba(0, 0, 0, 0.01)"
SL = "0 25px 50px 0 rgba(0, 0, 0, 0.05), 0 12px 24px 0 rgba(0, 0, 0, 0.04), 0 6px 12px 0 rgba(0, 0, 0, 0.03), 0 3px 6px 0 rgba(0, 0, 0, 0.02), 0 1.5px 3px 0 rgba(0, 0, 0, 0.02)"
LINE_L, LINE_D = "oklch(0.946 0.003 264.542)", "oklch(0.308 0.006 258.354)"
LS_L = "oklch(0.912 0.005 258.326)"
colors = [
 # surfaces
 C("page", "oklch(0.97 0.001 286.376)", "oklch(0.209 0.004 264.477)", "The page behind everything: app background and landing-page body. Cool, faintly blue-tinted light grey, a clear step below white `surface`, so white cards and fields read on it without a border."),
 C("canvas", "oklch(0.952 0.002 247.84)", "oklch(0.231 0.004 264.487)", "Recessed working areas a step below `page`: chat canvas, gallery wells, the area behind a card grid. Text on it: `ink` or `ink-2`."),
 C("surface", "oklch(1 0 0)", "oklch(0.26 0.006 271.191)", "Cards, inputs, menus and anything that sits ON the page. Pair with `shadow-card` (light) for its hairline edge. `ink` reads 16:1 on it, `ink-2` 5.9:1."),
 C("inset", "oklch(0.979 0.002 247.839)", "oklch(0.243 0.004 264.492)", "Wells inside a surface: code blocks, table headers, the quiet strip under a card's body."),
 C("hover", "oklch(0.955 0.002 247.839)", "oklch(0.289 0.006 271.22)", "Hover fill for rows, menu items and quiet buttons, on `surface` and on `page` alike (a step below both)."),
 C("hover-2", "oklch(0.933 0.003 247.86)", "oklch(0.318 0.007 274.747)", "Stronger hover / pressed fill; the resting fill of `ghost` buttons."),
 C("field", "oklch(0.961 0.001 286.375)", "oklch(0.293 0.006 271.223)", "Filled-field and pill-button resting background (prompt bars, the rail's “Book a call” pill)."),
 # ink
 C("ink", "oklch(0.247 0.006 258.361)", "oklch(0.964 0.002 247.839)", "Primary text and icons on `page`, `canvas`, `surface`, `inset` and `hover` (≥13:1 in both themes)."),
 C("ink-2", "oklch(0.506 0.01 264.477)", "oklch(0.731 0.008 260.731)", "Secondary text: descriptions, metadata, inactive tabs. 5.2–5.9:1 on `page`/`canvas`/`surface` in light, 6.5–7.5:1 in dark."),
 C("ink-3", "oklch(0.695 0.009 264.505)", "oklch(0.541 0.01 264.484)", "Tertiary marks only: placeholders, disabled labels, timestamps beside stronger text, decorative glyphs. Source value kept exact: 2.7:1 on `surface` (light) / 3.1:1 (dark) — below 4.5:1, so never the only carrier of meaning."),
 # lines
 C("line", LINE_L, LINE_D, "Default hairline: card edges, dividers, table rules. Solid, never alpha. Decorative only (1.2:1) — controls that must be found use `line-strong` or a shadow ring."),
 C("line-strong", LS_L, "oklch(0.356 0.007 264.474)", "Stronger hairline: the button ring (`shadow-btn`), toolbar rules, the OFF switch track."),
 C("line-soft", "oklch(0.966 0.002 264.542)", "oklch(0.278 0.006 258.354)", "Softest rule: separators inside a surface, zebra edges."),
 C("stripe", "oklch(0.405 0 0 / 0.075)", "oklch(1 0 0 / 0.055)", "The 1px diagonal stripe of the signature page background (`.iris-stripes`), drawn over `stripe-bg`."),
 C("stripe-bg", "oklch(0.97 0 0)", "oklch(0.226 0.004 264.485)", "Ground of the diagonal-stripe page background behind gallery and landing pages."),
 # accent
 C("accent", "oklch(0.626 0.205 254.947)", "oklch(0.68 0.173 253.301)", "The one blue accent: selection, focus outline, progress, links-as-actions, the primary button and every chosen control (switch, checkbox, radio, slider fill). 3.6:1 on `surface` (light) — fine for marks, rings and 19px+ bold text; for small text use `accent-ink`."),
 C("accent-ink", "oklch(0.556 0.187 255.617)", "oklch(0.788 0.113 248.33)", "Accent as TEXT and the accent button's hover fill. 4.8:1 on `surface` light, 8:1 dark."),
 C("accent-tint", "oklch(0.96 0.019 252.878)", "oklch(0.68 0.173 253.301 / 0.16)", "Selected-row and chip background, text selection. Text on it: `accent-ink` (4.3:1 light — use 13px medium or larger) or `ink`."),
 C("on-accent", "#ffffff", "{page}", "Text and glyphs ON an `accent` fill. White in light (3.6:1 — the source's choice; keep accent-filled labels 13px medium+), `page` in dark where the lighter accent wants dark text (5.4:1)."),
 # semantic
 C("green", "oklch(0.603 0.155 150.883)", "oklch(0.705 0.154 153.814)", "Success / done / additions. A condiment: icons, dots, the diff + count, always beside a word. 3.6:1 on `surface` in light."),
 C("green-tint", "oklch(0.958 0.017 159.118)", "oklch(0.705 0.154 153.814 / 0.14)", "Success pill and added-line background; its text is `green` or `ink`."),
 C("orange", "oklch(0.689 0.179 49.902)", "oklch(0.746 0.156 55.642)", "Warning / pending / needs review. Marks and labels beside a word; 3:1 on `surface` in light, so not for small body text."),
 C("orange-tint", "oklch(0.964 0.021 67.581)", "oklch(0.746 0.156 55.642 / 0.14)", "Warning pill background; its text is `ink` (orange text on it is 2.7:1 in light)."),
 C("red", "oklch(0.621 0.192 23.042)", "oklch(0.666 0.18 21.433)", "Danger / errors / deletions. Always with a word or icon. 4:1 on `surface` (light), 4.7:1 (dark)."),
 C("on-status", "#ffffff", "{page}", "Text and glyphs on a solid `green` or `red` fill (success buttons, solid badges, count dots): white in light, `page` in dark where the lighter status colours want dark text. On `orange` use `ink`."),
 C("red-tint", "oklch(0.956 0.017 17.462)", "oklch(0.666 0.18 21.433 / 0.14)", "Error pill and removed-line background; text `red` (13px medium+) or `ink`."),
 # overlays
 C("tooltip-bg", "{surface}", None, "Tooltip and chart-hover card fill: the surface, so tooltips are light in light and dark in dark."),
 C("tooltip-fg", "{ink}", None, "Text on `tooltip-bg`."),
 C("tooltip-muted", "{ink-2}", None, "Secondary text on `tooltip-bg`."),
 C("tooltip-border", "{line}", None, "Edge of the tooltip card."),
 C("scrim", "oklch(0.1 0 0 / 0.46)", None, "Dims the page behind a modal layer: dialogs, alert dialogs, drawers, bottom sheets, the expanded card, guided-tour spotlights."),
 C("scrim-soft", "oklch(0.1 0 0 / 0.16)", None, "A lighter dim for layers inside a frame or under an open mobile menu, where the page should stay readable."),
 C("control-on", "{accent}", None, "Fill of a chosen selection control (switch track, checkbox, radio): the accent, like the primary button."),
 C("control-glyph", "{on-accent}", None, "The check or dot drawn on `control-on`: `on-accent`."),
 C("control-track", "{line-strong}", None, "OFF track of switches and sliders."),
 C("control-track-hover", "oklch(86% 0 0)", "oklch(37% 0 0)", "OFF track on hover."),
 C("control-thumb", "oklch(100% 0 0)", "oklch(97% 0 0)", "Switch/slider thumb at rest: white in both themes so it reads on any track."),
 C("control-thumb-on", "{control-thumb}", None, "Thumb on an ON track: the same near-white thumb, which reads on the accent track in both themes."),
 C("control-fill", "{control-on}", None, "Slider range fill: the accent, same as `control-on`."),
 # charts
 C("series-1", "#1f7dcf", "#55adff", "Chart series 1 — every chart's first series. Blue, in step with `accent`."),
 C("series-2", "#7128a5", "#9c37be", "Chart series 2. The four series are a validated set: every pair clears CVD ΔE 9."),
 C("series-3", "#e58f00", "#e66e00", "Chart series 3."),
 C("series-4", "#009e84", "#00a861", "Chart series 4."),
 # chart ramp: a single measure takes its colour from its value
 C("ramp-low", "oklch(0.55 0.2 257)", "oklch(0.74 0.14 250)", "Cool end of the chart ramp. A tile or area takes its colour from its value: `ramp-low` through `ramp-mid` to `ramp-high`, mixed in oklch. Text on it: `on-ramp`."),
 C("ramp-mid", "oklch(0.47 0.22 302)", "oklch(0.7 0.17 308)", "Middle of the chart ramp."),
 C("ramp-high", "oklch(0.56 0.19 38)", "oklch(0.78 0.15 55)", "Warm end of the chart ramp."),
 C("on-ramp", "#ffffff", "{page}", "Text on any colour of the chart ramp: white in light, `page` in dark where the ramp is lighter (4.9:1 or better along its whole length)."),
 C("flood-low", "oklch(0.49 0.19 257)", None, "Card colour of a chart on the `flood` surface when the value being read is low. The same in both themes. Text on it: `on-flood`."),
 C("flood-mid", "oklch(0.42 0.21 302)", None, "Card colour of a flood chart at a middle value."),
 C("flood-high", "oklch(0.5 0.17 38)", None, "Card colour of a flood chart at a high value."),
 C("on-flood", "#ffffff", None, "Text and data on a flood chart (6.3:1 or better along the whole ramp, 4.5:1 on its resting tiles)."),
 # code syntax (CodeBlock and anything that colours source text); comments use `ink-3`, punctuation `ink-2`
 C("syntax-string", "oklch(46% .13 150)", "oklch(77% .15 150)", "Strings in highlighted code."),
 C("syntax-number", "oklch(50% .14 55)", "oklch(80% .14 75)", "Numbers and literals in highlighted code."),
 C("syntax-keyword", "oklch(48% .15 285)", "oklch(78% .16 285)", "Keywords in highlighted code."),
 C("syntax-type", "oklch(46% .13 230)", "oklch(79% .13 230)", "Types and tags in highlighted code."),
 C("syntax-function", "oklch(43% .12 25)", "oklch(80% .13 25)", "Function names in highlighted code."),
 C("syntax-property", "oklch(44% .12 85)", "oklch(79% .12 85)", "Properties and attributes in highlighted code."),
 # soft gradient wash (site header/footer blocks)
 C("gradient-from", "oklch(90% .045 300)", "oklch(38% .05 300)", "Lavender stop of the soft gradient wash used by the SiteHeader/SiteFooter blocks; text on it `ink`."),
 C("gradient-to", "oklch(92% .045 65)", "oklch(40% .045 60)", "Peach stop of the same wash."),
]
shadows = [
 C("shadow-xs", SX, None, "Smoothest single-layer lift (shadow-plugin xs). Resting buttons."),
 C("shadow-sm", SS, None, "Six-layer smooth stack (shadow-plugin sm) under cards."),
 C("shadow-md", SM, None, "Five-layer smooth stack (shadow-plugin md) under raised panels."),
 C("shadow-lg", SL, None, "Five-layer smooth stack (shadow-plugin lg) under overlays."),
 C("shadow-hairline", f"0 0 0 1px {LINE_L}", f"0 0 0 1px {LINE_D}", "A 1px `line` ring with no lift — the segmented-control thumb, flat tiles."),
 C("shadow-btn", f"0 0 0 1px {LS_L}, {SX}", "0 0 0 1px oklch(1 0 0 / 0.1), 0 1px 2px oklch(0 0 0 / 0.3)", "Secondary button: `line-strong` ring + xs lift. In dark the ring turns a faint white edge."),
 C("shadow-card", f"0 0 0 1px {LINE_L}, {SS}", "0 0 0 1px oklch(1 0 0 / 0.11), 0 1px 2px oklch(0 0 0 / 0.2), 0 2px 6px oklch(0 0 0 / 0.2)", "Cards: hairline ring baked into the shadow, so no separate border."),
 C("shadow-raised", f"0 0 0 1px {LINE_L}, {SM}", "0 0 0 1px oklch(1 0 0 / 0.13), 0 2px 10px oklch(0 0 0 / 0.22)", "Raised panels and hovered cards."),
 C("shadow-overlay", f"0 0 0 1px {LINE_L}, {SL}", "0 0 0 1px oklch(1 0 0 / 0.15), 0 8px 28px oklch(0 0 0 / 0.34)", "Menus, popovers, dialogs, the prompt bar."),
 C("shadow-inset-field", "inset 0 1px 2px oklch(0 0 0 / 0.12)", "inset 0 1px 2px oklch(0 0 0 / 0.4)", "Pressed-in fields: OTP cells, toggles' wells."),
 C("shadow-resting", SX, "0 1px 2px oklch(0 0 0 / 0.3)", "Resting lift without a ring (button hover), for elements that draw their own border."),
 C("shadow-floating", SL, "0 8px 28px oklch(0 0 0 / 0.34)", "Floating layers that draw their own border (menus, popovers, sheets): the smooth lg stack without a ring."),
 C("control-thumb-shadow", "0 0 0 .5px oklch(0% 0 0 / .07), 0 1px 2px oklch(0% 0 0 / .14), 0 2px 6px oklch(0% 0 0 / .06)", "0 0 0 .5px oklch(0% 0 0 / .3), 0 1px 2px oklch(0% 0 0 / .35), 0 2px 6px oklch(0% 0 0 / .2)", "Switch and slider thumbs."),
]
S = lambda n, v, u: {"name": n, "value": v, "usage": u}
spacing = [S("space-1", ".25rem", "4px — icon-to-label gaps inside chips."), S("space-2", ".5rem", "8px — gap between controls in a row."), S("space-3", ".75rem", "12px — card padding for small components."), S("space-4", "1rem", "16px — default card and dialog padding."), S("space-5", "1.25rem", "20px — section padding on mobile (gallery rail)."), S("space-6", "1.5rem", "24px — gaps between cards."), S("space-8", "2rem", "32px — block padding on landing sections."), S("space-10", "2.5rem", "40px."), S("space-12", "3rem", "48px — gap above a section heading."), S("space-16", "4rem", "64px — landing section rhythm."), S("space-20", "5rem", "80px."), S("space-24", "6rem", "96px — hero top padding.")]
radius = [S("radius-mark", "2px", "Small marks inside a component: chart bars and cells, carets, progress ticks, tiny swatches."), S("radius-chip", "6px", "Chips, tags, kbd, checkboxes, small icon tiles."), S("radius-control", "8px", "Inputs, selects, menu items, list rows."), S("radius-button", "9999px", "Everything pressable: buttons, calls to action, tabs, segmented options, toggle chips, pagination and icon buttons. Pill-shaped; icon-only buttons become circles."), S("radius-card", "16px", "Cards and tables, and the card inside a tray (`radius-window` minus its 4px padding)."), S("radius-window", "20px", "Trays (tables, frames, pill tabs), windows, the prompt bar, landing-page frames."), S("radius-panel", "22px", "Menus, popovers and panels. Rows inside take `radius-panel` minus the menu padding, so they read as near-pills."), S("radius-surface", "24px", "Large surfaces: dialogs, sheets, hero frames."), S("radius-pill", "9999px", "Pills: badges, switches, segmented controls, chips.")]
fontsize = [S("text-micro", ".65625rem", "10.5px — tiny status tags and chart ticks (the `micro` style). Size only; line height follows the parent or a `leading-*`."), S("text-caption", ".71875rem", "11.5px — pills, counts, tool-chip captions (the `caption` style). Size only."), S("text-xs", ".75rem", "12px — captions, badges, table meta."), S("text-label-sm", ".78125rem", "12.5px — compact labels, nav rows, chip text (the `label-sm` style). Size only."), S("text-label", ".8125rem", "13px — buttons, tabs, menu items, segmented options (the `label` style). Size only."), S("text-sm", ".875rem", "14px — controls and body in components."), S("text-base", "1rem", "16px — field text on touch, long-form body."), S("text-heading", "1.0625rem", "17px — card and dialog titles (the `heading` style). Size only."), S("text-lg", "1.125rem", "18px — card titles in blocks."), S("text-title", "1.3125rem", "21px — app page titles (the `title` style). Size only."), S("text-xl", "1.375rem", "22px — small display titles."), S("text-2xl", "1.75rem", "28px — section titles."), S("text-3xl", "2.25rem", "36px — landing section headings (Geist)."), S("text-4xl", "3.25rem", "52px — hero headings on tablet+."), S("text-5xl", "4.5rem", "72px — the largest hero heading.")]
leading = [S("leading-display", "1.1", "Line height for Geist display headings."), S("leading-body", "1.4", "Line height for component text (body copy uses 1.5).")]
tracking = [S("tracking-display", "-.03em", "Display headings: tight, Geist."), S("tracking-body", "-.01em", "Interface text — the same -0.01em the body uses.")]
controls = [S("control-height-sm", "2rem", "32px — compact controls."), S("control-height-md", "2.25rem", "36px — default field and button height."), S("control-height-lg", "2.5rem", "40px — large calls to action on landing pages.")]
fam = {"body": "\"Inter Variable\", Inter, ui-sans-serif, system-ui, sans-serif", "display": "\"Geist Variable\", Geist, \"Inter Variable\", ui-sans-serif, system-ui, sans-serif", "code": "\"JetBrains Mono Variable\", \"JetBrains Mono\", ui-monospace, \"SF Mono\", monospace"}
def st(name, size, lh, w, ls=None, sample=None, usage=None, family=None):
    d = {"name": name, "fontSize": size, "lineHeight": lh, "fontWeight": w}
    if ls is not None: d["letterSpacing"] = ls
    if family: d["family"] = family
    if sample: d["sample"] = sample
    if usage: d["usage"] = usage
    return d
types = {
 "fonts": [
  {"family": "Inter Variable", "file": "fonts/inter-latin-wght-normal.woff2", "weight": "100 900", "style": "normal"},
  {"family": "Inter Variable", "file": "fonts/inter-latin-wght-italic.woff2", "weight": "100 900", "style": "italic"},
  {"family": "Geist Variable", "file": "fonts/geist-latin-wght-normal.woff2", "weight": "100 900", "style": "normal"},
  {"family": "JetBrains Mono Variable", "file": "fonts/jetbrains-mono-latin-wght-normal.woff2", "weight": "100 800", "style": "normal"}],
 "families": fam,
 "groups": [
  {"name": "Display", "family": "display", "styles": [
    st("display-hero", "72px", 1.1, 500, "-0.03em", "Interfaces that think out loud", "Landing hero heading at desktop (`text-5xl`). One per page."),
    st("display-1", "52px", 1.1, 500, "-0.03em", "Ship the agent, keep the craft", "Hero heading on tablet; page heroes (`text-4xl`)."),
    st("display-2", "36px", 1.1, 500, "-0.03em", "Everything your product needs", "Landing section headings (`text-3xl`)."),
    st("display-3", "28px", 1.1, 500, "-0.03em", "Plans that grow with you", "Block titles, pricing headers (`text-2xl`)."),
    st("display-4", "22px", 1.1, 500, "-0.03em", "Frequently asked", "Small display titles inside blocks (`text-xl`).")]},
  {"name": "Interface", "family": "body", "styles": [
    st("title", "21px", 1.375, 600, "-0.02em", "Interfaces that think out loud.", "App page titles and the gallery rail headline (`text-title`)."),
    st("heading", "17px", 1.4, 600, "-0.01em", "Approve this change?", "Card and dialog titles (`text-heading`)."),
    st("body-lg", "16px", 1.4, 400, "-0.01em", "Every component installs as plain source.", "Field text and long-form body (`text-base`)."),
    st("body", "14px", 1.5, 400, "-0.01em", "Streaming answers render word by word as tokens arrive.", "Default interface text — what `body` is set in (`text-sm`)."),
    st("label", "13px", 1.4, 500, "-0.01em", "Run tool", "Buttons, tabs, menu items, segmented options: the most common interface size (`text-label`)."),
    st("label-sm", "12.5px", 1.4, 500, "-0.01em", "Synced 2 minutes ago", "Compact labels, nav rows, chip text (`text-label-sm`)."),
    st("small", "12px", 1.5, 400, "-0.01em", "Updated 2 minutes ago", "Metadata, footers, table meta (`text-xs`)."),
    st("caption", "11.5px", 1.4, 500, "-0.005em", "3 sources", "Pills, counts, tool-chip captions (`text-caption`)."),
    st("micro", "10.5px", 1.3, 500, "0", "BETA", "Tiny status tags and chart ticks; uppercase only with `ink-2` or stronger (`text-micro`).")]},
  {"name": "Code", "family": "code", "styles": [
    st("code", "12.5px", "20px", 400, "0", "const reply = await agent.run(prompt);", "Code blocks and diffs."),
    st("code-sm", "12px", "18px", 400, "0", "tool.call(\"search\")", "Inline code, tool-call lines, file paths.")]}]}
tokens = {
 "name": "Iris UI", "version": 1,
 "color": {"themes": [{"id": "light", "name": "Light"}, {"id": "dark", "name": "Dark"}], "tokens": colors},
 "type": types,
 "spacing": {"tokens": spacing},
 "radius": {"tokens": radius},
 "shadow": {"tokens": shadows},
 "fontSize": {"note": "The text scale behind the `text-*` utilities.", "tokens": fontsize},
 "lineHeight": {"tokens": leading},
 "letterSpacing": {"tokens": tracking},
 "controlHeight": {"note": "Heights of fields and buttons (`h-control-*`).", "tokens": controls},
 "meta": {"synced": datetime.date.today().isoformat(), "fonts": "@fontsource-variable/inter, geist, jetbrains-mono (latin subsets)", "css": "src/styles/tokens.css is generated from this file (pnpm tokens)"}
}
import os
# Keep rebuilds reproducible when the token values have not changed.
try:
    with open("design-system/tokens.json") as source:
        previous = json.load(source)
    if previous.get("meta", {}).get("synced") and {**tokens, "meta": {**tokens["meta"], "synced": previous["meta"]["synced"]}} == previous:
        tokens["meta"]["synced"] = previous["meta"]["synced"]
except FileNotFoundError:
    pass
json.dump(tokens, open("design-system/tokens.json", "w"), indent=1, ensure_ascii=False)
names = [t["name"] for fam in ("color","spacing","radius","shadow","fontSize","lineHeight","letterSpacing","controlHeight") for t in tokens[fam]["tokens"]]
dup = {n for n in names if names.count(n) > 1}
print(len(names), "tokens; dupes:", dup)
