"use client";

import { useEffect, useRef } from "react";
import { cn } from "@/lib/utils";

export interface DotGridSpotlightProps {
  /** Colour of the dots at rest. Any CSS colour, tokens included. Defaults to `var(--line-strong)`. */
  dotColor?: string;
  /** Colour of the dots inside the spotlight. Defaults to `var(--ink-3)`. */
  activeDotColor?: string;
  /** Distance between dots, in px. */
  spacing?: number;
  /** Radius of a dot at rest, in px. */
  baseRadius?: number;
  /** Radius of a dot under the pointer, in px. */
  activeRadius?: number;
  /** Radius of the spotlight around the pointer, in px. */
  interactionRadius?: number;
  /** Opacity of a lit dot at the centre of the spotlight, 0 to 1. */
  activeMaxAlpha?: number;
  /** Opacity of a lit dot at the edge of the spotlight, 0 to 1. */
  activeMinAlpha?: number;
  className?: string;
}

/**
 * A grid of dots that fills its positioned parent, the dots near the pointer growing and brightening into a soft
 * spotlight. It follows the pointer anywhere over the parent, content included, and ignores touch. Drawn on a canvas in
 * the token colours, redrawn when the theme changes.
 */
export function DotGridSpotlight({
  dotColor,
  activeDotColor,
  spacing = 10,
  baseRadius = 1,
  activeRadius = 2,
  interactionRadius = 128,
  activeMaxAlpha = 1,
  activeMinAlpha = 0.5,
  className,
}: DotGridSpotlightProps) {
  const canvasRef = useRef<HTMLCanvasElement>(null);

  useEffect(() => {
    const canvas = canvasRef.current;
    const parent = canvas?.parentElement;
    const ctx = canvas?.getContext("2d");
    if (!canvas || !parent || !ctx) return undefined;

    // Set as variables, so a token such as var(--accent) resolves before the canvas reads it.
    const colors: [string, string | undefined][] = [
      ["--dot-grid-color", dotColor],
      ["--dot-grid-active-color", activeDotColor],
    ];
    for (const [name, value] of colors) {
      if (value) canvas.style.setProperty(name, value);
      else canvas.style.removeProperty(name);
    }

    let width = 0;
    let height = 0;
    let frame: number | null = null;
    const pointer = { x: 0, y: 0, active: false };

    const draw = () => {
      // Read each time, so a theme switch or a token override shows on the next frame.
      const style = getComputedStyle(canvas);
      const rest = style.getPropertyValue("--dot-grid-color").trim();
      const lit = style.getPropertyValue("--dot-grid-active-color").trim();
      ctx.clearRect(0, 0, width, height);
      const offsetX = (width % spacing) / 2;
      const offsetY = (height % spacing) / 2;
      for (let x = offsetX; x <= width; x += spacing) {
        for (let y = offsetY; y <= height; y += spacing) {
          const distance = Math.hypot(x - pointer.x, y - pointer.y);
          let radius = baseRadius;
          ctx.fillStyle = rest;
          ctx.globalAlpha = 1;
          if (pointer.active && distance < interactionRadius) {
            const factor = 1 - distance / interactionRadius;
            radius = baseRadius + (activeRadius - baseRadius) * factor;
            ctx.fillStyle = lit;
            ctx.globalAlpha = activeMinAlpha + (activeMaxAlpha - activeMinAlpha) * factor;
          }
          ctx.beginPath();
          ctx.arc(x, y, radius, 0, Math.PI * 2);
          ctx.fill();
        }
      }
      ctx.globalAlpha = 1;
    };
    const schedule = () => {
      if (frame === null)
        frame = requestAnimationFrame(() => {
          frame = null;
          draw();
        });
    };

    const resize = () => {
      width = parent.clientWidth;
      height = parent.clientHeight;
      if (width === 0 || height === 0) return;
      const dpr = window.devicePixelRatio || 1;
      canvas.width = Math.round(width * dpr);
      canvas.height = Math.round(height * dpr);
      canvas.style.width = `${width}px`;
      canvas.style.height = `${height}px`;
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      draw();
      canvas.dataset.ready = "true";
    };

    const move = (event: PointerEvent) => {
      if (event.pointerType === "touch") return;
      const rect = canvas.getBoundingClientRect();
      pointer.x = event.clientX - rect.left;
      pointer.y = event.clientY - rect.top;
      pointer.active = true;
      schedule();
    };
    const leave = () => {
      pointer.active = false;
      schedule();
    };

    parent.addEventListener("pointermove", move);
    parent.addEventListener("pointerleave", leave);
    const sized = new ResizeObserver(resize);
    sized.observe(parent);
    // Iris switches themes with data-theme on <html>; the system scheme covers pages that follow it.
    const themed = new MutationObserver(schedule);
    themed.observe(document.documentElement, { attributes: true, attributeFilter: ["data-theme", "class", "style"] });
    const scheme = window.matchMedia("(prefers-color-scheme: dark)");
    scheme.addEventListener("change", schedule);
    resize();

    return () => {
      parent.removeEventListener("pointermove", move);
      parent.removeEventListener("pointerleave", leave);
      sized.disconnect();
      themed.disconnect();
      scheme.removeEventListener("change", schedule);
      if (frame !== null) cancelAnimationFrame(frame);
    };
  }, [spacing, baseRadius, activeRadius, interactionRadius, activeMaxAlpha, activeMinAlpha, dotColor, activeDotColor]);

  return (
    <canvas
      ref={canvasRef}
      aria-hidden="true"
      data-ready="false"
      className={cn(
        "pointer-events-none absolute inset-0 block opacity-0 transition-opacity duration-considered ease-standard data-[ready=true]:opacity-100 motion-reduce:transition-none",
        "[--dot-grid-active-color:var(--ink-3)] [--dot-grid-color:var(--line-strong)]",
        className,
      )}
    />
  );
}

export default DotGridSpotlight;
