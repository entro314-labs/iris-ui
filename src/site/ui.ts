/** Class strings shared by the site's catalogue, component and brand-book pages. */
export const ui = {
  main: 'box-border max-w-[960px] px-8 pt-10 pb-24 max-sm:px-4 max-sm:pt-8 max-sm:pb-16 lg:px-12',
  eyebrow: 'mb-2 text-[12px] leading-[1.4] font-medium text-ink-2',
  title: 'text-[28px] leading-[1.2] font-semibold tracking-[-0.02em] text-balance text-ink',
  lede: 'mt-3 max-w-[640px] text-[15px] leading-[1.55] text-pretty text-ink-2 [&_a]:font-medium [&_a]:text-accent-ink',
  section:
    'mt-12 scroll-mt-20 [&>h2]:mb-4 [&>h2]:text-[17px] [&>h2]:leading-[1.4] [&>h2]:font-semibold [&>h2]:tracking-[-0.01em] [&>h2]:text-ink',
  /** The line under a section heading. */
  sectionNote: '-mt-2.5 mb-4 max-w-[640px] text-[13.5px] leading-normal text-pretty text-ink-2',
  /** The note on an updated item's page. */
  changes:
    'mt-4 max-w-[640px] rounded-control bg-inset px-3.5 py-2.5 text-[13.5px] leading-normal text-ink-2 shadow-hairline [&>b]:mr-1.5 [&>b]:font-semibold [&>b]:text-ink',
  /** Previous and next at the foot of a component page. */
  pager:
    'mt-16 grid grid-cols-2 gap-3 border-t border-line pt-6 max-sm:grid-cols-1 [&>a]:flex [&>a]:flex-col [&>a]:gap-1 [&>a]:rounded-card [&>a]:bg-surface [&>a]:px-4 [&>a]:py-3 [&>a]:no-underline [&>a]:shadow-card [&>a]:transition-shadow [&>a]:duration-fast [&>a]:ease-standard [&>a:hover]:shadow-raised [&_span]:flex [&_span]:items-center [&_span]:gap-1 [&_span]:text-[12px] [&_span]:text-ink-3 [&_b]:text-[14px] [&_b]:font-semibold [&_b]:text-ink',
  /** A key cap beside a shortcut. */
  kbd: 'ml-1 inline-grid h-[18px] min-w-[18px] place-items-center rounded-chip bg-inset px-1 font-code text-[11px] text-ink-3 shadow-hairline max-sm:hidden',
  /** A heading inside a section. */
  subhead: 'mt-6 mb-3 text-[13px] leading-[1.4] font-semibold text-ink-2 first-of-type:mt-0',
  /** How many items a section holds, beside its heading. */
  count:
    'ml-1 align-[2px] rounded-full bg-hover px-1.5 py-0.5 text-[11.5px] font-medium text-ink-3 tabular-nums',
  /** The catalogue's row of section links. */
  jumps: 'mt-6 flex flex-wrap gap-1.5',
  jump: 'inline-flex h-7 items-center gap-1.5 rounded-button bg-surface px-3 text-[12.5px] font-medium text-ink-2 no-underline shadow-hairline transition-colors duration-fast ease-standard hover:bg-hover hover:text-ink motion-reduce:transition-none',
  jumpAccent: 'bg-accent-tint text-accent-ink hover:bg-accent-tint hover:text-accent-ink',
  jumpCount: 'text-[11.5px] text-ink-3 tabular-nums',
  grid: 'grid grid-cols-3 gap-3 max-[900px]:grid-cols-2 max-sm:grid-cols-1',
  steps:
    'm-0 grid list-decimal gap-4 pl-5 text-[14px] leading-[1.55] text-ink [&>li]:min-w-0 [&_p]:mb-2',
  command:
    'flex items-center gap-3 rounded-control bg-inset py-2 pr-2 pl-3.5 shadow-hairline [&>code]:min-w-0 [&>code]:flex-1 [&>code]:overflow-x-auto [&>code]:font-code [&>code]:text-[12.5px] [&>code]:leading-5 [&>code]:whitespace-nowrap [&>code]:text-ink',
  code: 'm-0 overflow-x-auto rounded-control bg-inset px-3.5 py-3 font-code text-[12.5px] leading-5 text-ink shadow-hairline',
  meta: 'mt-4 flex flex-wrap gap-x-5 gap-y-2 text-[12.5px] leading-[1.45] text-ink-2 [&_a]:text-accent-ink',
  frames: 'grid gap-4',
  frame:
    'relative overflow-hidden rounded-window bg-page shadow-card [&_iframe]:block [&_iframe]:border-0 [&_iframe]:bg-transparent',
  /** Rendered markdown (card READMEs, the brand book). */
  prose: [
    'text-[14px] leading-[1.6] text-ink',
    '[&_h1]:hidden',
    '[&_h2]:mt-8 [&_h2]:mb-3 [&_h2]:text-[17px] [&_h2]:leading-[1.4] [&_h2]:font-semibold [&_h2]:tracking-[-0.01em]',
    '[&_h3]:mt-6 [&_h3]:mb-2 [&_h3]:text-[14px] [&_h3]:leading-[1.4] [&_h3]:font-semibold',
    '[&_p]:mb-3 [&_ul]:mb-3 [&_ul]:list-disc [&_ul]:pl-5 [&_ol]:mb-3 [&_ol]:list-decimal [&_ol]:pl-5 [&_li]:my-1',
    '[&_a]:text-accent-ink',
    '[&_code]:rounded-chip [&_code]:bg-inset [&_code]:px-[5px] [&_code]:py-px [&_code]:font-code [&_code]:text-[12.5px] [&_code]:leading-none [&_code]:shadow-hairline',
    '[&_pre]:mb-4 [&_pre]:overflow-x-auto [&_pre]:rounded-control [&_pre]:bg-inset [&_pre]:px-3.5 [&_pre]:py-3 [&_pre]:shadow-hairline',
    '[&_pre_code]:bg-transparent [&_pre_code]:p-0 [&_pre_code]:leading-5 [&_pre_code]:shadow-none',
    '[&_table]:mb-4 [&_table]:block [&_table]:overflow-x-auto [&_table]:border-collapse [&_table]:text-[13px]',
    '[&_td]:border-b [&_td]:border-line [&_td]:px-3 [&_td]:py-2 [&_td]:text-left [&_td]:align-top',
    '[&_th]:border-b [&_th]:border-line [&_th]:bg-inset [&_th]:px-3 [&_th]:py-2 [&_th]:text-left [&_th]:align-top [&_th]:font-semibold [&_th]:text-ink-2',
  ].join(' '),
}
