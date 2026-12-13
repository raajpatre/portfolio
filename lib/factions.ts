import type { FactionEntry, FactionRecord, FactionRole } from "@/data/about-types";

export function factionKey(org: string) {
  return org.trim().replace(/\s+/g, " ").toLowerCase();
}

export function groupFactionRoles(records: FactionRecord[]): FactionEntry[] {
  const factions = new Map<string, FactionEntry>();
  for (const record of records) {
    if (typeof record?.org !== "string" || typeof record.role !== "string") continue;
    const { org, cls, logo, ...role } = record;
    const key = factionKey(org);
    const faction = factions.get(key) ?? { org, cls, logo, roles: [] };
    if (faction.logo === undefined) faction.logo = logo;
    if (role.startDate || role.endDate || role.ongoing) role.duration = "";
    faction.roles.push(role);
    factions.set(key, faction);
  }
  return Array.from(factions.values());
}

const roleDate = new Intl.DateTimeFormat("en-GB", {
  day: "numeric",
  month: "short",
  year: "numeric",
  timeZone: "UTC",
});

export function formatFactionDuration({ duration, startDate, endDate, ongoing }: FactionRole) {
  const start = startDate ? roleDate.format(new Date(`${startDate}T00:00:00Z`)) : "";
  const end = ongoing ? "Present" : endDate ? roleDate.format(new Date(`${endDate}T00:00:00Z`)) : "";
  if (start && end) return `${start} – ${end}`;
  return start || end || duration;
}
