"use client";

import { useState } from "react";
import type { ReactNode } from "react";
import { cn } from "@/lib/utils";
import SegmentedControl from "@/registry/components/segmented-control/segmented-control";
import { HeroLumen } from "./hero-lumen";
import { HeroRelay } from "./hero-relay";
import { HeroCadence } from "./hero-cadence";
import { HeroMesh } from "./hero-mesh";
import type { HeroMeshPoint } from "./hero-mesh";
import { HeroContent } from "./hero-content";
import type { HeroAction, HeroInstallCommand } from "./hero-content";

export { HeroCadence, HeroContent, HeroLumen, HeroMesh, HeroRelay };
export type { HeroAction, HeroInstallCommand, HeroMeshPoint };

export type HeroSectionVariant = "centered" | "split" | "minimal";

export interface HeroSectionProps {
  /**
   * `centered` is a headline over a drifting mesh with a live dashboard rising from the bottom edge, `split` sets the copy
   * beside a live workflow graph that runs sample events node by node, and `minimal` is large type over a mesh gradient.
   * Each design fills one full screen.
   */
  variant?: HeroSectionVariant;
  /** Plays the entrance once on mount. Defaults to true. */
  animateIn?: boolean;
  /** The main call to action. With `doneLabel` and no `href`, the button confirms in place. */
  primaryAction?: HeroAction | null;
  /** The second call to action. */
  secondaryAction?: HeroAction | null;
  /**
   * Your own headline. When set, the hero renders your content in the chosen layout (see `HeroContent`) instead of the
   * designed sample, together with the props below.
   */
  title?: string;
  description?: string;
  announcement?: HeroAction | null;
  /** Install commands for your own content; the first one is shown with a copy button. */
  install?: HeroInstallCommand[] | null;
  /** A visual beside your own content in the split layout. */
  media?: ReactNode;
  /** Small facts under your own content, such as the version and license. */
  meta?: string[];
  /** Kept for compatibility; highlighted phrases render as plain text. */
  highlight?: string;
  className?: string;
}

/**
 * A full screen landing page hero in three designs: a product screenshot in perspective over a drifting mesh, a live workflow
 * graph that routes sample events, and editorial type over a mesh gradient.
 */
export function HeroSection({
  variant = "centered",
  animateIn = true,
  primaryAction,
  secondaryAction,
  title,
  description,
  announcement,
  install,
  media,
  meta,
  className,
}: HeroSectionProps) {
  if (title)
    return (
      <HeroContent
        layout={variant}
        title={title}
        description={description}
        announcement={announcement}
        primaryAction={primaryAction}
        secondaryAction={secondaryAction}
        install={install}
        media={media}
        meta={meta}
        animateIn={animateIn}
        className={className}
      />
    );
  const actions = { primaryAction: primaryAction ?? undefined, secondaryAction: secondaryAction ?? undefined };
  if (variant === "split") return <HeroRelay animateIn={animateIn} className={className} {...actions} />;
  if (variant === "minimal") return <HeroCadence animateIn={animateIn} className={className} {...actions} />;
  return <HeroLumen animateIn={animateIn} className={className} {...actions} />;
}

const variantOptions = [
  { value: "centered", label: "Screenshot" },
  { value: "split", label: "Workflow" },
  { value: "minimal", label: "Mesh" },
];

/**
 * Preview: the hero, full screen, with a small glass switch floating over its top edge. The switch takes no space of its own,
 * so every design fills the screen exactly. Switching replays the entrance.
 */
export function HeroSectionBlock({ variant: initial = "centered" }: { variant?: HeroSectionVariant }) {
  const [variant, setVariant] = useState<HeroSectionVariant>(initial);
  return (
    <div className="relative grid min-h-svh w-full *:first:min-h-[inherit]">
      <HeroSection key={variant} variant={variant} />
      <div
        className={cn(
          "absolute top-4 left-1/2 z-20 flex max-w-[calc(100%-2*var(--space-4))] -translate-x-1/2 rounded-button border border-[color-mix(in_oklab,var(--ink)_10%,transparent)] bg-[color-mix(in_oklab,var(--surface)_64%,transparent)] shadow-[0_1px_1px_rgb(20_24_40/.04),0_10px_30px_-12px_rgb(20_24_40/.22)] backdrop-blur-[18px] backdrop-saturate-150",
          "dark:border-[color-mix(in_oklab,var(--ink)_14%,transparent)] dark:bg-[color-mix(in_oklab,var(--surface)_58%,transparent)] dark:shadow-[inset_0_1px_0_color-mix(in_oklab,var(--ink)_8%,transparent),0_10px_30px_-12px_rgb(0_0_0/.6)]",
        )}
      >
        {/* The segmented control drops its own well; the glass is its surface. */}
        <SegmentedControl
          label="Hero design"
          options={variantOptions}
          value={variant}
          onValueChange={(value) => setVariant(value as HeroSectionVariant)}
          className="rounded-button border-0 bg-transparent [&_button]:rounded-button"
        />
      </div>
    </div>
  );
}

export default HeroSectionBlock;
