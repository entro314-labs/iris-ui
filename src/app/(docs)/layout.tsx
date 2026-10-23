import { items } from "@/site/catalog";
import { DocsHeader, Footer } from "@/site/chrome";
import { docsNav } from "@/site/nav";
import { DocsSidebar } from "@/site/sidebar";

/** Catalogue, component pages and brand book share the header, a sidebar of every page, and the footer. */
export default function DocsLayout({ children }: { children: React.ReactNode }) {
  const blocks = items.filter((item) => item.meta.kind === "block").map((item) => item.name);
  return (
    <>
      <DocsHeader blocks={blocks} />
      <div className="mx-auto max-w-[1320px] lg:grid lg:grid-cols-[256px_minmax(0,1fr)]">
        <DocsSidebar sections={docsNav()} />
        <div className="min-w-0">{children}</div>
      </div>
      <Footer />
    </>
  );
}
