import { changedItems, items } from "@/site/catalog";
import { Landing } from "@/site/landing";
import { installCommand } from "@/site/urls";

export default function Home() {
  const count = items.filter((item) => item.meta.export).length;
  const changed = changedItems();
  const news = {
    added: changed
      .filter((item) => item.meta.status === "new")
      .map((item) => ({ name: item.name, label: item.meta.export ?? item.title })),
    updated: changed.filter((item) => item.meta.status === "updated").length,
  };
  return <Landing count={count} foundationInstall={installCommand("foundation")} news={news} />;
}
