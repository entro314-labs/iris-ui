"""Arcade patches over the copied sources (idempotent). Removes arc-library's own brand marks/name and
third-party logo files from defaults; exports helper hooks."""
import re, shutil, os, glob
# start from pristine arc-library sources every run, so patches are applied exactly once
shutil.rmtree("src/registry"); shutil.copytree("../src/arc-library/registry", "src/registry")
for f in glob.glob("../src/arc-library/lib/*"): shutil.copy(f, "src/lib/")
for c in glob.glob("src/registry/**/*.module.css", recursive=True):
    open(c + ".d.ts", "w").write("declare const styles: Record<string, string>; export default styles;\n")
def patch(path, pairs, regex=False):
    p = "src/" + path; s = open(p).read(); o = s
    for a, b in pairs:
        if regex: s = re.sub(a, b, s, flags=re.S)
        else:
            if a in s: s = s.replace(a, b)
    if s != o: open(p, "w").write(s); print("patched", path)
MONO = 'style={{ display: "grid", placeItems: "center", borderRadius: 6, background: "var(--surface-muted)", color: "var(--text-secondary)", font: "600 11px/1 var(--font-body)", backgroundImage: "none" }}'
# brand marks -> no mark (name in plain type)
patch("registry/blocks/site-header/site-header.tsx", [(r'export function ArcMark\(props: \{ className\?: string \}\) \{.*?</svg>;\n\}', 'export function ArcMark(_props: { className?: string }) {\n  return null; /* Arcade: no logo mark yet — the brand name is set in plain type */\n}'),
  ('brand = { name: "Arc" }', 'brand = { name: "Arcade" }'), ('"Get Arc"', '"Get Arcade"'), ('?? "Arc"}', '?? "Arcade"}')], regex=False)
patch("registry/blocks/site-header/site-header.tsx", [(r'export function ArcMark\(props: \{ className\?: string \}\) \{.*?</svg>;\n\}', 'export function ArcMark(_props: { className?: string }) {\n  return null; /* Arcade: no logo mark yet — the brand name is set in plain type */\n}')], regex=True)
patch("registry/blocks/site-footer/site-footer.tsx", [(r'function ArcMark\(\{ className \}: \{ className\?: string \}\) \{.*?</svg>;\n\}', 'function ArcMark(_props: { className?: string }) {\n  return null; /* Arcade: no logo mark yet */\n}'),
  (r'<svg className=\{styles\.bigMark\}.*?</svg>', '<div className={styles.bigMark} style={{ font: "600 clamp(96px, 24vw, 300px)/.78 var(--font-display)", letterSpacing: "-.055em", color: "color-mix(in oklab, var(--foreground) 9%, transparent)", textAlign: "center", whiteSpace: "nowrap", overflow: "hidden" }}>{brand.name}</div>')], regex=True)
patch("registry/blocks/site-footer/site-footer.tsx", [('brand = { name: "Arc" }', 'brand = { name: "Arcade" }'), ("large fading Arc mark", "large fading brand wordmark")])
patch("registry/blocks/login-centered/login-centered.tsx", [('<span className={styles.mark}><svg width="20" height="20" viewBox="0 0 20 20" fill="none" aria-hidden="true"><path d="M3 15a7 7 0 0 1 14 0" stroke="currentColor" strokeWidth="2" strokeLinecap="round" /><circle cx="10" cy="15" r="1.75" fill="currentColor" /></svg>Arc</span>', '<span className={styles.mark}>Arcade</span>'),
  ("Sign in to Arc<", "Sign in to Arcade<"), ('"Welcome to Arc"', '"Welcome to Arcade"')])
