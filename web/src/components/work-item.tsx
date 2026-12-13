import Link from "next/link";
import { WORK_META } from "@/content/work-meta";
import type { Lang } from "@/content/i18n";
import type { components } from "@/lib/api-types";

type Project = components["schemas"]["ProjectOut"];

export function WorkItem({ item, lang }: { item: Project; lang: Lang }) {
  const fr = lang === "fr";
  // Editorial extras (client, dates, two-tone title, figures) for the known projects;
  // a project added from the admin falls back to its title from the database.
  const meta = WORK_META[item.slug];
  const stats = meta?.stats ?? [];
  const tags: string[] = Array.isArray(item.tech_stack) ? item.tech_stack : [];

  return (
    <Link
      href={`/projects/${item.slug}` as `/projects/${string}`}
      className="work-row"
    >
      <div className="who">
        {meta && (
          <>
            <span className="year">{fr ? meta.year_fr : meta.year_en}</span>
            <span className="client">{meta.client}</span>
            <span className="role">{meta.role}</span>
          </>
        )}
      </div>
      <div className="what">
        <h3>
          {meta ? (
            <>
              {fr ? meta.headline_pre_fr : meta.headline_pre_en}
              <span className="soft">
                {fr ? meta.headline_em_fr : meta.headline_em_en}
              </span>
              {(fr ? meta.headline_post_fr : meta.headline_post_en) ?? ""}
            </>
          ) : fr ? (
            item.title
          ) : (
            (item.title_en ?? item.title)
          )}
        </h3>
        <p className="desc">
          {fr ? item.description : (item.description_en ?? item.description)}
        </p>
        {tags.length > 0 && (
          <div className="tags">
            {tags.map((tag) => (
              <span key={tag} className="tag">
                {tag}
              </span>
            ))}
          </div>
        )}
        {stats.length > 0 && (
          <div className="stats">
            {stats.map((s, i) => (
              <div className="stat" key={i}>
                <div className="v">{fr ? s.v_fr : s.v_en}</div>
                <div className="l">{fr ? s.l_fr : s.l_en}</div>
              </div>
            ))}
          </div>
        )}
      </div>
      <span className="go" aria-hidden="true">
        ↗
      </span>
    </Link>
  );
}
