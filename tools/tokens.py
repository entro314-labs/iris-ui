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
 C("page", "oklch(0.985 0.001 286.376)", "oklch(0.209 0.004 264.477)", "The page behind everything: app background and landing-page body. Cool, faintly blue-tinted near-white; never pure white (that is `surface`)."),
 C("canvas", "oklch(0.961 0.002 247.84)", "oklch(0.231 0.004 264.487)", "Recessed working areas a step below `page`: chat canvas, gallery wells, the area behind a card grid. Text on it: `ink` or `ink-2`."),
 C("surface", "oklch(1 0 0)", "oklch(0.26 0.006 271.191)", "Cards, inputs, menus and anything that sits ON the page. Pair with `shadow-card` (light) for its hairline edge. `ink` reads 16:1 on it, `ink-2` 5.9:1."),
 C("inset", "oklch(0.979 0.002 247.839)", "oklch(0.243 0.004 264.492)", "Wells inside a surface: code blocks, table headers, the quiet strip under a card's body."),
 C("hover", "oklch(0.97 0.002 247.839)", "oklch(0.289 0.006 271.22)", "Hover fill for rows, menu items and quiet buttons on `surface`."),
 C("hover-2", "oklch(0.933 0.003 247.86)", "oklch(0.318 0.007 274.747)", "Stronger hover / pressed fill; the resting fill of `ghost` buttons."),
 C("field", "oklch(0.961 0.001 286.375)", "oklch(0.293 0.006 271.223)", "Filled-field and pill-button resting background (prompt bars, the rail's “Book a call” pill)."),
 # ink
 C("ink", "oklch(0.247 0.006 258.361)", "oklch(0.964 0.002 247.839)", "Primary text and icons on `page`, `canvas`, `surface`, `inset` and `hover` (≥13:1 in both themes). Also the fill of the primary button and of an ON switch."),
 C("ink-2", "oklch(0.506 0.01 264.477)", "oklch(0.731 0.008 260.731)", "Secondary text: descriptions, metadata, inactive tabs. 5.2–5.9:1 on `page`/`canvas`/`surface` in light, 6.5–7.5:1 in dark."),
 C("ink-3", "oklch(0.695 0.009 264.505)", "oklch(0.541 0.01 264.484)", "Tertiary marks only: placeholders, disabled labels, timestamps beside stronger text, decorative glyphs. Source value kept exact: 2.7:1 on `surface` (light) / 3.1:1 (dark) — below 4.5:1, so never the only carrier of meaning."),
 # lines
 C("line", LINE_L, LINE_D, "Default hairline: card edges, dividers, table rules. Solid, never alpha. Decorative only (1.2:1) — controls that must be found use `line-strong` or a shadow ring."),
 C("line-strong", LS_L, "oklch(0.356 0.007 264.474)", "Stronger hairline: the button ring (`shadow-btn`), toolbar rules, the OFF switch track."),
 C("line-soft", "oklch(0.966 0.002 264.542)", "oklch(0.278 0.006 258.354)", "Softest rule: separators inside a surface, zebra edges."),
 C("stripe", "oklch(0.405 0 0 / 0.075)", "oklch(1 0 0 / 0.055)", "The 1px diagonal stripe of the signature page background (`.arcade-stripes`), drawn over `stripe-bg`."),
 C("stripe-bg", "oklch(0.97 0 0)", "oklch(0.226 0.004 264.485)", "Ground of the diagonal-stripe page background behind gallery and landing pages."),
 # accent
 C("accent", "oklch(0.626 0.205 254.947)", "oklch(0.68 0.173 253.301)", "The one blue accent: selection, focus outline, progress, links-as-actions, the accent button fill. 3.6:1 on `surface` (light) — fine for marks, rings and 19px+ bold text; for small text use `accent-ink`."),
 C("accent-ink", "oklch(0.556 0.187 255.617)", "oklch(0.788 0.113 248.33)", "Accent as TEXT and the accent button's hover fill. 4.8:1 on `surface` light, 8:1 dark."),
 C("accent-tint", "oklch(0.96 0.019 252.878)", "oklch(0.68 0.173 253.301 / 0.16)", "Selected-row and chip background, text selection. Text on it: `accent-ink` (4.3:1 light — use 13px medium or larger) or `ink`."),
 C("on-accent", "#ffffff", "{page}", "Text and glyphs ON an `accent` fill. White in light (3.6:1 — the source's choice; keep accent-filled labels 13px medium+), `page` in dark where the lighter accent wants dark text (5.4:1)."),
 # semantic
 C("green", "oklch(0.603 0.155 150.883)", "oklch(0.705 0.154 153.814)", "Success / done / additions. A condiment: icons, dots, the diff + count, always beside a word. 3.6:1 on `surface` in light."),
 C("green-tint", "oklch(0.958 0.017 159.118)", "oklch(0.705 0.154 153.814 / 0.14)", "Success pill and added-line background; its text is `green` or `ink`."),
 C("orange", "oklch(0.689 0.179 49.902)", "oklch(0.746 0.156 55.642)", "Warning / pending / needs review. Marks and labels beside a word; 3:1 on `surface` in light, so not for small body text."),
 C("orange-tint", "oklch(0.964 0.021 67.581)", "oklch(0.746 0.156 55.642 / 0.14)", "Warning pill background; its text is `ink` (orange text on it is 2.7:1 in light)."),
 C("red", "oklch(0.621 0.192 23.042)", "oklch(0.666 0.18 21.433)", "Danger / errors / deletions. Always with a word or icon. 4:1 on `surface` (light), 4.7:1 (dark)."),
 C("red-tint", "oklch(0.956 0.017 17.462)", "oklch(0.666 0.18 21.433 / 0.14)", "Error pill and removed-line background; text `red` (13px medium+) or `ink`."),
 # overlays
 C("tooltip-bg", "oklch(0.272 0.008 264.435)", "oklch(0.182 0.004 264.459)", "Dark tooltip and chart-hover card fill in both themes."),
 C("tooltip-fg", "oklch(0.976 0.002 247.839)", "oklch(0.964 0.002 247.839)", "Text on `tooltip-bg` (14:1 / 17:1)."),
 C("tooltip-muted", "oklch(0.731 0.008 260.731)", "oklch(0.731 0.008 260.731)", "Secondary text on `tooltip-bg` (6.3:1 / 7.9:1)."),
 C("tooltip-border", "oklch(0.356 0.007 264.474)", "oklch(0.308 0.006 258.354)", "Edge of the tooltip card."),
 # arc semantic layer -> aliases
 C("background", "{page}", None, "arc-library's name for the page. Alias of `page` — arc components read it (primary-button label colour, overlays)."),
 C("surface-raised", "{surface}", None, "arc's floating layers (menus, popovers, sheets). Alias of `surface`; elevation comes from `shadow-floating`."),
 C("surface-muted", "{hover}", None, "arc's quiet fill: secondary-button hover, segmented tracks, skeletons. Alias of `hover` so it stays distinct from `surface` in both themes."),
 C("foreground", "{ink}", None, "arc's primary text. Alias of `ink`."),
 C("text-secondary", "{ink-2}", None, "arc's supporting text. Alias of `ink-2`."),
 C("text-muted", "{ink-3}", None, "arc's hint text. Alias of `ink-3` — inherits its 2.7:1 caveat: hints and placeholders only."),
 C("border", "{line}", None, "arc's default edge. Alias of `line`."),
 C("border-subtle", "{line-soft}", None, "arc's faint separators. Alias of `line-soft`."),
 C("border-strong", "{line-strong}", None, "arc's emphasized edges and field hover borders. Alias of `line-strong`."),
 C("accent-strong", "{accent-ink}", None, "arc's deeper accent (text on tints, focus outline base). Alias of `accent-ink`."),
 C("accent-subtle", "{accent-tint}", None, "arc's accent wash (selected rows, active chips). Alias of `accent-tint`."),
 C("accent-foreground", "{on-accent}", None, "arc's text on an accent fill. Alias of `on-accent`."),
 C("success", "{green}", None, "arc's success status. Alias of `green`; always paired with a label."),
 C("warning", "{orange}", None, "arc's warning status. Alias of `orange`; always paired with a label."),
 C("danger", "{red}", None, "arc's destructive status. Alias of `red`; always paired with a label."),
 C("control-on", "{ink}", None, "Fill of a chosen selection control (switch track, checkbox, radio). `ink`, as beautiful-ui's switch does — neutral, not blue."),
 C("control-glyph", "{surface}", "{page}", "The check or dot drawn on `control-on` (16:1 light / 16:1 dark)."),
 C("control-track", "{line-strong}", None, "OFF track of switches and sliders."),
 C("control-track-hover", "oklch(86% 0 0)", "oklch(37% 0 0)", "OFF track on hover (arc's neutral value, kept exact)."),
 C("control-thumb", "oklch(100% 0 0)", "oklch(97% 0 0)", "Switch/slider thumb at rest: white in both themes so it reads on any track."),
 C("control-thumb-on", "oklch(100% 0 0)", "{page}", "Thumb on an ON track: white on the dark `ink` track in light; dark on the near-white ON track in dark."),
 C("control-fill", "{control-on}", "oklch(62% 0 0)", "Slider range fill. Same as `control-on`, except dark where a mid grey keeps the thumb distinct (arc's value)."),
 # charts
 C("series-1", "#1f7dcf", "#55adff", "Chart series 1 — every arc chart's first series. Blue, in step with `accent`."),
 C("series-2", "#7128a5", "#9c37be", "Chart series 2. arc's validated set: every pair clears CVD ΔE 9."),
 C("series-3", "#e58f00", "#e66e00", "Chart series 3."),
 C("series-4", "#009e84", "#00a861", "Chart series 4."),
 # arc brand gradient stops (used by site header/footer blocks)
 C("arc-gradient-from", "oklch(90% .045 300)", "oklch(38% .05 300)", "Lavender stop of the soft gradient wash used by the SiteHeader/SiteFooter blocks; text on it `ink`."),
 C("arc-gradient-to", "oklch(92% .045 65)", "oklch(40% .045 60)", "Peach stop of the same wash."),
]
shadows = [
 C("shadow-xs", SX, None, "Smoothest single-layer lift (shadow-plugin xs). Resting buttons."),
 C("shadow-sm", SS, None, "Six-layer smooth stack (shadow-plugin sm) under cards."),
 C("shadow-md", SM, None, "Five-layer smooth stack (shadow-plugin md) under raised panels."),
 C("shadow-lg", SL, None, "Five-layer smooth stack (shadow-plugin lg) under overlays."),
 C("shadow-hairline", f"0 0 0 1px {LINE_L}", f"0 0 0 1px {LINE_D}", "A 1px `line` ring with no lift — the segmented-control thumb, flat tiles."),
 C("shadow-btn", f"0 0 0 1px {LS_L}, {SX}", "0 0 0 1px oklch(1 0 0 / 0.1), 0 1px 2px oklch(0 0 0 / 0.3)", "Secondary button: `line-strong` ring + xs lift. In dark the ring turns a faint white edge."),
 C("shadow-card", f"0 0 0 1px {LINE_L}, {SS}", "0 0 0 1px oklch(1 0 0 / 0.11), 0 1px 2px oklch(0 0 0 / 0.2), 0 2px 6px oklch(0 0 0 / 0.2)", "Cards: hairline ring baked into the shadow, so no separate border."),
 C("shadow-raised", f"0 0 0 1px {LINE_L}, {SM}", "0 0 0 1px oklch(1 0 0 / 0.13), 0 2px 10px oklch(0 0 0 / 0.22)", "Raised panels and hovered cards. arc's components also read this name."),
 C("shadow-overlay", f"0 0 0 1px {LINE_L}, {SL}", "0 0 0 1px oklch(1 0 0 / 0.15), 0 8px 28px oklch(0 0 0 / 0.34)", "Menus, popovers, dialogs, the prompt bar."),
 C("shadow-inset-field", "inset 0 1px 2px oklch(0 0 0 / 0.12)", "inset 0 1px 2px oklch(0 0 0 / 0.4)", "Pressed-in fields: OTP cells, toggles' wells."),
 C("shadow-resting", SX, "0 1px 2px oklch(0 0 0 / 0.3)", "arc's resting lift (button hover). Set to beautiful-ui's smooth xs — no ring, because arc components draw their own border."),
 C("shadow-floating", SL, "0 8px 28px oklch(0 0 0 / 0.34)", "arc's floating layers (menus, popovers, sheets). beautiful-ui's smooth lg stack — no ring, arc draws the border."),
 C("control-thumb-shadow", "0 0 0 .5px oklch(0% 0 0 / .07), 0 1px 2px oklch(0% 0 0 / .14), 0 2px 6px oklch(0% 0 0 / .06)", "0 0 0 .5px oklch(0% 0 0 / .3), 0 1px 2px oklch(0% 0 0 / .35), 0 2px 6px oklch(0% 0 0 / .2)", "Switch and slider thumbs (arc's value)."),
]
S = lambda n, v, u: {"name": n, "value": v, "usage": u}
spacing = [S("space-1", ".25rem", "4px — icon-to-label gaps inside chips."), S("space-2", ".5rem", "8px — gap between controls in a row."), S("space-3", ".75rem", "12px — card padding for small primitives (beautiful's `primitive-card-pad`)."), S("space-4", "1rem", "16px — default card and dialog padding."), S("space-5", "1.25rem", "20px — section padding on mobile (gallery rail)."), S("space-6", "1.5rem", "24px — gaps between cards."), S("space-8", "2rem", "32px — block padding on landing sections."), S("space-10", "2.5rem", "40px."), S("space-12", "3rem", "48px — gap above a section heading."), S("space-16", "4rem", "64px — landing section rhythm."), S("space-20", "5rem", "80px."), S("space-24", "6rem", "96px — hero top padding.")]
radius = [S("radius-chip", "6px", "Chips, tags, kbd, small icon tiles."), S("radius-control", "8px", "Buttons that aren't pills, inputs, menu items, segmented thumbs. arc's controls read it too (beautiful-ui's 8px replaces arc's 18px)."), S("radius-card", "10px", "Cards and tables."), S("radius-window", "14px", "Windows, dialogs, the prompt bar, landing-page frames."), S("radius-panel", "10px", "arc's menus, popovers and panels — set equal to `radius-card` so arc layers match beautiful cards."), S("radius-surface", "14px", "arc's large surfaces (sheets, hero frames) — equal to `radius-window`."), S("radius-pill", "9999px", "Pills: beautiful-ui's default button shape, badges, switches, segmented controls.")]
fontsize = [S("text-xs", ".75rem", "12px — arc captions, badges, table meta."), S("text-sm", ".875rem", "14px — arc controls and body in components."), S("text-base", "1rem", "16px — arc field text on touch, long-form body."), S("text-lg", "1.125rem", "18px — card titles in blocks."), S("text-xl", "1.375rem", "22px — small display titles."), S("text-2xl", "1.75rem", "28px — section titles."), S("text-3xl", "2.25rem", "36px — landing section headings (Geist)."), S("text-4xl", "3.25rem", "52px — hero headings on tablet+."), S("text-5xl", "4.5rem", "72px — the largest hero heading.")]
leading = [S("leading-display", "1.1", "Line height for Geist display headings."), S("leading-body", "1.4", "Line height for arc component text (beautiful body copy uses 1.5).")]
tracking = [S("tracking-display", "-.03em", "Display headings: tight, Geist."), S("tracking-body", "-.01em", "Interface text — the same -0.01em beautiful-ui sets on body.")]
controls = [S("control-height-sm", "2rem", "32px — compact controls. Arcade tightens arc's 36px toward beautiful-ui's 27–32px pills."), S("control-height-md", "2.25rem", "36px — default arc field and button height (arc: 44px)."), S("control-height-lg", "2.5rem", "40px — large CTA controls on landing pages (arc: 50px).")]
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
    st("title", "21px", 1.375, 600, "-0.02em", "Beautiful UI for AI-native interfaces.", "App page titles and the gallery rail headline."),
    st("heading", "17px", 1.4, 600, "-0.01em", "Approve this change?", "Card and dialog titles."),
    st("body-lg", "16px", 1.4, 400, "-0.01em", "Every primitive is one self-contained file.", "arc field text and long-form body (`text-base`)."),
    st("body", "14px", 1.5, 400, "-0.01em", "Streaming answers render word by word as tokens arrive.", "Default interface text — what `body` is set in."),
    st("label", "13px", 1.4, 500, "-0.01em", "Run tool", "Buttons, tabs, menu items, segmented options: the most common size in beautiful-ui."),
    st("label-sm", "12.5px", 1.4, 500, "-0.01em", "Built by Turbo", "Compact labels, nav rows, chip text."),
    st("small", "12px", 1.5, 400, "-0.01em", "Updated 2 minutes ago", "Metadata, footers, table meta."),
    st("caption", "11.5px", 1.4, 500, "-0.005em", "3 sources", "Pills, counts, tool-chip captions."),
    st("micro", "10.5px", 1.3, 500, "0", "BETA", "Tiny status tags and chart ticks; uppercase only with `ink-2` or stronger.")]},
  {"name": "Code", "family": "code", "styles": [
    st("code", "12.5px", "20px", 400, "0", "const reply = await agent.run(prompt);", "Code blocks and diffs."),
    st("code-sm", "12px", "18px", 400, "0", "tool.call(\"search\")", "Inline code, tool-call lines, file paths.")]}]}
