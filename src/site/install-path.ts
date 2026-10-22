/**
 * Where a source file lands in a consumer project, relative to its shadcn `components` alias. Every file installs under
 * one `arcade/` folder and keeps the source layout:
 *   src/registry/components/button/button.tsx → arcade/button/button.tsx
 *   src/registry/blocks/sign-in/sign-in.tsx   → arcade/blocks/sign-in/sign-in.tsx
 *   src/components/primitives/PromptBar.tsx   → arcade/primitives/PromptBar.tsx
 *   src/lib/utils.ts                          → arcade/lib/utils.ts
 *   src/styles/tokens.css                     → arcade/styles/tokens.css
 * Shared by scripts/registry/build.mjs (Node runs it with type stripping) and the site.
 */
export function installPath(file: string): string {
  const rel = file.replace(/^src\//, "");
  for (const prefix of ["registry/components/", "registry/", "components/"]) if (rel.startsWith(prefix)) return `arcade/${rel.slice(prefix.length)}`;
  return `arcade/${rel}`;
}
