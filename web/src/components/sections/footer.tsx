"use client";

import { useLang } from "@/components/lang-provider";
import { getDict } from "@/content/i18n";

export function Footer() {
  const f = getDict(useLang()).footer;

  return (
    <footer className="foot">
      <div className="wrap foot-in">
        <div>
          <span className="wordmark">{f.brand}</span>
          {f.tagline}
        </div>
        <div>{f.colophon}</div>
      </div>
    </footer>
  );
}
