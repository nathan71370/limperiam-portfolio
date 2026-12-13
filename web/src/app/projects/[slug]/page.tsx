import { notFound } from "next/navigation";
import Link from "next/link";
import { fetchProjectBySlug } from "@/lib/server-fetch";
import { httpUrlOrNull, renderMarkdown } from "@/lib/safe-content";
import { getLang } from "@/lib/prefs";
import { TopBar } from "@/components/topbar";
import { Footer } from "@/components/sections/footer";

export const revalidate = 60;

type Params = { params: Promise<{ slug: string }> };

export async function generateMetadata({ params }: Params) {
  const { slug } = await params;
  const project = await fetchProjectBySlug(slug);
  if (!project)
    return { title: "Projet introuvable", robots: { index: false } };
  const lang = await getLang();
  const title =
    lang === "en" ? (project.title_en ?? project.title) : project.title;
  const description =
    lang === "en"
      ? (project.description_en ?? project.description)
      : project.description;
  return {
    title: `${title} — limperiam`,
    description,
    alternates: { canonical: `/projects/${slug}` },
  };
}

export default async function ProjectPage({ params }: Params) {
  const { slug } = await params;
  const project = await fetchProjectBySlug(slug);
  if (!project) notFound();

  const lang = await getLang();
  const isEn = lang === "en";

  const title = isEn ? (project.title_en ?? project.title) : project.title;
  const description = isEn
    ? (project.description_en ?? project.description)
    : project.description;
  const content = isEn
    ? (project.content_en ?? project.content)
    : project.content;

  // Admin-authored Markdown, sanitised before it is injected below.
  const html = content ? await renderMarkdown(content) : null;
  const liveUrl = httpUrlOrNull(project.live_url);
  const repoUrl = httpUrlOrNull(project.repo_url);
  const tech: string[] = Array.isArray(project.tech_stack)
    ? project.tech_stack
    : [];

  const backLabel = isEn ? "← Back to work" : "← Retour aux travaux";
  const viewLiveLabel = isEn ? "View live" : "Voir le projet";
  const repoLabel = isEn ? "Source code" : "Code source";

  return (
    <>
      <TopBar />
      <main className="wrap article">
        <Link href="/#work" className="back">
          {backLabel}
        </Link>

        <header>
          <h1>{title}</h1>
          <p className="lede">{description}</p>
          {tech.length > 0 && (
            <ul className="tags">
              {tech.map((tag) => (
                <li key={tag} className="tag">
                  {tag}
                </li>
              ))}
            </ul>
          )}
        </header>

        {project.image_url && (
          // eslint-disable-next-line @next/next/no-img-element
          <img src={project.image_url} alt={title} className="article-cover" />
        )}

        {html && (
          <article
            className="prose-content"
            dangerouslySetInnerHTML={{ __html: html }}
          />
        )}

        {(liveUrl || repoUrl) && (
          <div className="article-actions">
            {liveUrl && (
              <a
                href={liveUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="btn"
              >
                {viewLiveLabel} <span aria-hidden="true">↗</span>
              </a>
            )}
            {repoUrl && (
              <a
                href={repoUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="btn btn-quiet"
              >
                {repoLabel}
              </a>
            )}
          </div>
        )}

        {!html && !project.image_url && (
          <p className="article-empty">
            {isEn
              ? "No long-form content for this project yet."
              : "Pas de contenu détaillé pour ce projet pour l'instant."}
          </p>
        )}
      </main>
      <Footer />
    </>
  );
}
