/* Arcade: stands in for the commercial @central-icons-react set beautiful-ui's SidebarNav imports — lucide equivalents. */
import { LogOut, Check, ChevronDown, X, SquarePen, House, Search, Plus, IceCreamCone, Settings, PanelLeft, UserPlus } from "lucide-react";
import type { ComponentType } from "react";
type P = { size?: number; className?: string };
const wrap = (I: ComponentType<any>) => ({ size = 18, className }: P) => <I size={size} strokeWidth={2} className={className} aria-hidden="true" />;
export const IconArrowBoxLeft = wrap(LogOut);
export const IconCheckmark1Small = wrap(Check);
export const IconChevronDownSmall = wrap(ChevronDown);
export const IconCrossSmall = wrap(X);
export const IconEditBig = wrap(SquarePen);
export const IconHome = wrap(House);
export const IconMagnifyingGlass = wrap(Search);
export const IconPlusMedium = wrap(Plus);
export const IconPopsicle2 = wrap(IceCreamCone);
export const IconSettingsGear1 = wrap(Settings);
export const IconSidebarLeftArrow = wrap(PanelLeft);
export const IconUserAdd = wrap(UserPlus);
