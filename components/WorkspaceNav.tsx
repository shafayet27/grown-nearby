"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { BoxIcon, ChartIcon, GearIcon, HomeIcon, PeopleIcon, ShieldIcon, TagIcon, WalletIcon } from "./icons";

const ICONS = {
  home: HomeIcon,
  box: BoxIcon,
  tag: TagIcon,
  wallet: WalletIcon,
  chart: ChartIcon,
  gear: GearIcon,
  people: PeopleIcon,
  shield: ShieldIcon,
};

export type NavItem = {
  href: string;
  label: string;
  icon: keyof typeof ICONS;
  exact?: boolean;
  badge?: number;
};

// The menu for the shop manager and the admin area: tabs across the top on phones, a side menu on larger screens
export default function WorkspaceNav({ items, label }: { items: NavItem[]; label: string }) {
  const pathname = usePathname();

  return (
    <nav
      aria-label={label}
      className="no-scrollbar sticky top-14 z-10 flex gap-1 overflow-x-auto border-b border-green-100 bg-white px-4 py-2 md:static md:flex-col md:border-b-0 md:px-0 md:py-0"
    >
      {items.map((item) => {
        const active = item.exact ? pathname === item.href : pathname.startsWith(item.href);
        const Icon = ICONS[item.icon];
        return (
          <Link
            key={item.href}
            href={item.href}
            aria-current={active ? "page" : undefined}
            className={`flex shrink-0 items-center gap-3 rounded-full px-4 py-2 text-sm font-semibold md:rounded-xl md:py-3 ${
              active ? "bg-green-700 text-white" : "text-green-900 hover:bg-green-50"
            }`}
          >
            <Icon />
            <span>{item.label}</span>
            {item.badge ? (
              <span className={`grid h-5 min-w-5 place-items-center rounded-full px-1.5 text-xs font-bold ${active ? "bg-white text-green-800" : "bg-red-600 text-white"}`}>
                {item.badge}
              </span>
            ) : null}
          </Link>
        );
      })}
    </nav>
  );
}
