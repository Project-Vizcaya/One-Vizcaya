// Copyright (c) 2026 Project Vizcaya Team. All rights reserved.
// One Vizcaya. Use is governed by the LICENSE file at the repository root.

import { REFERRAL_OFFICE_TYPES, type ReferralOfficeType, type Responder } from "@/types";

// Responder directory office types (D2): the same fixed list as "Refer to
// office". Older records carry a free-text `type` tag (fire, disaster, mdrrmo,
// medical, general…); officeTypeOf() maps it, and an abbreviation in the name
// wins over the tag. Keep officeTypeOf / tierOf / isHotline / duplicateKey /
// keepOrder in step with apps/functions/lib/offices.js (unit-tested there).

export const OFFICE_LABEL: Record<ReferralOfficeType, string> = {
  MDRRMO: "MDRRMO — Municipal DRRM Office",
  BDRRMC: "BDRRMC — Barangay DRRM Committee",
  PDRRMO: "PDRRMO — Provincial DRRM Office",
  BFP: "BFP — Bureau of Fire Protection",
  PNP: "PNP — Philippine National Police",
  MHO: "MHO / RHU — Municipal Health Office",
  MSWDO: "MSWDO — Social Welfare & Development",
  MEO: "MEO — Municipal Engineering Office",
  DPWH: "DPWH — Public Works & Highways",
  Other: "Other office",
};

const NAME_RULES: [RegExp, ReferralOfficeType][] = [
  [/\bMDRRMO\b/i, "MDRRMO"],
  [/\bPDRRMO\b/i, "PDRRMO"],
  [/\bBDRRM/i, "BDRRMC"],
  [/\b(NDRRMC|OCD)\b/i, "Other"],
  [/\bBFP\b/i, "BFP"],
  [/\bPNP\b/i, "PNP"],
  [/\bMSWDO?\b/i, "MSWDO"],
  [/\bDPWH\b/i, "DPWH"],
  [/\bMEO\b/i, "MEO"],
  [/\b(MHO|RHU)\b/i, "MHO"],
];

const OLD_TAGS: Record<string, ReferralOfficeType> = {
  mdrrmo: "MDRRMO", disaster: "MDRRMO",
  fire: "BFP", police: "PNP",
  health: "MHO", medical: "MHO", hospital: "MHO",
  dpwh: "DPWH", infrastructure: "MEO",
  general: "Other",
};

// The old tag written next to officeType, so older screens (map pop-ups,
// Hazard Watch's hotline list) keep reading new records.
export const LEGACY_TYPE: Record<ReferralOfficeType, string> = {
  MDRRMO: "mdrrmo", BDRRMC: "mdrrmo", PDRRMO: "mdrrmo",
  BFP: "fire", PNP: "police", MHO: "health",
  MSWDO: "general", MEO: "infrastructure", DPWH: "dpwh", Other: "general",
};

type OfficeLike = Pick<Responder, "name"> & Partial<Pick<Responder, "type" | "officeType" | "municipality" | "phone">>;
type RecordLike = OfficeLike & Partial<Pick<Responder, "id" | "verified">>;

export function officeTypeOf(r: OfficeLike): ReferralOfficeType {
  if (r.officeType && (REFERRAL_OFFICE_TYPES as readonly string[]).includes(r.officeType)) return r.officeType;
  const name = r.name ?? "";
  for (const [re, t] of NAME_RULES) if (re.test(name)) return t;
  const tag = String(r.type ?? "").trim().toLowerCase();
  return REFERRAL_OFFICE_TYPES.find((t) => t.toLowerCase() === tag) ?? OLD_TAGS[tag] ?? "Other";
}

/** A number to call, not an office a report can be assigned to. */
export function isHotline(r: OfficeLike): boolean {
  return /\bhotline\b/i.test(r.name ?? "") || String(r.phone ?? "").trim() === "911";
}

export type OfficeTier = "municipal" | "provincial" | "regional";

export function tierOf(r: OfficeLike): OfficeTier {
  const name = r.name ?? "";
  if (/\b(NDRRMC|OCD|national|regional|region)\b/i.test(name)) return "regional";
  if (officeTypeOf(r) === "PDRRMO" || /\bprovincial\b|\bprov\.|\bDEO\b/i.test(name)) return "provincial";
  const m = String(r.municipality ?? "").trim().toLowerCase();
  return m === "" || m === "all" ? "provincial" : "municipal";
}

const escapeRe = (s: string) => s.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");

// A name that is only "ABBREV Town" gets the office's full name, as in Refer to
// office: "BFP Bambang" → "BFP — Bambang Fire Station".
const TOWN_OFFICE: Partial<Record<ReferralOfficeType, string>> = {
  BFP: "Fire Station", PNP: "Municipal Police Station", MDRRMO: "Municipal DRRM Office",
};

/** "BFP — Bambang Fire Station", the format of Refer to office. */
export function officeLabel(r: OfficeLike): string {
  const name = (r.name ?? "").trim();
  const type = officeTypeOf(r);
  const abbrev = type === "Other" ? null
    : type === "MHO" ? (/\bRHU\b|rural health/i.test(name) ? "RHU" : /\bMHO\b|municipal health/i.test(name) ? "MHO" : null)
    : type;
  if (!abbrev) return name;
  // "BFP Bambang" → "BFP — Bambang"; keep the full name when nothing readable is left.
  const rest = name.replace(new RegExp(`^${escapeRe(abbrev)}\\b[\\s:–—-]*`, "i"), "");
  const town = (r.municipality ?? "").trim();
  if (TOWN_OFFICE[type] && town && rest.toLowerCase() === town.toLowerCase()) {
    return `${abbrev} — ${rest} ${TOWN_OFFICE[type]}`;
  }
  return `${abbrev} — ${/^[\p{L}\p{N}]/u.test(rest) ? rest : name}`;
}

