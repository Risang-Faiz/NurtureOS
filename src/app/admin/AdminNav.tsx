"use client";
import Link from "next/link";
import { usePathname } from "next/navigation";

const ITEMS = [
  { href: "/admin", label: "Projects", match: (p: string) => p === "/admin" || p.startsWith("/admin/projects") || p.startsWith("/admin/trash") },
  { href: "/admin/about", label: "About", match: (p: string) => p.startsWith("/admin/about") },
  { href: "/admin/settings", label: "Settings", match: (p: string) => p.startsWith("/admin/settings") },
];

export function AdminNav() {
  const pathname = usePathname();
  return (
    <nav aria-label="Backstage" className="-mx-1 flex min-w-0 gap-1 overflow-x-auto px-1">
      {ITEMS.map((it) => {
        const active = it.match(pathname);
        return (
          <Link
            key={it.href}
            href={it.href}
            aria-current={active ? "page" : undefined}
            className={`shrink-0 rounded-full px-3 py-1.5 text-sm font-medium transition ${
              active ? "bg-ink text-white" : "text-ink-soft hover:bg-black/5 hover:text-ink"
            }`}
          >
            {it.label}
          </Link>
        );
      })}
    </nav>
  );
}
