/**
 * Where the registry is served from. Same resolution as scripts/registry/build.mjs. Read on the
 * server only.
 */
export const baseUrl = (
  process.env.REGISTRY_URL ||
  (process.env.VERCEL_PROJECT_PRODUCTION_URL &&
    `https://${process.env.VERCEL_PROJECT_PRODUCTION_URL}`) ||
  'http://localhost:3000'
).replace(/\/$/, '')

export const installCommand = (name: string) => `npx shadcn@latest add ${baseUrl}/r/${name}.json`
