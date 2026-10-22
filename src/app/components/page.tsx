import type { Metadata } from "next";
import Link from "next/link";
import { CopyButton } from "@/registry/components/copy-button/copy-button";
import { GROUPS, items } from "@/site/catalog";
import { Footer, Header } from "@/site/chrome";
import { baseUrl, installCommand } from "@/site/urls";
import { ui } from "@/site/ui";

export const metadata: Metadata = {
  title: "Components",
  description: "Every Iris UI component and block, with live previews and shadcn install commands.",
};

const slug = (group: string) =>
  group
    .toLowerCase()
    .replace(/[^a-z]+/g, "-")
    .replace(/^-|-$/g, "");

function Command({ value }: { value: string }) {
  return (
    <div className={ui.command}>
      <code>{value}</code>
      <CopyButton value={value} iconOnly label="Copy command" />
    </div>
  );
}

export default function ComponentsIndex() {
  const groups = GROUPS.map((group) => ({ group, list: items.filter((item) => item.meta.group === group) })).filter(
    (g) => g.list.length,
  );
  const foundation = items.filter((item) => !item.meta.group);
  const registriesJson = JSON.stringify({ registries: { "@iris": `${baseUrl}/r/{name}.json` } }, null, 2);
  return (
    <>
      <Header current="components" />
      <main className={ui.main}>
        <p className={ui.eyebrow}>Catalogue</p>
        <h1 className={ui.title}>Components and blocks</h1>
        <p className={ui.lede}>
          {items.filter((i) => i.meta.export).length} pieces on one token set. Each page has a live preview in both
          themes, its guidelines and the command that installs it.
        </p>

        <section id="install" className={ui.section}>
          <h2>Install</h2>
          <ol className={ui.steps}>
            <li>
              <p>
                In a project set up for shadcn (<code>npx shadcn@latest init</code>), add the foundation: tokens, fonts
                and focus rules.
              </p>
              <Command value={installCommand("foundation")} />
            </li>
            <li>
              <p>
                Import it once from your global stylesheet, after Tailwind v4. It brings the tokens, the fonts and the
                Tailwind theme every component is styled with.
              </p>
              <pre
                className={ui.code}
              >{`@import "tailwindcss";\n@import "./components/iris/styles/foundation.css";`}</pre>
            </li>
            <li>
              <p>
                Add any component by its URL, or register the namespace in <code>components.json</code> and use{" "}
                <code>@iris/&lt;name&gt;</code>.
              </p>
              <Command value={installCommand("split-button")} />
              <pre className={`${ui.code} mt-2`}>{registriesJson}</pre>
            </li>
            <li>
              <p>
                Iris UI&apos;s <code>--accent</code> token shares its name with shadcn&apos;s default theme. If the
                project keeps shadcn&apos;s theme, import <code>foundation.css</code> after it so Iris UI&apos;s value
                wins, or remove shadcn&apos;s <code>--accent</code>.
              </p>
            </li>
            <li>
              <p>
                Set <code>data-theme=&quot;dark&quot;</code> on <code>&lt;html&gt;</code> for dark mode; every token has
                a tuned dark value.
              </p>
            </li>
          </ol>
        </section>

        {groups.map(({ group, list }) => (
          <section key={group} id={slug(group)} className={ui.section}>
            <h2>{group}</h2>
            <div className={ui.grid}>
              {list.map((item) => (
                <Link key={item.name} href={`/components/${item.name}`} className={ui.item}>
                  <b>{item.meta.export ?? item.title}</b>
                  <span>{item.description}</span>
                </Link>
              ))}
            </div>
          </section>
        ))}

        <section id="foundation" className={ui.section}>
          <h2>Foundation and variants</h2>
          <div className={ui.grid}>
            {foundation.map((item) => (
              <Link key={item.name} href={`/components/${item.name}`} className={ui.item}>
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
