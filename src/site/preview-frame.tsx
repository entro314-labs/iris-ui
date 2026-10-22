"use client";

import { useEffect, useRef, useState } from "react";
import { useTheme } from "./theme";
import { ui } from "@/site/ui";

/**
 * A card's live preview in an iframe, in the page's current theme. Cards whose marker sets a layout width (full-width
 * blocks) are laid out at that width and scaled down to fit, like the design-system frame does.
 */
export function PreviewFrame({ card, height, width }: { card: string; height: number; width: number | null }) {
  const [theme] = useTheme();
  const box = useRef<HTMLDivElement>(null);
  const [scale, setScale] = useState(1);
  useEffect(() => {
    const el = box.current;
    if (!el || !width) return;
    const observer = new ResizeObserver(([entry]) => entry && setScale(Math.min(1, entry.contentRect.width / width)));
    observer.observe(el);
    return () => observer.disconnect();
  }, [width]);
  return (
    <div ref={box} className={ui.frame} style={{ height: height * scale }}>
      <iframe
        title={`${card} preview`}
        src={`/preview/${card}?theme=${theme}`}
        loading="lazy"
        style={
          width ? { width, height, transform: `scale(${scale})`, transformOrigin: "0 0" } : { width: "100%", height }
        }
      />
    </div>
  );
}
