import Image from "next/image";
import { ArrowUpRight } from "lucide-react";
import type { CSSProperties } from "react";
import { AboutClient } from "@/components/public/AboutClient";
import { FactionGallery } from "@/components/public/FactionGallery";
import { getAboutContent } from "@/data/about";
import { defaultSchoolGuilds, FACTION_COLOR_HEX, GUILD_SLOTS, type FactionEntry, type GuildEntry, type GuildSlot, type StatCategory } from "@/data/about-types";
import { formatFactionDuration } from "@/lib/factions";
import { getOrganizationLogoSrc } from "@/lib/organization-logos";

export const revalidate = 60;

export async function generateMetadata() {
  const { origin } = await getAboutContent();
  const desc =
    origin.class && origin.bio
      ? `${origin.class} · LVL ${origin.level} — ${origin.bio.slice(0, 120)}…`
      : "About Raaj Patre";
  return {
    title: "About | Raaj Patre",
    description: desc,
  };
}

// ─── Guild crest (8x8 pixel shield) ───────────────────────────────────
const CREST_GRID = [
  "........",
  ".gggggg.",
  ".gvvvvg.",
  ".gvggvg.",
  ".gvggvg.",
  ".gvvvvg.",
  "..gvvg..",
  "...gg...",
];

// ─── Pixel stat icons (8x8 grids) ──────────────────────────────────────
const ICON_PX: Record<string, [number, number][]> = {
  FRONTEND: [
    [4, 1], [3, 2], [4, 2], [2, 3], [3, 3], [4, 3], [1, 4], [2, 4], [3, 4], [4, 4],
    [2, 5], [3, 5], [5, 5], [1, 6], [4, 6], [5, 6], [0, 7], [5, 7],
  ],
  BACKEND: [
    [2, 1], [3, 1], [4, 1], [5, 1], [1, 2], [2, 2], [3, 2], [4, 2], [5, 2], [6, 2],
    [1, 3], [3, 3], [4, 3], [6, 3], [1, 4], [2, 4], [3, 4], [4, 4], [5, 4], [6, 4],
    [2, 5], [3, 5], [4, 5], [5, 5], [3, 6], [4, 6],
  ],
  LANGUAGES: [
    [1, 1], [2, 1], [3, 1], [4, 1], [5, 1], [6, 1],
    [1, 2], [6, 2],
    [2, 3], [3, 3], [4, 3], [5, 3],
    [1, 4], [6, 4],
    [2, 5], [3, 5], [4, 5], [5, 5],
    [1, 6], [6, 6],
    [1, 7], [2, 7], [3, 7], [4, 7], [5, 7], [6, 7],
  ],
  TOOLS: [
    [4, 1], [5, 1], [3, 2], [4, 2], [6, 2], [3, 3], [5, 3], [6, 3],
    [3, 4], [4, 4], [5, 4],
    [2, 5], [3, 5], [1, 6], [2, 6], [0, 7], [1, 7],
  ],
};

const STAT_COLORS: Record<string, string> = {
  FRONTEND: "#7dd3fc",
  BACKEND: "#52e1bb",
  LANGUAGES: "#f6cf72",
  TOOLS: "#c5a7ff",
};

const FALLBACK_STAT_COLORS = ["#f9a8d4", "#a8dd78", "#ffae92", "#9daaff"];
const DEFAULT_STAT_ICON: [number, number][] = [
  [3, 1], [4, 1], [2, 2], [5, 2], [1, 3], [3, 3], [4, 3], [6, 3],
  [1, 4], [3, 4], [4, 4], [6, 4], [2, 5], [5, 5], [3, 6], [4, 6],
];

function PixelIcon({ name }: { name: string }) {
  const pixels = ICON_PX[name] ?? DEFAULT_STAT_ICON;
  return (
    <svg className="cs-stat-icon" viewBox="0 0 8 8" shapeRendering="crispEdges" aria-hidden="true">
      {pixels.map(([x, y], i) => (
        <rect key={i} x={x} y={y} width="1" height="1" fill="currentColor" />
      ))}
    </svg>
  );
}

