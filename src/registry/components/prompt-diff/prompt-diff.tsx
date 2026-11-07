'use client'

import { cn } from '@/lib/utils'
import { DiffViewer } from '@/registry/components/diff-viewer/diff-viewer'

export interface PromptVersion {
  /** Such as "v12". */
  label: string
  prompt: string
  /** What this version produced for `input`. */
  output: string
  /** A short line such as "412 tokens · 2.1 s". */
  meta?: string
}

export interface PromptDiffProps {
  before: PromptVersion
  after: PromptVersion
  /** The input both versions ran on. */
  input?: string
  title?: string
  className?: string
}

/**
 * Two versions of a prompt side by side as a diff, with what each produced for the same input
 * underneath, so a change to the prompt can be judged by its effect.
 */
export function PromptDiff({ before, after, input, title = 'Prompt', className }: PromptDiffProps) {
  return (
    <section
      aria-label={`${title}: ${before.label} and ${after.label}`}
      className={cn('grid min-w-0 gap-3 font-body text-ink', className)}
    >
      {input ? (
        <div className="grid gap-1 rounded-control bg-inset px-3 py-2">
          <span className="text-xs font-medium text-ink-2">Input</span>
          <span className="text-sm leading-body">{input}</span>
        </div>
      ) : null}
      <DiffViewer
        title={`${title} · ${before.label} → ${after.label}`}
        before={before.prompt}
        after={after.prompt}
        view="split"
        context={3}
      />
      <div className="grid gap-3 md:grid-cols-2">
        {[before, after].map((version, index) => (
          <article
            key={version.label}
            aria-label={`Output of ${version.label}`}
            className="grid content-start gap-2 rounded-card bg-surface p-4 shadow-card"
          >
            <span className="flex items-baseline justify-between gap-2">
              <span className="font-mono text-xs font-medium">
                {version.label}
                <span className="font-body font-normal text-ink-2">
                  {index === 0 ? ' · before' : ' · after'}
                </span>
              </span>
              {version.meta ? (
                <span className="text-xs text-ink-2 tabular-nums">{version.meta}</span>
              ) : null}
            </span>
            <p className="m-0 text-sm leading-body whitespace-pre-wrap">{version.output}</p>
          </article>
        ))}
      </div>
    </section>
  )
}

export default PromptDiff
