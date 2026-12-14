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
      return [alias ?? local, { file: `src/${module}`, local: local! }] as const
    }),
  ),
)

/** Group the card's public bindings by installed file. */
function installedImports(bindings: string[]) {
  const modules = new Map<string, { primary?: string; named: Set<string> }>()
  for (const binding of bindings) {
    const [name, alias] = binding.split(/\s*:\s*/)
    const entry = name && barrel.get(name)
    if (!name || !entry) throw new Error(`Unknown Iris export: ${binding}`)
    const from = `@/components/${installPath(entry.file)}`
    const group = modules.get(from) ?? { named: new Set<string>() }
    const localName = alias ?? name
    if (entry.local === 'default') group.primary = localName
    else group.named.add(entry.local === localName ? localName : `${entry.local} as ${localName}`)
    modules.set(from, group)
  }
  return [...modules].map(([from, { primary, named }]) => {
    const names = named.size ? `{ ${[...named].join(', ')} }` : null
    return `import ${[primary, names].filter(Boolean).join(', ')} from "${from}";`
  })
}

const classicBinding = /^const \{([^}]*)\}\s*=\s*window\.Iris;?$/m

/** Only supply a separate import when the example does not already supply one. */
export function importLine(item: RegistryItem, readme: string | null): string | null {
  return item.meta.export && !classicBinding.test(readme ?? '')
    ? installedImports([item.meta.export]).join('\n')
    : null
}

export function installedUsage(markdown: string): string {
  return markdown.replace(/^```\w*\n[\s\S]*?^```$/gm, (example) =>
    example.replace(classicBinding, (_, names: string) => {
      const imports = installedImports(
        names
          .split(',')
          .map((name) => name.trim())
          .filter(Boolean),
      )
      if (/\bh\(/.test(example)) imports.unshift('import { createElement as h } from "react";')
      if (/\bReact\./.test(example)) imports.unshift('import * as React from "react";')
      return imports.join('\n')
    }),
  )
}

export function readmeHtml(markdown: string): string {
  return marked.parse(installedUsage(markdown), { async: false })
}
