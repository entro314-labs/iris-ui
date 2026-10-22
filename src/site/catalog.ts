import fs from "node:fs";
import path from "node:path";
import registry from "../../registry.json";

/** One entry of registry.json, the catalogue the site, the shadcn registry and the bundle are all built from. */
export interface RegistryItem {
  name: string;
  type: string;
  title: string;
  description: string;
  categories?: string[];
  registryDependencies: string[];
  /** Components and blocks name their folder; foundation and lib items list their files. */
  dir?: string;
  files?: { path: string; type: string }[];
  meta: {
    kind: string;
    group?: string;
    /** The component's name on window.Arcade, which is also its design-system card. */
    export?: string;
    /** Extra cards that preview layouts of the same item. */
    variants?: string[];
    tags?: string[];
  };
}

export const items: RegistryItem[] = registry.items;

/** The files an item ships: everything in its folder, or its listed files. */
export function filesOf(item: RegistryItem): string[] {
  if (item.files) return item.files.map((f) => f.path);
  const dir = item.dir ?? "";
  return fs.readdirSync(dir).filter((f) => !f.startsWith(".")).sort().map((f) => `${dir}/${f}`);
}

/** Group order on the components index; items without a group (foundation, variants) are listed under Foundation. */
export const GROUPS = ["AI interface", "Actions", "Inputs", "Data display", "Charts", "Feedback", "Overlays & disclosure", "Text & motion", "Blocks"];

const CARDS = path.join(process.cwd(), "design-system", "components");

/** Design-system cards that have a preview page. */
export function cardNames(): string[] {
  return fs.readdirSync(CARDS).filter((name) => fs.existsSync(path.join(CARDS, name, "preview.html")));
}

/** The cards that preview an item: its own component plus any layout variants. */
export function previewsFor(item: RegistryItem): string[] {
  return [item.meta.export, ...(item.meta.variants ?? [])].filter((name): name is string => !!name && fs.existsSync(path.join(CARDS, name, "preview.html")));
}

export function readCard(name: string, file: "preview.html" | "README.md"): string | null {
  const full = path.join(CARDS, name, file);
  return fs.existsSync(full) ? fs.readFileSync(full, "utf8") : null;
}

/** Height and width from a preview's `<!-- @dsCard … height=N width=N -->` marker line. */
export function cardSize(html: string): { height: number; width: number | null } {
  const marker = html.split("\n", 1)[0] ?? "";
  const height = Number(/height=(\d+)/.exec(marker)?.[1] ?? 240);
  const width = /width=(\d+)/.exec(marker)?.[1];
  return { height, width: width ? Number(width) : null };
}
