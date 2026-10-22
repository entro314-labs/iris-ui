import { items } from "@/site/catalog";
import { Landing } from "@/site/landing";
import { installCommand } from "@/site/urls";

export default function Home() {
  const count = items.filter((item) => item.meta.export).length;
  return <Landing count={count} foundationInstall={installCommand("foundation")} />;
}
