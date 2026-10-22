import math, re
def oklch_to_srgb(L, C, H):
    h = math.radians(H); a = C*math.cos(h); b = C*math.sin(h)
    l_ = L + 0.3963377774*a + 0.2158037573*b
    m_ = L - 0.1055613458*a - 0.0638541728*b
    s_ = L - 0.0894841775*a - 1.2914855480*b
    l, m, s = l_**3, m_**3, s_**3
    r = 4.0767416621*l - 3.3077115913*m + 0.2309699292*s
    g = -1.2684380046*l + 2.6097574011*m - 0.3413193965*s
    bb = -0.0041960863*l - 0.7034186147*m + 1.7076147010*s
    return [min(1, max(0, x)) for x in (r, g, bb)]  # linear
def parse(v):
    v = v.strip()
    m = re.match(r'oklch\(\s*([\d.]+)(%?)\s+([\d.]+)\s+([\d.]+)\s*(?:/\s*([\d.]+)(%?))?\s*\)', v)
    if m:
        L = float(m.group(1)) / (100 if m.group(2) else 1)
        a = float(m.group(5)) / (100 if m.group(6) else 1) if m.group(5) else 1
        return oklch_to_srgb(L, float(m.group(3)), float(m.group(4))), a
    if v.startswith('#'):
        h = v[1:]
        if len(h) == 3: h = ''.join(c*2 for c in h)
        rgb = [int(h[i:i+2], 16)/255 for i in (0, 2, 4)]
        a = int(h[6:8], 16)/255 if len(h) == 8 else 1
        return [((c/12.92) if c <= 0.04045 else ((c+0.055)/1.055)**2.4) for c in rgb], a
    raise ValueError(v)
def blend(fg, bg):
    (f, a), (b, _) = fg, bg
    # blend in gamma space approx: convert to srgb gamma, blend, back
    g = lambda c: 12.92*c if c <= 0.0031308 else 1.055*c**(1/2.4)-0.055
    lin = lambda c: c/12.92 if c <= 0.04045 else ((c+0.055)/1.055)**2.4
    return [lin(g(x)*a + g(y)*(1-a)) for x, y in zip(f, b)], 1
def lum(rgb): return 0.2126*rgb[0] + 0.7152*rgb[1] + 0.0722*rgb[2]
def contrast(fg, bg):
    b = parse(bg); f = parse(fg)
    if f[1] < 1: f = blend(f, b)
    l1, l2 = lum(f[0]), lum(b[0])
    return (max(l1, l2)+0.05)/(min(l1, l2)+0.05)
