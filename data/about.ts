import "server-only";
import { createClient } from "@/lib/supabase/server";
import { groupFactionRoles } from "@/lib/factions";
import {
  emptyAbout,
  emptyGuild,
  emptyOrigin,
  emptySaveFile,
  type AboutContent,
  type FactionEntry,
  type FactionRecord,
  type GuildContent,
  type GuildEntry,
  type OriginData,
  type SaveFileData,
  type StatCategory,
} from "./about-types";

// Re-export types so existing imports of `@/data/about` types still resolve
// (but only on the server — client code should import from `@/data/about-types`).
export type {
  AboutContent,
  FactionEntry,
  GuildEntry,
  OriginData,
  SaveFileData,
  StatCategory,
};

function isObject(v: unknown): v is Record<string, unknown> {
  return typeof v === "object" && v !== null && !Array.isArray(v);
}

function readGuildContent(value: unknown): GuildContent {
  if (!isObject(value)) return emptyGuild;

  const { seniorSecondary, highSchool, ...current } = value;
  return {
    ...emptyGuild,
    ...(current as Partial<GuildEntry>),
    seniorSecondary: isObject(seniorSecondary)
      ? { ...emptyGuild, ...(seniorSecondary as Partial<GuildEntry>) }
      : undefined,
    highSchool: isObject(highSchool)
      ? { ...emptyGuild, ...(highSchool as Partial<GuildEntry>) }
      : undefined,
  };
}

export async function getAboutContent(): Promise<AboutContent> {
  try {
    const supabase = createClient();
    const { data, error } = await supabase
      .from("about_content")
      .select("origin, guild, factions, stats, save_file")
      .eq("id", "singleton")
      .single();

    if (error || !data) return emptyAbout;

    return {
      origin: isObject(data.origin)
        ? { ...emptyOrigin, ...(data.origin as Partial<OriginData>) }
        : emptyOrigin,
      guild: readGuildContent(data.guild),
      factions: Array.isArray(data.factions) ? groupFactionRoles(data.factions as FactionRecord[]) : [],
      stats: Array.isArray(data.stats) ? (data.stats as StatCategory[]) : [],
      saveFile: isObject(data.save_file)
        ? { ...emptySaveFile, ...(data.save_file as Partial<SaveFileData>) }
        : emptySaveFile,
    };
  } catch (e) {
    console.error("getAboutContent error:", e);
    return emptyAbout;
  }
}
