/** Class strings shared by the site's catalogue, component and brand-book pages. */
export const ui = {
  main: 'scroll-mt-32 box-border max-w-[960px] px-8 pt-10 pb-24 max-sm:px-4 max-sm:pt-8 max-sm:pb-16 lg:px-12',
  eyebrow: 'mb-2 text-xs leading-body font-medium text-ink-2',
  title: 'text-2xl leading-tight font-semibold tracking-body text-balance text-ink',
  lede: 'mt-3 max-w-[640px] text-base leading-normal text-pretty text-ink-2 [&_a]:font-medium [&_a]:text-accent-ink',
  section:
    'mt-12 scroll-mt-20 [&>h2]:mb-4 [&>h2]:text-heading [&>h2]:leading-body [&>h2]:font-semibold [&>h2]:tracking-body [&>h2]:text-ink',
  /** The line under a section heading. */
  sectionNote: '-mt-2.5 mb-4 max-w-[640px] text-label leading-normal text-pretty text-ink-2',
  /** The note on an updated item's page. */
  changes:
    'mt-4 max-w-[640px] rounded-control bg-inset px-3.5 py-2.5 text-label leading-normal text-ink-2 shadow-hairline [&>b]:mr-1.5 [&>b]:font-semibold [&>b]:text-ink',
  /** Previous and next at the foot of a component page. */
  pager:
    'mt-16 grid grid-cols-2 gap-3 border-t border-line pt-6 max-sm:grid-cols-1 [&>a]:flex [&>a]:flex-col [&>a]:gap-1 [&>a]:rounded-card [&>a]:bg-surface [&>a]:px-4 [&>a]:py-3 [&>a]:no-underline [&>a]:shadow-card [&>a]:transition-shadow [&>a]:duration-fast [&>a]:ease-standard [&>a:hover]:shadow-raised [&_span]:flex [&_span]:items-center [&_span]:gap-1 [&_span]:text-xs [&_span]:leading-normal [&_span]:text-ink-2 [&_b]:text-sm [&_b]:leading-normal [&_b]:font-semibold [&_b]:text-ink',
  /** A key cap beside a shortcut. */
  kbd: 'ml-1 inline-grid h-[18px] min-w-[18px] place-items-center rounded-chip bg-inset px-1 font-code text-caption text-ink-2 shadow-hairline max-sm:hidden',
  /** A heading inside a section. */
  subhead: 'mt-6 mb-3 text-label leading-body font-semibold text-ink-2 first-of-type:mt-0',
  /** How many items a section holds, beside its heading. */
  count:
    'ml-1 align-[2px] rounded-full bg-hover px-1.5 py-0.5 text-caption font-medium text-ink-2 tabular-nums',
  /** The catalogue's row of section links. */
  jumps: 'mt-6 flex flex-wrap gap-1.5',
  jump: 'inline-flex h-7 items-center gap-1.5 rounded-button bg-surface px-3 text-label-sm font-medium text-ink-2 no-underline shadow-hairline transition-colors duration-fast ease-standard hover:bg-hover hover:text-ink motion-reduce:transition-none',
  jumpAccent: 'bg-accent-tint text-accent-ink hover:bg-accent-tint hover:text-accent-ink',
  jumpCount: 'text-caption text-ink-2 tabular-nums',
  grid: 'grid grid-cols-3 gap-3 max-[900px]:grid-cols-2 max-sm:grid-cols-1',
  steps:
    'm-0 grid list-decimal gap-4 pl-5 text-sm leading-normal text-ink [&>li]:min-w-0 [&_p]:mb-2',
  code: 'm-0 overflow-x-auto rounded-control bg-inset px-3.5 py-3 font-code text-label-sm leading-5 text-ink shadow-hairline',
  meta: 'mt-4 flex flex-wrap gap-x-5 gap-y-2 text-label-sm leading-body text-ink-2 [&_a]:text-accent-ink',
  frames: 'grid gap-4',
  frame:
    'relative overflow-hidden rounded-window bg-page shadow-card [&_iframe]:block [&_iframe]:border-0 [&_iframe]:bg-transparent',
  /** Rendered markdown (card READMEs, the brand book). */
  prose: [
    'text-sm leading-relaxed text-ink',
    '[&_h1]:hidden',
    '[&_h2]:mt-8 [&_h2]:mb-3 [&_h2]:text-heading [&_h2]:leading-body [&_h2]:font-semibold [&_h2]:tracking-body',
    '[&_h3]:mt-6 [&_h3]:mb-2 [&_h3]:text-sm [&_h3]:leading-body [&_h3]:font-semibold',
    '[&_p]:mb-3 [&_ul]:mb-3 [&_ul]:list-disc [&_ul]:pl-5 [&_ol]:mb-3 [&_ol]:list-decimal [&_ol]:pl-5 [&_li]:my-1',
    '[&_a]:text-accent-ink',
    '[&_code]:wrap-anywhere [&_code]:rounded-chip [&_code]:bg-inset [&_code]:px-[5px] [&_code]:py-px [&_code]:font-code [&_code]:text-label-sm [&_code]:leading-none [&_code]:shadow-hairline',
    '[&_pre]:mb-4 [&_pre]:overflow-x-auto [&_pre]:rounded-control [&_pre]:bg-inset [&_pre]:px-3.5 [&_pre]:py-3 [&_pre]:shadow-hairline',
    '[&_pre_code]:wrap-normal [&_pre_code]:bg-transparent [&_pre_code]:p-0 [&_pre_code]:leading-5 [&_pre_code]:shadow-none',
    '[&_table]:mb-4 [&_table]:block [&_table]:overflow-x-auto [&_table]:border-collapse [&_table]:text-label',
    '[&_td]:border-b [&_td]:border-line [&_td]:px-3 [&_td]:py-2 [&_td]:text-left [&_td]:align-top',
    '[&_th]:border-b [&_th]:border-line [&_th]:bg-inset [&_th]:px-3 [&_th]:py-2 [&_th]:text-left [&_th]:align-top [&_th]:font-semibold [&_th]:text-ink-2',
  ].join(' '),
}
