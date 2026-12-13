import { fetchProjects } from "@/lib/server-fetch";
import { getLang } from "@/lib/prefs";
import { getDict } from "@/content/i18n";
import { WorkItem } from "@/components/work-item";

export async function Work() {
  const projects = await fetchProjects();
  const lang = await getLang();
  const w = getDict(lang).work;

  return (
    <section className="band" id="work">
      <div className="wrap">
        <div className="band-head">
          <span className="label">{w.kicker}</span>
          <h2 className="h2">
            {w.headline_pre}
            <span className="soft">{w.headline_em}</span>
            {w.headline_post}
          </h2>
          <p className="sub">{w.sub}</p>
        </div>
        <div className="work-list">
          {projects.map((p) => (
            <WorkItem key={p.id} item={p} lang={lang} />
          ))}
        </div>
      </div>
    </section>
  );
}
