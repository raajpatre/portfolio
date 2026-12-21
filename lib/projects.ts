export interface ProjectData {
  id: string;
  title: string;
  tagline: string;
  description: string;
  stack: string[];
  live_url: string | null;
  repo_url: string | null;
  screenshots: string[];
  status: "shipped" | "in_progress";
  featured: boolean;
}

export function projectPath({ id, title }: Pick<ProjectData, "id" | "title">) {
  const name = title
    .normalize("NFKD")
    .replace(/\p{Mark}/gu, "")
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+/, "")
    .slice(0, 72)
    .replace(/-+$/, "");

  return `/projects/${name || "project"}-${id}`;
}

export function projectIdFromSlug(slug: string) {
  // The UUID keeps links resolvable even if the project title changes.
  return /(?:^|-)([0-9a-f]{8}(?:-[0-9a-f]{4}){3}-[0-9a-f]{12})$/i
    .exec(slug)?.[1].toLowerCase();
}
