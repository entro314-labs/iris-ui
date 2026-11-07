import { PackageCommand } from '@/registry/components/package-command/package-command'

/**
 * A shadcn install command with a pnpm, npm, yarn and bun switch. The choice changes every install
 * command on the page and is remembered in this browser; the server renders npm.
 */
export function InstallCommand({ url, className }: { url: string; className?: string }) {
  return <PackageCommand command={`npx shadcn@latest add ${url}`} className={className} />
}
