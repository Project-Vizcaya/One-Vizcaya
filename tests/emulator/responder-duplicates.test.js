// Copyright (c) 2026 Project Vizcaya Team. All rights reserved.
// One Vizcaya. Use is governed by the LICENSE file at the repository root.

"use strict";

// scripts/find-duplicate-responders.mjs against the Firestore emulator (D2):
// the dry run lists duplicate groups with their references and changes
// nothing; an approved plan merges them without touching other records or
// existing audit entries.

const { test, before, beforeEach } = require("node:test");
const assert = require("node:assert/strict");
const admin = require("firebase-admin");

if (!admin.apps.length) admin.initializeApp({ projectId: "demo-onevizcaya" });
const db = admin.firestore();
let findDuplicates;
let applyPlan;

const RESPONDERS = {
  bfp_seed: { name: "BFP Bambang", type: "fire", municipality: "Bambang", phone: "09175444946", verified: true },
  bfp_hand: { name: "BFP Bambang Fire Station", type: "fire", municipality: "Bambang", phone: "09175444946", verified: false,
    lat: 16.382, lng: 121.1018, address: "Bambang, Nueva Vizcaya" },
  mdrrmo_seed: { name: "MDRRMO Bambang", type: "disaster", municipality: "Bambang", phone: "09560193138", verified: true },
  mdrrmo_hand: { name: "MDRRMO Bambang", type: "mdrrmo", municipality: "Bambang", phone: "09560193138", verified: false },
  pnp: { name: "PNP Bambang", type: "police", municipality: "Bambang", phone: "09065630944", verified: true },
  bfp_solano: { name: "BFP Solano", type: "fire", municipality: "Solano", phone: "09360620305", verified: true },
};

before(async () => {
  ({ findDuplicates, applyPlan } = await import("../../scripts/find-duplicate-responders.mjs"));
});

beforeEach(async () => {
  for (const c of ["responders", "audit_logs"]) {
    const snap = await db.collection(c).get();
    await Promise.all(snap.docs.map((d) => d.ref.delete()));
  }
  const reps = await db.collectionGroup("reports").get();
  await Promise.all(reps.docs.map((d) => d.ref.delete()));
  for (const [id, r] of Object.entries(RESPONDERS)) await db.doc(`responders/${id}`).set(r);
  await db.doc("users/u1/reports/a").set({ assignedResponder: "BFP Bambang Fire Station", assignedResponderId: "bfp_hand", incidentId: "NV-BAM-1" });
  await db.doc("users/u1/reports/b").set({ assignedResponder: "BFP Bambang", incidentId: "NV-BAM-2" });
  await db.doc("users/u2/reports/c").set({ assignedResponder: "MDRRMO Bambang" });
  await db.doc("audit_logs/x1").set({ action: "responder_updated", targetType: "responder", targetId: "bfp_hand" });
  await db.doc("audit_logs/x2").set({ action: "report_assigned", after: { assignedResponder: "BFP Bambang" } });
});

const snapshot = async () => ({
  responders: (await db.collection("responders").get()).docs.map((d) => d.id).sort(),
  audit: (await db.collection("audit_logs").get()).size,
});

test("the dry run lists each duplicate group with its references and changes nothing", async () => {
  const before = await snapshot();
  const plan = await findDuplicates(db);
  assert.deepEqual(await snapshot(), before);

  const byKeep = Object.fromEntries(plan.groups.map((g) => [g.keep, g]));
  assert.deepEqual(Object.keys(byKeep).sort(), ["bfp_seed", "mdrrmo_seed"]);
  assert.deepEqual(byKeep.bfp_seed.remove, ["bfp_hand"]);
  assert.deepEqual(byKeep.mdrrmo_seed.remove, ["mdrrmo_hand"]);

  const rec = (g, id) => g.records.find((r) => r.id === id);
  assert.deepEqual(rec(byKeep.bfp_seed, "bfp_hand").references,
    { reports: [{ path: "users/u1/reports/a", incidentId: "NV-BAM-1", byId: true }], audit: ["x1"] });
  assert.deepEqual(rec(byKeep.bfp_seed, "bfp_seed").references,
    { reports: [{ path: "users/u1/reports/b", incidentId: "NV-BAM-2", byId: false }], audit: ["x2"] });
  // A name two records share is listed under both.
  assert.equal(rec(byKeep.mdrrmo_seed, "mdrrmo_seed").references.reports.length, 1);
  assert.equal(rec(byKeep.mdrrmo_seed, "mdrrmo_hand").references.reports.length, 1);
});