tokens = {
 "name": "Arcade", "version": 1,
 "color": {"themes": [{"id": "light", "name": "Light"}, {"id": "dark", "name": "Dark"}], "tokens": colors},
 "type": types,
 "spacing": {"tokens": spacing},
 "radius": {"tokens": radius},
 "shadow": {"tokens": shadows},
 "fontSize": {"note": "arc-library's text scale, read by its components as `var(--text-*)`. Tailwind's own `text-*` utilities used by beautiful-ui keep Tailwind's sizes.", "tokens": fontsize},
 "lineHeight": {"tokens": leading},
 "letterSpacing": {"tokens": tracking},
 "controlHeight": {"note": "Heights of arc fields and buttons. Arcade's own choice: tightened toward beautiful-ui's density.", "tokens": controls},
 "meta": {"source": "github", "repo": "slev12397/beautiful-ui + kuratlielia/arc-library", "ref": "beautiful-ui main@44a274e; arc-library main@d2db2a9", "paths": {"tokens": ["beautiful-ui: app/globals.css", "arc-library: registry/foundation.css"], "fonts": ["@fontsource-variable/inter, geist, jetbrains-mono (latin subsets)"], "assets": [], "docs": ["beautiful-ui: README.md", "arc-library: README.md", "uiarc.dev/components/*/markdown"]}, "components": {"beautiful-ui": "components/atoms/*, components/primitives/*", "arc-library": "registry/components/*, registry/blocks/*"}, "synced": datetime.date.today().isoformat(), "blend": "beautiful-ui is the visual base (values); arc-library's semantic names are aliased onto it."}
}
import os
os.makedirs("out/project", exist_ok=True)
json.dump(tokens, open("out/project/tokens.json", "w"), indent=1, ensure_ascii=False)
names = [t["name"] for fam in ("color","spacing","radius","shadow","fontSize","lineHeight","letterSpacing","controlHeight") for t in tokens[fam]["tokens"]]
dup = {n for n in names if names.count(n) > 1}
print(len(names), "tokens; dupes:", dup)
