/**
 * Where a source file lands in a consumer project, relative to its shadcn `components` alias. Every file installs under
 * one `iris/` folder and keeps the source layout:
 *   src/registry/components/button/button.tsx → iris/button/button.tsx
 *   src/registry/blocks/sign-in/sign-in.tsx   → iris/blocks/sign-in/sign-in.tsx
 *   src/components/primitives/PromptBar.tsx   → iris/primitives/PromptBar.tsx
 *   src/lib/utils.ts                          → iris/lib/utils.ts
 *   src/styles/tokens.css                     → iris/styles/tokens.css
 * Shared by scripts/registry/build.mjs (Node runs it with type stripping) and the site.
 */
export function installPath(file: string): string {
  const rel = file.replace(/^src\//, "");
  for (const prefix of ["registry/components/", "registry/", "components/"])
    if (rel.startsWith(prefix)) return `iris/${rel.slice(prefix.length)}`;
  return `iris/${rel}`;
}
