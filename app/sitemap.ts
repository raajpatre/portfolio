import type { MetadataRoute } from "next";
import { projectPath } from "@/lib/projects";
import { siteUrl } from "@/lib/site";
import { createClient } from "@/lib/supabase/server";

export const revalidate = 60;

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const { data: projects, error } = await createClient()
    .from("projects")
    .select("id, title")
    .order("id");

  if (error) throw new Error(`Could not list projects for the sitemap: ${error.message}`);

  const paths = ["/", "/about", "/projects", "/certificates", "/feed", "/contact"];
  paths.push(...projects.map(projectPath));

  return paths.map((path) => ({ url: new URL(path, siteUrl).href }));
}