function StatPanel({ category, index }: { category: StatCategory; index: number }) {
  const name = category.label.trim().toUpperCase();
  const color = STAT_COLORS[name] ?? FALLBACK_STAT_COLORS[index % FALLBACK_STAT_COLORS.length];

  return (
    <article className="cs-stat-panel" style={{ "--stat-color": color } as CSSProperties}>
      <div className="cs-stat-cat">
        <span className="cs-stat-emblem"><PixelIcon name={name} /></span>
        <h2>{category.label}</h2>
      </div>
      {category.skills.length > 0 && (
        <ul className="cs-stat-list" role="list">
          {category.skills.map((skill, index) => (
            <li key={`${skill}-${index}`}>{skill}</li>
          ))}
        </ul>
      )}
    </article>
  );
}

function Crest() {
  const cells: React.ReactNode[] = [];
  CREST_GRID.forEach((row, y) => {
    for (let x = 0; x < 8; x++) {
      const c = row[x];
      const cls = c === "g" ? "gold" : c === "v" ? "violet" : "px";
      cells.push(<span key={`${y}-${x}`} className={cls} />);
    }
  });
  return <div className="cs-crest" aria-hidden="true">{cells}</div>;
}

function GuildShield({ guild, slot, label }: { guild: GuildEntry; slot: GuildSlot; label: string }) {
  const logo = getOrganizationLogoSrc(guild.logo);

  return (
    <article className="cs-guild-card" data-guild={slot}>
      <div className="cs-guild-outline" aria-hidden="true" />
      {guild.institution ? (
        <p className="cs-guild-label">{label}</p>
      ) : (
        <h2 className="cs-guild-label">{label}</h2>
      )}
      <div className="cs-guild-emblem">
        {logo ? (
          <Image src={logo} alt={guild.institution ? "" : `${label} logo`} fill sizes="104px" className="object-contain" />
        ) : (
          <Crest />
        )}
      </div>
      {guild.institution && <h2 className="cs-guild-name">{guild.institution}</h2>}
      {guild.role && <p className="cs-guild-role">{guild.role}</p>}
      {guild.duration && <p className="cs-guild-dur">{guild.duration}</p>}
      {guild.location && <p className="cs-guild-loc">{guild.location}</p>}
      {guild.flavor && <p className="cs-guild-flavor">&ldquo;{guild.flavor}&rdquo;</p>}
    </article>
  );
}

function FactionCard({ faction }: { faction: FactionEntry }) {
  const words = faction.org.trim().split(/\s+/);
  const monogram = words.length > 1 ? `${words[0][0]}${words[1][0]}` : words[0].slice(0, 2);
  const logo = getOrganizationLogoSrc(faction.logo);

  return (
    <article className="cs-faction" style={{ "--faction-color": FACTION_COLOR_HEX[faction.cls] } as CSSProperties}>
      <header className="cs-faction-header">
        <span className="cs-faction-emblem" aria-hidden="true">
          {logo ? <Image src={logo} alt="" fill sizes="48px" className="object-contain p-1" /> : monogram}
        </span>
        <h2 className="cs-faction-name">{faction.org}</h2>
      </header>
      <ul className="cs-faction-roles" role="list">
        {faction.roles.map((role, index) => {
          const dates = formatFactionDuration(role);
          return (
            <li key={index} className="cs-faction-role">
              <h3>{role.role}</h3>
              {(dates || role.location) && (
                <p className="cs-faction-meta">
                  {dates && <span className="cs-faction-dates">{dates}</span>}
                  {role.location && <span>{role.location}</span>}
                </p>
              )}
              {role.blurb && <p className="cs-faction-desc">{role.blurb}</p>}
              {role.link && /^https?:\/\//i.test(role.link) && (
                <a className="cs-faction-link" href={role.link} target="_blank" rel="noreferrer" aria-label={`Related link for ${role.role} at ${faction.org}`}>
                  Related link <ArrowUpRight size={13} aria-hidden="true" />
                </a>
              )}
            </li>
          );
        })}
      </ul>
    </article>
  );
}

