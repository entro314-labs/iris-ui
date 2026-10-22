"""tokens.json -> tokens.css. Usage: tokens_css.py tokens.json [font-url-prefix | --no-font-face]
--no-font-face leaves the fonts to the caller (the site and registry load them from @fontsource-variable)."""
import json, re, sys
t = json.load(open(sys.argv[1]))
font_face = "--no-font-face" not in sys.argv[2:]
prefix = next((a for a in sys.argv[2:] if a != "--no-font-face"), "")
themes = [th["id"] for th in t["color"]["themes"]]
first = themes[0]
def val(v):
    m = re.fullmatch(r"\{(.+)\}", v)
    return f"var(--{m.group(1)})" if m else v
def per(tok, th):
    v = tok["value"]
    if isinstance(v, str): return v if th == first else None
    return v.get(th) if th == first else v.get(th)
out = []
blk = []
for fam in ("color", "shadow"):
    for tok in t[fam]["tokens"]:
        v = per(tok, first) if not isinstance(tok["value"], str) else tok["value"]
        blk.append(f"  --{tok['name']}: {val(v)};")
out.append(f':root, [data-theme="{first}"] {{\n' + "\n".join(blk) + "\n}")
for th in themes[1:]:
    blk = []
    for fam in ("color", "shadow"):
        for tok in t[fam]["tokens"]:
            v = tok["value"]
            if isinstance(v, dict) and th in v: blk.append(f"  --{tok['name']}: {val(v[th])};")
            elif isinstance(v, str) and v.startswith("{"): blk.append(f"  --{tok['name']}: {val(v)};")
            elif isinstance(v, dict) and str(v.get(first, "")).startswith("{"): blk.append(f"  --{tok['name']}: {val(v[first])};")
    out.append(f'[data-theme="{th}"] {{\n' + "\n".join(blk) + "\n}")
blk = []
for fam, d in t.items():
    if fam in ("color", "shadow", "type", "meta", "name", "version"): continue
    if isinstance(d, dict) and "tokens" in d:
        for tok in d["tokens"]: blk.append(f"  --{tok['name']}: {tok['value']};")
for k, v in t["type"]["families"].items(): blk.append(f"  --font-{k}: {v};")
out.append(":root {\n" + "\n".join(blk) + "\n}")
for g in t["type"]["groups"]:
    for s in g["styles"]:
        fam = s.get("family", g["family"])
        lines = [f"font-family: var(--font-{fam})", f"font-size: {s['fontSize']}", f"line-height: {s['lineHeight']}", f"font-weight: {s['fontWeight']}"]
        if "letterSpacing" in s: lines.append(f"letter-spacing: {s['letterSpacing']}")
        out.append(f".{s['name']} {{ " + "; ".join(lines) + "; }")
for f in (t["type"]["fonts"] if font_face else []):
    out.append(f"@font-face {{ font-family: \"{f['family']}\"; src: url(\"{prefix}{f['file']}\") format(\"woff2\"); font-weight: {f['weight']}; font-style: {f.get('style','normal')}; font-display: swap; }}")
print(f"/* {t['name']} — generated from tokens.json */\n" + "\n".join(out))
