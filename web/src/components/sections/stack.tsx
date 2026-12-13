import { fetchSkills, type Skill } from "@/lib/server-fetch";
import { getLang } from "@/lib/prefs";
import { getDict } from "@/content/i18n";

const CATEGORY_LABEL_FR: Record<Skill["category"], string> = {
  backend: "Backend",
  frontend: "Frontend",
  tools: "Mobile",
  devops: "DevOps",
  soft: "Pratique",
};

const CATEGORY_LABEL_EN: Record<Skill["category"], string> = {
  backend: "Backend",
  frontend: "Frontend",
  tools: "Mobile",
  devops: "DevOps",
  soft: "Practice",
};

const CATEGORY_ORDER: Skill["category"][] = [
  "backend",
  "frontend",
  "tools",
  "devops",
  "soft",
];

function groupSkills(
  skills: Skill[],
  labels: Record<Skill["category"], string>,
) {
  const groups = new Map<Skill["category"], Skill[]>();
  for (const cat of CATEGORY_ORDER) groups.set(cat, []);
  for (const s of skills) {
    const arr = groups.get(s.category);
    if (arr) arr.push(s);
  }
  return CATEGORY_ORDER.map((cat) => ({
    category: cat,
    label: labels[cat],
    items: groups.get(cat) ?? [],
  })).filter((g) => g.items.length > 0);
}

export async function Stack() {
  const skills = await fetchSkills();
  const lang = await getLang();
  const t = getDict(lang);
  const s = t.stack;
  const labels = lang === "fr" ? CATEGORY_LABEL_FR : CATEGORY_LABEL_EN;
  const groups = groupSkills(skills, labels);
  return (
    <section className="band" id="stack">
      <div className="wrap">
        <div className="band-head">
          <span className="label">{s.kicker}</span>
          <h2 className="h2">
            {s.headline_pre}
            <span className="soft">{s.headline_em}</span>
          </h2>
          <p className="sub">{s.sub}</p>
        </div>
        <div className="stack-grid">
          {groups.map((g) => (
            <div key={g.category} className="surface-block">
              <h3>{g.label}</h3>
              <ul>
                {g.items.map((it) => (
                  <li key={it.id}>{it.name}</li>
                ))}
              </ul>
            </div>
          ))}
        </div>
      </div>
    </section>
  );
}
