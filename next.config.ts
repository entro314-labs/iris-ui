import type { NextConfig } from 'next'

const nextConfig: NextConfig = {
  // The badge would show up in the visual-regression screenshots of /preview pages.
  devIndicators: false,
  // Markdown versions of the docs for AI tools: /components.md and /components/<name>.md, served by src/app/md.
  // beforeFiles, so they win over the statically generated component pages.
  // oxlint-disable-next-line typescript/require-await -- Next.js types rewrites() as returning a promise
  async rewrites() {
    return {
      beforeFiles: [
        { source: '/components.md', destination: '/md/components' },
        { source: '/components/:name.md', destination: '/md/components/:name' },
      ],
      afterFiles: [],
      fallback: [],
    }
  },
}

export default nextConfig
