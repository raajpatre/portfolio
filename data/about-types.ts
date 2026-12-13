// ─── Types & empty fallbacks for About content ─────────────────────────
// Safe to import from anywhere (client or server).

export interface OriginData {
  name: string;
  class: string;
  level: number;
  bio: string;
  location: string;
}

export interface GuildEntry {
  institution: string;
  role: string;
  duration: string;
  location: string;
  flavor: string;
  logo?: string | null;
}

export const GUILD_SLOTS = [
  { key: "seniorSecondary", label: "Classes 11–12" },
  { key: "current", label: "Current Education" },
  { key: "highSchool", label: "High School" },
] as const;

export type GuildSlot = (typeof GUILD_SLOTS)[number]["key"];

export interface GuildContent extends GuildEntry {
  seniorSecondary?: GuildEntry;
  highSchool?: GuildEntry;
}

export interface FactionRole {
  role: string;
  duration: string;
  blurb: string;
  startDate?: string;
  endDate?: string;
  ongoing?: boolean;
  location?: string;
  link?: string;
}

export const FACTION_COLORS = [
  "gold", "teal", "violet", "rose", "coral", "orange",
  "lime", "emerald", "sky", "blue", "indigo", "silver",
] as const;
type FactionColor = (typeof FACTION_COLORS)[number];

export const FACTION_COLOR_HEX: Record<FactionColor, string> = {
  gold: "#f5c542",
  teal: "#3dd6ac",
  violet: "#a695ff",
  rose: "#f9a8d4",
  coral: "#fb9a8a",
  orange: "#fbb86c",
  lime: "#c6e77b",
  emerald: "#70dc9e",
  sky: "#7dd3fc",
  blue: "#83aaff",
  indigo: "#9da7ff",
  silver: "#cbd5e1",
};

export interface FactionEntry {
  org: string;
  cls: FactionColor;
  logo?: string | null;
  roles: FactionRole[];
}

export type FactionRecord = Pick<FactionEntry, "org" | "cls" | "logo"> & FactionRole;

export interface StatCategory {
  label: string;
  skills: string[];
}

export interface SaveFileData {
  resumePath: string;
  version: string;
  lastUpdated: string;
  /** % of XP to next level (0-100) */
  progressPct: number;
  estGraduation: string;
}

export interface AboutContent {
  origin: OriginData;
  guild: GuildContent;
  factions: FactionEntry[];
  stats: StatCategory[];
  saveFile: SaveFileData;
}

export const emptyOrigin: OriginData = {
  name: "",
  class: "",
  level: 1,
  bio: "",
  location: "",
};

export const emptyGuild: GuildEntry = {
  institution: "",
  role: "",
  duration: "",
  location: "",
  flavor: "",
};

export const defaultSchoolGuilds: Record<Exclude<GuildSlot, "current">, GuildEntry> = {
  seniorSecondary: {
    ...emptyGuild,
    institution: "Shri Shantadurga Higher Secondary School",
    role: "Intermediate (Class XII)",
    duration: "2023–2024",
    location: "Bicholim, Goa",
  },
  highSchool: {
    ...emptyGuild,
    institution: "Our Lady of Grace High School",
    role: "Matriculation (Class X)",
    duration: "2021–2022",
    location: "Bicholim, Goa",
  },
};

export const emptySaveFile: SaveFileData = {
  resumePath: "/resume/raaj-patre-resume.pdf",
  version: "v1.0.0",
  lastUpdated: "",
  progressPct: 0,
  estGraduation: "",
};

export const emptyAbout: AboutContent = {
  origin: emptyOrigin,
  guild: emptyGuild,
  factions: [],
  stats: [],
  saveFile: emptySaveFile,
};