function Floppy() {
  return (
    <svg viewBox="0 0 16 16" width="120" height="120" shapeRendering="crispEdges" aria-hidden="true">
      <rect x="1" y="1" width="14" height="14" fill="#12152b" />
      <rect x="1" y="1" width="14" height="1" fill="#1a1e38" />
      <rect x="1" y="14" width="14" height="1" fill="#0a0c1a" />
      <rect x="1" y="1" width="1" height="14" fill="#1a1e38" />
      <rect x="14" y="1" width="1" height="14" fill="#0a0c1a" />
      <rect x="3" y="2" width="10" height="3" fill="#2a2d4a" />
      <rect x="4" y="3" width="3" height="1" fill="#0a0c1a" />
      <rect x="11" y="3" width="1" height="1" fill="#0a0c1a" />
      <rect x="3" y="7" width="10" height="6" fill="#f5c542" />
      <rect x="3" y="7" width="10" height="1" fill="#ffd970" />
      <rect x="3" y="12" width="10" height="1" fill="#d9ad34" />
      <rect x="4" y="9" width="8" height="1" fill="#0a0c1a" />
      <rect x="4" y="11" width="6" height="1" fill="#0a0c1a" />
      <rect x="13" y="1" width="1" height="1" fill="#0a0c1a" />
      <rect x="14" y="2" width="1" height="1" fill="#0a0c1a" />
    </svg>
  );
}

function SmallFloppy() {
  return (
    <svg className="disk" viewBox="0 0 8 8" shapeRendering="crispEdges" aria-hidden="true">
      <rect x="0" y="0" width="8" height="8" fill="#0a0c1a" />
      <rect x="1" y="1" width="5" height="2" fill="#2a2d4a" />
      <rect x="1" y="4" width="6" height="3" fill="#f5c542" />
      <rect x="2" y="5" width="4" height="1" fill="#0a0c1a" />
    </svg>
  );
}

function EmptyHint({ label }: { label: string }) {
  return (
    <div className="font-mono text-[12px] text-text-muted/70 italic px-3 py-2 border border-dashed border-border-pixel rounded-sm">
      [ {label} — add content via admin ]
    </div>
  );
}

