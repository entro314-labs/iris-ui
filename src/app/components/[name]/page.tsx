import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { CopyButton } from "@/registry/components/copy-button/copy-button";
import { cardSize, items, previewsFor, readCard } from "@/site/catalog";
import { Footer, Header } from "@/site/chrome";
import { importLine, readmeHtml } from "@/site/docs";
import { PreviewFrame } from "@/site/preview-frame";
import { installCommand } from "@/site/urls";
import styles from "@/site/docs.module.css";

export const dynamicParams = false;

export function generateStaticParams() {
  return items.map((item) => ({ name: item.name }));
}

const find = (name: string) => items.find((item) => item.name === name);

export async function generateMetadata({ params }: { params: Promise<{ name: string }> }): Promise<Metadata> {
  const item = find((await params).name);
  return item ? { title: item.meta.export ?? item.title, description: item.description } : {};
}

const ORIGIN: Record<string, { label: string; repo: string }> = {
  "arc-library": { label: "arc-library", repo: "https://github.com/kuratlielia/arc-library" },
  "beautiful-ui": { label: "beautiful-ui", repo: "https://github.com/slev12397/beautiful-ui" },
};

export default async function ComponentPage({ params }: { params: Promise<{ name: string }> }) {
  const item = find((await params).name);
  if (!item) notFound();
  const command = installCommand(item.name);
  const imp = importLine(item);
  const readme = item.meta.export ? readCard(item.meta.export, "README.md") : null;
  const previews = previewsFor(item).map((card) => ({ card, ...cardSize(readCard(card, "preview.html") ?? "") }));
  const origin = ORIGIN[item.meta.origin];
  return (
    <>
      <Header current={item.meta.kind === "block" ? "blocks" : "components"} />
      <main className={styles.main}>
        <p className={styles.eyebrow}><Link href="/components">Components</Link>{item.meta.group ? ` / ${item.meta.group}` : ""}</p>
        <h1 className={styles.title}>{item.meta.export ?? item.title}</h1>
        <p className={styles.lede}>{item.description}</p>

        <section className={styles.section}>
          <h2>Install</h2>
          <div className={styles.command}><code>{command}</code><CopyButton value={command} iconOnly label="Copy command" /></div>
          {imp && <pre className={styles.code} style={{ marginTop: 8 }}>{imp}</pre>}
          <div className={styles.meta}>
            <span>Registry item <code>{item.name}</code></span>
            {item.registryDependencies.length > 0 && <span>Brings in {item.registryDependencies.map((dep, i) => <span key={dep}>{i ? ", " : ""}<Link href={`/components/${dep}`}>{dep}</Link></span>)}</span>}
            {origin && <span>From <a href={origin.repo}>{origin.label}</a></span>}
            <a href={`/r/${item.name}.json`}>Registry JSON</a>
          </div>
        </section>

        {previews.length > 0 && (
          <section className={styles.section}>
            <h2>Preview</h2>
            <div className={styles.frames}>
              {previews.map((p) => <PreviewFrame key={p.card} card={p.card} height={p.height} width={p.width} />)}
            </div>
          </section>
        )}

        {readme && (
          <section className={styles.section}>
            <div className={styles.prose} dangerouslySetInnerHTML={{ __html: readmeHtml(readme, imp) }} />
          </section>
        )}
      </main>
      <Footer />
    </>
  );
}
