"use client";

import { useRef, useSyncExternalStore } from "react";
import { motion, useInView } from "motion/react";
import { motionTokens } from "@/lib/motion-tokens";
import { cn } from "@/lib/utils";

type LevelBarsTone = "accent" | "green" | "orange" | "red" | "neutral";

export interface LevelBarsProps {
  /** How many bars are lit, from 0 to `max`. */
  value: number;
  /** Number of bars. */
  max?: number;
  /** What the bars measure, read by assistive technology as the meter's name. */
  label: string;
  /** The value in words, such as "Steady" or "Medium". Defaults to "3 of 5". */
  valueText?: string;
  tone?: LevelBarsTone;
  size?: "sm" | "md";
  className?: string;
}

const tones: Record<LevelBarsTone, string> = {
  accent: "bg-accent",
  green: "bg-green",
  orange: "bg-orange",
  red: "bg-red",
  neutral: "bg-ink-2",
};
/** Bar width, gap, shortest bar and the step each bar adds, in px. */
const sizes = {
  sm: { width: 4, gap: 2, base: 4, step: 2 },
  md: { width: 6, gap: 3, base: 6, step: 3 },
} as const;
const enter = [...motionTokens.ease.enter] as [number, number, number, number];
const subscribeHydration = () => () => {};
/** Server rendered bars start lowered; if scripts are late, the stylesheet raises them after 2.4s. Dropped on hydration. */
const PENDING = "animate-level-bars-settle motion-reduce:animate-none";

/**
 * A row of bars rising in height, the first `value` of them lit: a compact reading of a level on a short, fixed scale.
 * The bars rise into place one after another the first time the row scrolls into view; with reduced motion they are simply there.
 */
export function LevelBars({
  value,
  max = 5,
  label,
  valueText,
  tone = "accent",
  size = "md",
  className,
}: LevelBarsProps) {
  const ref = useRef<HTMLSpanElement>(null);
  const inView = useInView(ref, { once: true, margin: "-24px" });
  const hydrated = useSyncExternalStore(
    subscribeHydration,
    () => true,
    () => false,
  );
  const count = Math.max(1, Math.round(max));
  const lit = Math.min(count, Math.max(0, Math.round(value)));
  const { width, gap, base, step } = sizes[size];

  return (
    <span
      ref={ref}
      role="meter"
      aria-label={label}
      aria-valuemin={0}
      aria-valuemax={count}
      aria-valuenow={lit}
      aria-valuetext={valueText ?? `${lit} of ${count}`}
      className={cn("inline-flex shrink-0 items-end", className)}
      style={{ gap, height: base + step * (count - 1) }}
    >
      {Array.from({ length: count }, (_, i) => (
        <motion.span
          key={i}
          aria-hidden="true"
          className={cn(
            "block origin-bottom rounded-[2px] motion-reduce:transform-none! motion-reduce:opacity-100!",
            i < lit ? tones[tone] : "bg-line",
            !hydrated && PENDING,
          )}
          style={{ width, height: base + step * i }}
          initial={{ scaleY: 0, opacity: 0 }}
          animate={inView ? { scaleY: 1, opacity: 1 } : { scaleY: 0, opacity: 0 }}
          transition={{ duration: 0.36, delay: i * motionTokens.stagger.line * 0.9, ease: enter }}
        />
      ))}
    </span>
  );
}

export default LevelBars;
