// Copyright (c) 2026 Project Vizcaya Team. All rights reserved.
// One Vizcaya. Use is governed by the LICENSE file at the repository root.

"use strict";

// Responder directory office types (D2): the same fixed list as "Refer to
// office" (firestore.rules referralOfficeTypes(), REFERRAL_OFFICE_TYPES on the
// web). Older records carry a free-text `type` tag (fire, disaster, mdrrmo,
// medical, general…); officeTypeOf() maps those, and the name's abbreviation
// wins over the tag. Keep officeTypeOf / tierOf / isHotline in step with
// apps/web/src/lib/offices.ts.

const OFFICE_TYPES = ["MDRRMO", "BDRRMC", "PDRRMO", "BFP", "PNP", "MHO", "MSWDO", "MEO", "DPWH", "Other"];

// Order matters: "MDRRMO / PDRRMO" is the town's MDRRMO; NDRRMC is national.
const NAME_RULES = [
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

const OLD_TAGS = {
  mdrrmo: "MDRRMO", disaster: "MDRRMO",
  fire: "BFP", police: "PNP",
  health: "MHO", medical: "MHO", hospital: "MHO",
  dpwh: "DPWH", infrastructure: "MEO", // DPWH by name is caught above
  general: "Other",
};

function officeTypeOf(r) {
  if (OFFICE_TYPES.includes(r.officeType)) return r.officeType;
  const name = String(r.name || "");
  for (const [re, t] of NAME_RULES) if (re.test(name)) return t;
  const tag = String(r.type || "").trim().toLowerCase();
  return OFFICE_TYPES.find((t) => t.toLowerCase() === tag) || OLD_TAGS[tag] || "Other";
}

/** A number to call, not an office a report can be assigned to. */
function isHotline(r) {
  return /\bhotline\b/i.test(String(r.name || "")) || String(r.phone || "").trim() === "911";
}

/** "municipal" (one town only), "provincial" or "regional" (regional / national). */
function tierOf(r) {
  const name = String(r.name || "");
  if (/\b(NDRRMC|OCD|national|regional|region)\b/i.test(name)) return "regional";
  if (officeTypeOf(r) === "PDRRMO" || /\bprovincial\b|\bprov\.|\bDEO\b/i.test(name)) return "provincial";
  const m = String(r.municipality || "").trim().toLowerCase();
  return m === "" || m === "all" ? "provincial" : "municipal";
}

const plain = (s) => String(s || "").normalize("NFD").replace(/[̀-ͯ]/g, "").toLowerCase();

// Words that don't tell two offices of the same type and place apart.
const GENERIC = new Set(["station", "office", "hotline", "operations", "operation", "center", "centre",
  "fire", "police", "municipal", "unit", "the", "of", "and", "rhu", "mswd"]);

/** The distinctive part of an office name: "BFP Bambang Fire Station" → "". */
function coreName(r) {
  const drop = new Set([...GENERIC, ...OFFICE_TYPES.map((t) => t.toLowerCase()),
    ...plain(r.municipality).split(/[^a-z0-9]+/)]);
  return plain(r.name)
    .replace(/\bprov\./g, "provincial")
    .replace(/\bnv\b/g, "nueva vizcaya")
    .split(/[^a-z0-9]+/)
    .filter((w) => w && !drop.has(w))
    .join(" ");
}

/**
 * Records with the same key are probably the same office: same place (the
 * town, or the provincial / regional tier), same office type, same
 * distinctive name. Used to list duplicates for review and to show one entry
 * in Assign responder, never to merge automatically.
 */
function duplicateKey(r) {
  const tier = tierOf(r);
  const place = tier === "municipal" ? plain(r.municipality).trim() : tier;
  return [place, officeTypeOf(r), coreName(r)].join("|");
}

/** The record id seedResponders ("Sync Responder Directory") gives an entry. */
function seedId(r) {
  return `${r.municipality}_${r.type}_${r.name}`.toLowerCase().replace(/[^a-z0-9]+/g, "_").slice(0, 100);
}

/**
 * Which record of a duplicate group stays (sorts it first): verified, then the
 * record the directory sync keeps up to date (its id is the seeded one), then
 * a confirmed number (no trailing "#"), then the fuller name. Records imported
 * from the old web_admin list carry unconfirmed numbers without the "#", so
 * the number alone can't decide. The cleanup script proposes this record and
 * Assign responder shows it (docs/4-app-and-website/responder-duplicates.md).
 */
function keepOrder(a, b) {
  const confirmed = (r) => !String(r.phone || "").includes("#");
  const seeded = (r) => r.id === seedId(r);
  return Number(b.verified === true) - Number(a.verified === true)
    || Number(seeded(b)) - Number(seeded(a))
    || Number(confirmed(b)) - Number(confirmed(a))
    || String(b.name || "").length - String(a.name || "").length
    || String(a.id).localeCompare(String(b.id));
}

/**
 * The number a merge gives the kept record as its second number (altPhone),
 * or null. Only a verified hotline merged into its office carries its number
 * over, e.g. the NDRRMC Hotline's mobile number onto the NDRRMC Operations
 * Center (project lead, round 2). No other number is ever copied.
 */
function carriedPhone(kept, removed) {
  const phone = String(removed.phone || "").trim();
  if (!isHotline(removed) || removed.verified !== true || !phone || phone.includes("#")) return null;
  if (kept.altPhone || phone === String(kept.phone || "").trim()) return null;
  return phone;
}

module.exports = { OFFICE_TYPES, officeTypeOf, isHotline, tierOf, coreName, duplicateKey, seedId, keepOrder, carriedPhone };
