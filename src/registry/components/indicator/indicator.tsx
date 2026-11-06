"use client";

import type { CSSProperties, HTMLAttributes, ReactNode } from "react";
import { AnimatePresence, motion, useReducedMotion } from "motion/react";
import { motionTokens } from "@/lib/motion-tokens";
import { cn } from "@/lib/utils";

export type IndicatorTone = "accent" | "danger" | "success" | "warning" | "neutral";
export type IndicatorPlacement = "top-end" | "top-start" | "bottom-end" | "bottom-start";

export interface IndicatorProps extends HTMLAttributes<HTMLSpanElement> {
  /** The element the indicator sits on: an avatar, an icon button, a tab. */
  children: ReactNode;
  /** A number to show; without it the indicator is a dot. */
  count?: number;
  /** Counts above it show as `max+`. */
  max?: number;
  /** Shows a count of 0 instead of hiding the indicator. */
  showZero?: boolean;
  /** Hides it, animating out. */
  hidden?: boolean;
  tone?: IndicatorTone;
  placement?: IndicatorPlacement;
  /** `circle` pulls the indicator in to sit on a round anchor's edge rather than its box corner. */
  shape?: "rect" | "circle";
  /** A slow ring that pulses out from a dot, for something live. Off under reduced motion. */
  pulse?: boolean;
  /** Text for screen readers, such as "3 unread messages". The indicator itself is not read. */
  label?: string;
}

const tones: Record<IndicatorTone, string> = {
  accent: "bg-accent text-on-accent",
  danger: "bg-red text-white",
  success: "bg-green text-white",
  warning: "bg-orange text-white",
  neutral: "bg-ink text-page",
};

/** Corner offsets: a box corner, or the point at 45° on a circle's edge (r − r/√2 ≈ 14.6% in from the corner). */
const corners = (placement: IndicatorPlacement, inset: string): CSSProperties => {
  const [block, inline] = placement.split("-");
  return {
    [block === "top" ? "top" : "bottom"]: inset,
    [inline === "end" ? "insetInlineEnd" : "insetInlineStart"]: inset,
    translate: `${inline === "end" ? "50%" : "-50%"} ${block === "top" ? "-50%" : "50%"}`,
  };
};

/**
 * A dot or a count pinned to the corner of another element, cut out from it by a ring in the colour behind. A count
 * that changes rolls to its new value; the indicator scales in when it appears and out when it goes.
 */
export function Indicator({
  children,
  count,
  max = 99,
  showZero = false,
  hidden = false,
  tone = "danger",
  placement = "top-end",
  shape = "rect",
  pulse = false,
  label,
  className,
  ...props
}: IndicatorProps) {
  const reduced = useReducedMotion();
  const dot = count === undefined;
  const visible = !hidden && (dot || count > 0 || showZero);
  const text = dot ? "" : count > max ? `${max}+` : String(count);
  const instant = { duration: 0 };
  return (
    <span {...props} className={cn("relative inline-flex align-middle", className)}>
      {children}
      <AnimatePresence initial={false}>
        {visible ? (
          <motion.span
            key="indicator"
            aria-hidden="true"
            className={cn(
              "pointer-events-none absolute z-1 flex items-center justify-center rounded-full font-medium tabular-nums ring-2 ring-(--indicator-ring,var(--surface))",
              dot ? "size-2.5" : "h-[18px] min-w-[18px] px-[5px] text-[11px]/none",
              tones[tone],
            )}
            style={corners(placement, shape === "circle" ? "14.6%" : "0px")}
            initial={reduced ? { opacity: 0 } : { opacity: 0, scale: 0.4 }}
            animate={{ opacity: 1, scale: 1 }}
            exit={reduced ? { opacity: 0, transition: instant } : { opacity: 0, scale: 0.4 }}
            transition={reduced ? instant : motionTokens.spring.snappy}
          >
            {pulse && dot && !reduced ? (
              <span className="absolute inset-0 animate-indicator-pulse rounded-full bg-inherit" />
            ) : null}
            {dot ? null : (
              <span className="relative grid overflow-hidden">
                <AnimatePresence initial={false} mode="popLayout">
                  <motion.span
                    key={text}
                    className="[grid-area:1/1]"
                    initial={reduced ? { opacity: 0 } : { opacity: 0, y: "60%" }}
                    animate={{ opacity: 1, y: 0 }}
                    exit={reduced ? { opacity: 0, transition: instant } : { opacity: 0, y: "-60%" }}
                    transition={reduced ? instant : motionTokens.spring.snappy}
                  >
                    {text}
                  </motion.span>
                </AnimatePresence>
              </span>
            )}
          </motion.span>
        ) : null}
      </AnimatePresence>
      {label && visible ? <span className="sr-only">{label}</span> : null}
    </span>
  );
}

export default Indicator;
