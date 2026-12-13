"use client";

import Link from "next/link";
import { useLang } from "./lang-provider";
import { getDict } from "@/content/i18n";
import { TopTools } from "./top-tools";

export function TopBar() {
  const t = getDict(useLang());

  return (
    <header className="topbar">
      <div className="wrap topbar-in">
        <Link href="/" className="wordmark">
          {t.brand}
        </Link>
        <nav className="site-nav" aria-label={t.nav.label}>
          <Link href="/#approach">{t.nav.about}</Link>
          <Link href="/#work">{t.nav.work}</Link>
          <Link href="/#stack">{t.nav.stack}</Link>
          <Link href="/#contact">{t.nav.contact}</Link>
        </nav>
        <TopTools />
      </div>
    </header>
  );
}
