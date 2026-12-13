"use client";

import { useLang } from "@/components/lang-provider";
import { getDict } from "@/content/i18n";

export function About() {
  const a = getDict(useLang()).about;

  return (
    <section className="band" id="approach">
      <div className="wrap">
        <div className="band-head">
          <span className="label">{a.kicker}</span>
          <h2 className="h2">
            {a.headline_pre}
            <span className="soft">{a.headline_em}</span>
            {a.headline_post}
          </h2>
        </div>
        <p className="lede">{a.lede}</p>
        <div className="pillars">
          {a.pillars.map((p) => (
            <div key={p.k} className="pillar surface-block">
              <div className="num">{p.k}</div>
              <h3>
                {p.t_pre}
                <span className="soft">{p.t_em}</span>
              </h3>
              <p>{p.d}</p>
            </div>
          ))}
        </div>
      </div>
    </section>
  );
}
