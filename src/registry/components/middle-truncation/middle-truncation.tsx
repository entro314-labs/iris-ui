"use client";

import { useLayoutEffect, useRef, useState, type ComponentPropsWithoutRef } from "react";
import { cn } from "@/lib/utils";

let context: CanvasRenderingContext2D | null = null;

/** Text width in px, measured on one shared canvas in the element's own font. */
function measure(text: string, font: string) {
  if (!context) {
    const created = document.createElement("canvas").getContext("2d");
    if (!created) throw new Error("MiddleTruncation: the browser gave no 2d canvas context to measure text");
    context = created;
  }
  context.font = font;
  return context.measureText(text).width;
}

const fontOf = (element: HTMLElement) => {
  const style = getComputedStyle(element);
  return `${style.fontStyle} ${style.fontWeight} ${style.fontSize} ${style.fontFamily}`;
};

/**
 * The longest `start…end` form of `text` that fits `width` px, found by binary search on measured widths. With `end`,
 * exactly that many trailing characters stay; with `minEnd`, the cut splits evenly but keeps at least that many;
 * otherwise it splits evenly. Returns `text` unchanged when it already fits.
 */
export function truncateMiddle(
  text: string,
  width: number,
  font: string,
  { end, minEnd, ellipsis = "…" }: { end?: number; minEnd?: number; ellipsis?: string } = {},
): string {
  if (measure(text, font) <= width) return text;

  if (end !== undefined) {
    const tail = text.slice(-end);
    const room = width - measure(ellipsis + tail, font);
    let lo = 0;
    let hi = Math.max(0, text.length - end);
    while (lo < hi) {
      const mid = Math.ceil((lo + hi) / 2);
      if (measure(text.slice(0, mid), font) <= room) lo = mid;
      else hi = mid - 1;
    }
    return text.slice(0, lo) + ellipsis + tail;
  }

  const split = (kept: number) => {
    const tailLength = minEnd === undefined ? Math.ceil(kept / 2) : Math.max(Math.ceil(kept / 2), minEnd);
    return { head: Math.max(0, kept - tailLength), tail: tailLength };
  };
  const room = width - measure(ellipsis, font);
  let lo = 0;
  let hi = text.length;
  while (lo < hi) {
    const mid = Math.ceil((lo + hi) / 2);
    const { head, tail } = split(mid);
    if (measure(text.slice(0, head) + text.slice(text.length - tail), font) <= room) lo = mid;
    else hi = mid - 1;
  }
  const { head, tail } = split(lo);
  return text.slice(0, head) + ellipsis + (tail ? text.slice(-tail) : "");
}

type Keep =
  /** Always keep exactly this many characters at the end, such as a file extension. */
  | { end: number; minEnd?: never }
  /** Split evenly, keeping at least this many characters at the end. */
  | { minEnd: number; end?: never }
  | { end?: never; minEnd?: never };

export type MiddleTruncationProps = Omit<ComponentPropsWithoutRef<"span">, "children"> &
  Keep & {
    /** The text to fit. */
    children: string;
    /** What stands for the cut. */
    ellipsis?: string;
  };

/**
 * Text that fits its container by cutting from the middle, so both the start and the end stay readable: file names
 * keep their extension, IDs and hashes keep both ends. Measured in the element's own font and fitted again as it
 * resizes; the full text is the element's title and accessible name.
 */
export function MiddleTruncation({
  children,
  end,
  minEnd,
  ellipsis = "…",
  className,
  ...props
}: MiddleTruncationProps) {
  const ref = useRef<HTMLSpanElement>(null);
  const [shown, setShown] = useState(children);

  useLayoutEffect(() => {
    const element = ref.current;
    if (!element) return undefined;
    let frame = 0;
    const fit = (width: number) =>
      setShown(truncateMiddle(children, width, fontOf(element), { end, minEnd, ellipsis }));
    fit(element.clientWidth);
    // One fit per frame while resizing, and again once web fonts change the widths.
    const observer = new ResizeObserver(([entry]) => {
      cancelAnimationFrame(frame);
      frame = requestAnimationFrame(() => fit(entry?.contentRect.width ?? element.clientWidth));
    });
    observer.observe(element);
    const refit = () => fit(element.clientWidth);
    document.fonts.addEventListener("loadingdone", refit);
    return () => {
      cancelAnimationFrame(frame);
      observer.disconnect();
      document.fonts.removeEventListener("loadingdone", refit);
    };
  }, [children, end, minEnd, ellipsis]);

  return (
    <span
      ref={ref}
      title={children}
      aria-label={children}
      className={cn("block min-w-0 overflow-hidden whitespace-nowrap", className)}
      {...props}
    >
      <span aria-hidden="true">{shown}</span>
    </span>
  );
}

export default MiddleTruncation;
