"use client";

import Image from "next/image";
import { useState } from "react";
import { Plus, Trash2, Loader2, Save as SaveIcon, ChevronDown, ChevronUp } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { defaultSchoolGuilds, FACTION_COLORS, FACTION_COLOR_HEX, GUILD_SLOTS, type AboutContent, type FactionEntry, type FactionRole, type GuildEntry, type GuildSlot } from "@/data/about-types";
import { uploadImage } from "@/lib/cloudinary-upload";
import { FACTION_LOGO_FOLDER, getOrganizationLogoSrc, GUILD_LOGO_FOLDER } from "@/lib/organization-logos";

type Props = { initial: AboutContent };

type RoleDraft = FactionRole & { draftId: string; hasLegacyDuration?: boolean };
type FactionDraft = Omit<FactionEntry, "roles"> & { draftId: string; roles: RoleDraft[] };

function createRole(): RoleDraft {
  return { draftId: crypto.randomUUID(), role: "", duration: "", blurb: "" };
}

const guildFields = [
  { key: "institution", label: "Institution", maxLength: 160 },
  { key: "role", label: "Program or stream", maxLength: 160 },
  { key: "duration", label: "Duration", maxLength: 80 },
  { key: "location", label: "Location", maxLength: 120 },
  { key: "flavor", label: "Quote", maxLength: 400 },
] as const;

// ─── Reusable section shell ─────────────────────────────────────────────
function Section({
  title,
  subtitle,
  children,
  defaultOpen = true,
}: {
  title: string;
  subtitle?: string;
  children: React.ReactNode;
  defaultOpen?: boolean;
}) {
  const [open, setOpen] = useState(defaultOpen);
  return (
    <div className="border border-border-pixel rounded-sm bg-bg-surface mb-4 overflow-hidden">
      <button
        type="button"
        onClick={() => setOpen((o) => !o)}
        className="w-full flex items-center justify-between px-5 py-4 bg-bg-elevated/40 hover:bg-bg-elevated transition-colors"
      >
        <div className="text-left">
          <h2 className="font-mono text-[14px] font-bold text-text-primary tracking-[0.04em]">
            {title}
          </h2>
          {subtitle && (
            <p className="font-mono text-[11px] text-text-muted mt-0.5">{subtitle}</p>
          )}
        </div>
        {open ? (
          <ChevronUp className="w-4 h-4 text-text-muted" />
        ) : (
          <ChevronDown className="w-4 h-4 text-text-muted" />
        )}
      </button>
      {open && <div className="p-5 space-y-3">{children}</div>}
    </div>
  );
}

function Field({
  label,
  children,
  hint,
  htmlFor,
}: {
  label: string;
  children: React.ReactNode;
  hint?: string;
  htmlFor?: string;
}) {
  return (
    <div className="space-y-1.5">
      <label htmlFor={htmlFor} className="font-mono text-[11px] text-text-muted uppercase tracking-[0.08em]">
        {label}
      </label>
      {children}
      {hint && <p className="font-mono text-[10px] text-text-muted/70">{hint}</p>}
    </div>
  );
}

function LogoField({
  id, label, logo, disabled, uploading, error, onPick, onRemove,
}: {
  id: string;
  label: string;
  logo?: string | null;
  disabled: boolean;
  uploading: boolean;
  error?: string;
  onPick: (file: File) => void;
  onRemove: () => void;
}) {
  const src = getOrganizationLogoSrc(logo);

  return (
    <Field label={label} htmlFor={id}>
      {src && (
        <div className="flex items-center gap-2">
          <div className="relative size-14 rounded-sm border border-border-pixel bg-bg-elevated">
            <Image src={src} alt="" fill sizes="56px" className="object-contain p-1" />
          </div>
          <Button
            type="button"
            aria-label={`Remove ${label.toLowerCase()}`}
            onClick={onRemove}
            disabled={disabled}
            className="h-8 border border-border-pixel bg-transparent px-2 text-xs text-text-primary hover:bg-bg-elevated"
          >
            Remove logo
          </Button>
        </div>
      )}
      <Input
        id={id}
        type="file"
        accept="image/jpeg,image/png,image/webp"
        disabled={disabled}
        className="h-auto w-full min-w-0 border-border-pixel bg-bg-base px-2 py-1.5 text-xs file:mr-2 file:text-text-primary"
        onChange={(e) => {
          const file = e.currentTarget.files?.[0];
          e.currentTarget.value = "";
          if (file) onPick(file);
        }}
      />
      {uploading && <p role="status" className="text-xs text-text-muted">Uploading logo…</p>}
      {error && <p role="alert" className="text-xs text-accent-red">{error}</p>}
    </Field>
  );
}