test("an approved plan merges: re-points reports by id, deletes the duplicate, audits it", async () => {
  const plan = await findDuplicates(db);
  const log = await applyPlan(db, plan);
  assert.equal(log.length, 2);

  assert.deepEqual((await snapshot()).responders, ["bfp_seed", "bfp_solano", "mdrrmo_seed", "pnp"]);
  const a = (await db.doc("users/u1/reports/a").get()).data();
  assert.equal(a.assignedResponderId, "bfp_seed");
  assert.equal(a.assignedResponder, "BFP Bambang Fire Station"); // still shows what was assigned
  assert.deepEqual((await db.doc("users/u1/reports/b").get()).data(), { assignedResponder: "BFP Bambang", incidentId: "NV-BAM-2" });

  const audits = (await db.collection("audit_logs").get()).docs.map((d) => ({ id: d.id, ...d.data() }));
  assert.deepEqual(audits.find((x) => x.id === "x1"), { id: "x1", action: "responder_updated", targetType: "responder", targetId: "bfp_hand" });
  const merged = audits.filter((x) => x.action === "responder_deleted");
  assert.equal(merged.length, 2);
  const bfp = merged.find((x) => x.targetId === "bfp_hand");
  assert.equal(bfp.mergedInto, "bfp_seed");
  assert.equal(bfp.reportsRepointed, 1);
  assert.equal(bfp.source, "system");
  assert.match(bfp.summary, /BFP Bambang Fire Station.*merged into "BFP Bambang"/);
  assert.deepEqual(bfp.copiedToKept, ["lat", "lng", "address"]);

  // The kept record gets the map position and address it lacked; its own
  // number and name stay.
  const kept = (await db.doc("responders/bfp_seed").get()).data();
  assert.deepEqual([kept.lat, kept.lng, kept.address], [16.382, 121.1018, "Bambang, Nueva Vizcaya"]);
  assert.deepEqual([kept.name, kept.phone, kept.verified], ["BFP Bambang", "09175444946", true]);
});

test("a group whose records changed after the plan was made is skipped", async () => {
  const plan = await findDuplicates(db);
  await db.doc("responders/bfp_hand").update({ name: "BFP Bambang Sub-station" });
  const log = await applyPlan(db, plan);
  assert.ok(log.some((l) => l.startsWith("SKIPPED") && l.includes("bfp_hand")));
  assert.equal((await db.doc("responders/bfp_hand").get()).exists, true);
  assert.equal((await db.doc("responders/mdrrmo_hand").get()).exists, false);
});

test("merging the NDRRMC Hotline gives the Operations Center its mobile number as a second number", async () => {
  await db.doc("responders/all_disaster_ndrrmc_operations_center").set(
    { name: "NDRRMC Operations Center", type: "disaster", municipality: "All", phone: "02-8911-5061", verified: true });
  await db.doc("responders/all_disaster_ndrrmc_hotline").set(
    { name: "NDRRMC Hotline", type: "disaster", municipality: "All", phone: "09178990098", verified: true });
  const plan = await findDuplicates(db);
  const g = plan.groups.find((x) => x.keep === "all_disaster_ndrrmc_operations_center");
  assert.deepEqual(g.remove, ["all_disaster_ndrrmc_hotline"]);
  assert.equal(g.altPhone, "09178990098");
  // Other groups carry no number (the old MDRRMO record's number may be wrong).
  assert.ok(plan.groups.filter((x) => x !== g).every((x) => x.altPhone === undefined));
  assert.equal((await db.doc("responders/all_disaster_ndrrmc_operations_center").get()).data().altPhone, undefined,
    "the dry run changes nothing");

  await applyPlan(db, { groups: [g] });
  const kept = (await db.doc("responders/all_disaster_ndrrmc_operations_center").get()).data();
  assert.deepEqual([kept.phone, kept.altPhone], ["02-8911-5061", "09178990098"]);
  assert.equal((await db.doc("responders/all_disaster_ndrrmc_hotline").get()).exists, false);
  const entry = (await db.collection("audit_logs").get()).docs.map((d) => d.data())
    .find((a) => a.targetId === "all_disaster_ndrrmc_hotline");
  assert.deepEqual(entry.copiedToKept, ["altPhone"]);

  // Without the line in the plan, the number is not carried over.
  await db.doc("responders/all_disaster_ndrrmc_hotline").set(
    { name: "NDRRMC Hotline", type: "disaster", municipality: "All", phone: "09178990098", verified: true });
  await db.doc("responders/all_disaster_ndrrmc_operations_center").update({ altPhone: admin.firestore.FieldValue.delete() });
  const withoutIt = { ...g };
  delete withoutIt.altPhone;
  await applyPlan(db, { groups: [withoutIt] });
  assert.equal((await db.doc("responders/all_disaster_ndrrmc_operations_center").get()).data().altPhone, undefined);
});
