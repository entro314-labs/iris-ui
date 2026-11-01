import { Badge } from "@/registry/components/badge/badge";
import type { ItemStatus } from "./catalog";

/** The New or Updated badge on an item, wherever the site lists it. */
export function StatusBadge({ status, size = "sm" }: { status?: ItemStatus; size?: "sm" | "md" }) {
  if (!status) return null;
  return (
    <Badge tone={status === "new" ? "info" : "neutral"} size={size} className="flex-none">
      {status === "new" ? "New" : "Updated"}
    </Badge>
  );
}
