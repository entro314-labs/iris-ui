"use client";

import { useId, useMemo, useState, type ReactNode } from "react";
import { cn } from "@/lib/utils";
import { Button } from "@/registry/components/button/button";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/registry/components/tabs/tabs";
import { ValuePill } from "@/registry/components/value-pill/value-pill";
import { DiffViewer, diffHunks, diffStat, lineDiff } from "@/registry/components/diff-viewer/diff-viewer";

/** The ways out of a conflict: keep your version, take the one on disk, or keep editing with both in view. */
export type ConflictResolution = "mine" | "theirs" | "edit";

/** A suggested way out and how lopsided the numbers behind it are: 3 high, 2 likely, 1 needs review. */
export interface ConflictRecommendation {
  way: ConflictResolution;
  confidence: 1 | 2 | 3;
}

/**
 * Which way out fits the numbers, for a diff from their version to yours. Yours wins when it mostly adds and little
 * collides; theirs when yours would drop much of what is on disk; neither when both sides changed a lot, where the safe
 * move is to keep editing and fold their edits in by hand. The confidence says how lopsided the numbers are, not how
 * good either text is.
 */
export function recommendResolution(added: number, removed: number, colliding: number): ConflictRecommendation {
  if (removed >= 10 && added <= 2) return { way: "theirs", confidence: 3 };
  if (removed > added * 2 && removed >= 4) return { way: "theirs", confidence: 2 };
  if (added >= 5 && removed >= 5) return { way: "edit", confidence: 2 };
  if (added >= 1 && removed <= 2 && colliding <= 1) return { way: "mine", confidence: 3 };
  return { way: "mine", confidence: 2 };
}

/** Text on the resolver. `explain` receives the counts behind the recommendation. */
export interface ConflictResolverLabels {
  recommended: string;
  confidence: Record<1 | 2 | 3, string>;
  explain: Record<
    ConflictResolution,
    (counts: { added: ReactNode; removed: ReactNode; colliding: ReactNode }) => ReactNode
  >;
  actions: Record<ConflictResolution, string>;
  compare: string;
  changes: string;
  theirs: string;
  yours: string;
}

const lines = (count: number) => `${count} ${count === 1 ? "line" : "lines"}`;

const DEFAULT_LABELS: ConflictResolverLabels = {
  recommended: "Recommended",
  confidence: { 3: "High confidence", 2: "Likely", 1: "Needs review" },
  explain: {
    mine: ({ added, removed, colliding }) => (
      <>
        Keep your version: it adds {added} and removes {removed}. What changed on disk since you opened the file is
        overwritten in {colliding}.
      </>
    ),
    theirs: ({ added, removed }) => (
      <>
        Take their version: yours would remove {removed} that are on disk now and add {added}. Your edits are dropped.
      </>
    ),
    edit: ({ added, removed, colliding }) => (
      <>
        Keep editing: both sides changed a lot ({added} added, {removed} removed, {colliding}). Compare the two and fold
        their edits in by hand before saving again.
      </>
    ),
  },
  actions: { mine: "Keep my version", theirs: "Take theirs", edit: "Keep editing" },
  compare: "Compare versions",
  changes: "Changes",
  theirs: "Theirs",
  yours: "Yours",
};

/** Bar colours per way out; the label beside the bars names the confidence, so colour is never the only cue. */
const tones: Record<ConflictResolution, string> = { mine: "bg-green", theirs: "bg-orange", edit: "bg-ink-2" };

/* The notdocs Roadmap: an agent saved it while you were editing. */
const THEIRS = `# Roadmap

## Now
- Add login
- Seat-based pricing

## Next
- Custom domains
- Search across documents

## Later
- Public site`;

const YOURS = `# Roadmap

## Now
- Add login
- Print preview
- Seat-based pricing

## Next
- Custom domains
- Search titles, paths and body text

## Later
- Public site
- Semantic search on Solo and Team`;

export interface ConflictResolverProps {
  /** The version on disk now. The diff runs from it to `yours`, so red is what keeping yours removes. */
  theirs?: string;
  /** Your version, as it would be written. */
  yours?: string;
  /** The document's path, shown over the diff. */
  path?: string;
  /** A heading over the resolver. Leave it out inside a Dialog, whose title says it. */
  title?: string;
  description?: string;
  onKeepMine?: () => void;
  onTakeTheirs?: () => void;
  onKeepEditing?: () => void;
  /** A choice is being saved: the actions are disabled and the pressed one shows its spinner. */
  busy?: boolean;
  labels?: Partial<ConflictResolverLabels>;
  className?: string;
}

/**
 * For two versions of the same text that collided, such as yours in the editor and theirs on disk. It recommends a
 * way out from the lines added, removed and colliding (`recommendResolution`), shows the change on tabs (the diff,
 * their text, your text) and offers the three ways out, the recommended one as the accent action. It renders inline; put it in a
 * Dialog to interrupt a save.
 */
