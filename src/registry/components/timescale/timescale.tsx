"use client";

import { useEffect, useRef, type ComponentProps, type ReactNode } from "react";
import { cn } from "@/lib/utils";

/* Every part reads the root's orientation through the `timescale` group, so the same markup lays out as a horizontal
 * ruler that scrolls sideways or a vertical one that runs down the page. Classes are written out in full so Tailwind
 * finds them. `--timescale-rail` is how far the rail sits from the top (horizontal) or the left (vertical);
 * `--timescale-bg` (set it on a parent; the page colour by default) is the surface the header fades into. */

export type TimescaleProps = ComponentProps<"div"> & { orientation?: "horizontal" | "vertical" };

/**
 * A ruler-style timeline: a dashed rail with a tick per milestone, short labels on the ticks and room for an entry
 * under the ones that need it. Horizontal timescales scroll sideways with faded edges and a pinned header column;
 * vertical ones run down the page. Compose it from TimescaleViewport, TimescaleHeader, TimescaleTrack, TimescaleRail and
 * TimescaleItems holding a TimescaleTick, TimescaleMarker, TimescaleDate and optional TimescaleContent.
 */
export function Timescale({ orientation = "horizontal", className, ...props }: TimescaleProps) {
  return (
    <div
      data-slot="timescale"
      data-orientation={orientation}
      className={cn(
        "group/timescale relative flex w-full [--timescale-rail:--spacing(14)] data-[orientation=vertical]:flex-col",
        className,
      )}
      {...props}
    />
  );
}

/** The scrolling area of a horizontal timescale; its edges fade where there is more to see. */
export function TimescaleViewport({ className, ...props }: ComponentProps<"div">) {
  return (
    <div
      data-slot="timescale-viewport"
      className={cn(
        "w-full [scrollbar-width:none] [&::-webkit-scrollbar]:hidden",
        "group-data-[orientation=horizontal]/timescale:flex group-data-[orientation=horizontal]/timescale:flex-1 group-data-[orientation=horizontal]/timescale:scroll-fade-x group-data-[orientation=horizontal]/timescale:overflow-x-auto group-data-[orientation=horizontal]/timescale:overscroll-x-contain group-data-[orientation=horizontal]/timescale:pl-20 group-data-[orientation=horizontal]/timescale:[--scroll-fade-size:5rem]",
        className,
      )}
      {...props}
    />
  );
}

/** The header column (horizontal) or row (vertical) that names what the markers and dates are. Hidden from assistive technology. */
export function TimescaleHeader({ className, ...props }: ComponentProps<"div">) {
  return (
    <div
      data-slot="timescale-header"
      aria-hidden="true"
      className={cn(
        "z-10",
        "group-data-[orientation=horizontal]/timescale:absolute group-data-[orientation=horizontal]/timescale:top-0 group-data-[orientation=horizontal]/timescale:left-0 group-data-[orientation=horizontal]/timescale:w-20 group-data-[orientation=horizontal]/timescale:shrink-0 group-data-[orientation=horizontal]/timescale:bg-linear-to-r group-data-[orientation=horizontal]/timescale:from-(--timescale-bg,var(--page)) group-data-[orientation=horizontal]/timescale:from-75% group-data-[orientation=horizontal]/timescale:to-transparent group-data-[orientation=horizontal]/timescale:pr-4 group-data-[orientation=horizontal]/timescale:text-right",
        "group-data-[orientation=vertical]/timescale:grid group-data-[orientation=vertical]/timescale:w-full group-data-[orientation=vertical]/timescale:grid-cols-[var(--timescale-rail)_1fr] group-data-[orientation=vertical]/timescale:gap-x-4 group-data-[orientation=vertical]/timescale:bg-(--timescale-bg,var(--page))",
        className,
      )}
      {...props}
    />
  );
}

export function TimescaleTrack({ className, ...props }: ComponentProps<"div">) {
  return (
    <div
      data-slot="timescale-track"
      className={cn(
        "relative flex",
        "group-data-[orientation=horizontal]/timescale:w-max group-data-[orientation=horizontal]/timescale:items-start",
        "group-data-[orientation=vertical]/timescale:w-full group-data-[orientation=vertical]/timescale:flex-col group-data-[orientation=vertical]/timescale:pt-4",
        className,
      )}
      {...props}
    />
  );
}

/** The dashed line the ticks sit on. */
export function TimescaleRail({ className, ...props }: ComponentProps<"div">) {
  return (
    <div
      data-slot="timescale-rail"
      aria-hidden="true"
      className={cn(
        "pointer-events-none absolute border-dashed border-line-strong",
        "group-data-[orientation=horizontal]/timescale:inset-x-0 group-data-[orientation=horizontal]/timescale:top-(--timescale-rail) group-data-[orientation=horizontal]/timescale:h-px group-data-[orientation=horizontal]/timescale:border-t",
        "group-data-[orientation=vertical]/timescale:inset-y-0 group-data-[orientation=vertical]/timescale:left-(--timescale-rail) group-data-[orientation=vertical]/timescale:w-px group-data-[orientation=vertical]/timescale:border-l",
        className,
      )}
      {...props}
    />
  );
}

