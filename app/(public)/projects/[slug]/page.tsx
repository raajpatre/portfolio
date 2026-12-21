import Image from "next/image";
import Link from "next/link";
import { notFound, permanentRedirect } from "next/navigation";
import { cache } from "react";
import { ArrowLeft, ExternalLink, Github } from "lucide-react";
import { projectIdFromSlug, projectPath, type ProjectData } from "@/lib/projects";
import { pageMetadata } from "@/lib/site";
import { createClient } from "@/lib/supabase/server";
import { optimizeCloudinaryUrl } from "@/lib/utils";

export const revalidate = 60;

type ProjectPageProps = { params: { slug: string } };

const getProject = cache(async (slug: string) => {
  const id = projectIdFromSlug(slug);
  if (!id) notFound();

  const { data: project, error } = await createClient()
    .from("projects")
    .select("id, title, tagline, description, stack, live_url, repo_url, screenshots, status, featured")
    .eq("id", id)
    .maybeSingle<ProjectData>();

  if (error) throw new Error(`Could not load project: ${error.message}`);
  if (!project) notFound();

  return project;
});

function isWebUrl(url: string | null): url is string {
  return typeof url === "string" && /^https?:\/\//i.test(url);
}

export async function generateMetadata({ params }: ProjectPageProps) {
  const project = await getProject(params.slug);
  const screenshot = project.screenshots.find(isWebUrl);

  return pageMetadata(
    projectPath(project),
    `${project.title} | Raaj Patre`,
    project.tagline.trim() || `Explore ${project.title}, a software project by Raaj Patre.`,
    screenshot,
    screenshot ? `Screenshot of ${project.title}` : undefined,
  );
}

export default async function ProjectPage({ params }: ProjectPageProps) {
  const project = await getProject(params.slug);
  const path = projectPath(project);
  if (path !== `/projects/${params.slug}`) permanentRedirect(path);

  const screenshots = project.screenshots.filter(isWebUrl);

  return (
    <article className="mx-auto w-full max-w-5xl px-5 py-10 sm:px-10 sm:py-16">
      <Link
        href="/projects"
        className="inline-flex items-center gap-2 text-sm text-text-muted hover:text-accent-gold"
      >
        <ArrowLeft aria-hidden="true" size={16} /> Quest Board
      </Link>

      <header className="mt-8 space-y-4 border-b-2 border-border-pixel pb-7">
        <p className="font-pixel text-[9px] uppercase tracking-widest text-accent-teal">
          {project.status === "shipped" ? "Shipped" : "In progress"}
        </p>
        <h1 className="break-words font-pixel text-lg leading-relaxed text-accent-gold sm:text-2xl">
          {project.title}
        </h1>
        <p className="max-w-2xl text-base leading-relaxed text-text-primary">{project.tagline}</p>
        <div className="flex flex-wrap gap-x-6 gap-y-3">
          {isWebUrl(project.repo_url) && (
            <a
              href={project.repo_url}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center gap-2 text-sm text-accent-violet hover:underline"
            >
              <Github aria-hidden="true" size={16} /> Source code
            </a>
          )}
          {isWebUrl(project.live_url) && (
            <a
              href={project.live_url}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center gap-2 text-sm text-accent-teal hover:underline"
            >
              <ExternalLink aria-hidden="true" size={16} /> Live demo
            </a>
          )}
        </div>
      </header>

      <div className="mt-7 grid items-start gap-8 md:grid-cols-[minmax(0,1fr)_minmax(0,14rem)]">
        <section>
          <h2 className="mb-3 font-pixel text-[10px] leading-relaxed text-accent-gold">About the project</h2>
          <p className="whitespace-pre-line break-words text-sm leading-relaxed text-text-muted">
            {project.description}
          </p>
        </section>
        {project.stack.length > 0 && (
          <section>
            <h2 className="mb-3 font-pixel text-[10px] leading-relaxed text-accent-gold">Tech stack</h2>
            <ul className="flex flex-wrap gap-2">
              {project.stack.map((technology, index) => (
                <li key={`${technology}-${index}`} className="break-all border border-border-pixel bg-bg-surface px-2 py-1 text-xs text-accent-violet">
                  {technology}
                </li>
              ))}
            </ul>
          </section>
        )}
      </div>

      {screenshots.length > 0 && (
        <section className="mt-10">
          <h2 className="mb-4 font-pixel text-[10px] leading-relaxed text-accent-gold">Screenshots</h2>
          <ul className="grid gap-4 sm:grid-cols-2">
            {screenshots.map((src, index) => (
              <li key={`${src}-${index}`} className="relative aspect-video overflow-hidden border-2 border-border-pixel bg-bg-surface">
                <Image
                  src={optimizeCloudinaryUrl(src)}
                  alt={`${project.title} screenshot ${index + 1}`}
                  fill
                  sizes="(max-width: 639px) 100vw, (max-width: 1023px) 50vw, 460px"
                  className="object-contain"
                  unoptimized={!src.startsWith("https://res.cloudinary.com/")}
                />
              </li>
            ))}
          </ul>
        </section>
      )}
    </article>
  );
}