patch("registry/blocks/sign-in/sign-in.tsx", [("Sign in to Arc<", "Sign in to Arcade<"), ('"Arc member"', '"Arcade member"')])
patch("registry/blocks/signup-form/signup-form.tsx", [('"Create an Arc account"', '"Create an Arcade account"')])
patch("registry/blocks/contact-section/contact-section.tsx", [("who ship with Arc answer", "who ship with Arcade answer")])
patch("registry/blocks/faq-section/faq-section.tsx", [('"What is Arc?"', '"What is Arcade?"'), ('answer: "Arc is a library of', 'answer: "Arcade is a design system of'), ('"Can I use Arc in client projects?"', '"Can I use Arcade in client projects?"'), ('answer: "Arc targets', 'answer: "Arcade targets')])
# hero samples: fictional customers, monograms instead of third-party logo files
patch("registry/blocks/hero-section/hero-cadence.tsx", [(r'const BRANDS = \[.*?\];', 'const BRANDS = ["Northwind", "Halden", "Quill", "Brightline", "Fernway", "Ostra", "Kestrel"].map(name => ({ name, logo: "" }));'),
  (r'<i style=\{\{ maskImage: `url\(\$\{brand\.logo\}\)`, WebkitMaskImage: `url\(\$\{brand\.logo\}\)` \}\} aria-hidden="true" />', '')], regex=True)
patch("registry/blocks/hero-section/hero-lumen-data.ts", [(r'\{ name: "Linear", logo: "[^"]+"', '{ name: "Northwind", logo: ""'), (r'\{ name: "Raycast", logo: "[^"]+"', '{ name: "Halden", logo: ""'), (r'\{ name: "Vercel", logo: "[^"]+", mono: true', '{ name: "Quill", logo: ""'), (r'\{ name: "Loom", logo: "[^"]+"', '{ name: "Fernway", logo: ""'), (r'\{ name: "Supabase", logo: "[^"]+"', '{ name: "Ostra", logo: ""'), (r'\{ name: "Framer", logo: "[^"]+", mono: true', '{ name: "Brightline", logo: ""'), ("led by Linear", "led by Northwind")], regex=True)
patch("registry/blocks/hero-section/hero-lumen.tsx", [('<span className={styles.logo} data-mono={mover.mono || undefined} style={mover.mono ? { maskImage: `url(${mover.logo})`, WebkitMaskImage: `url(${mover.logo})` } : { backgroundImage: `url(${mover.logo})` }} />', '<span className={styles.logo} aria-hidden="true" ' + MONO + '>{mover.name[0]}</span>')])
patch("registry/blocks/hero-section/hero-relay.tsx", [('const logo = (name: string) => <span className={styles.logo} style={{ backgroundImage: `url(/block-logos/${name}.svg)` }} aria-hidden="true" />;', 'const logo = (name: string) => <span className={styles.logo} aria-hidden="true" ' + MONO + '>{name[0]!.toUpperCase()}</span>;')])
patch("registry/blocks/logo-marquee/logo-marquee.tsx", [(r'const exampleBrands: LogoMarqueeBrand\[\] = \[.*?\];', 'const exampleBrands: LogoMarqueeBrand[] = ["Northwind", "Halden", "Quill", "Brightline", "Fernway", "Ostra", "Kestrel"].map(name => ({ name, icon: "" }));'),
  (r'function BrandMark\(\{ brand, tone \}: \{ brand: LogoMarqueeBrand; tone: LogoMarqueeTone \}\) \{\n', 'function BrandMark({ brand, tone }: { brand: LogoMarqueeBrand; tone: LogoMarqueeTone }) {\n  if (!brand.icon && !brand.colorIcon) return null; /* Arcade: name-only brands */\n')], regex=True)
# demo media that only exists on uiarc.dev: portraits -> initials fallback, photos -> a flat neutral placeholder
import os
PHOTO = "data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 1600 1000'%3E%3Crect width='1600' height='1000' fill='%23e3e7ee'/%3E%3Crect x='0' y='640' width='1600' height='360' fill='%23d3d9e3'/%3E%3Ccircle cx='1180' cy='330' r='150' fill='%23c4ccd9'/%3E%3Crect x='220' y='420' width='420' height='320' rx='14' fill='%23cbd2de'/%3E%3C/svg%3E"
for root, _, files in os.walk("src"):
    for fn in files:
        if not fn.endswith((".ts", ".tsx")): continue
        p = os.path.join(root, fn); s = open(p).read(); o = s
        s = re.sub(r'"/media/people/[^"]+"', '""', s)
        s = re.sub(r'"/media/photos/[^"]+"', '"' + PHOTO + '"', s)
        if s != o: open(p, "w").write(s); print("media patched", p)
