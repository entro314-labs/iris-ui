'use client'

import { Copy } from 'lucide-react'
import { useRef, useState } from 'react'

import { SplitButton } from '@/registry/components/split-button/split-button'

/**
 * Copy page, with a menu to view the page as Markdown or open it in Claude or ChatGPT with a prompt
 * that points at it. The Markdown is fetched once and kept for later copies.
 */
export function PageActions({
  markdownPath,
  markdownUrl,
  name,
}: {
  markdownPath: string
  markdownUrl: string
  name: string
}) {
  const cached = useRef<string | null>(null)
  const [label, setLabel] = useState('Copy page')
  const prompt = `I'm reading the documentation of the ${name} component from Iris UI: ${markdownUrl}\nHelp me use it in my React and TypeScript project, with examples, and point out the pitfalls.`
  const open = (url: string) => window.open(url, '_blank', 'noopener,noreferrer')

  async function copy() {
    try {
      if (!cached.current) {
        // Same origin, so copying works on any host the site runs on; the absolute URL is for the links and prompts.
        const response = await fetch(markdownPath)
        if (!response.ok) throw new Error(`Markdown request failed with ${response.status}`)
        cached.current = await response.text()
      }
      await navigator.clipboard.writeText(cached.current)
      setLabel('Copied')
    } catch {
      setLabel('Copy failed')
      return
    }
    window.setTimeout(() => setLabel('Copy page'), 1600)
  }

  return (
    <div className="flex flex-wrap items-center gap-2">
      {label === 'Copy failed' && (
        <a className="text-sm text-accent-ink underline" href={markdownPath}>
          View as Markdown
        </a>
      )}
      <SplitButton
        variant="secondary"
        label={label}
        icon={<Copy size={14} strokeWidth={1.75} aria-hidden="true" />}
        onClick={copy}
        actions={[
          { label: 'View as Markdown', onSelect: () => open(markdownUrl) },
          {
            label: 'Open in Claude',
            onSelect: () => open(`https://claude.ai/new?${new URLSearchParams({ q: prompt })}`),
          },
          {
            label: 'Open in ChatGPT',
            onSelect: () => open(`https://chatgpt.com/?${new URLSearchParams({ q: prompt })}`),
          },
        ]}
      />
    </div>
  )
}
