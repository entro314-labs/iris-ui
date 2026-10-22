import type { Metadata } from "next";
import Link from "next/link";
import { CopyButton } from "@/registry/components/copy-button/copy-button";
import { GROUPS, items } from "@/site/catalog";
import { Footer, Header } from "@/site/chrome";
import { baseUrl, installCommand } from "@/site/urls";
import styles from "@/site/docs.module.css";

export const metadata: Metadata = { title: "Components", description: "Every Arcade component and block, with live previews and shadcn install commands." };

const slug = (group: string) => group.toLowerCase().replace(/[^a-z]+/g, "-").replace(/^-|-$/g, "");

function Command({ value }: { value: string }) {
  return <div className={styles.command}><code>{value}</code><CopyButton value={value} iconOnly label="Copy command" /></div>;
}

export default function ComponentsIndex() {
  const groups = GROUPS.map((group) => ({ group, list: items.filter((item) => item.meta.group === group) })).filter((g) => g.list.length);
  const foundation = items.filter((item) => !item.meta.group);
  const registriesJson = JSON.stringify({ registries: { "@arcade": `${baseUrl}/r/{name}.json` } }, null, 2);
  return (
    <>
      <Header current="components" />
      <main className={styles.main}>
        <p className={styles.eyebrow}>Catalogue</p>
        <h1 className={styles.title}>Components and blocks</h1>
        <p className={styles.lede}>{items.filter((i) => i.meta.export).length} pieces on one token set. Each page has a live preview in both themes, its guidelines and the command that installs it.</p>

        <section id="install" className={styles.section}>
          <h2>Install</h2>
          <ol className={styles.steps}>
            <li>
              <p>In a project set up for shadcn (<code>npx shadcn@latest init</code>), add the foundation: tokens, fonts and focus rules.</p>
              <Command value={installCommand("foundation")} />
            </li>
            <li>
              <p>Import it once from your global stylesheet. The AI interface pieces and atoms also need Tailwind v4 and the Arcade theme, imported after Tailwind.</p>
              <pre className={styles.code}>{`@import "tailwindcss";\n@import "./components/arcade/styles/foundation.css";\n@import "./components/arcade/styles/theme.css"; /* AI interface and atoms only */`}</pre>
            </li>
            <li>
              <p>Add any component by its URL, or register the namespace in <code>components.json</code> and use <code>@arcade/&lt;name&gt;</code>.</p>
              <Command value={installCommand("split-button")} />
              <pre className={styles.code} style={{ marginTop: 8 }}>{registriesJson}</pre>
            </li>
            <li>
              <p>Arcade&apos;s tokens reuse a few names from shadcn&apos;s default theme (<code>--background</code>, <code>--foreground</code>, <code>--border</code>, <code>--accent</code>), so remove those default variables from your global stylesheet. If your <code>next.config</code> runs <code>@tailwindcss/turbopack</code> on <code>*.css</code>, keep it off CSS modules, or the arc-library components lose their styles:</p>
              <pre className={styles.code}>{`"*.css": { condition: { not: { path: /\\.module\\.css$/ } }, loaders: ["@tailwindcss/turbopack"], as: "*.css" }`}</pre>
            </li>
            <li><p>Set <code>data-theme=&quot;dark&quot;</code> on <code>&lt;html&gt;</code> for dark mode; every token has a tuned dark value.</p></li>
          </ol>
        </section>

        {groups.map(({ group, list }) => (
          <section key={group} id={slug(group)} className={styles.section}>
            <h2>{group}</h2>
            <div className={styles.grid}>
              {list.map((item) => (
                <Link key={item.name} href={`/components/${item.name}`} className={styles.item}>
                  <b>{item.meta.export ?? item.title}</b>
                  <span>{item.description}</span>
                </Link>
              ))}
            </div>
          </section>
        ))}

        <section id="foundation" className={styles.section}>
          <h2>Foundation and variants</h2>
          <div className={styles.grid}>
            {foundation.map((item) => (
              <Link key={item.name} href={`/components/${item.name}`} className={styles.item}>
                <b>{item.title}</b>
                <span>{item.description}</span>
              </Link>
            ))}
          </div>
        </section>
      </main>
      <Footer />
    </>
  );
}