/** One point on the scale. An item with TimescaleContent widens to hold it. */
export function TimescaleItem({ className, ...props }: ComponentProps<"div">) {
  return (
    <div
      data-slot="timescale-item"
      className={cn(
        "relative",
        "group-data-[orientation=horizontal]/timescale:w-20 group-data-[orientation=horizontal]/timescale:shrink-0 group-data-[orientation=horizontal]/timescale:not-last:pr-4 group-data-[orientation=horizontal]/timescale:has-data-[slot=timescale-content]:w-80",
        "group-data-[orientation=vertical]/timescale:grid group-data-[orientation=vertical]/timescale:w-full group-data-[orientation=vertical]/timescale:grid-cols-[var(--timescale-rail)_1fr] group-data-[orientation=vertical]/timescale:gap-x-4 group-data-[orientation=vertical]/timescale:not-last:pb-4",
        className,
      )}
      {...props}
    />
  );
}

export function TimescaleTick({ className, ...props }: ComponentProps<"span">) {
  return (
    <span
      data-slot="timescale-tick"
      aria-hidden="true"
      className={cn(
        "absolute z-10 bg-line-strong",
        "group-data-[orientation=horizontal]/timescale:top-(--timescale-rail) group-data-[orientation=horizontal]/timescale:left-0 group-data-[orientation=horizontal]/timescale:h-3 group-data-[orientation=horizontal]/timescale:w-px group-data-[orientation=horizontal]/timescale:-translate-y-1/2",
        "group-data-[orientation=vertical]/timescale:top-2.5 group-data-[orientation=vertical]/timescale:left-(--timescale-rail) group-data-[orientation=vertical]/timescale:h-px group-data-[orientation=vertical]/timescale:w-3 group-data-[orientation=vertical]/timescale:-translate-x-1/2",
        className,
      )}
      {...props}
    />
  );
}

const label =
  "m-0 text-xs/5 font-medium text-ink-3 tabular-nums in-data-[slot=timescale-header]:tracking-[0.08em] in-data-[slot=timescale-header]:uppercase";

/** The point's short label, such as a version or a quarter; left of the rail when vertical. */
export function TimescaleMarker({ className, ...props }: ComponentProps<"p">) {
  return (
    <p
      data-slot="timescale-marker"
      className={cn(
        label,
        "group-data-[orientation=vertical]/timescale:col-start-1 group-data-[orientation=vertical]/timescale:row-start-1 group-data-[orientation=vertical]/timescale:pr-4 group-data-[orientation=vertical]/timescale:text-right",
        className,
      )}
      {...props}
    />
  );
}

/** When the point happened; right of the rail when vertical. */
export function TimescaleDate({ className, ...props }: ComponentProps<"p">) {
  return (
    <p
      data-slot="timescale-date"
      className={cn(
        label,
        "group-data-[orientation=vertical]/timescale:col-start-2 group-data-[orientation=vertical]/timescale:row-start-1",
        className,
      )}
      {...props}
    />
  );
}

/** What happened at the point: a title and a line or two. */
export function TimescaleContent({ className, ...props }: ComponentProps<"div">) {
  return (
    <div
      data-slot="timescale-content"
      className={cn(
        "w-full py-4 text-left",
        "group-data-[orientation=horizontal]/timescale:mt-4",
        "group-data-[orientation=vertical]/timescale:col-start-2 group-data-[orientation=vertical]/timescale:row-start-2",
        className,
      )}
      {...props}
    />
  );
}

/**
 * Sweeps a horizontal timescale to its latest point once mounted, after a short rest on the first, with native smooth
 * scrolling so the faded edges follow. A wheel or touch cancels it; with reduced motion it lands at the end at once.
 */
export function TimescaleIntroScroll({ children }: { children: ReactNode }) {
  const ref = useRef<HTMLDivElement>(null);
  useEffect(() => {
    const viewport = ref.current?.querySelector<HTMLElement>('[data-slot="timescale-viewport"]');
    if (!viewport) return undefined;
    const distance = viewport.scrollWidth - viewport.clientWidth;
    if (distance <= 0) return undefined;
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) {
      viewport.scrollLeft = distance;
      return undefined;
    }
    const timer = window.setTimeout(() => viewport.scrollTo({ left: distance, behavior: "smooth" }), 200);
    return () => window.clearTimeout(timer);
  }, []);
  return (
    <div ref={ref} className="contents">
      {children}
    </div>
  );
}

export default Timescale;