// ─── Main client ────────────────────────────────────────────────────────
export default function AboutAdminClient({ initial }: Props) {
  // Origin
  const [origin, setOrigin] = useState(initial.origin);
  // Guild
  const [guilds, setGuilds] = useState<Record<GuildSlot, GuildEntry>>(() => {
    const { seniorSecondary, highSchool, ...current } = initial.guild;
    return {
      current,
      seniorSecondary: seniorSecondary ?? defaultSchoolGuilds.seniorSecondary,
      highSchool: highSchool ?? defaultSchoolGuilds.highSchool,
    };
  });
  const [uploadingLogo, setUploadingLogo] = useState<string | null>(null);
  const [logoError, setLogoError] = useState<{ id: string; message: string } | null>(null);
  // Factions
  const [factions, setFactions] = useState<FactionDraft[]>(() =>
    initial.factions.map((faction, index) => ({
      ...faction,
      draftId: `faction-${index}`,
      roles: faction.roles.map((role, roleIndex) => ({
        ...role,
        draftId: `role-${roleIndex}`,
        hasLegacyDuration: Boolean(role.duration),
      })),
    })),
  );
  // Stats — store skills as comma string for easy editing
  const [stats, setStats] = useState<{ label: string; skills: string }[]>(
    initial.stats.map((s) => ({ label: s.label, skills: s.skills.join(", ") }))
  );
  // Save file
  const [saveFile, setSaveFile] = useState(initial.saveFile);

  // Status
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [savedAt, setSavedAt] = useState<string | null>(null);

  const updateGuild = (slot: GuildSlot, patch: Partial<GuildEntry>) => {
    setGuilds((current) => ({ ...current, [slot]: { ...current[slot], ...patch } }));
    setSavedAt(null);
  };

  const uploadLogo = async (id: string, folder: string, file: File, onUploaded: (logo: string) => void) => {
    if (loading || uploadingLogo) return;
    setUploadingLogo(id);
    setLogoError(null);
    try {
      onUploaded(await uploadImage(file, folder));
    } catch (err) {
      setLogoError({ id, message: err instanceof Error ? err.message : "Logo upload failed." });
    } finally {
      setUploadingLogo(null);
    }
  };

  // ── Factions handlers
  const changeFactions = (update: (current: FactionDraft[]) => FactionDraft[]) => {
    setFactions(update);
    setSavedAt(null);
  };
  const addFaction = () => {
    const faction: FactionDraft = { draftId: crypto.randomUUID(), org: "", cls: "violet", roles: [createRole()] };
    changeFactions((current) => [...current, faction]);
  };
  const moveFaction = (id: string, position: number) => {
    changeFactions((current) => {
      const index = current.findIndex((faction) => faction.draftId === id);
      if (index < 0 || index === position || position < 0 || position >= current.length) return current;

      const reordered = [...current];
      const [faction] = reordered.splice(index, 1);
      reordered.splice(position, 0, faction);
      return reordered;
    });
  };
  const updateFaction = (id: string, update: (faction: FactionDraft) => FactionDraft) =>
    changeFactions((current) => current.map((faction) => faction.draftId === id ? update(faction) : faction));
  const updateRoles = (factionId: string, update: (roles: RoleDraft[]) => RoleDraft[]) =>
    updateFaction(factionId, (faction) => ({ ...faction, roles: update(faction.roles) }));
  const updateRole = (factionId: string, roleId: string, patch: Partial<FactionRole>) =>
    updateRoles(factionId, (roles) => roles.map((role) => role.draftId === roleId ? { ...role, ...patch } : role));

  // ── Stats handlers
  const addStat = () => setStats((arr) => [...arr, { label: "", skills: "" }]);
  const updateStat = (i: number, patch: Partial<{ label: string; skills: string }>) =>
    setStats((arr) => arr.map((s, idx) => (idx === i ? { ...s, ...patch } : s)));
  const removeStat = (i: number) => setStats((arr) => arr.filter((_, idx) => idx !== i));

  // ── Submit
  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    if (loading || uploadingLogo) return;
    setError(null);
    setSavedAt(null);
    setLoading(true);

    const payload = {
      origin: {
        ...origin,
        level: Number(origin.level) || 0,
      },
      guild: {
        ...guilds.current,
        logo: guilds.current.logo || null,
        seniorSecondary: guilds.seniorSecondary,
        highSchool: guilds.highSchool,
      },
      factions: factions.map(({ org, cls, logo, roles }) => ({
        org,
        cls,
        logo,
        roles: roles.map(({ draftId, hasLegacyDuration, ...role }) => role),
      })),
      stats: stats
        .map((s) => ({
          label: s.label.trim(),
          skills: s.skills
            .split(",")
            .map((x) => x.trim())
            .filter(Boolean),
        }))
        .filter((s) => s.label.length > 0),
      save_file: {
        ...saveFile,
        progressPct: Number(saveFile.progressPct) || 0,
      },
    };

    try {
      const res = await fetch("/api/admin/about", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      });
      const data = await res.json();
      if (!res.ok) {
        const detailMsg =
          data?.details?.[0]?.path?.join?.(".") &&
          `${data.details[0].path.join(".")}: ${data.details[0].message}`;
        throw new Error(detailMsg || data?.error || "Failed to save");
      }
      setSavedAt(new Date().toLocaleTimeString());
    } catch (err: any) {
      setError(err.message || "Save failed");
    } finally {
      setLoading(false);
    }
  };

  const inputCls =
    "flex h-10 w-full rounded-sm border border-border-pixel bg-bg-base px-3 py-2 text-sm font-mono text-text-primary focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent-violet";

  return (
    <div className="max-w-[1100px] mx-auto px-6 pt-8 pb-24">
      {/* Header */}
      <div className="flex items-end justify-between mb-6 gap-4 flex-wrap">
        <div>
          <h1 className="font-mono text-[22px] font-bold text-text-primary tracking-[0.02em] mb-1">
            About Page
          </h1>
          <p className="font-mono text-[12px] text-text-muted">
            Changes appear on the public About page after you save.
          </p>
        </div>
        <div className="flex items-center gap-3">
          {savedAt && (
            <span className="font-mono text-[11px] text-accent-teal">Saved {savedAt}</span>
          )}
          <Button
            onClick={handleSave}
            disabled={loading || uploadingLogo !== null}
            className="bg-accent-violet text-white hover:brightness-110"
          >
            {loading ? (
              <Loader2 className="mr-2 h-4 w-4 animate-spin" />
            ) : (
              <SaveIcon className="mr-2 h-4 w-4" />
            )}
            Save all changes
          </Button>
        </div>
      </div>

      {error && (
        <div className="mb-4 p-3 bg-accent-red/10 text-accent-red border border-accent-red/30 rounded-sm font-mono text-[12px]">
          {error}
        </div>
      )}

      <form onSubmit={handleSave}>
        {/* CHAPTER 01 — ORIGIN */}
        <Section title="Chapter 01 · Origin" subtitle="Intro / hero block">
          <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
            <Field label="Name">
              <Input
                className={inputCls}
                value={origin.name}
                onChange={(e) => setOrigin({ ...origin, name: e.target.value })}
                placeholder="Raaj Patre"
              />
            </Field>
            <Field label="Class">
              <Input
                className={inputCls}
                value={origin.class}
                onChange={(e) => setOrigin({ ...origin, class: e.target.value })}
                placeholder="CSE STUDENT"
              />
            </Field>
            <Field label="Level">
              <Input
                type="number"
                min={0}
                max={99}
                className={inputCls}
                value={origin.level}
                onChange={(e) => setOrigin({ ...origin, level: Number(e.target.value) })}
              />
            </Field>
            <Field label="Location">
              <Input
                className={inputCls}
                value={origin.location}
                onChange={(e) => setOrigin({ ...origin, location: e.target.value })}
                placeholder="BENGALURU, IN"
              />
            </Field>
          </div>
          <Field label="Bio">
            <textarea
              className="flex min-h-[100px] w-full rounded-sm border border-border-pixel bg-bg-base px-3 py-2 text-sm font-mono text-text-primary focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent-violet"
              value={origin.bio}
              onChange={(e) => setOrigin({ ...origin, bio: e.target.value })}
              placeholder="One short paragraph about you…"
            />
          </Field>
        </Section>

        {/* CHAPTER 02 — GUILD */}
        <Section title="Chapter 02 · Guild" subtitle="Logos can be JPEG, PNG or WebP, up to 5 MB each.">
          <div className="grid gap-4 lg:grid-cols-3">
            {GUILD_SLOTS.map(({ key, label }) => {
              const guild = guilds[key];
              const logoId = `guild-${key}-logo`;

              return (
                <fieldset key={key} disabled={loading} className="min-w-0 space-y-3 rounded-sm border border-border-pixel bg-bg-base/60 p-4">
                  <legend className="px-1.5 text-sm text-text-primary">{label}</legend>
                  {guildFields.map((field) => {
                    const id = `guild-${key}-${field.key}`;
                    return (
                      <Field key={field.key} label={field.label} htmlFor={id}>
                        <Input
                          id={id}
                          className={inputCls}
                          maxLength={field.maxLength}
                          value={guild[field.key]}
                          onChange={(e) => updateGuild(key, { [field.key]: e.target.value })}
                        />
                      </Field>
                    );
                  })}
                  <LogoField
                    id={logoId}
                    label="School logo"
                    logo={guild.logo}
                    disabled={uploadingLogo !== null}
                    uploading={uploadingLogo === logoId}
                    error={logoError?.id === logoId ? logoError.message : undefined}
                    onPick={(file) => void uploadLogo(logoId, GUILD_LOGO_FOLDER, file, (logo) => updateGuild(key, { logo }))}
                    onRemove={() => updateGuild(key, { logo: null })}
                  />
                </fieldset>
              );
            })}
          </div>
        </Section>

        {/* CHAPTER 03 — FACTIONS */}
        <Section title="Chapter 03 · Factions" subtitle="Add every position under its organization. Roles appear in the order you enter them.">
          {factions.length > 1 && (
            <fieldset disabled={loading} className="min-w-0 rounded-sm border border-border-pixel bg-bg-base/60 px-4 pb-2 pt-1">
              <legend className="px-1.5 text-sm font-bold text-text-primary">Display order</legend>
              <p className="mb-1 text-xs text-text-muted">Position 1 appears first on the About page. Save all changes to apply the order.</p>
              <ol role="list" className="divide-y divide-border-pixel">
                {factions.map(({ draftId, org }, index) => {
                  const name = org.trim() || `New faction ${index + 1}`;

                  return (
                    <li key={draftId} className="flex items-center justify-between gap-3 py-2">
                      <span className="min-w-0 break-words text-sm text-text-primary">{name}</span>
                      <select
                        aria-label={`Display position for ${name}`}
                        className="shrink-0 rounded-sm border border-border-pixel bg-bg-base px-2 py-1.5 text-xs text-text-primary focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent-violet"
                        value={index}
                        onChange={(event) => moveFaction(draftId, Number(event.currentTarget.value))}
                      >
                        {factions.map(({ draftId: optionId }, position) => (
                          <option key={optionId} value={position}>Position {position + 1}</option>
                        ))}
                      </select>
                    </li>
                  );
                })}
              </ol>
            </fieldset>
          )}
          {factions.map(({ draftId, org, cls, logo, roles }) => (
            <fieldset key={draftId} disabled={loading} className="min-w-0 space-y-4 rounded-sm border border-border-pixel bg-bg-base/60 p-4">
              <legend className="px-1.5 text-sm font-bold text-text-primary">{org.trim() || "New faction"}</legend>
              <div className="grid gap-3 sm:grid-cols-[minmax(0,1fr)_auto] sm:items-end">
                <Field label="Organization" htmlFor={`${draftId}-org`}>
                  <Input
                    id={`${draftId}-org`}
                    className={inputCls}
                    required
                    maxLength={120}
                    value={org}
                    onChange={(e) => {
                      const value = e.currentTarget.value;
                      updateFaction(draftId, (faction) => ({ ...faction, org: value }));
                    }}
                  />
                </Field>
                <Button
                  type="button"
                  aria-label={`Remove faction ${org || "draft"}`}
                  disabled={uploadingLogo === `${draftId}-logo`}
                  onClick={() => changeFactions((current) => current.filter((faction) => faction.draftId !== draftId))}
                  className="justify-self-start bg-transparent text-accent-red hover:bg-accent-red/10"
                >
                  <Trash2 className="mr-2 size-4" aria-hidden="true" /> Remove
                </Button>
              </div>

              <div className="grid items-start gap-4 lg:grid-cols-[minmax(0,1fr)_15rem]">
                <fieldset className="min-w-0">
                  <legend className="mb-1.5 font-mono text-[11px] uppercase tracking-[0.08em] text-text-muted">Color theme</legend>
                  <div className="flex flex-wrap gap-1.5">
                    {FACTION_COLORS.map((color) => (
                      <label key={color} className="cursor-pointer">
                        <input
                          className="peer sr-only"
                          type="radio"
                          name={`${draftId}-color`}
                          value={color}
                          checked={cls === color}
                          onChange={() => updateFaction(draftId, (faction) => ({ ...faction, cls: color }))}
                        />
                        <span className="flex items-center gap-1.5 rounded-sm border border-border-pixel bg-bg-base px-2 py-1 text-xs capitalize text-text-muted peer-checked:border-text-muted peer-checked:bg-bg-elevated peer-checked:text-text-primary peer-focus-visible:outline peer-focus-visible:outline-2 peer-focus-visible:outline-accent-violet">
                          <span aria-hidden="true" className="size-3 rounded-sm" style={{ backgroundColor: FACTION_COLOR_HEX[color] }} />
                          {color}
                        </span>
                      </label>
                    ))}
                  </div>
                </fieldset>
                <LogoField
                  id={`${draftId}-logo`}
                  label="Faction logo"
                  logo={logo}
                  disabled={uploadingLogo !== null}
                  uploading={uploadingLogo === `${draftId}-logo`}
                  error={logoError?.id === `${draftId}-logo` ? logoError.message : undefined}
                  onPick={(file) => void uploadLogo(`${draftId}-logo`, FACTION_LOGO_FOLDER, file, (logo) =>
                    updateFaction(draftId, (faction) => ({ ...faction, logo })),
                  )}
                  onRemove={() => updateFaction(draftId, (faction) => ({ ...faction, logo: null }))}
                />
              </div>

              {roles.map((role, roleIndex) => {
                const prefix = `${draftId}-${role.draftId}`;
                const patch = (value: Partial<FactionRole>) => updateRole(draftId, role.draftId, value);

                return (
                  <fieldset key={role.draftId} className="min-w-0 space-y-3 rounded-sm border border-border-pixel bg-bg-surface p-3">
                    <legend className="px-1.5 text-xs text-text-primary">Role {roleIndex + 1}</legend>
                    <div className="grid gap-3 sm:grid-cols-2">
                      <Field label="Role title" htmlFor={`${prefix}-title`}>
                        <Input id={`${prefix}-title`} className={inputCls} required maxLength={120} value={role.role} onChange={(e) => patch({ role: e.currentTarget.value })} />
                      </Field>
                      <Field label="Location (optional)" htmlFor={`${prefix}-location`}>
                        <Input id={`${prefix}-location`} className={inputCls} maxLength={120} value={role.location ?? ""} onChange={(e) => patch({ location: e.currentTarget.value })} />
                      </Field>
                      <Field label="Start date" htmlFor={`${prefix}-start`}>
                        <Input id={`${prefix}-start`} className={inputCls} type="date" max={role.endDate} value={role.startDate ?? ""} onChange={(e) => patch({ startDate: e.currentTarget.value || undefined })} />
                      </Field>
                      <Field label="End date" htmlFor={`${prefix}-end`}>
                        <Input id={`${prefix}-end`} className={inputCls} type="date" min={role.startDate} value={role.endDate ?? ""} disabled={role.ongoing} onChange={(e) => patch({ endDate: e.currentTarget.value || undefined })} />
                      </Field>
                    </div>
                    <label className="flex w-fit items-center gap-2 text-xs text-text-primary">
                      <input
                        type="checkbox"
                        className="accent-accent-teal"
                        checked={role.ongoing ?? false}
                        onChange={(e) => patch({ ongoing: e.currentTarget.checked, endDate: undefined })}
                      />
                      Ongoing role
                    </label>
                    {role.hasLegacyDuration && !role.startDate && !role.endDate && !role.ongoing && (
                      <Field label="Existing date range" htmlFor={`${prefix}-duration`} hint="Keep this text or set dates above.">
                        <Input id={`${prefix}-duration`} className={inputCls} maxLength={80} value={role.duration} onChange={(e) => patch({ duration: e.currentTarget.value })} />
                      </Field>
                    )}
                    <Field label="Description" htmlFor={`${prefix}-description`}>
                      <textarea
                        id={`${prefix}-description`}
                        className="block min-h-20 w-full rounded-sm border border-border-pixel bg-bg-base px-3 py-2 text-sm text-text-primary focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent-violet"
                        maxLength={600}
                        value={role.blurb}
                        onChange={(e) => patch({ blurb: e.currentTarget.value })}
                      />
                    </Field>
                    <Field label="Related link (optional)" htmlFor={`${prefix}-link`}>
                      <Input id={`${prefix}-link`} className={inputCls} type="url" maxLength={300} value={role.link ?? ""} onChange={(e) => patch({ link: e.currentTarget.value })} />
                    </Field>
                    {roles.length > 1 && (
                      <Button
                        type="button"
                        onClick={() => updateRoles(draftId, (current) => current.filter((item) => item.draftId !== role.draftId))}
                        className="h-8 bg-transparent px-2 text-xs text-accent-red hover:bg-accent-red/10"
                      >
                        <Trash2 className="mr-2 size-3.5" aria-hidden="true" /> Remove role
                      </Button>
                    )}
                  </fieldset>
                );
              })}
              <Button
                type="button"
                onClick={() => {
                  const role = createRole();
                  updateRoles(draftId, (current) => [...current, role]);
                }}
                className="border border-border-pixel bg-transparent text-text-primary hover:bg-bg-elevated"
              >
                <Plus className="mr-2 size-4" aria-hidden="true" /> Add role
              </Button>
            </fieldset>
          ))}
          <Button
            type="button"
            disabled={loading}
            onClick={addFaction}
            className="border border-accent-violet bg-transparent text-accent-violet hover:bg-accent-violet/10"
          >
            <Plus className="mr-2 size-4" aria-hidden="true" /> Add faction
          </Button>
        </Section>

        {/* CHAPTER 04 — STATS */}
        <Section
          title="Chapter 04 · Stats"
          subtitle="Frontend, Backend, Languages, and Tools each have a dedicated color and icon."
        >
          {stats.map((s, i) => (
            <div
              key={i}
              className="border border-border-pixel rounded-sm p-4 bg-bg-base/60 space-y-3"
            >
              <div className="flex items-center justify-between">
                <span className="font-mono text-[11px] text-text-muted">
                  Category #{i + 1}
                </span>
                <Button
                  type="button"
                  onClick={() => removeStat(i)}
                  className="h-8 px-2 text-accent-red bg-transparent hover:bg-accent-red/10"
                >
                  <Trash2 className="h-4 w-4" />
                </Button>
              </div>
              <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
                <Field label="Label">
                  <Input
                    className={inputCls}
                    value={s.label}
                    onChange={(e) => updateStat(i, { label: e.target.value.toUpperCase() })}
                    placeholder="FRONTEND"
                  />
                </Field>
                <div className="md:col-span-2">
                  <Field label="Skills (comma separated)">
                    <Input
                      className={inputCls}
                      value={s.skills}
                      onChange={(e) => updateStat(i, { skills: e.target.value })}
                      placeholder="React, Next.js, Tailwind CSS"
                    />
                  </Field>
                </div>
              </div>
            </div>
          ))}
          <Button
            type="button"
            onClick={addStat}
            className="bg-transparent border border-accent-violet text-accent-violet hover:bg-accent-violet/10"
          >
            <Plus className="w-4 h-4 mr-2" /> Add category
          </Button>
        </Section>

        {/* CHAPTER 05 — SAVE FILE */}
        <Section title="Chapter 05 · Save File" subtitle="Resume + progress meta">
          <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
            <Field label="Resume path" hint="Public path to the resume PDF (e.g. /resume/raaj-patre-resume.pdf).">
              <Input
                className={inputCls}
                value={saveFile.resumePath}
                onChange={(e) => setSaveFile({ ...saveFile, resumePath: e.target.value })}
              />
            </Field>
            <Field label="Version">
              <Input
                className={inputCls}
                value={saveFile.version}
                onChange={(e) => setSaveFile({ ...saveFile, version: e.target.value })}
                placeholder="v1.0.0"
              />
            </Field>
            <Field label="Last updated">
              <Input
                className={inputCls}
                value={saveFile.lastUpdated}
                onChange={(e) => setSaveFile({ ...saveFile, lastUpdated: e.target.value })}
                placeholder="MAY 2026"
              />
            </Field>
            <Field label="Est. graduation">
              <Input
                className={inputCls}
                value={saveFile.estGraduation}
                onChange={(e) => setSaveFile({ ...saveFile, estGraduation: e.target.value })}
                placeholder="2027"
              />
            </Field>
            <Field label="Progress % (0–100)">
              <Input
                type="number"
                min={0}
                max={100}
                className={inputCls}
                value={saveFile.progressPct}
                onChange={(e) =>
                  setSaveFile({ ...saveFile, progressPct: Number(e.target.value) })
                }
              />
            </Field>
          </div>
        </Section>

        {/* Bottom Save bar */}
        <div className="sticky bottom-0 -mx-6 px-6 py-3 bg-bg-surface/95 backdrop-blur border-t border-border-pixel flex justify-end gap-3">
          {savedAt && (
            <span className="font-mono text-[11px] text-accent-teal self-center">
              Saved {savedAt}
            </span>
          )}
          <Button
            type="submit"
            disabled={loading || uploadingLogo !== null}
            className="bg-accent-violet text-white hover:brightness-110"
          >
            {loading ? (
              <Loader2 className="mr-2 h-4 w-4 animate-spin" />
            ) : (
              <SaveIcon className="mr-2 h-4 w-4" />
            )}
            Save all changes
          </Button>
        </div>
      </form>
    </div>
  );
}
