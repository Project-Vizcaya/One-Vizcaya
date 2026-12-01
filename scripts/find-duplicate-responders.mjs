#!/usr/bin/env node
// Copyright (c) 2026 Project Vizcaya Team. All rights reserved.
// One Vizcaya. Use is governed by the LICENSE file at the repository root.

// Lists duplicate offices in the responders collection (FIXES D2) and, only
// with --apply and a plan the project lead approved, merges them.
//
// 1. Dry run (changes nothing). Lists each group of records that look like the
//    same office (same town or tier, office type and distinctive name; see
//    apps/functions/lib/offices.js), proposes which record to keep, and lists
//    the reports and audit-log entries that point at each record. Writes the
//    proposal to a plan file:
//
//      node scripts/find-duplicate-responders.mjs --project one-vizcaya-app --out plan.json
//
// 2. The project lead reviews the plan: change "keep" for a group, or delete
//    a group that is not a duplicate. Nothing is merged until then.
//
// 3. Apply the approved plan:
//
//      node scripts/find-duplicate-responders.mjs --project one-vizcaya-app --apply plan.json
//
//    For each group: reports whose assignedResponderId is a removed record are
//    pointed at the kept record (their assignedResponder name is left as it
//    was, so they still show the office they were assigned to, and no "newly
//    assigned" timeline stamp fires); a map position, address or email the
//    kept record lacks is copied from the removed one (only the old imported
//    records have map positions, so the Incident Map keeps its pins); the
//    removed record is deleted; one responder_deleted audit entry per removed
//    record says what it was merged into. Phone numbers are not copied or
//    changed, with one exception: a verified hotline merged into its office
//    gives the kept record its number as a second number (altPhone), e.g. the
//    NDRRMC Hotline's mobile number (offices.js carriedPhone). The plan shows
//    it as the group's "altPhone"; delete that line to leave it out. Existing
//    audit entries are never edited. A group is skipped if a record changed
//    since the plan was made.
//
// Credentials: Application Default Credentials (gcloud auth
// application-default login) or GOOGLE_APPLICATION_CREDENTIALS. Against the
// emulator, set FIRESTORE_EMULATOR_HOST.

import { readFileSync, writeFileSync } from "node:fs";
import { createRequire } from "node:module";
import { pathToFileURL } from "node:url";

const fnRequire = createRequire(new URL("../apps/functions/package.json", import.meta.url));
const admin = fnRequire("firebase-admin");
const { officeTypeOf, isHotline, tierOf, duplicateKey, keepOrder, carriedPhone } = fnRequire("./lib/offices.js");
const { writeAudit } = fnRequire("./lib/audit.js");

/** Deep search: does `v` contain the string `id`, or `name` under a key about responders? */
function mentions(v, id, name, key = "") {
  if (typeof v === "string") return v === id || (/responder/i.test(key) && v === name);
  if (Array.isArray(v)) return v.some((x) => mentions(x, id, name, key));
  if (v && typeof v === "object" && typeof v.toDate !== "function") {
    return Object.entries(v).some(([k, x]) => mentions(x, id, name, k));
  }
  return false;
}

/** Reads the directory, reports and audit log; returns the proposed plan. */
export async function findDuplicates(db) {
  const responders = (await db.collection("responders").get()).docs.map((d) => ({ id: d.id, ...d.data() }));
  const groups = new Map();
  for (const r of responders) {
    const k = duplicateKey(r);
    groups.set(k, [...(groups.get(k) || []), r]);
  }
  const dupes = [...groups.entries()].filter(([, rs]) => rs.length > 1);
  if (dupes.length === 0) return { groups: [] };

  const reports = (await db.collectionGroup("reports")
    .select("assignedResponder", "assignedResponderId", "incidentId", "municipality").get()).docs
    .map((d) => ({ path: d.ref.path, ...d.data() }));
  const audit = (await db.collection("audit_logs").get()).docs.map((d) => ({ id: d.id, data: d.data() }));

  const refsOf = (r) => ({
    // An older assignment stored only the name, so a name shared by two
    // records is listed under both.
    reports: reports
      .filter((p) => p.assignedResponderId ? p.assignedResponderId === r.id : p.assignedResponder === r.name)
      .map((p) => ({ path: p.path, incidentId: p.incidentId || null, byId: p.assignedResponderId === r.id })),
    audit: audit.filter((a) => mentions(a.data, r.id, r.name)).map((a) => a.id),
  });

  return {
    groups: dupes.map(([key, rs]) => {
      // Proposal: the same record Assign responder shows (offices.js
      // keepOrder: verified, then the seeded record, then a confirmed number,
      // then the fuller name). The lead decides.
      const ranked = [...rs].sort(keepOrder);
      const records = ranked.map((r) => ({
        id: r.id, name: r.name, municipality: r.municipality ?? null, type: r.type ?? null,
        officeType: officeTypeOf(r), tier: tierOf(r), hotline: isHotline(r),
        phone: r.phone ?? null, verified: r.verified === true, references: refsOf(r),
      }));
      const altPhone = ranked.slice(1).map((r) => carriedPhone(ranked[0], r)).find(Boolean);
      return { key, keep: ranked[0].id, remove: ranked.slice(1).map((r) => r.id), ...(altPhone ? { altPhone } : {}), records };
    }),
  };
}

