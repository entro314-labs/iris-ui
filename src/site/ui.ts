/** Class strings shared by the site's catalogue, component and brand-book pages. */
export const ui = {
  main: "box-border max-w-[960px] px-8 pt-10 pb-24 max-sm:px-4 max-sm:pt-8 max-sm:pb-16 lg:px-12",
  eyebrow: "mb-2 text-[12px] leading-[1.4] font-medium text-ink-2",
  title: "text-[28px] leading-[1.2] font-semibold tracking-[-0.02em] text-balance text-ink",
  lede: "mt-3 max-w-[640px] text-[15px] leading-[1.55] text-pretty text-ink-2",
  section:
    "mt-12 scroll-mt-20 [&>h2]:mb-4 [&>h2]:text-[17px] [&>h2]:leading-[1.4] [&>h2]:font-semibold [&>h2]:tracking-[-0.01em] [&>h2]:text-ink",
  grid: "grid grid-cols-3 gap-3 max-[900px]:grid-cols-2 max-sm:grid-cols-1",
  item: "block rounded-card bg-surface px-4 py-3.5 text-inherit no-underline shadow-card transition-shadow duration-fast ease-standard hover:shadow-raised [&>b]:block [&>b]:text-[13px] [&>b]:leading-[1.4] [&>b]:font-semibold [&>b]:text-ink [&>span]:mt-1 [&>span]:line-clamp-2 [&>span]:text-[12.5px] [&>span]:leading-[1.45] [&>span]:text-ink-2",
  steps: "m-0 grid list-decimal gap-4 pl-5 text-[14px] leading-[1.55] text-ink [&>li]:min-w-0 [&_p]:mb-2",
  command:
    "flex items-center gap-3 rounded-control bg-inset py-2 pr-2 pl-3.5 shadow-hairline [&>code]:min-w-0 [&>code]:flex-1 [&>code]:overflow-x-auto [&>code]:font-code [&>code]:text-[12.5px] [&>code]:leading-5 [&>code]:whitespace-nowrap [&>code]:text-ink",
  code: "m-0 overflow-x-auto rounded-control bg-inset px-3.5 py-3 font-code text-[12.5px] leading-5 text-ink shadow-hairline",
  meta: "mt-4 flex flex-wrap gap-x-5 gap-y-2 text-[12.5px] leading-[1.45] text-ink-2 [&_a]:text-accent-ink",
  frames: "grid gap-4",
  frame:
    "relative overflow-hidden rounded-window bg-page shadow-card [&_iframe]:block [&_iframe]:border-0 [&_iframe]:bg-transparent",
  /** Rendered markdown (card READMEs, the brand book). */
  prose: [
    "text-[14px] leading-[1.6] text-ink",
    "[&_h1]:hidden",
    "[&_h2]:mt-8 [&_h2]:mb-3 [&_h2]:text-[17px] [&_h2]:leading-[1.4] [&_h2]:font-semibold [&_h2]:tracking-[-0.01em]",
    "[&_h3]:mt-6 [&_h3]:mb-2 [&_h3]:text-[14px] [&_h3]:leading-[1.4] [&_h3]:font-semibold",
    "[&_p]:mb-3 [&_ul]:mb-3 [&_ul]:list-disc [&_ul]:pl-5 [&_ol]:mb-3 [&_ol]:list-decimal [&_ol]:pl-5 [&_li]:my-1",
    "[&_a]:text-accent-ink",
    "[&_code]:rounded-chip [&_code]:bg-inset [&_code]:px-[5px] [&_code]:py-px [&_code]:font-code [&_code]:text-[12.5px] [&_code]:leading-none [&_code]:shadow-hairline",
    "[&_pre]:mb-4 [&_pre]:overflow-x-auto [&_pre]:rounded-control [&_pre]:bg-inset [&_pre]:px-3.5 [&_pre]:py-3 [&_pre]:shadow-hairline",
    "[&_pre_code]:bg-transparent [&_pre_code]:p-0 [&_pre_code]:leading-5 [&_pre_code]:shadow-none",
    "[&_table]:mb-4 [&_table]:block [&_table]:overflow-x-auto [&_table]:border-collapse [&_table]:text-[13px]",
    "[&_td]:border-b [&_td]:border-line [&_td]:px-3 [&_td]:py-2 [&_td]:text-left [&_td]:align-top",
    "[&_th]:border-b [&_th]:border-line [&_th]:bg-inset [&_th]:px-3 [&_th]:py-2 [&_th]:text-left [&_th]:align-top [&_th]:font-semibold [&_th]:text-ink-2",
  ].join(" "),
};
