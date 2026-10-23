import fs from "node:fs";
import path from "node:path";
import tokens from "../../../design-system/tokens.json";

type Theme = "light" | "dark";
type Value = string | { light: string; dark?: string };
export interface Token {
  name: string;
  value: Value;
  usage: string;
}
export interface TypeStyle {
  name: string;
  fontSize: string;
  lineHeight: number | string;
  fontWeight: number;
  letterSpacing?: string;
  sample?: string;
  usage?: string;
  family?: string;
}

export const colors: Token[] = tokens.color.tokens as Token[];
export const shadows: Token[] = tokens.shadow.tokens as Token[];
export const spacing: Token[] = tokens.spacing.tokens as Token[];
export const radii: Token[] = tokens.radius.tokens as Token[];
export const controlHeights: Token[] = tokens.controlHeight.tokens as Token[];
export const typeGroups = tokens.type.groups as { name: string; family: string; styles: TypeStyle[] }[];

/** A token's literal value in one theme, following `{name}` references to other colour tokens. */
export function resolve(token: Token, theme: Theme, table: Token[] = colors): string {
  const raw = typeof token.value === "string" ? token.value : (token.value[theme] ?? token.value.light);
  const ref = /^\{(.+)\}$/.exec(raw);
  if (!ref) return raw;
  const target = table.find((t) => t.name === ref[1]);
  if (!target) throw new Error(`token ${token.name} references unknown ${ref[1]}`);
  return resolve(target, theme, table);
}

export const colorNamed = (name: string) => {
  const token = colors.find((t) => t.name === name);
  if (!token) throw new Error(`unknown colour token ${name}`);
  return token;
};

/* ── colour maths: enough to compute WCAG contrast for the oklch, hex and rgba values the tokens use ── */
type Rgba = { r: number; g: number; b: number; a: number }; // gamma-encoded sRGB, 0–1

function parseColor(value: string): Rgba {
  const hex = /^#([0-9a-f]{6})$/i.exec(value);
  if (hex) {
    const n = Number.parseInt(hex[1]!, 16);
    return { r: ((n >> 16) & 255) / 255, g: ((n >> 8) & 255) / 255, b: (n & 255) / 255, a: 1 };
  }
  const ok = /^oklch\(\s*([\d.]+)(%?)\s+([\d.]+)\s+([\d.]+)(?:\s*\/\s*([\d.]+))?\s*\)$/.exec(value);
  if (ok) {
    const L = Number(ok[1]) / (ok[2] ? 100 : 1);
    const C = Number(ok[3]);
    const h = (Number(ok[4]) * Math.PI) / 180;
    const a = C * Math.cos(h),
      b = C * Math.sin(h);
    const l = (L + 0.3963377774 * a + 0.2158037573 * b) ** 3;
    const m = (L - 0.1055613458 * a - 0.0638541728 * b) ** 3;
    const s = (L - 0.0894841775 * a - 1.291485548 * b) ** 3;
    const linear = [
      4.0767416621 * l - 3.3077115913 * m + 0.2309699292 * s,
      -1.2684380046 * l + 2.6097574011 * m - 0.3413193965 * s,
      -0.0041960863 * l - 0.7034186147 * m + 1.707614701 * s,
    ].map((c) => Math.min(1, Math.max(0, c)));
    const [r, g, bb] = linear.map((c) => (c <= 0.0031308 ? 12.92 * c : 1.055 * c ** (1 / 2.4) - 0.055)) as [
      number,
      number,
      number,
    ];
    return { r, g, b: bb, a: ok[5] ? Number(ok[5]) : 1 };
  }
  throw new Error(`unsupported colour ${value}`);
}

const lin = (c: number) => (c <= 0.04045 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4);
const luminance = ({ r, g, b }: Rgba) => {
  return 0.2126 * lin(r) + 0.7152 * lin(g) + 0.0722 * lin(b);
};

/** WCAG contrast of `fg` (composited over `bg` when translucent) against `bg`. */
export function contrast(fg: string, bg: string): number {
  const back = parseColor(bg);
  const front = parseColor(fg);
  const mixed = {
    r: front.r * front.a + back.r * (1 - front.a),
    g: front.g * front.a + back.g * (1 - front.a),
    b: front.b * front.a + back.b * (1 - front.a),
    a: 1,
  };
  const a = luminance(mixed),
    b = luminance(back);
  return (Math.max(a, b) + 0.05) / (Math.min(a, b) + 0.05);
}

/** Easings and durations from src/styles/extras.css (they are CSS-only: cubic-bezier() and linear() values). */
export function motion() {
  const css = fs.readFileSync(path.join(process.cwd(), "src", "styles", "extras.css"), "utf8");
  const easings = [...css.matchAll(/--ease-([\w-]+):\s*([^;]+);/g)].map(([, name, value]) => ({
    name: `ease-${name}`,
    value: value!.replace(/\s+/g, " ").trim(),
  }));
  const durations = [...css.matchAll(/--duration-([\w-]+):\s*(\d+)ms/g)].map(([, name, ms]) => ({
    name: `duration-${name}`,
    ms: Number(ms),
  }));
  return { easings, durations };
}
