import { z } from "zod";
import { FACTION_COLORS } from "@/data/about-types";
import { factionKey, groupFactionRoles } from "@/lib/factions";
import { getOrganizationLogoSrc } from "@/lib/organization-logos";

// ─── Origin ────────────────────────────────────────────────────────────
export const originSchema = z.object({
  name: z.string().min(1).max(80),
  class: z.string().min(1).max(80),
  level: z.coerce.number().int().min(0).max(99),
  bio: z.string().min(1).max(1000),
  location: z.string().min(1).max(120),
});

// ─── Guild ─────────────────────────────────────────────────────────────
const schoolGuildSchema = z.object({
  institution: z.string().trim().max(160),
  role: z.string().trim().max(160),
  duration: z.string().trim().max(80),
  location: z.string().trim().max(120),
  flavor: z.string().trim().max(400),
  logo: z.string().refine((value) => getOrganizationLogoSrc(value) !== null, "Upload a school logo.").optional().nullable(),
});

export const guildSchema = z.object({
  institution: z.string().min(1).max(160),
  role: z.string().min(1).max(160),
  duration: z.string().min(1).max(80),
  location: z.string().min(1).max(120),
  flavor: z.string().min(1).max(400),
  logo: z.string().url().optional().nullable(),
  seniorSecondary: schoolGuildSchema.optional(),
  highSchool: schoolGuildSchema.optional(),
});

// ─── Factions ──────────────────────────────────────────────────────────
const factionFields = z.object({
  org: z.string().trim().min(1, "Enter a faction name.").max(120),
  cls: z.enum(FACTION_COLORS),
  logo: z.string().refine((value) => getOrganizationLogoSrc(value) !== null, "Upload a faction logo.").optional().nullable(),
});

const roleFields = z.object({
  role: z.string().trim().min(1, "Enter a role title.").max(120),
  duration: z.string().trim().max(80),
  blurb: z.string().trim().max(600),
});

const roleDetails = roleFields.extend({
  startDate: z.string().date().optional(),
  endDate: z.string().date().optional(),
  ongoing: z.boolean().optional(),
  location: z.string().trim().max(120).optional(),
  link: z.union([
    z.literal(""),
    z.string().trim().max(300).url().refine((value) => /^https?:\/\//i.test(value), "Use an HTTP or HTTPS link."),
  ]).optional(),
});

const factionRoleSchema = roleDetails.refine(
  ({ startDate, endDate, ongoing }) => !endDate || (!ongoing && (!startDate || endDate >= startDate)),
  { path: ["endDate"], message: "Enter an end date on or after the start date, or mark the role as ongoing." },
);

const legacyFactionsSchema = z.array(factionFields.merge(roleDetails)).max(20);

const groupedFactionsSchema = z.array(factionFields.extend({
  roles: z.array(factionRoleSchema).min(1, "Add at least one role."),
})).max(20).superRefine((factions, ctx) => {
  const names = new Set<string>();
  factions.forEach(({ org }, index) => {
    const name = factionKey(org);
    if (names.has(name)) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        path: [index, "org"],
        message: "This faction already exists. Add the role to that faction.",
      });
    }
    names.add(name);
  });
});

export const factionsSchema = z.preprocess((value) => {
  const legacy = legacyFactionsSchema.safeParse(value);
  return legacy.success ? groupFactionRoles(legacy.data) : value;
}, groupedFactionsSchema);

// ─── Stats ─────────────────────────────────────────────────────────────
export const statCategorySchema = z.object({
  label: z.string().min(1).max(40),
  skills: z.array(z.string().min(1).max(40)).max(30),
});
export const statsSchema = z.array(statCategorySchema).max(20);

// ─── Save File ─────────────────────────────────────────────────────────
export const saveFileSchema = z.object({
  resumePath: z.string().min(1).max(300),
  version: z.string().min(1).max(40),
  lastUpdated: z.string().min(1).max(40),
  progressPct: z.coerce.number().int().min(0).max(100),
  estGraduation: z.string().min(1).max(40),
});

// ─── Combined ─────────────────────────────────────────────────────────
export const aboutSchema = z.object({
  origin: originSchema,
  guild: guildSchema,
  factions: factionsSchema,
  stats: statsSchema,
  save_file: saveFileSchema,
});

export type AboutPayload = z.infer<typeof aboutSchema>;
