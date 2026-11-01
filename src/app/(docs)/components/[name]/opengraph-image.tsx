import { items } from "@/site/catalog";
import { OG_SIZE, ogImage } from "@/site/og";

export const size = OG_SIZE;
export const contentType = "image/png";
export const alt = "An Iris UI component";

export function generateStaticParams() {
  return items.map((item) => ({ name: item.name }));
}

/** Each component's social preview: its group, name and summary, and a New or Updated mark. */
export default async function Image({ params }: { params: Promise<{ name: string }> }) {
  const { name } = await params;
  const item = items.find((entry) => entry.name === name);
  return ogImage({
    eyebrow: item?.meta.group ? `Iris UI · ${item.meta.group}` : "Iris UI",
    title: item ? (item.meta.export ?? item.title) : "Component",
    description: item?.description ?? "",
    footer: `irisui.dev/components/${name}`,
    status: item?.meta.status,
  });
}
