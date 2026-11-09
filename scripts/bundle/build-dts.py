import re, json, os
idx = open("src/index.tsx").read()
mods = []  # (path, [(orig, alias, isdefault)])
for m in re.finditer(r'export \{ ([^}]+) \} from "\./([^"]+)";', idx):
    specs = []
    for s in m.group(1).split(","):
        s = s.strip()
        mm = re.match(r"(\w+)(?: as (\w+))?$", s)
        specs.append((mm.group(1), mm.group(2) or mm.group(1)))
    mods.append((m.group(2), specs))
cards = {c["name"] for c in json.load(open("dist/bundle/cards.json"))}
out = ["/* Iris UI — component types. Documentation only (not type-checked); generated from the TypeScript sources in src/registry.",
       " * Every component is on window.Iris. Card components carry a `<Name>Props` type. */",
       "import type * as React from \"react\";", "import type { ReactNode, CSSProperties, HTMLAttributes, ButtonHTMLAttributes, InputHTMLAttributes, TextareaHTMLAttributes, ComponentPropsWithoutRef, ComponentProps, Ref, RefObject, ElementType, KeyboardEvent, MouseEvent, PointerEvent, ChangeEvent, FocusEvent, FormEvent, ComponentType, Dispatch, SetStateAction, ImgHTMLAttributes, AnchorHTMLAttributes, SVGProps, JSX } from \"react\";", ""]
defined = set()
def block_end(s, i):
    d = 0
    for j in range(i, len(s)):
        if s[j] in "{(<[": d += 1
        elif s[j] in "})>]" and not (s[j] == ">" and j > 0 and s[j-1] == "="):
            d -= 1
            if d == 0: return j
    return len(s) - 1
for path, specs in mods:
    f = "dist/bundle/dts/src/" + path + ".d.ts"
    if not os.path.exists(f): continue
    t = open(f).read()
    t = re.sub(r'^import [^;]*;\n', "", t, flags=re.M)
    t = t.replace('import("react").', "React.")
    t = re.sub(r'import\("[^"]+"\)\.', "", t)
    names_here = set(re.findall(r"^export (?:declare )?(?:interface|type|function|const|default function|class) (\w+)", t, re.M))
    alias = {o: a for o, a in specs if o != "default"}
    for o, a in specs:
        if o == "default":
            dm = re.search(r"^export default function (\w+)", t, re.M)
            if dm: alias[dm.group(1)] = a
    ren = {}
    for o, a in alias.items():
        if o != a:
            ren[o] = a
            if o + "Props" in names_here: ren[o + "Props"] = a + "Props"
    card = next((a for a in alias.values() if a in cards), None) or (specs[0][1])
    for n in names_here:
        if n not in ren and n in defined: ren[n] = card + n
    for o, a in sorted(ren.items(), key=lambda kv: -len(kv[0])):
        t = re.sub(r"\b%s\b" % o, a, t)
    t = re.sub(r"^export default function ", "export declare function ", t, flags=re.M)
    t = re.sub(r"^export function ", "export declare function ", t, flags=re.M)
    # lift inline props literal of card component into <Card>Props
    for a in alias.values():
        if a not in cards or (a + "Props") in t: continue
        fm = re.search(r"^export declare function %s(<[^(]*>)?\(" % a, t, re.M)
        if not fm: continue
        p0 = fm.end() - 1; p1 = block_end(t, p0)
        params = t[p0 + 1:p1]
        cm = re.match(r"\s*\{.*?\}\s*(\??):\s*", params, re.S) if params.strip().startswith("{") else None
        if cm and params[cm.end():].strip().startswith("{"):
            lit_start = cm.end(); lit_end = block_end(params, lit_start)
            lit = params[lit_start:lit_end + 1]
            iface = f"export interface {a}Props {lit}\n"
            t = t[:fm.start()] + iface + t[fm.start():p0 + 1] + f"props{cm.group(1)}: {a}Props" + params[lit_end + 1:] + t[p1:]
        elif cm:
            typ = params[cm.end():].strip().rstrip(",")
            if re.match(r"^\w+$", typ) and typ != a + "Props":
                t += f"export type {a}Props = {typ};\n"
    defined |= set(re.findall(r"^export (?:declare )?(?:interface|type|function|const|class) (\w+)", t, re.M))
    out.append(f"// ── {', '.join(a for _, a in specs)} · src/{path}.tsx")
    out.append(t.strip() + "\n")
s = "\n".join(out)
open("dist/bundle/index.d.ts", "w").write(s)
missing = [c for c in cards if f"{c}Props" not in s]
print(len(s)//1024, "KB; cards without <Name>Props:", missing)
extra = '''
// ── Props for components whose signatures name Base UI root props or take none
/** Base UI Dialog root props. Children: DialogTrigger + DialogContent. */
export interface DialogProps { open?: boolean; defaultOpen?: boolean; onOpenChange?: (open: boolean, details?: unknown) => void; modal?: boolean | 'trap-focus'; children?: ReactNode; }
/** Base UI Dialog root props, rendered as a side drawer. Children: DrawerTrigger + DrawerContent. */
export interface DrawerProps { open?: boolean; defaultOpen?: boolean; onOpenChange?: (open: boolean, details?: unknown) => void; modal?: boolean | 'trap-focus'; children?: ReactNode; }
/** A complete demo block: takes no props. Copy its source to change copy and data. */
export interface PageHeaderProps {}
/** A complete demo block: takes no props. */
export interface EmptyStatesProps {}
/** A complete demo block: takes no props. */
export interface PlanComparisonProps {}
/** The CtaHorizon card is CtaSection with variant="horizon". */
export type CtaHorizonProps = CtaSectionProps;
'''
s = open("dist/bundle/index.d.ts").read() + extra
open("dist/bundle/index.d.ts", "w").write(s)
print("missing now:", [c for c in cards if f"{c}Props" not in s])
