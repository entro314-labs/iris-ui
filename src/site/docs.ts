import fs from "node:fs";
import { marked } from "marked";
import type { RegistryItem } from "./catalog";
import { installPath } from "./install-path";

/** The import a consumer writes after installing the item, or null for items without a component (foundation, styles). */
export function importLine(item: RegistryItem): string | null {
  const name = item.meta.export;
  if (!name) return null;
  const file = item.files.find((f) => /\.tsx?$/.test(f.path) && new RegExp(`^export (?:default )?(?:async )?(?:function|const|class) ${name.replace(/^Arc/, "")}\\b`, "m").test(fs.readFileSync(f.path, "utf8")));
  if (!file) return null;
  const source = fs.readFileSync(file.path, "utf8");
  const local = name.replace(/^Arc/, "");
  const from = `@/components/${installPath(file.path).replace(/\.tsx?$/, "")}`;
  return new RegExp(`^export default (?:async )?function ${local}\\b`, "m").test(source)
    ? `import ${name} from "${from}";`
    : `import { ${local === name ? name : `${local} as ${name}`} } from "${from}";`;
}

/** A card README as HTML. Its window.Arcade usage line becomes the registry import. */
export function readmeHtml(markdown: string, importStatement: string | null): string {
  const md = importStatement ? markdown.replace(/^const \{[^}]*\} = window\.Arcade;$/m, importStatement) : markdown;
  return marked.parse(md, { async: false });
}
