import re, json, subprocess, sys, os
src = open("src/beautiful-globals.css").read()
# 1. imports / sources
src = src.replace('@import "tailwindcss";', '@import "tailwindcss" source(none);\n@source "./components/atoms";\n@source "./components/primitives";\n@source "../../out/project/components";\n@source "../preview-classes.txt";', 1)
src = src.replace("@custom-variant dark (&:where(.dark, .dark *));", '@custom-variant dark (&:where([data-theme="dark"], [data-theme="dark"] *));')
# 2. drop the :root and .dark token blocks (tokens.json owns them)
def drop_block(s, start):
    i = s.index(start); depth = 0
    for j in range(s.index("{", i), len(s)):
        if s[j] == "{": depth += 1
        elif s[j] == "}":
            depth -= 1
            if depth == 0: return s[:i] + "/* Arcade: token block moved to tokens.json */" + s[j+1:]
s2 = drop_block(src, ":root {")
s2 = drop_block(s2, ".dark {")
# 3. theme inline: radii/fonts reference token vars
s2 = re.sub(r"--radius-(chip|control|card|window): \d+px;", lambda m: f"--radius-{m.group(1)}: var(--radius-{m.group(1)});", s2)
s2 = s2.replace("--font-sans: var(--font-inter), ui-sans-serif, system-ui, sans-serif;", "--font-sans: var(--font-body);")
s2 = s2.replace('--font-mono: var(--font-mono-face), ui-monospace, "SF Mono", monospace;', "--font-mono: var(--font-code);")
TW_TEXT = {"xs": (".75rem", "calc(1 / 0.75)"), "sm": (".875rem", "calc(1.25 / 0.875)"), "base": ("1rem", "calc(1.5 / 1)"), "lg": ("1.125rem", "calc(1.75 / 1.125)"), "xl": ("1.25rem", "calc(1.75 / 1.25)"), "2xl": ("1.5rem", "calc(2 / 1.5)"), "3xl": ("1.875rem", "calc(2.25 / 1.875)"), "4xl": ("2.25rem", "calc(2.5 / 2.25)"), "5xl": ("3rem", "1")}
extra = "\n".join(f"  --text-{k}: {v[0]};\n  --text-{k}--line-height: {v[1]};" for k, v in TW_TEXT.items())
extra += "\n  --ease-in: cubic-bezier(0.4, 0, 1, 1);\n  --ease-out: cubic-bezier(0, 0, 0.2, 1);\n  --ease-in-out: cubic-bezier(0.4, 0, 0.2, 1);"
s2 = s2.replace("@theme inline {", "@theme inline {\n  /* Arcade: Tailwind's own text scale and easings inlined, so arc's --text-* / --ease-in-out tokens don't collide */\n" + extra, 1)
# 4. .dark selectors -> data-theme
s2 = re.sub(r"\.dark(?=[\s,{])", '[data-theme="dark"]', s2)
# 5. body: plain page ground; stripes become an opt-in class
s2 = s2.replace("""body {
  background-color: var(--stripe-bg);""", """.arcade-stripes {
  background-color: var(--stripe-bg);""", 1)
s2 = s2.replace("""  background-attachment: fixed;
  color: var(--ink);
  font-feature-settings: "cv11", "ss01";
  font-size: 14px;
  letter-spacing: -0.01em;
  line-height: 1.5;
}""", """  background-attachment: fixed;
}

body {
  background-color: var(--page);
  color: var(--ink);
  font-family: var(--font-body);
  font-feature-settings: "cv11", "ss01";
  font-size: 14px;
  letter-spacing: -0.01em;
  line-height: 1.5;
}""", 1)
# 6. drop beautiful's own :focus-visible ring (arc's keyboard-only focus logic is used, in the accent)
s2 = s2.replace(""":focus-visible {
  outline: 2px solid var(--accent);
  outline-offset: 2px;
  border-radius: 4px;
}""", "/* Arcade: focus ring unified below (arc's keyboard-only rules, beautiful's accent) */")
assert ":root {" not in s2.split("@theme inline")[0], "root block left"
open("src/tw.css", "w").write(s2)
r = subprocess.run(["npx", "@tailwindcss/cli", "-i", "src/tw.css", "-o", "dist/tw.css"], capture_output=True, text=True)
print(r.stderr[-800:])
tw = open("dist/tw.css").read()
tokens = json.load(open("../out/project/tokens.json"))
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
open("dist/tw.css", "w").write(tw)
