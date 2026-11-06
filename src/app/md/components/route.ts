import { catalogueMarkdown } from '@/site/markdown'

/** Served at /components.md (see the rewrite in next.config.ts). */
export const dynamic = 'force-static'

export function GET() {
  return new Response(catalogueMarkdown(), {
    headers: { 'Content-Type': 'text/markdown; charset=utf-8' },
  })
}