export function ConflictResolver({
  theirs = THEIRS,
  yours = YOURS,
  path = "docs/roadmap.md",
  title,
  description,
  onKeepMine,
  onTakeTheirs,
  onKeepEditing,
  busy = false,
  labels,
  className,
}: ConflictResolverProps) {
  const t = { ...DEFAULT_LABELS, ...labels };
  const titleId = useId();
  const [pressed, setPressed] = useState<ConflictResolution | null>(null);
  const diff = useMemo(() => lineDiff(theirs, yours), [theirs, yours]);
  const { added, removed } = useMemo(() => diffStat(diff), [diff]);
  const colliding = useMemo(
    () => diffHunks(diff).filter((hunk) => hunk.removed.length > 0 && hunk.added.length > 0).length,
    [diff],
  );
  const pick = recommendResolution(added, removed, colliding);
  const handlers: Record<ConflictResolution, (() => void) | undefined> = {
    mine: onKeepMine,
    theirs: onTakeTheirs,
    edit: onKeepEditing,
  };
  // The recommended way out is the accent button at the end of the row.
  const order: ConflictResolution[] = [
    ...(["edit", "theirs", "mine"] as const).filter((way) => way !== pick.way),
    pick.way,
  ];
  const pre =
    "m-0 max-h-[280px] overflow-auto rounded-control bg-inset px-4 py-3 text-[13px]/[1.65] [overflow-wrap:anywhere] whitespace-pre-wrap text-ink [font-family:ui-monospace,SFMono-Regular,Menlo,Consolas,monospace]";

  return (
    <section
      aria-labelledby={title ? titleId : undefined}
      className={cn("grid w-full max-w-full min-w-0 gap-4", className)}
    >
      {title ? (
        <div>
          <h3 id={titleId} className="m-0 text-base leading-body font-medium text-ink">
            {title}
          </h3>
          {description ? <p className="m-0 mt-1 text-sm leading-body text-ink-2">{description}</p> : null}
        </div>
      ) : null}

      <div className="rounded-card border border-line bg-surface p-3">
        <div className="flex items-center gap-2 text-xs font-medium text-ink-2">
          <span className="flex items-end gap-0.5" aria-hidden="true">
            {[1, 2, 3].map((bar) => (
              <span
                key={bar}
                className={cn("h-2.5 w-1 rounded-full", bar <= pick.confidence ? tones[pick.way] : "bg-line-strong")}
              />
            ))}
          </span>
          <span>{t.confidence[pick.confidence]}</span>
          <span className="text-ink-3">·</span>
          <span className="text-ink-3">{t.recommended}</span>
        </div>
        <p className="m-0 mt-1.5 text-[13px] leading-relaxed text-ink-2">
          {t.explain[pick.way]({
            added: <ValuePill>{lines(added)}</ValuePill>,
            removed: <ValuePill>{lines(removed)}</ValuePill>,
            colliding: <ValuePill>{`${colliding} colliding ${colliding === 1 ? "part" : "parts"}`}</ValuePill>,
          })}
        </p>
      </div>

      <Tabs defaultValue="changes">
        <TabsList aria-label={t.compare}>
          <TabsTrigger value="changes">{t.changes}</TabsTrigger>
          <TabsTrigger value="theirs">{t.theirs}</TabsTrigger>
          <TabsTrigger value="yours">{t.yours}</TabsTrigger>
        </TabsList>
        <TabsContent value="changes">
          <DiffViewer
            lines={diff}
            title={`${path} · ${t.theirs.toLowerCase()} → ${t.yours.toLowerCase()}`}
            maxHeight={280}
          />
        </TabsContent>
        <TabsContent value="theirs">
          {/* oxlint-disable-next-line jsx-a11y/no-noninteractive-tabindex -- long texts scroll, so keyboard users focus them to scroll */}
          <pre className={pre} tabIndex={0}>
            {theirs}
          </pre>
        </TabsContent>
        <TabsContent value="yours">
          {/* oxlint-disable-next-line jsx-a11y/no-noninteractive-tabindex -- long texts scroll, so keyboard users focus them to scroll */}
          <pre className={pre} tabIndex={0}>
            {yours}
          </pre>
        </TabsContent>
      </Tabs>

      <div className="flex flex-wrap items-center justify-end gap-2">
        {order.map((way) => (
          <Button
            key={way}
            size="sm"
            variant={way === pick.way ? "accent" : "secondary"}
            disabled={busy}
            loading={busy && pressed === way}
            onClick={() => {
              setPressed(way);
              handlers[way]?.();
            }}
          >
            {t.actions[way]}
          </Button>
        ))}
      </div>
    </section>
  );
}

export default ConflictResolver;
