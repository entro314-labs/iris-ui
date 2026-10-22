"use client";

import Link from "next/link";
import { useState } from "react";
import ApprovalCard from "@/registry/components/approval-card/approval-card";
import TaskRows from "@/registry/components/task-rows/task-rows";
import ThinkingState from "@/registry/components/thinking-state/thinking-state";
import { CtaSection } from "@/registry/blocks/cta-section/cta-section";
import { FaqSection } from "@/registry/blocks/faq-section/faq-section";
import { HeroSection } from "@/registry/blocks/hero-section/hero-section";
import { AnimatedCounter } from "@/registry/components/animated-counter/animated-counter";
import { AnnouncementBar } from "@/registry/components/announcement-bar/announcement-bar";
import { ConfirmMorph } from "@/registry/components/confirm-morph/confirm-morph";
import { DonutChart } from "@/registry/components/donut-chart/donut-chart";
import { InViewTitle } from "@/registry/components/in-view-title/in-view-title";
import { LineChart } from "@/registry/components/line-chart/line-chart";
import { NumberField } from "@/registry/components/number-field/number-field";
import SegmentedControl from "@/registry/components/segmented-control/segmented-control";
import { Sparkline } from "@/registry/components/sparkline/sparkline";
import { Footer, Header } from "./chrome";
import styles from "./landing.module.css";

