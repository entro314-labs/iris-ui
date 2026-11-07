'use client'

import { cn } from '@/lib/utils'
import { UsageMeter } from '@/registry/components/usage-meter/usage-meter'

export interface TokenMeterProps {
  /** The model's context window, in tokens. */
  window: number
  /** Tokens in the system prompt and instructions. */
  prompt?: number
  /** Tokens in the conversation so far. */
  history?: number
  /** Tokens in tool definitions and tool results. */
  tools?: number
  /** Tokens held back for the reply. */
  reply?: number
  /** Share of the window at which the meter warns that older messages will soon be dropped. */
  warnAt?: number
  label?: string
  className?: string
}

const thousands = (tokens: number) => tokens / 1000
const short = (tokens: number) =>
  tokens >= 1_000_000
    ? `${Number((tokens / 1_000_000).toFixed(1))}M`
    : `${Number((tokens / 1000).toFixed(tokens < 10_000 ? 1 : 0))}k`

/**
 * How full a model's context window is: the prompt, the history, tools and the room held for the
 * reply, against the window. Near the limit it says how much room is left before older messages are
 * dropped; over it, how much will be.
 */
export function TokenMeter({
  window: size,
  prompt = 0,
  history = 0,
  tools = 0,
  reply = 0,
  warnAt = 0.85,
  label = 'Context window, tokens',
  className,
}: TokenMeterProps) {
  const parts = [
    { id: 'prompt', label: 'Prompt', value: prompt },
    { id: 'history', label: 'History', value: history },
    { id: 'tools', label: 'Tools', value: tools },
    { id: 'reply', label: 'Reply', value: reply },
  ].filter((part) => part.value > 0)
  const used = prompt + history + tools + reply
  const left = size - used

  return (
    <div className={cn('grid min-w-0 gap-2', className)}>
      <UsageMeter
        label={label}
        unit="k"
        decimals={1}
        limit={thousands(size)}
        warnAt={warnAt}
        freeLabel="Room left"
        overLabel="Over the window"
        segments={parts.map(({ id, label: name, value }) => ({
          id,
          label: name,
          value: thousands(value),
        }))}
      />
      {/* The consequence in words, so the warning never rests on the meter's colour. */}
      {left < 0 ? (
        <p className="m-0 text-xs leading-body text-red" role="status">
          The oldest {short(-left)} tokens of history will be dropped before the next reply.
        </p>
      ) : used >= size * warnAt ? (
        <p className="m-0 text-xs leading-body text-orange" role="status">
          About {short(left)} tokens left before older messages are dropped.
        </p>
      ) : null}
    </div>
  )
}

export default TokenMeter
