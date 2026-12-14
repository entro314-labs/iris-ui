"""Compiles the Tailwind part of the bundle stylesheet (src/styles/theme.css) and strips Tailwind's own copies of
names that tokens.css owns, so the token values always win. Run from the repository root."""
import re, json, subprocess, os
os.makedirs("dist/bundle", exist_ok=True)
# scan the components and every design-system preview for classes
open("dist/bundle/tw-entry.css", "w").write("""@import "tailwindcss" source(none);
@source "../../src/registry";
@source "../../src/lib";
@source "../../design-system/components";
@import "../../src/styles/strict.css";
@import "../../src/styles/theme.css";
""")
r = subprocess.run(["pnpm", "exec", "tailwindcss", "-i", "dist/bundle/tw-entry.css", "-o", "dist/bundle/tw.css"], capture_output=True, text=True)
print(r.stderr[-800:])
if r.returncode: raise SystemExit(f"tailwind failed: {r.stderr[-800:]}")
tw = open("dist/bundle/tw.css").read()
tokens = json.load(open("design-system/tokens.json"))
names = set()
for fam, d in tokens.items():
    if isinstance(d, dict) and "tokens" in d: names |= {t["name"] for t in d["tokens"]}
names |= {f"font-{k}" for k in tokens["type"]["families"]}
removed = []
def strip_root(m):
    body = m.group(2)
    def drop(d):
        nm = d.group(1)
        if nm in names: removed.append(nm); return ""
        return d.group(0)
    body = re.sub(r"\s*--([A-Za-z0-9_-]+):[^;{}]*;", drop, body)
    return m.group(1) + body + "}"
tw = re.sub(r"(:root, :host \{)([^}]*)\}", strip_root, tw)
print("stripped from Tailwind :root:", sorted(set(removed)))
leftover = re.findall(r"--([A-Za-z0-9_-]+):", re.search(r":root, :host \{([^}]*)\}", tw).group(1))
print("Tailwind :root keeps:", leftover)
open("dist/bundle/tw.css", "w").write(tw)
