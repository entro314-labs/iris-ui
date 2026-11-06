import fs from 'node:fs'
import path from 'node:path'

import { marked } from 'marked'

import type { RegistryItem } from './catalog'
import { installPath } from './install-path'

/**
 * Export name → module, from the generated barrel (src/index.tsx), which lists every component's
 * own file.
 */
const barrel = new Map(
  [
    ...fs
      .readFileSync(path.join(process.cwd(), 'src', 'index.tsx'), 'utf8')
      .matchAll(/^export \{ ([^}]+) \} from "\.\/([^"]+)";$/gm),
  ].flatMap(([, names, module]) =>
    names!.split(',').map((spec) => {
      const [local, alias] = spec.trim().split(' as ')
      return [alias ?? local, { file: `src/${module}`, isDefault: local === 'default' }] as const
    }),
  ),
)

/**
 * The import a consumer writes after installing the item, or null for items without a component
 * (foundation, styles).
 */
export function importLine(item: RegistryItem): string | null {
  const name = item.meta.export
  const entry = name ? barrel.get(name) : undefined
  if (!name || !entry) return null
  const from = `@/components/${installPath(entry.file)}`
  return entry.isDefault ? `import ${name} from "${from}";` : `import { ${name} } from "${from}";`
}

/** A card README as HTML. Its window.Iris usage line becomes the registry import. */
export function readmeHtml(markdown: string, importStatement: string | null): string {
  const md = importStatement
    ? markdown.replace(/^const \{[^}]*\} = window\.Iris;$/m, importStatement)
    : markdown
  return marked.parse(md, { async: false })
}
