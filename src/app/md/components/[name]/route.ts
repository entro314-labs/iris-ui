import { items } from "@/site/catalog";
import { componentMarkdown } from "@/site/markdown";

/** Served at /components/<name>.md (see the rewrite in next.config.ts). */
export const dynamic = "force-static";
export const dynamicParams = false;

export function generateStaticParams() {
  return items.map((item) => ({ name: item.name }));
}

export async function GET(_request: Request, { params }: { params: Promise<{ name: string }> }) {
  const { name } = await params;
  const item = items.find((entry) => entry.name === name);
  if (!item) return new Response("Not found", { status: 404 });
  return new Response(componentMarkdown(item), { headers: { "Content-Type": "text/markdown; charset=utf-8" } });
}
