"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import {
  FolderTree,
  Layers,
  LayoutGrid,
  Megaphone,
  Newspaper,
  Package,
  Settings,
  ShoppingBag,
  Tag,
  Users,
  type LucideIcon,
} from "lucide-react";
import { cn } from "@/lib/cn";

const items: { label: string; href: string; icon: LucideIcon; soon?: boolean }[] = [
  { label: "Overview", href: "/admin", icon: LayoutGrid },
  { label: "Products", href: "/admin/products", icon: Package },
  { label: "Collections", href: "/admin/collections", icon: Layers },
  { label: "Categories", href: "/admin/categories", icon: FolderTree },
  { label: "Campaigns", href: "/admin/campaigns", icon: Megaphone },
  { label: "Orders", href: "/admin/orders", icon: ShoppingBag, soon: true },
  { label: "Customers", href: "/admin/customers", icon: Users, soon: true },
  { label: "Discounts", href: "/admin/discounts", icon: Tag, soon: true },
  { label: "Editorial", href: "/admin/editorial", icon: Newspaper, soon: true },
  { label: "Settings", href: "/admin/settings", icon: Settings, soon: true },
];

/** Highlights the current section. Must render inside <Suspense> (reads the URL). */
export function AdminSidebar() {
  return <SidebarNav pathname={usePathname()} />;
}

/** Same nav without a highlighted item: the Suspense fallback while the URL is read. */
export function SidebarNav({ pathname }: { pathname: string | null }) {
  return (
    <nav className="flex gap-1 overflow-x-auto lg:flex-col lg:overflow-visible">
      {items.map(({ label, href, icon: Icon, soon }) => {
        const active = pathname != null && (href === "/admin" ? pathname === "/admin" : pathname.startsWith(href));
        if (soon) {
          return (
            <span key={href} className="flex shrink-0 items-center gap-3 border-l border-transparent px-4 py-2.5 text-paper/25" title="Coming soon">
              <Icon className="size-4" strokeWidth={1.25} />
              <span className="eyebrow">{label}</span>
            </span>
          );
        }
        return (
          <Link
            key={href}
            href={href}
            aria-current={active ? "page" : undefined}
            className={cn(
              "flex shrink-0 items-center gap-3 border-l px-4 py-2.5 transition-colors duration-300 ease-sharp",
              active ? "border-paper bg-paper/[0.06] text-paper" : "border-transparent text-paper/60 hover:border-paper/40 hover:text-paper",
            )}
          >
            <Icon className="size-4" strokeWidth={1.25} />
            <span className="eyebrow">{label}</span>
          </Link>
        );
      })}
    </nav>
  );
}