/** Applies an approved plan. Returns a log of what was done or skipped. */
export async function applyPlan(db, plan) {
  const log = [];
  // Scanned rather than queried: a collection-group filter on
  // assignedResponderId would need its own index.
  const reports = (await db.collectionGroup("reports").select("assignedResponderId").get()).docs;
  for (const g of plan.groups) {
    const ids = [g.keep, ...g.remove];
    const snaps = await Promise.all(ids.map((id) => db.collection("responders").doc(id).get()));
    const changed = snaps.find((s, i) => {
      const was = g.records.find((r) => r.id === ids[i]);
      return !s.exists || !was || s.data().name !== was.name || (s.data().municipality ?? null) !== was.municipality;
    });
    if (changed || g.remove.includes(g.keep)) {
      log.push(`SKIPPED ${g.key}: ${changed ? `record ${changed.id} is gone or changed since the plan` : "keep is also listed to remove"}`);
      continue;
    }
    const kept = { ...snaps[0].data() };
    for (const removeId of g.remove) {
      const removed = snaps[ids.indexOf(removeId)].data();
      const assigned = reports.filter((d) => d.get("assignedResponderId") === removeId);
      const batch = db.batch();
      assigned.forEach((d) => batch.update(d.ref, { assignedResponderId: g.keep }));
      const empty = (v) => v === undefined || v === null || v === "";
      const filled = Object.fromEntries(["lat", "lng", "address", "email"]
        .filter((k) => empty(kept[k]) && !empty(removed[k])).map((k) => [k, removed[k]]));
      // The removed hotline's number, as the plan proposed it.
      if (g.altPhone && removed.phone === g.altPhone && empty(kept.altPhone)) filled.altPhone = g.altPhone;
      if (Object.keys(filled).length) {
        batch.update(db.collection("responders").doc(g.keep), filled);
        Object.assign(kept, filled);
      }
      batch.delete(db.collection("responders").doc(removeId));
      await writeAudit(db, {
        action: "responder_deleted",
        actorUid: null,
        municipality: removed.municipality && removed.municipality !== "All" ? removed.municipality : null,
        targetType: "responder",
        targetId: removeId,
        summary: `Duplicate responder "${removed.name}" (${removed.municipality || "province-wide"}) was merged into "${kept.name}" under an approved cleanup plan.`,
        before: { name: removed.name, municipality: removed.municipality ?? null, type: removed.type ?? null, phone: removed.phone ?? null },
        source: "system",
        extra: { mergedInto: g.keep, reportsRepointed: assigned.length, copiedToKept: Object.keys(filled) },
      }, { batch });
      await batch.commit();
      log.push(`MERGED "${removed.name}" (${removeId}) into "${kept.name}" (${g.keep}); ${assigned.length} report(s) re-pointed`);
    }
  }
  return log;
}

function printPlan(plan) {
  if (plan.groups.length === 0) { console.log("No duplicate responder records found."); return; }
  plan.groups.forEach((g, i) => {
    console.log(`\nGroup ${i + 1}: ${g.key}`);
    for (const r of g.records) {
      const tag = r.id === g.keep ? "KEEP  " : "REMOVE";
      const refs = r.references;
      console.log(`  ${tag} ${r.id}  "${r.name}"  ${r.municipality ?? "-"} · ${r.officeType}${r.hotline ? " (hotline)" : ""}`
        + ` · ${r.phone ?? "no phone"}${r.verified ? " · verified" : ""}`);
      if (r.id === g.keep && g.altPhone) console.log(`         gets ${g.altPhone} as its second number`);
      console.log(`         reports: ${refs.reports.length ? refs.reports.map((p) => `${p.incidentId || p.path}${p.byId ? "" : " (by name)"}`).join(", ") : "none"}`);
      console.log(`         audit entries: ${refs.audit.length ? refs.audit.join(", ") : "none"}`);
    }
  });
  console.log(`\n${plan.groups.length} group(s). Proposed: keep the verified record, then the seeded one, then a confirmed number, then the fuller name`
    + " (the record Assign responder already shows).");
}

async function main() {
  const arg = (name) => { const i = process.argv.indexOf(name); return i > 0 ? process.argv[i + 1] : undefined; };
  const project = arg("--project");
  const applyPath = arg("--apply");
  const out = arg("--out");
  if (!project) {
    console.error("Usage: node scripts/find-duplicate-responders.mjs --project <id> [--out plan.json | --apply plan.json]");
    process.exit(1);
  }
  admin.initializeApp({ projectId: project });
  const db = admin.firestore();

  if (applyPath) {
    const plan = JSON.parse(readFileSync(applyPath, "utf8"));
    if (plan.project !== project) throw new Error(`The plan was made for "${plan.project}", not "${project}".`);
    for (const line of await applyPlan(db, plan)) console.log(line);
    return;
  }
  const plan = { project, createdAt: new Date().toISOString(), ...(await findDuplicates(db)) };
  printPlan(plan);
  if (out) {
    writeFileSync(out, JSON.stringify(plan, null, 2));
    console.log(`Plan written to ${out}. Nothing was changed. Apply only after the project lead approves it.`);
  } else {
    console.log("Dry run: nothing was changed. Add --out plan.json to save this proposal.");
  }
}

if (import.meta.url === pathToFileURL(process.argv[1] ?? "").href) {
  main().catch((e) => { console.error(e); process.exit(1); });
}
