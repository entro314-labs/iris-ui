"use client";

import { useEffect, useLayoutEffect, useRef, useState, useSyncExternalStore } from "react";
import { useReducedMotion } from "motion/react";
import { cn } from "@/lib/utils";

/* ─────────────────────────────────────────────────────────
 * STREAM TEXT — reusable streaming primitive
 * Reveals characters quickly (fast, like a real token stream);
 * the leading edge resolves out of a soft blur, and the caret
 * stays solid while streaming, then blinks once the text
 * settles. Inherits typography from its context, so it drops
 * into any text surface (Selection Actions, chat, etc.).
 * With reduced motion the whole text shows at once.
 * ───────────────────────────────────────────────────────── */

const subscribeHydration = () => () => {};

export function StreamText({
  text,
  charsPerTick = 2,
  tickMs = 9,
  blurTail = 6,
  caret = true,
  className,
  onProgress,
  onDone,
}: {
  text: string;
  /** characters revealed per tick — higher is faster */
  charsPerTick?: number;
  /** interval between reveals, ms */
  tickMs?: number;
  /** how many trailing characters carry the soft blur edge */
  blurTail?: number;
  /** render the caret (solid while streaming, blinks once idle) */
  caret?: boolean;
  className?: string;
  /** fires each tick — useful for re-anchoring UI to reflowing text */
  onProgress?: () => void;
  /** fires once the full string is shown */
  onDone?: () => void;
}) {
  /* progress belongs to one run (text and pace); a new run starts again from zero */
  const run = `${charsPerTick}:${tickMs}:${text}`;
  const [progress, setProgress] = useState({ run, count: 0 });
  // Reduced motion shows the whole text, once hydrated, so the server's empty start still matches the first client render.
  const hydrated = useSyncExternalStore(
    subscribeHydration,
    () => true,
    () => false,
  );
  const reduced = !!useReducedMotion() && hydrated;
  const count = reduced ? text.length : progress.run === run ? progress.count : 0;
  const onProgressRef = useRef(onProgress);
  const onDoneRef = useRef(onDone);
  useLayoutEffect(() => {
    onProgressRef.current = onProgress;
    onDoneRef.current = onDone;
  });

  useEffect(() => {
    if (reduced) {
      onProgressRef.current?.();
      onDoneRef.current?.();
      return undefined;
    }
    let i = 0;
    const id = setInterval(() => {
      i = Math.min(i + charsPerTick, text.length);
      setProgress({ run, count: i });
      onProgressRef.current?.();
      if (i >= text.length) {
        clearInterval(id);
        onDoneRef.current?.();
      }
    }, tickMs);
    return () => clearInterval(id);
  }, [run, text, charsPerTick, tickMs, reduced]);

  const streaming = count < text.length;
  const shown = text.slice(0, count);
  const split = streaming ? Math.max(0, shown.length - blurTail) : shown.length;

  return (
    <span className={className}>
      {shown.slice(0, split)}
      {split < shown.length && (
        <span className="blur-[1.6px] [mask-image:linear-gradient(to_right,oklch(0_0_0)_20%,oklch(0_0_0/0.2))] motion-reduce:blur-none motion-reduce:[mask-image:none]">
          {shown.slice(split)}
        </span>
      )}
      {caret && (
        <span
          aria-hidden
          className={cn(
            "ml-[1.5px] inline-block h-[1.05em] w-0.5 translate-y-[-0.5px] rounded-[1px] bg-ink align-text-bottom",
            !streaming && "animate-stream-text-caret-blink motion-reduce:animate-none",
          )}
        />
      )}
    </span>
  );
}
