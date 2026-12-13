export const GUILD_LOGO_FOLDER = "raaj-portfolio/guilds";
export const FACTION_LOGO_FOLDER = "raaj-portfolio/factions";

export function getOrganizationLogoSrc(logo?: string | null) {
  if (!logo) return null;
  try {
    const url = new URL(logo);
    return url.origin === "https://res.cloudinary.com" ? url.href : null;
  } catch {
    return null;
  }
}
