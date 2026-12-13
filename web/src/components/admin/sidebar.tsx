import Link from "next/link";

import type { Route } from "next";

const ITEMS: { label: string; href: Route }[] = [
  { label: "Dashboard", href: "/admin" },
  { label: "Projets", href: "/admin/projects" },
  { label: "Expériences", href: "/admin/experiences" },
  { label: "Skills", href: "/admin/skills" },
  { label: "Messages", href: "/admin/messages" },
];

export function Sidebar() {
  return (
    <aside className="hidden md:flex flex-col w-60 border-r border-line bg-paper px-6 py-8 sticky top-0 h-screen">
      <Link
        href="/admin"
        className="font-display font-extrabold tracking-[-0.03em] text-[22px] leading-none text-ink"
      >
        limperiam
      </Link>
      <p className="mt-1 text-[11px] uppercase tracking-[1.5px] text-muted">
        Admin
      </p>
      <nav className="mt-8 flex flex-col gap-1">
        {ITEMS.map((item) => (
           
          <Link
            key={item.href}
            href={item.href}
            className="rounded-[10px] px-3 py-2 text-[14px] text-muted hover:bg-surface hover:text-ink transition-colors"
          >
            {item.label}
          </Link>
        ))}
      </nav>
      <div className="mt-auto pt-8">
        <Link
          href="/"
          className="text-[12px] text-muted hover:text-ink underline-offset-4 hover:underline"
        >
          ← Retour au site
        </Link>
      </div>
    </aside>
  );
}