export default async function AboutPage() {
  const { origin, guild, factions, stats, saveFile } = await getAboutContent();
  const hasOrigin = origin.name.length > 0 || origin.bio.length > 0;
  const level = Number(origin.level) || 0;
  const nextLevel = String(level + 1).padStart(2, "0");
  const progress = Math.min(100, Math.max(0, Number(saveFile.progressPct) || 0));

  return (
    <>
      <div id="about-root" className="relative">
        {/* Chapter 1 — Origin */}
        <section data-chapter="0" className="cs-chapter cs-origin">
          <div className="cs-stars-bg" aria-hidden="true" />
          <div className="cs-moon" aria-hidden="true" />
          <div className="cs-mountains" aria-hidden="true">
            <div className="cs-mlayer far" data-parallax="0.05" />
            <div className="cs-mlayer mid" data-parallax="0.12" />
            <div className="cs-mlayer near" data-parallax="0.22" />
          </div>

          <div className="cs-chapter-inner">
            <div className="cs-cascade">
              <div className="cs-ch-label">CHAPTER 01</div>
              <h1 className="cs-ch1-title">ORIGIN</h1>
              {hasOrigin ? (
                <>
                  <div>
                    <span className="cs-class-badge">
                      {origin.class} · LVL {origin.level}
                    </span>
                  </div>
                  <p className="cs-bio">{origin.bio}</p>
                  <div className="cs-location">
                    <span className="pin" />
                    {origin.location}
                  </div>
                </>
              ) : (
                <EmptyHint label="Origin chapter empty" />
              )}
            </div>
          </div>
        </section>

        {/* Chapter 2 — Guild */}
        <section data-chapter="1" className="cs-chapter">
          <div className="cs-chapter-header">
            CHAPTER 02 <span className="slash">/</span> GUILD
          </div>
          <div className="cs-chapter-inner cs-guild-inner">
            {GUILD_SLOTS.map(({ key, label }) => (
              <GuildShield
                key={key}
                slot={key}
                label={label}
                guild={key === "current" ? guild : guild[key] ?? defaultSchoolGuilds[key]}
              />
            ))}
          </div>
        </section>

        {/* Chapter 3 — Factions */}
        <section data-chapter="2" className="cs-chapter">
          <div className="cs-chapter-header">
            CHAPTER 03 <span className="slash">/</span> FACTIONS
          </div>
          <div className="cs-chapter-inner">
            {factions.length > 0 ? (
              <FactionGallery count={factions.length}>
                {factions.map((faction) => (
                  <li key={faction.org}>
                    <FactionCard faction={faction} />
                  </li>
                ))}
              </FactionGallery>
            ) : (
              <EmptyHint label="No factions yet" />
            )}
          </div>
        </section>

        {/* Chapter 4 — Stats */}
        <section data-chapter="3" className="cs-chapter">
          <div className="cs-chapter-header">
            CHAPTER 04 <span className="slash">/</span> STATS
          </div>
          <div className="cs-chapter-inner cs-stats-inner">
            {stats.length > 0 ? (
              <div className="cs-stat-grid">
                {stats.map((category, index) => (
                  <StatPanel key={`${category.label}-${index}`} category={category} index={index} />
                ))}
              </div>
            ) : (
              <EmptyHint label="No stats yet" />
            )}
            <div className="cs-lvl-progress">
              <div className="cs-lvl-badge">
                <span>Level</span>
                <strong>{String(level).padStart(2, "0")}</strong>
              </div>
              <div className="cs-lvl-content">
                <div className="cs-lvl-heading">
                  <h2>Character progress</h2>
                  <span>{progress}% to LVL {nextLevel}</span>
                </div>
                <div
                  className="cs-lvl-bar"
                  role="progressbar"
                  aria-label={`Progress to level ${nextLevel}`}
                  aria-valuemin={0}
                  aria-valuemax={100}
                  aria-valuenow={progress}
                >
                  <div className="cs-lvl-fill" style={{ width: `${progress}%` }} />
                </div>
                <p className="cs-lvl-cap">
                  {saveFile.estGraduation && <span>Est. graduation: <strong>{saveFile.estGraduation}</strong></span>}
                  <span>Current XP from coursework, hackathons &amp; ships.</span>
                </p>
              </div>
            </div>
          </div>
        </section>

        {/* Chapter 5 — Save File */}
        <section data-chapter="4" className="cs-chapter cs-save">
          <div className="cs-chapter-header">
            CHAPTER 05 <span className="slash">/</span> SAVE FILE
          </div>
          <div className="cs-chapter-inner">
            <div className="cs-cascade">
              <div className="cs-floppy-wrap"><Floppy /></div>
              <h2 className="cs-save-title">EXPORT SAVE FILE</h2>
              <div className="cs-save-sub">Download my resume as a plain document.</div>
              <div>
                <a
                  className="cs-save-btn"
                  href={saveFile.resumePath}
                  target="_blank"
                  rel="noopener noreferrer"
                  download
                >
                  <SmallFloppy /> DOWNLOAD RESUME.PDF
                </a>
              </div>
              <div className="cs-version">
                {saveFile.version} {saveFile.lastUpdated ? `· LAST UPDATED ${saveFile.lastUpdated}` : ""}
              </div>
            </div>
          </div>
        </section>
      </div>

      <AboutClient />
    </>
  );
}
