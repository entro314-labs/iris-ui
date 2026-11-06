import { ArrowUpRight } from 'lucide-react'
import Link from 'next/link'

import type { RegistryItem } from './catalog'
import { StatusBadge } from './status-badge'

/**
 * One item on the catalogue: its name with a New or Updated badge, then its description, or for an
 * updated item what changed. The arrow shows on hover and focus.
 */
export function ItemTile({
  item,
  showChanges = false,
}: {
  item: RegistryItem
  showChanges?: boolean
}) {
  const text = showChanges && item.meta.changes ? item.meta.changes : item.description
  return (
    <Link
      href={`/components/${item.name}`}
      className="group/tile relative flex min-w-0 flex-col gap-1 rounded-card bg-surface px-4 pt-3.5 pb-4 text-inherit no-underline shadow-card transition-[box-shadow,translate] duration-fast ease-standard hover:-translate-y-px hover:shadow-raised focus-visible:shadow-raised motion-reduce:transition-none motion-reduce:hover:translate-y-0"
    >
      <span className="flex min-w-0 items-center gap-2 pr-5">
        <b className="min-w-0 truncate text-[13px] leading-[1.4] font-semibold text-ink">
          {item.meta.export ?? item.title}
        </b>
        <StatusBadge status={item.meta.status} />
      </span>
      <span className="line-clamp-2 text-[12.5px] leading-[1.45] text-pretty text-ink-2">
        {text}
      </span>
      <ArrowUpRight
        size={14}
        strokeWidth={1.75}
        aria-hidden="true"
        className="absolute top-4 right-3.5 text-ink-3 opacity-0 transition-opacity duration-fast ease-standard group-hover/tile:opacity-100 group-focus-visible/tile:opacity-100 motion-reduce:transition-none"
      />
    </Link>
  )
}