/* ── demo data (fixed, so server and client render the same numbers) ── */
const MONTHS = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];
function rng(seed: number) {
  return () => {
    seed |= 0; seed = (seed + 0x6d2b79f5) | 0;
    let t = Math.imul(seed ^ (seed >>> 15), 1 | seed);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}
const rand = rng(5);
const END = Date.UTC(2026, 9, 21);
const chart = Array.from({ length: 30 }, (_, i) => {
  const d = new Date(END - (29 - i) * 864e5);
  const weekend = d.getUTCDay() === 0 || d.getUTCDay() === 6;
  const v = Math.round(180 * (1 + (i / 30) * 0.4) * (weekend ? 0.64 : 1) * (0.92 + rand() * 0.16));
  const label = `${MONTHS[d.getUTCMonth()]} ${d.getUTCDate()}`;
  return { key: d.toISOString().slice(0, 10), label, axisLabel: i % 7 === 1 || i === 29 ? label : undefined, values: { signups: v, previous: Math.round(v * (0.8 + rand() * 0.1)) } };
});
type ChartPoint = (typeof chart)[number];
const labels = chart.map((p) => p.label);
const mrr = [41.2, 41.5, 41.4, 41.9, 42.3, 42.2, 42.8, 43.1, 43.0, 43.6, 43.9, 44.1, 44.0, 44.6, 45.2, 45.1, 45.5, 45.9, 46.4, 46.2, 46.7, 47.0, 47.3, 47.1, 47.6, 48.0, 48.2, 48.4, 48.7, 48.9];
const models = [{ key: "fast", label: "Fast model", value: 18420 }, { key: "reasoning", label: "Reasoning model", value: 8150 }, { key: "embed", label: "Embeddings", value: 3610 }];
const questions = [{ q: "Which workspace should I sync first?", type: "radio" as const, options: ["Product (412 docs)", "Support (1,280 docs)", "Sales (96 docs)"] }];
const tasks = [
  { key: "verify", label: "Verified workspace members", amount: "48 seats", status: "done" as const, details: [{ label: "Matched SSO identities", meta: "48/48" }] },
  { key: "index", label: "Index the help center", amount: "412 articles", status: "running" as const, step: 2, details: [{ label: "Embedding chunks", meta: "68%" }] },
  { key: "draft", label: "Draft renewal emails", amount: "2 messages", status: "running" as const, step: 3, details: [{ label: "Northwind renewal reminder", meta: "draft" }] },
];
const wait = (ms: number) => new Promise<void>((resolve) => setTimeout(resolve, ms));

function Arrow() {
  return (
    <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      <path d="M5 12h14M13 6l6 6-6 6" />
    </svg>
  );
}

function Card({ title, caption, wide, children }: { title: string; caption: string; wide?: boolean; children: React.ReactNode }) {
  return (
    <div className={wide ? `${styles.card} ${styles.wide}` : styles.card}>
      <div className={styles.stage}>{children}</div>
      <div className={styles.cap}><b>{title}</b><span>{caption}</span></div>
    </div>
  );
}

function SecHead({ title, text }: { title: string; text: string }) {
  return <div className={styles.sechead}><h2>{title}</h2><p>{text}</p></div>;
}

function Seats() {
  const [n, setN] = useState(12);
  return <div className={styles.center}><NumberField label="Seats" value={n} onValueChange={setN} min={1} max={50} suffix={(x) => (x === 1 ? " seat" : " seats")} /></div>;
}

function Live() {
  const [active, setActive] = useState<ChartPoint | null>(null);
  const total = chart.reduce((sum, p) => sum + p.values.signups, 0);
  return (
    <div className={styles.grid}>
      <Card title="Line chart" caption="Hover to scrub; the headline follows the crosshair." wide>
        <div className={styles.panel}>
          <span className={styles.kicker}>{active ? active.label : "Signups, last 30 days"}</span>
          <span className={styles.fig}>{(active ? active.values.signups : total).toLocaleString("en-US")}</span>
          <LineChart label="Daily signups" data={chart} series={[{ key: "signups", label: "Signups" }, { key: "previous", label: "Previous period", dashed: true }]} unit="signups" height={150} legend={false} onActiveChange={(_, point) => setActive(point as ChartPoint | null)} />
        </div>
      </Card>
      <Card title="Approval card" caption="The agent asks before it acts.">
        <div className={styles.center}><ApprovalCard questions={questions} /></div>
      </Card>
      <Card title="Donut chart" caption="Spend by model, small parts grouped.">
        <div className={styles.center}><DonutChart label="Spend by model" data={models} size={168} thickness={20} legend={false} defaultActiveKey="reasoning" totalLabel="Spend" formatValue={(x) => `$${x.toLocaleString("en-US")}`} /></div>
      </Card>
      <Card title="Number field" caption="Bounded steppers that say so at the limit."><Seats /></Card>
      <Card title="Confirm morph" caption="Ask, act and undo in place.">
        <div className={styles.row}><ConfirmMorph label="Delete project" prompt="Delete Halden redesign?" onConfirm={() => wait(1100)} onUndo={() => wait(700)} /></div>
      </Card>
      <Card title="Task rows" caption="Long-running work as a live checklist."><TaskRows variant="List" rows={tasks} /></Card>
      <Card title="Thinking" caption="Reasoning traces that stay out of the way.">
        <div className={styles.center}><ThinkingState variant="Reasoning" rows={[{ primary: "The team asked for weekly usage, so the chart should start on Monday." }, { primary: "Two workspaces share a billing owner; I will group them before comparing." }]} /></div>
      </Card>
      <Card title="Sparkline" caption="A trend and its delta in one row.">
        <div className={styles.panel}><Sparkline label="MRR" value="$48.9K" change="+18.7%" data={mrr} labels={labels} formatValue={(x) => `$${x.toFixed(1)}K`} /></div>
      </Card>
    </div>
  );
}

const TITLE_VARIANTS = ["blur", "word", "line", "wipe"] as const;
type TitleVariant = (typeof TITLE_VARIANTS)[number];

function TextDemo() {
  const [variant, setVariant] = useState<TitleVariant>("blur");
  return (
    <div className={styles.text}>
      <div>
        <h3>Titles that arrive as you scroll</h3>
        <p>Four reveal styles, each with a reduced-motion path. Pick one per page and keep it.</p>
        <SegmentedControl label="Reveal style" options={TITLE_VARIANTS.map((v) => ({ value: v, label: v }))} value={variant} onValueChange={(v) => setVariant(v as TitleVariant)} />
      </div>
      <div className={styles.titlebox}><InViewTitle key={variant} className={styles.title} variant={variant} text="Make every word count" /></div>
    </div>
  );
}

/** The Arcade landing page: the design system's own blocks, wired to the component catalogue and the registry. */
export function Landing({ count, foundationInstall }: { count: number; foundationInstall: string }) {
  const faq = [
    { question: "How do I add a component?", answer: "Run the shadcn CLI with the component's registry URL, for example npx shadcn@latest add followed by the URL on its page. The foundation (tokens, fonts, focus rules) comes along the first time.", category: "Getting started" },
    { question: "Do I need Tailwind?", answer: "Only for the AI interface pieces and atoms, which are styled with Tailwind v4 utilities. The other components use CSS modules on the Arcade tokens and work without it.", category: "Getting started" },
    { question: "What is the difference between components and blocks?", answer: "A component does one job. A block combines several into a complete section, such as a header, a pricing table or a sign-in flow.", category: "Getting started" },
    { question: "Does motion respect reduced-motion settings?", answer: "Every animation has a reduced-motion path. Transforms are skipped and fades shorten when the system asks for less motion.", category: "Accessibility" },
  ];
  return (
    <div className={styles.page}>
      <AnnouncementBar messages={[{ id: "registry", message: `Arcade: ${count} components and blocks, one token set, installable with shadcn.`, action: { label: "Browse the catalogue", href: "/components" } }]} />
      <Header />
      <HeroSection
        variant="centered"
        title="The interface kit your AI product can grow into"
        description={`Agent states, data and forms, overlays and full page blocks: ${count} pieces on one calm token set, in light and dark.`}
        announcement={{ label: "New: shadcn registry", href: "/components#install" }}
        primaryAction={{ label: "Explore components", href: "/components" }}
        secondaryAction={{ label: "Read the brand book", href: "/brand" }}
        install={[{ label: "shadcn", command: foundationInstall }]}
        meta={["React 19", "Light and dark", "Reduced motion"]}
      />
      <div className={styles.wrap}>
        <section className={styles.sec}>
          <SecHead title="Every example is live" text="Open the menus, scrub the chart, confirm a delete. Nothing here is a recording." />
          <Live />
          <Link className={styles.more} href="/components">Browse all components <Arrow /></Link>
        </section>
        <section className={styles.sec}>
          <SecHead title="Components, then complete blocks" text="Components each do one job. Blocks put them together into sections you can ship: numbers that move, sign-in flows, pricing and FAQ." />
          <div className={styles.counters}>
            <div className={styles.panel}><AnimatedCounter value={48210} label="Agent runs this month" animateOnView /></div>
            <div className={styles.panel}><AnimatedCounter value={0.42} prefix="$" decimals={2} label="Cost per 1k tokens" /></div>
            <div className={styles.panel}><AnimatedCounter value={99.98} suffix="%" decimals={2} label="Uptime, 90 days" /></div>
          </div>
        </section>
        <section className={styles.sec}><TextDemo /></section>
      </div>
      <FaqSection variant="accordion" title="Good questions" description="What teams ask before they build their first screen." items={faq} contact={{ label: "Still have a question?", description: "Open an issue on the repository." }} />
      <CtaSection variant="centered" title="Start with one component" description="Try it on its page, read its guidelines, then install it into your product." primaryAction={{ label: "Explore components", href: "/components" }} secondaryAction={null} note="Free and MIT licensed" faces={[]} />
      <Footer />
    </div>
  );
}