const plain = (s?: string) => (s ?? "").normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLowerCase();

// Words that don't tell two offices of the same type and place apart.
const GENERIC = new Set(["station", "office", "hotline", "operations", "operation", "center", "centre",
  "fire", "police", "municipal", "unit", "the", "of", "and", "rhu", "mswd"]);

function coreName(r: OfficeLike): string {
  const drop = new Set([...GENERIC, ...REFERRAL_OFFICE_TYPES.map((t) => t.toLowerCase()),
    ...plain(r.municipality).split(/[^a-z0-9]+/)]);
  return plain(r.name)
    .replace(/\bprov\./g, "provincial")
    .replace(/\bnv\b/g, "nueva vizcaya")
    .split(/[^a-z0-9]+/)
    .filter((w) => w && !drop.has(w))
    .join(" ");
}

/** Records with the same key are probably the same office (same place, type and distinctive name). */
export function duplicateKey(r: OfficeLike): string {
  const tier = tierOf(r);
  const place = tier === "municipal" ? plain(r.municipality).trim() : tier;
  return [place, officeTypeOf(r), coreName(r)].join("|");
}

/** The record id "Sync Responder Directory" (seedResponders) gives an entry. */
function seedId(r: OfficeLike): string {
  return `${r.municipality}_${r.type}_${r.name}`.toLowerCase().replace(/[^a-z0-9]+/g, "_").slice(0, 100);
}

/**
 * Which record of a duplicate group stays (sorts it first): verified, then the
 * seeded record, then a confirmed number, then the fuller name. Same order as
 * the cleanup script's proposal (docs/4-app-and-website/responder-duplicates.md).
 */
export function keepOrder(a: RecordLike, b: RecordLike): number {
  const confirmed = (r: RecordLike) => !String(r.phone ?? "").includes("#");
  const seeded = (r: RecordLike) => r.id === seedId(r);
  return Number(b.verified === true) - Number(a.verified === true)
    || Number(seeded(b)) - Number(seeded(a))
    || Number(confirmed(b)) - Number(confirmed(a))
    || (b.name ?? "").length - (a.name ?? "").length
    || String(a.id).localeCompare(String(b.id));
}

/**
 * One record per office until the duplicates are merged: `kept` drops the
 * duplicates, and `keptFor` maps each dropped record's id to the record shown
 * instead, so a report assigned to a dropped record still shows its office.
 * Display only: no record is changed.
 */
export function dedupeOffices(responders: Responder[]): { kept: Responder[]; keptFor: Map<string, Responder> } {
  const groups = new Map<string, Responder[]>();
  for (const r of responders) {
    const k = duplicateKey(r);
    groups.set(k, [...(groups.get(k) ?? []), r]);
  }
  const keptFor = new Map<string, Responder>();
  const kept: Responder[] = [];
  for (const rs of groups.values()) {
    const [keep, ...rest] = [...rs].sort(keepOrder);
    kept.push(keep);
    for (const r of rest) keptFor.set(r.id, keep);
  }
  return { kept, keptFor };
}

/** Same office already in the directory: same town, office type and name (any case). */
export function sameOffice(a: OfficeLike, b: OfficeLike): boolean {
  const norm = (s?: string) => (s ?? "").trim().replace(/\s+/g, " ").toLowerCase();
  return norm(a.municipality) === norm(b.municipality)
    && officeTypeOf(a) === officeTypeOf(b)
    && norm(a.name) === norm(b.name);
}

export interface AssignGroup {
  label: string;
  hotlines: boolean;
  items: { responder: Responder; label: string }[];
}

/**
 * Assign responder options for a report in `municipality`: the town's own
 * offices, then provincial, then regional / national, each sorted by office
 * type like Refer to office; hotlines last, for calling only.
 */
export function assignGroups(responders: Responder[], municipality: string): AssignGroup[] {
  const town = municipality.trim().toLowerCase();
  const order = (r: Responder) => REFERRAL_OFFICE_TYPES.indexOf(officeTypeOf(r));
  const groups: AssignGroup[] = [
    { label: municipality || "This municipality", hotlines: false, items: [] },
    { label: "Provincial", hotlines: false, items: [] },
    { label: "Regional / national", hotlines: false, items: [] },
    { label: "Hotlines (call only)", hotlines: true, items: [] },
  ];
  for (const r of dedupeOffices(responders).kept) {
    const tier = tierOf(r);
    if (tier === "municipal" && (r.municipality ?? "").trim().toLowerCase() !== town) continue;
    const g = isHotline(r) ? 3 : tier === "municipal" ? 0 : tier === "provincial" ? 1 : 2;
    groups[g].items.push({ responder: r, label: g === 3 ? `${r.name} · ${r.phone}` : officeLabel(r) });
  }
  // Records that read the same can't be told apart in the list, so show one
  // (a confirmed number first) until the duplicates are merged
  // (scripts/find-duplicate-responders.mjs).
  const confirmed = (r: Responder) => (r.phone?.includes("#") ? 0 : 2) + (r.verified ? 1 : 0);
  for (const g of groups) {
    const byLabel = new Map<string, { responder: Responder; label: string }>();
    for (const i of g.items) {
      const seen = byLabel.get(i.label);
      if (!seen || confirmed(i.responder) > confirmed(seen.responder)) byLabel.set(i.label, i);
    }
    g.items = [...byLabel.values()].sort((a, b) =>
      order(a.responder) - order(b.responder) || a.label.localeCompare(b.label));
  }
  return groups.filter((g) => g.items.length > 0);
}
