"use client";

import { useLang } from "@/components/lang-provider";
import { getDict } from "@/content/i18n";

export function Legal() {
  const l = getDict(useLang()).legal;

  return (
    <section className="band" id="legal">
      <div className="wrap">
        <div className="band-head">
          <span className="label">{l.kicker}</span>
          <h2 className="h2">
            {l.headline_pre}
            <span className="soft">{l.headline_em}</span>
          </h2>
          <p className="sub">{l.sub}</p>
        </div>
        <dl className="legal-table">
          {l.rows.map((r) => (
            <div className="legal-row" key={r.l}>
              <dt>{r.l}</dt>
              <dd>{r.v}</dd>
            </div>
          ))}
        </dl>
        <a
          className="link legal-link"
          href={l.link.h}
          target="_blank"
          rel="noopener noreferrer"
        >
          {l.link.l} <span aria-hidden="true">↗</span>
        </a>
      </div>
    </section>
  );
}
