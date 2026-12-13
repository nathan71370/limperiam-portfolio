"use client";

import { useLang } from "@/components/lang-provider";
import { getDict } from "@/content/i18n";

export function Hero() {
  const hero = getDict(useLang()).hero;

  return (
    <section className="hero" id="top">
      <div className="wrap">
        <p className="hero-status">
          {/* The one coloured element of the site. */}
          <span className="sticker">{hero.available}</span>
          <span>{hero.place}</span>
        </p>
        <h1>
          {hero.headline_pre}
          <span className="soft">{hero.headline_em}</span>
          {hero.headline_post} <span className="soft">{hero.headline_post2}</span>
        </h1>
        <p className="hero-sub">{hero.sub}</p>
        <div className="hero-actions">
          <a href="#work" className="btn">
            {hero.cta_primary}
            <span aria-hidden="true">↓</span>
          </a>
          <a href="#contact" className="btn btn-quiet">
            {hero.cta_secondary}
          </a>
        </div>
      </div>
    </section>
  );
}
