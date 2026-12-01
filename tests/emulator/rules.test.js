// Copyright (c) 2026 Project Vizcaya Team. All rights reserved.
// One Vizcaya. Use is governed by the LICENSE file at the repository root.

"use strict";

// Firestore security-rule tests, run against the real firestore.rules in the
// Firestore emulator (npm test — needs Java 11+). Rules are evaluated exactly
// as in production, including how separate `allow` statements combine: they
// are OR-ed, so a permissive rule elsewhere (e.g. the super-admin bypass) can
// grant access that a later `allow write: if false` does not take away.

const { test, before, after, beforeEach } = require("node:test");
const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");
const {
  initializeTestEnvironment, assertSucceeds, assertFails,
} = require("@firebase/rules-unit-testing");
const {
  doc, getDoc, getDocs, setDoc, updateDoc, deleteDoc, deleteField, serverTimestamp, Timestamp,
  collection, query, where,
} = require("firebase/firestore");

let env;
const REPORT = "users/citizen/reports/r1";

const USERS = {
  super: { role: "super_admin" },
  prov: { role: "provincial_admin" },
  muni: { role: "municipal_admin", municipality: "Bambang" },
  muniOther: { role: "municipal_admin", municipality: "Solano" },
  muniNoTown: { role: "municipal_admin" },
  citizen: { role: "citizen", municipality: "Bambang", residencyStatus: "certified" },
};

before(async () => {
  env = await initializeTestEnvironment({
    projectId: "demo-onevizcaya",
    firestore: { rules: fs.readFileSync(path.join(__dirname, "../../firestore.rules"), "utf8") },
  });
});
after(() => env.cleanup());

beforeEach(async () => {
  await env.clearFirestore();
  await env.withSecurityRulesDisabled(async (ctx) => {
    const db = ctx.firestore();
    for (const [uid, data] of Object.entries(USERS)) await setDoc(doc(db, "users", uid), data);
    await setDoc(doc(db, REPORT), {
      userId: "citizen", userPhone: "+639000000000", isAnonymous: false,
      municipality: "Bambang", barangay: "Poblacion", category: "Flooding",
      status: "reported", escalatedToProvince: false,
    });
  });
});

const as = (uid) => env.authenticatedContext(uid).firestore();

/** A complete, valid "close without action" by `uid`. */
const closeBy = (uid, extra = {}) => ({
  status: "closed",
  disposition: "duplicate",
  dispositionReason: "Same flooding report as r0, filed twice.",
  dispositionBy: uid,
  dispositionAt: serverTimestamp(),
  ...extra,
});

// ── report disposition ─────────────────────────────────────────────────────

test("in-scope municipal admin can close a report with a valid disposition", async () => {
  await assertSucceeds(updateDoc(doc(as("muni"), REPORT), closeBy("muni")));
});

test("provincial admin can close a report anywhere", async () => {
  await assertSucceeds(updateDoc(doc(as("prov"), REPORT), closeBy("prov", { disposition: "false_report" })));
});

test("disposition must be stamped with the acting admin's own uid", async () => {
  await assertFails(updateDoc(doc(as("muni"), REPORT), closeBy("prov")));
});

test("a reason of at least 5 characters is required", async () => {
  await assertFails(updateDoc(doc(as("muni"), REPORT), closeBy("muni", { dispositionReason: "dup" })));
  await assertFails(updateDoc(doc(as("muni"), REPORT), closeBy("muni", { dispositionReason: deleteField() })));
});

test("only the four disposition values are accepted", async () => {
  await assertFails(updateDoc(doc(as("muni"), REPORT), closeBy("muni", { disposition: "spam" })));
});

test("dispositionAt must be the server's time, not a client-chosen one", async () => {
  await assertFails(updateDoc(doc(as("muni"), REPORT),
    closeBy("muni", { dispositionAt: Timestamp.fromDate(new Date("2020-01-01")) })));
});

test("'closed' requires a disposition, and a disposition requires 'closed'", async () => {
  await assertFails(updateDoc(doc(as("muni"), REPORT), { status: "closed" }));
  await assertFails(updateDoc(doc(as("muni"), REPORT), closeBy("muni", { status: "acknowledged" })));
});

test("an admin of another municipality cannot close the report", async () => {
  await assertFails(updateDoc(doc(as("muniOther"), REPORT), closeBy("muniOther")));
});

test("the reporting citizen cannot set or clear a disposition", async () => {
  await assertFails(updateDoc(doc(as("citizen"), REPORT), closeBy("citizen")));
  await env.withSecurityRulesDisabled((ctx) => updateDoc(doc(ctx.firestore(), REPORT), closeBy("muni")));
  await assertFails(updateDoc(doc(as("citizen"), REPORT), {
    status: "reported", disposition: deleteField(), dispositionReason: deleteField(),
  }));
});

test("the reporting citizen can no longer change their own report's status", async () => {
  await assertFails(updateDoc(doc(as("citizen"), REPORT), { status: "solved" }));
});

test("another admin can still add notes to a closed report", async () => {
  await env.withSecurityRulesDisabled((ctx) => updateDoc(doc(ctx.firestore(), REPORT), closeBy("muni")));
  await assertSucceeds(updateDoc(doc(as("prov"), REPORT), { notes: ["Checked again; duplicate confirmed."] }));
});

const reopenBy = (uid) => ({
  status: "under_review", disposition: deleteField(), dispositionReason: deleteField(),
  dispositionBy: deleteField(), dispositionAt: deleteField(), duplicateOf: deleteField(),
  reopenedBy: uid,
});

test("an admin can re-open a closed report, stamped with their own uid", async () => {
  await env.withSecurityRulesDisabled((ctx) => updateDoc(doc(ctx.firestore(), REPORT), closeBy("muni")));
  await assertSucceeds(updateDoc(doc(as("prov"), REPORT), reopenBy("prov")));
});

test("re-opening without (or with someone else's) reopenedBy is refused", async () => {
  await env.withSecurityRulesDisabled((ctx) => updateDoc(doc(ctx.firestore(), REPORT), closeBy("muni")));
  await assertFails(updateDoc(doc(as("muni"), REPORT), { ...reopenBy("muni"), reopenedBy: deleteField() }));
  await assertFails(updateDoc(doc(as("muni"), REPORT), reopenBy("prov")));
});

test("ordinary admin status changes still work", async () => {
  await assertSucceeds(updateDoc(doc(as("muni"), REPORT), { status: "acknowledged" }));
  // Skipping steps is allowed, except into 'solved' (lifecycle, below).
  await assertSucceeds(updateDoc(doc(as("muni"), REPORT), { status: "ongoing" }));
  await assertSucceeds(updateDoc(doc(as("muni"), REPORT),
    { status: "solved", resolutionNote: "Cleared the blocked drainage.", resolutionBy: "muni" }));
});

test("escalation approval still requires the owning town's admin and their uid", async () => {
  await assertSucceeds(updateDoc(doc(as("muni"), REPORT), { escalatedToProvince: true, escalatedBy: "muni" }));
});

// ── PAGASA products (Stage 5 item 10) ──────────────────────────────────────

test("any signed-in user can read the PAGASA document; anonymous cannot", async () => {
  await env.withSecurityRulesDisabled((ctx) =>
    setDoc(doc(ctx.firestore(), "pagasa_products/nueva_vizcaya"), { provider: "PAGASA" }));
  await assertSucceeds(getDoc(doc(as("citizen"), "pagasa_products/nueva_vizcaya")));
  await assertFails(getDoc(doc(env.unauthenticatedContext().firestore(), "pagasa_products/nueva_vizcaya")));
});

test("citizens and provincial admins cannot write the PAGASA document", async () => {
  await assertFails(setDoc(doc(as("citizen"), "pagasa_products/nueva_vizcaya"), { provider: "fake" }));
  await assertFails(setDoc(doc(as("prov"), "pagasa_products/nueva_vizcaya"), { provider: "fake" }));
});

test("a super admin can no longer write the PAGASA document or alert drafts", async () => {
  // Previously the global bypass let them (rules are OR-ed, so the
  // collections' own `allow write: if false` could not stop it).
  await assertFails(setDoc(doc(as("super"), "pagasa_products/nueva_vizcaya"), { provider: "fake" }));
  await assertFails(setDoc(doc(as("super"), "alert_drafts/d1"), { status: "approved" }));
});

test("a super admin can still read them, and still write everything else", async () => {
  await env.withSecurityRulesDisabled((ctx) =>
    setDoc(doc(ctx.firestore(), "pagasa_products/nueva_vizcaya"), { provider: "PAGASA" }));
  await assertSucceeds(getDoc(doc(as("super"), "pagasa_products/nueva_vizcaya")));
  await assertSucceeds(updateDoc(doc(as("super"), REPORT), { notes: ["super admin note"] }));
  await assertSucceeds(setDoc(doc(as("super"), "config/sla"), { provisional: true }));
  await assertSucceeds(setDoc(doc(as("super"), "users/someone"), { role: "citizen" }));
});

test("the super-admin bypass itself still grants writes (a collection no other rule covers)", async () => {
  // Guards against the bypass silently erroring: the collections above all
  // have their own rules granting super admins, so they cannot detect it.
  await assertSucceeds(setDoc(doc(as("super"), "zz_bypass_only/x"), { a: 1 }));
  await assertFails(setDoc(doc(as("prov"), "zz_bypass_only/x"), { a: 1 }));
});

// ── broadcast scope (from #133) ────────────────────────────────────────────

test("a municipal admin may broadcast only to their own town", async () => {
  await assertSucceeds(setDoc(doc(as("muni"), "broadcasts/b1"), { scope: "municipality", municipality: "Bambang", sentBy: "muni" }));
  // The legacy `scope: <town>` spelling is no longer accepted from clients:
  // `municipality` is required so the target is unambiguous (P2).
  await assertFails(setDoc(doc(as("muni"), "broadcasts/b2"), { scope: "Bambang", sentBy: "muni" }));
  await assertFails(setDoc(doc(as("muni"), "broadcasts/b3"), { scope: "all", sentBy: "muni" }));
  await assertFails(setDoc(doc(as("muni"), "broadcasts/b4"), { scope: "municipality", municipality: "Solano", sentBy: "muni" }));
});

test("a broadcast names its writer as sentBy (the Audit Log's actor for broadcast_sent)", async () => {
  const town = { scope: "municipality", municipality: "Bambang" };
  await assertFails(setDoc(doc(as("muni"), "broadcasts/s1"), town));
  await assertFails(setDoc(doc(as("muni"), "broadcasts/s2"), { ...town, sentBy: "prov" }));
  await assertFails(setDoc(doc(as("prov"), "broadcasts/s3"), { ...town, sentBy: "muni" }));
  await assertSucceeds(setDoc(doc(as("prov"), "broadcasts/s4"), { ...town, sentBy: "prov" }));
});

test("an admin with no municipality on their profile cannot reach everyone", async () => {
  await assertFails(setDoc(doc(as("muniNoTown"), "broadcasts/b5"), { scope: "all", municipality: "", sentBy: "muniNoTown" }));
});

// ── second approver for urgent / province-wide alerts (P2) ─────────────────

test("province-wide or urgent broadcasts cannot be written directly — not even by a super admin", async () => {
  // These go through proposeAdminAlert -> a second admin's approval.
  await assertFails(setDoc(doc(as("prov"), "broadcasts/b6"), { scope: "all", sentBy: "prov" }));
  await assertFails(setDoc(doc(as("super"), "broadcasts/b7"), { scope: "all", sentBy: "super" }));
  const town = { scope: "municipality", municipality: "Bambang" };
  await assertFails(setDoc(doc(as("muni"), "broadcasts/b8"), { ...town, urgent: true, sentBy: "muni" }));
  await assertFails(setDoc(doc(as("prov"), "broadcasts/b9"), { ...town, urgent: true, sentBy: "prov" }));
  await assertFails(setDoc(doc(as("super"), "broadcasts/b10"), { ...town, urgent: true, sentBy: "super" }));
  // Routine single-town alerts still go out directly.
  await assertSucceeds(setDoc(doc(as("prov"), "broadcasts/b11"), { ...town, urgent: false, sentBy: "prov" }));
  await assertSucceeds(setDoc(doc(as("super"), "broadcasts/b12"), { ...town, sentBy: "super" }));
});

test("super admins can still read and delete broadcasts", async () => {
  await env.withSecurityRulesDisabled((ctx) => setDoc(doc(ctx.firestore(), "broadcasts/z"), { scope: "all" }));
  await assertSucceeds(getDoc(doc(as("super"), "broadcasts/z")));
  await assertSucceeds(deleteDoc(doc(as("super"), "broadcasts/z")));
});

// ── automated alert drafts (P1, PDRRMO §2) ─────────────────────────────────

async function seedDraft() {
  await env.withSecurityRulesDisabled((ctx) =>
    setDoc(doc(ctx.firestore(), "alert_drafts/d1"), {
      title: "Strong winds", municipality: "Bambang", status: "pending", urgent: true,
    }));
}

test("the town's admin and provincial admins can read its alert drafts", async () => {
  await seedDraft();
  await assertSucceeds(getDoc(doc(as("muni"), "alert_drafts/d1")));
  await assertSucceeds(getDoc(doc(as("prov"), "alert_drafts/d1")));
});

test("other towns' admins and citizens cannot read alert drafts", async () => {
  await seedDraft();
  await assertFails(getDoc(doc(as("muniOther"), "alert_drafts/d1")));
  await assertFails(getDoc(doc(as("citizen"), "alert_drafts/d1")));
});

test("no client can approve a draft by writing it directly", async () => {
  await seedDraft();
  await assertFails(updateDoc(doc(as("muni"), "alert_drafts/d1"), { status: "approved" }));
  await assertFails(updateDoc(doc(as("prov"), "alert_drafts/d1"), { status: "approved" }));
});

test("the console's pending-drafts queries are allowed exactly as written", async () => {
  await seedDraft();
  const pending = (fs, ...extra) =>
    getDocs(query(collection(fs, "alert_drafts"), where("status", "==", "pending"), ...extra));
  // Municipal admin: must filter to their own town (PendingAlertsCard does).
  await assertSucceeds(pending(as("muni"), where("municipality", "==", "Bambang")));
  await assertFails(pending(as("muni")));
  await assertFails(pending(as("muni"), where("municipality", "==", "Solano")));
  // Provincial admin: province-wide query is allowed.
  await assertSucceeds(pending(as("prov")));
});

// ── attributed deletion (P2, PDRRMO §8) ────────────────────────────────────

test("no client can delete a report directly — not even a super admin", async () => {
  // Deletion goes only through deleteReportWithReason, which records who.
  await assertFails(deleteDoc(doc(as("prov"), REPORT)));
  await assertFails(deleteDoc(doc(as("super"), REPORT)));
  await assertFails(deleteDoc(doc(as("citizen"), REPORT)));
});

test("the report-delete exclusion does not stop super admins deleting other things", async () => {
  await env.withSecurityRulesDisabled((ctx) => setDoc(doc(ctx.firestore(), "zz_bypass_only/y"), { a: 1 }));
  await assertSucceeds(deleteDoc(doc(as("super"), "zz_bypass_only/y")));
});

// ── SLA targets (P2, PDRRMO §7/§14) ────────────────────────────────────────

test("only provincial admins can change SLA targets; admins can read them", async () => {
  await assertSucceeds(setDoc(doc(as("prov"), "config/sla"), { hoursByPriority: { critical: 2 }, provisional: true }));
  await assertFails(setDoc(doc(as("muni"), "config/sla"), { hoursByPriority: { critical: 999 } }));
  await assertFails(setDoc(doc(as("citizen"), "config/sla"), { hoursByPriority: { critical: 999 } }));
  await assertSucceeds(getDoc(doc(as("muni"), "config/sla")));
});

// ── uncapped report queries, used by every console page (P2) ──────────────

test("the console's uncapped report queries are allowed exactly as written", async () => {
  const { collectionGroup, orderBy } = require("firebase/firestore");
  await env.withSecurityRulesDisabled((ctx) => setDoc(doc(ctx.firestore(), "users/brgy"),
    { role: "barangay_admin", municipality: "Bambang", barangay: "Poblacion" }));
  // Same shape as useReports(): no limit().
  const reports = (fs, ...scope) =>
    getDocs(query(collectionGroup(fs, "reports"), ...scope, orderBy("reportedAt", "desc")));
  await assertSucceeds(reports(as("muni"), where("municipality", "==", "Bambang")));
  await assertSucceeds(reports(as("prov"), where("escalatedToProvince", "==", true)));
  await assertSucceeds(reports(as("brgy"),
    where("municipality", "==", "Bambang"), where("barangay", "==", "Poblacion")));
  // Dropping the limit does not widen scope.
  await assertFails(reports(as("muni"), where("municipality", "==", "Solano")));
  await assertFails(reports(as("brgy"), where("municipality", "==", "Bambang")));
});

// ── push delivery counts are server-written (P2) ───────────────────────────

test("admins cannot write an alert's delivery counts themselves", async () => {
  const b = { title: "t", body: "b", scope: "municipality", municipality: "Bambang" };
  await assertSucceeds(setDoc(doc(as("muni"), "broadcasts/x1"), { ...b, sentBy: "muni" }));
  await assertFails(setDoc(doc(as("muni"), "broadcasts/x2"), { ...b, sentBy: "muni", delivery: { delivered: 9999 } }));
  await assertFails(setDoc(doc(as("prov"), "broadcasts/x3"), { ...b, sentBy: "prov", delivery: { delivered: 9999 } }));

  const a = { title: "t", body: "b", municipality: "Bambang" };
  await assertSucceeds(setDoc(doc(as("muni"), "announcements/y1"), a));
  await assertFails(setDoc(doc(as("muni"), "announcements/y2"), { ...a, delivery: { delivered: 1 } }));
  await env.withSecurityRulesDisabled((ctx) =>
    updateDoc(doc(ctx.firestore(), "announcements/y1"), { delivery: { delivered: 3 } }));
  // Editing the announcement keeps working; changing the counts does not.
  await assertSucceeds(updateDoc(doc(as("muni"), "announcements/y1"), { body: "edited" }));
  await assertFails(updateDoc(doc(as("prov"), "announcements/y1"), { delivery: { delivered: 9999 } }));
});

test("system_health is server-only, even for super admins", async () => {
  await env.withSecurityRulesDisabled((ctx) =>
    setDoc(doc(ctx.firestore(), "system_health/escalateOverdueReports"), { lastSuccessAt: Timestamp.now() }));
  await assertFails(setDoc(doc(as("super"), "system_health/escalateOverdueReports"), { lastSuccessAt: Timestamp.now() }));
  await assertFails(getDoc(doc(as("prov"), "system_health/escalateOverdueReports")));
  await assertFails(getDoc(doc(as("citizen"), "system_health/escalateOverdueReports")));
});

// ── citizen broadcast inbox (P2) ───────────────────────────────────────────

test("residents can re-read the broadcasts addressed to them, with the app's queries", async () => {
  const { orderBy, limit } = require("firebase/firestore");
  await env.withSecurityRulesDisabled(async (ctx) => {
    const db = ctx.firestore();
    const t = Timestamp.now();
    await setDoc(doc(db, "broadcasts/prov"), { title: "p", scope: "all", timestamp: t });
    await setDoc(doc(db, "broadcasts/legacy"), { title: "l", scope: "All Province", timestamp: t });
    await setDoc(doc(db, "broadcasts/draft"), { title: "d", scope: "Bambang", timestamp: t });
    await setDoc(doc(db, "broadcasts/town"), { title: "t", scope: "municipality", municipality: "Bambang", timestamp: t });
    await setDoc(doc(db, "broadcasts/other"), { title: "o", scope: "municipality", municipality: "Solano", timestamp: t });
    await setDoc(doc(db, "users/noTown"), { role: "citizen" });
  });
  const c = as("citizen"); // profile town: Bambang
  const byScope = (fs, towns) => getDocs(query(collection(fs, "broadcasts"),
    where("scope", "in", ["all", "All Province", ...towns]), orderBy("timestamp", "desc"), limit(20)));
  const byMuni = (fs, town) => getDocs(query(collection(fs, "broadcasts"),
    where("municipality", "==", town), orderBy("timestamp", "desc"), limit(20)));

  const a = await assertSucceeds(byScope(c, ["Bambang"]));
  assert.deepEqual(a.docs.map((d) => d.id).sort(), ["draft", "legacy", "prov"]);
  const b = await assertSucceeds(byMuni(c, "Bambang"));
  assert.deepEqual(b.docs.map((d) => d.id), ["town"]);

  // Another town's alerts stay closed, by query or by direct read.
  await assertFails(byMuni(c, "Solano"));
  await assertFails(byScope(c, ["Solano"]));
  await assertFails(getDoc(doc(c, "broadcasts/other")));
  await assertFails(getDocs(collection(c, "broadcasts"))); // unscoped
  await assertSucceeds(getDoc(doc(c, "broadcasts/town")));

  // No town on the profile: province-wide only.
  await assertSucceeds(byScope(as("noTown"), []));
  await assertFails(byMuni(as("noTown"), ""));
  // Signed-out: nothing.
  await assertFails(getDoc(doc(env.unauthenticatedContext().firestore(), "broadcasts/prov")));
});

// ── referral to a named office (P2) ────────────────────────────────────────

const referBy = (uid, extra = {}) => ({
  referral: {
    officeType: "MDRRMO", officeName: "MDRRMO Bambang", contact: "", note: "",
    by: uid, at: serverTimestamp(), ...extra,
  },
});

test("an in-scope admin can refer a report to a named office, attributed to them", async () => {
  await assertSucceeds(updateDoc(doc(as("muni"), REPORT), referBy("muni")));
  // Re-referral replaces it.
  await assertSucceeds(updateDoc(doc(as("prov"), REPORT), referBy("prov", { officeType: "BFP", officeName: "BFP Bambang" })));
});

test("a referral must be stamped with the acting admin and the server time", async () => {
  await assertFails(updateDoc(doc(as("muni"), REPORT), referBy("prov")));
  await assertFails(updateDoc(doc(as("muni"), REPORT),
    referBy("muni", { at: Timestamp.fromDate(new Date("2020-01-01")) })));
});

test("a referral needs a listed office type, a real name and no extra fields", async () => {
  await assertFails(updateDoc(doc(as("muni"), REPORT), referBy("muni", { officeType: "Mayor" })));
  await assertFails(updateDoc(doc(as("muni"), REPORT), referBy("muni", { officeName: "x" })));
  await assertFails(updateDoc(doc(as("muni"), REPORT), referBy("muni", { note: "n".repeat(501) })));
  await assertFails(updateDoc(doc(as("muni"), REPORT), referBy("muni", { priority: "critical" })));
});

test("a referral cannot be removed, and other edits still work once referred", async () => {
  await env.withSecurityRulesDisabled((ctx) => updateDoc(doc(ctx.firestore(), REPORT),
    { referral: { officeType: "MDRRMO", officeName: "MDRRMO Bambang", by: "muni", at: Timestamp.now() } }));
  await assertFails(updateDoc(doc(as("muni"), REPORT), { referral: deleteField() }));
  await assertSucceeds(updateDoc(doc(as("muni"), REPORT), { status: "acknowledged" }));
});

test("outsiders and the reporter cannot set a referral", async () => {
  await assertFails(updateDoc(doc(as("muniOther"), REPORT), referBy("muniOther")));
  await assertFails(updateDoc(doc(as("citizen"), REPORT), referBy("citizen")));
});

// ── status lifecycle (P3) ──────────────────────────────────────────────────

const solveBy = (uid, extra = {}) =>
  ({ status: "solved", resolutionNote: "Road cleared by the MEO crew.", resolutionBy: uid, ...extra });

test("a report can be solved only from 'ongoing'", async () => {
  // REPORT starts as 'reported'.
  await assertFails(updateDoc(doc(as("muni"), REPORT), solveBy("muni")));
  await assertSucceeds(updateDoc(doc(as("muni"), REPORT), { status: "under_review" }));
  await assertFails(updateDoc(doc(as("muni"), REPORT), solveBy("muni")));
  await assertSucceeds(updateDoc(doc(as("muni"), REPORT), { status: "ongoing" }));
  await assertSucceeds(updateDoc(doc(as("muni"), REPORT), solveBy("muni")));
});

test("solving needs a real resolution note from the acting admin", async () => {
  await env.withSecurityRulesDisabled((ctx) => updateDoc(doc(ctx.firestore(), REPORT), { status: "ongoing" }));
  await assertFails(updateDoc(doc(as("muni"), REPORT), { status: "solved" }));
  await assertFails(updateDoc(doc(as("muni"), REPORT), solveBy("muni", { resolutionNote: "done" })));
  await assertFails(updateDoc(doc(as("muni"), REPORT), solveBy("muni", { resolutionNote: "x".repeat(1001) })));
  await assertFails(updateDoc(doc(as("muni"), REPORT), solveBy("prov")));
  await assertSucceeds(updateDoc(doc(as("prov"), REPORT), solveBy("prov")));
});

test("moving back out of 'solved' is allowed, and the reporter cannot write a resolution", async () => {
  await env.withSecurityRulesDisabled((ctx) => updateDoc(doc(ctx.firestore(), REPORT), solveBy("muni")));
  await assertSucceeds(updateDoc(doc(as("muni"), REPORT), { status: "ongoing" }));
  await assertFails(updateDoc(doc(as("citizen"), REPORT), { resolutionNote: "I fixed it myself, thanks." }));
});

// ── proxy / on-behalf-of reporting (P3) ────────────────────────────────────

const proxyReport = (uid, extra = {}) => ({
  userId: uid, userPhone: "+639111111111", isAnonymous: false,
  municipality: "Bambang", barangay: "Poblacion", category: "Flooding", status: "reported",
  reportedAt: serverTimestamp(),
  onBehalfOf: { name: "Lola Maria Santos", contact: "Purok 2, near the chapel", relationship: "" },
  ...extra,
});

test("officials can file for a resident in their own area; provincial anywhere", async () => {
  await env.withSecurityRulesDisabled((ctx) => setDoc(doc(ctx.firestore(), "users/brgyP"),
    { role: "barangay_admin", municipality: "Bambang", barangay: "Poblacion" }));
  await assertSucceeds(setDoc(doc(as("brgyP"), "users/brgyP/reports/p1"), proxyReport("brgyP")));
  await assertFails(setDoc(doc(as("brgyP"), "users/brgyP/reports/p2"), proxyReport("brgyP", { barangay: "Salvacion" })));
  await assertSucceeds(setDoc(doc(as("muni"), "users/muni/reports/p3"), proxyReport("muni", { barangay: "Salvacion" })));
  await assertFails(setDoc(doc(as("muni"), "users/muni/reports/p4"), proxyReport("muni", { municipality: "Solano" })));
  await assertSucceeds(setDoc(doc(as("prov"), "users/prov/reports/p5"), proxyReport("prov", { municipality: "Kayapa" })));
});

test("a certified resident can file for a family member; an uncertified one cannot", async () => {
  await assertSucceeds(setDoc(doc(as("citizen"), "users/citizen/reports/f1"),
    proxyReport("citizen", { onBehalfOf: { name: "Juan Dela Cruz", contact: "", relationship: "Father" } })));
  await env.withSecurityRulesDisabled((ctx) => setDoc(doc(ctx.firestore(), "users/newbie"),
    { role: "citizen", municipality: "Bambang", residencyStatus: "gps_verified" }));
  await assertFails(setDoc(doc(as("newbie"), "users/newbie/reports/f2"), proxyReport("newbie")));
  // Their own reports still work as before.
  const own = proxyReport("newbie"); delete own.onBehalfOf;
  await assertSucceeds(setDoc(doc(as("newbie"), "users/newbie/reports/f3"), own));
});

test("onBehalfOf must name the resident and carry nothing else", async () => {
  await assertFails(setDoc(doc(as("muni"), "users/muni/reports/v1"), proxyReport("muni", { onBehalfOf: { name: "J" } })));
  await assertFails(setDoc(doc(as("muni"), "users/muni/reports/v2"),
    proxyReport("muni", { onBehalfOf: { name: "Juan", contact: "", relationship: "", phoneId: "x" } })));
  await assertFails(setDoc(doc(as("muni"), "users/muni/reports/v3"), proxyReport("muni", { onBehalfOf: "Juan" })));
});

test("the filer cannot change who a report was filed for afterwards", async () => {
  await assertSucceeds(setDoc(doc(as("citizen"), "users/citizen/reports/f9"), proxyReport("citizen")));
  await assertFails(updateDoc(doc(as("citizen"), "users/citizen/reports/f9"),
    { onBehalfOf: { name: "Someone Else", contact: "", relationship: "" } }));
});

// ── super admins are bound by the report rules too ─────────────────────────

test("a super admin cannot skip the lifecycle, referral or disposition checks", async () => {
  // Solved straight from 'reported', or without a note: refused.
  await assertFails(updateDoc(doc(as("super"), REPORT), { status: "solved" }));
  await assertFails(updateDoc(doc(as("super"), REPORT),
    { status: "solved", resolutionNote: "Fixed by the crew.", resolutionBy: "super" }));
  // A referral stamped as someone else, or a bare 'closed': refused.
  await assertFails(updateDoc(doc(as("super"), REPORT), referBy("muni")));
  await assertFails(updateDoc(doc(as("super"), REPORT), { status: "closed" }));
  // The proper way works.
  await assertSucceeds(updateDoc(doc(as("super"), REPORT), { status: "ongoing" }));
  await assertSucceeds(updateDoc(doc(as("super"), REPORT),
    { status: "solved", resolutionNote: "Fixed by the crew.", resolutionBy: "super" }));
  await assertSucceeds(updateDoc(doc(as("super"), REPORT), referBy("super")));
});

test("a super admin can still approve an escalation in any town, attributed to them", async () => {
  await assertSucceeds(updateDoc(doc(as("super"), REPORT),
    { escalatedToProvince: true, handlingLevel: "provincial", escalatedBy: "super" }));
  await env.withSecurityRulesDisabled((ctx) => updateDoc(doc(ctx.firestore(), REPORT), { escalatedToProvince: false }));
  await assertFails(updateDoc(doc(as("super"), REPORT), { escalatedToProvince: true, escalatedBy: "muni" }));
});

// ── security review fixes (Nov 2026) ───────────────────────────────────────

const ownReport = (uid, extra = {}) => ({
  userId: uid, userPhone: "+639111111111", isAnonymous: false, municipality: "Bambang",
  category: "Flooding", status: "reported", reportedAt: serverTimestamp(), ...extra,
});
const daysAgo = (d) => Timestamp.fromMillis(Date.now() - d * 86400e3);

test("a new report must start as 'reported' and be filed about now", async () => {
  const c = as("citizen");
  await assertSucceeds(setDoc(doc(c, "users/citizen/reports/n1"), ownReport("citizen")));
  // A report saved offline keeps its real filing time.
  await assertSucceeds(setDoc(doc(c, "users/citizen/reports/n2"), ownReport("citizen", { reportedAt: daysAgo(3) })));
  await assertFails(setDoc(doc(c, "users/citizen/reports/n3"), ownReport("citizen", { status: "solved" })));
  await assertFails(setDoc(doc(c, "users/citizen/reports/n4"), ownReport("citizen", { status: "archived" })));
  await assertFails(setDoc(doc(c, "users/citizen/reports/n5"), ownReport("citizen", { reportedAt: daysAgo(900) })));
  const noDate = ownReport("citizen"); delete noDate.reportedAt;
  await assertFails(setDoc(doc(c, "users/citizen/reports/n6"), noDate));
});

test("incident IDs and Command Hub updates are server-only", async () => {
  const c = as("citizen");
  await assertSucceeds(setDoc(doc(c, "users/citizen/reports/i1"), ownReport("citizen")));
  await assertFails(setDoc(doc(c, "users/citizen/reports/i2"), ownReport("citizen", { incidentId: "NV-BAM-20261124-AAAAAA" })));
  await assertFails(setDoc(doc(c, "users/citizen/reports/i3"), ownReport("citizen", { incidentUuid: "x" })));
  await assertFails(setDoc(doc(c, "users/citizen/reports/i4"), ownReport("citizen", { hub: { stage: "en_route" } })));
  // Admins can't change them either, even alongside a legitimate update.
  await assertSucceeds(updateDoc(doc(as("muni"), REPORT), { status: "acknowledged" }));
  await assertFails(updateDoc(doc(as("muni"), REPORT), { incidentId: "NV-SOL-20261124-BBBBBB" }));
  await assertFails(updateDoc(doc(as("prov"), REPORT), { status: "under_review", hub: { stage: "resolved" } }));
  await assertFails(updateDoc(doc(as("super"), REPORT), { incidentUuid: "y" }));
});

test("the reporter cannot edit a filed report: not priority, town, escalation or dates", async () => {
  const r = doc(as("citizen"), REPORT);
  await assertFails(updateDoc(r, { priority: "critical" }));
  await assertFails(updateDoc(r, { municipality: "Solano" }));
  await assertFails(updateDoc(r, { escalatedToProvince: true, escalatedBy: "muni" }));
  await assertFails(updateDoc(r, { reportedAt: daysAgo(900) }));
  await assertFails(updateDoc(r, { imageUrl: "https://x/o/residency_proofs%2Fvictim_1.jpg" }));
  await assertFails(updateDoc(r, { description: "edited" }));
});

test("account deletion happens only on the server: no client archive or profile delete (6.3)", async () => {
  // What older app versions wrote before deleting the profile and sign-in
  // themselves; deleteMyAccount does it now and also blocks the number.
  const archive = { archived: true, archivedReason: "account_deleted", archivedAt: serverTimestamp(),
    status: "archived", reporterName: "Juan Dela Cruz" };
  await assertFails(updateDoc(doc(as("citizen"), REPORT), archive));
  await assertFails(updateDoc(doc(as("muniOther"), REPORT), archive));
  await assertFails(deleteDoc(doc(as("citizen"), "users/citizen")));
  await assertFails(deleteDoc(doc(as("prov"), "users/citizen")));
  await assertFails(deleteDoc(doc(as("muni"), "users/citizen")));
  // A Super Admin keeps the general bypass (as for every collection); the
  // console deletes through deleteUsers.
  await assertSucceeds(deleteDoc(doc(as("super"), "users/citizen")));
});

test("nobody marks their own profile as a test account or reactivates it (D8)", async () => {
  await assertFails(updateDoc(doc(as("citizen"), "users/citizen"), { testAccount: true }));
  await assertFails(updateDoc(doc(as("prov"), "users/citizen"), { testAccount: true }));
  await assertFails(updateDoc(doc(as("prov"), "users/citizen"), { deactivated: true }));
  await assertFails(setDoc(doc(as("fresh"), "users/fresh"), { role: "citizen", testAccount: true }));
  await assertFails(setDoc(doc(as("prov"), "users/fresh"), { role: "citizen", testAccount: true }));
  await env.withSecurityRulesDisabled((ctx) => updateDoc(doc(ctx.firestore(), "users/citizen"), { deactivated: true }));
  await assertFails(updateDoc(doc(as("citizen"), "users/citizen"), { deactivated: deleteField() }));
  // Other profile edits still work.
  await assertSucceeds(updateDoc(doc(as("citizen"), "users/citizen"), { name: "Juan D. Cruz" }));
  await assertSucceeds(setDoc(doc(as("fresh"), "users/fresh"), { role: "citizen", municipality: "Bambang" }));
});

test("deleted_accounts: read by a Super Admin only, written by nobody (6.3)", async () => {
  await env.withSecurityRulesDisabled((ctx) =>
    setDoc(doc(ctx.firestore(), "deleted_accounts/gone"), { blockNumber: true, deletedBy: "self" }));
  await assertSucceeds(getDoc(doc(as("super"), "deleted_accounts/gone")));
  await assertSucceeds(getDocs(collection(as("super"), "deleted_accounts")));
  await assertFails(getDoc(doc(as("prov"), "deleted_accounts/gone")));
  await assertFails(getDoc(doc(as("gone"), "deleted_accounts/gone")));
  await assertFails(setDoc(doc(as("super"), "deleted_accounts/x"), { blockNumber: true }));
  await assertFails(deleteDoc(doc(as("super"), "deleted_accounts/gone")));
  await assertFails(setDoc(doc(as("prov"), "deleted_accounts/x"), { blockNumber: true }));
});

test("an admin cannot move themselves to another town or barangay", async () => {
  await assertFails(updateDoc(doc(as("muni"), "users/muni"), { municipality: "Solano" }));
  await assertFails(updateDoc(doc(as("muni"), "users/muni"), { barangay: "Poblacion" }));
  await assertSucceeds(updateDoc(doc(as("muni"), "users/muni"), { name: "New Name", fcmToken: "t" }));
  // A resident may still change the town on their own profile.
  await assertSucceeds(updateDoc(doc(as("citizen"), "users/citizen"), { municipality: "Solano" }));
});

test("residency cannot be self-certified, on create or by removing the field", async () => {
  await assertFails(setDoc(doc(as("fresh"), "users/fresh"), { role: "citizen", residencyStatus: "certified" }));
  await assertSucceeds(setDoc(doc(as("fresh"), "users/fresh"), { role: "citizen", municipality: "Bambang" }));
  await assertSucceeds(updateDoc(doc(as("fresh"), "users/fresh"), { residencyStatus: "unverified" }));
  await assertFails(updateDoc(doc(as("fresh"), "users/fresh"), { residencyStatus: deleteField() }));
  await assertFails(updateDoc(doc(as("fresh"), "users/fresh"), { residencyStatus: "certified" }));
});

test("no admin can forge an audit log entry", async () => {
  const entry = { action: "role_assigned_direct", targetUid: "someone", at: serverTimestamp() };
  await assertFails(setDoc(doc(as("muni"), "audit_logs/f1"), entry));
  await assertFails(setDoc(doc(as("prov"), "audit_logs/f2"), entry));
  await assertSucceeds(getDocs(collection(as("prov"), "audit_logs")));
});

test("a municipal admin reads only their own town's audit entries, with the page's queries (D7.3)", async () => {
  const { orderBy, limit, getCountFromServer } = require("firebase/firestore");
  await env.withSecurityRulesDisabled(async (ctx) => {
    const db = ctx.firestore();
    await setDoc(doc(db, "users/brgy"), { role: "barangay_admin", municipality: "Bambang", barangay: "Poblacion" });
    await setDoc(doc(db, "audit_logs/bam"), { action: "report_status_changed", municipality: "Bambang", at: Timestamp.now() });
    await setDoc(doc(db, "audit_logs/sol"), { action: "report_status_changed", municipality: "Solano", at: Timestamp.now() });
    await setDoc(doc(db, "audit_logs/prov"), { action: "setting_changed", municipality: null, at: Timestamp.now() });
  });
  const town = (who, m) => query(collection(as(who), "audit_logs"), where("municipality", "==", m), orderBy("at", "desc"), limit(50));
  const snap = await assertSucceeds(getDocs(town("muni", "Bambang")));
  assert.deepEqual(snap.docs.map((d) => d.id), ["bam"]);
  await assertSucceeds(getCountFromServer(query(collection(as("muni"), "audit_logs"), where("municipality", "==", "Bambang"))));
  await assertSucceeds(getDoc(doc(as("muni"), "audit_logs/bam")));
  // Another town, province-wide entries, or an unfiltered listing: refused.
  await assertFails(getDocs(town("muni", "Solano")));
  await assertFails(getDoc(doc(as("muni"), "audit_logs/sol")));
  await assertFails(getDoc(doc(as("muni"), "audit_logs/prov")));
  await assertFails(getDocs(collection(as("muni"), "audit_logs")));
  // Provincial roles read everything; barangay admins and residents nothing.
  const all = await assertSucceeds(getDocs(query(collection(as("prov"), "audit_logs"), orderBy("at", "desc"), limit(50))));
  assert.equal(all.size, 3);
  await assertSucceeds(getDocs(town("prov", null)));
  await assertFails(getDocs(town("brgy", "Bambang")));
  await assertFails(getDocs(town("citizen", "Bambang")));
});

test("no client can edit or delete an audit log entry, not even a super admin (D7.2)", async () => {
  await env.withSecurityRulesDisabled((ctx) => setDoc(doc(ctx.firestore(), "audit_logs/e1"),
    { action: "report_status_changed", municipality: "Bambang", summary: "Changed report r1", at: Timestamp.now() }));
  for (const who of ["super", "prov", "muni"]) {
    await assertFails(updateDoc(doc(as(who), "audit_logs/e1"), { summary: "Nothing happened" }));
    await assertFails(deleteDoc(doc(as(who), "audit_logs/e1")));
    await assertFails(setDoc(doc(as(who), `audit_logs/forged_${who}`), { action: "report_deleted", at: serverTimestamp() }));
  }
  await assertSucceeds(getDoc(doc(as("super"), "audit_logs/e1")));
});

test("the read-only Auditor reads the audit log and SLA targets province-wide, no report, and writes nothing", async () => {
  const { orderBy, limit, collectionGroup } = require("firebase/firestore");
  await env.withSecurityRulesDisabled(async (ctx) => {
    const db = ctx.firestore();
    await setDoc(doc(db, "users/aud"), { role: "auditor", name: "Pia PPDO" });
    await setDoc(doc(db, "audit_logs/a1"), { action: "report_status_changed", municipality: "Bambang", at: Timestamp.now() });
    await setDoc(doc(db, "audit_logs/a2"), { action: "setting_changed", municipality: null, at: Timestamp.now() });
    await setDoc(doc(db, "config/sla"), { hoursByPriority: { critical: 4 } });
    await setDoc(doc(db, "config/hub"), { enabled: false });
    await setDoc(doc(db, "announcements/n1"), { title: "Road closed", municipality: "Bambang" });
    await setDoc(doc(db, "responders/x1"), { name: "BFP Bambang", municipality: "Bambang" });
    await setDoc(doc(db, "sos_alerts/s1"), { uid: "citizen", status: "active", municipality: "Bambang" });
    await setDoc(doc(db, "users/citizen/dataRequests/d1"), { status: "new", type: "access" });
    await setDoc(doc(db, "verificationRequests/v1"),
      { uid: "citizen", status: "pending", municipality: "Bambang", barangay: "Poblacion" });
  });
  const a = as("aud");
  // Reads: the whole audit log and the SLA targets.
  const log = await assertSucceeds(getDocs(query(collection(a, "audit_logs"), orderBy("at", "desc"), limit(50))));
  assert.equal(log.size, 2);
  await assertSucceeds(getDoc(doc(a, "config/sla")));
  // No report document, by any query (round 2: Analytics comes from
  // getAnalyticsSummary, without personal data).
  await assertFails(getDocs(query(collectionGroup(a, "reports"), where("municipality", "==", "Bambang"))));
  await assertFails(getDocs(query(collectionGroup(a, "reports"), where("escalatedToProvince", "==", true))));
  await assertFails(getDocs(collectionGroup(a, "reports")));
  await assertFails(getDoc(doc(a, REPORT)));
  // Nothing else that only admins read: other config, other users' profiles,
  // emergencies (live location), privacy requests, residency requests.
  await assertFails(getDoc(doc(a, "config/hub")));
  await assertFails(getDoc(doc(a, "users/citizen")));
  await assertFails(getDoc(doc(a, "sos_alerts/s1")));
  await assertFails(getDoc(doc(a, "users/citizen/dataRequests/d1")));
  await assertFails(getDoc(doc(a, "verificationRequests/v1")));
  // Writes: none, anywhere an admin could write.
  const stamp = { updatedBy: "aud", updatedAt: serverTimestamp() };
  await assertFails(setDoc(doc(a, "audit_logs/f1"), { action: "audit_exported", at: serverTimestamp() }));
  await assertFails(updateDoc(doc(a, "audit_logs/a1"), { summary: "Nothing happened" }));
  await assertFails(deleteDoc(doc(a, "audit_logs/a1")));
  await assertFails(updateDoc(doc(a, REPORT), { status: "acknowledged", ...stamp }));
  await assertFails(updateDoc(doc(a, REPORT), closeBy("aud")));
  await assertFails(setDoc(doc(a, "announcements/n2"), { title: "Test", municipality: "Bambang", ...stamp }));
  await assertFails(updateDoc(doc(a, "announcements/n1"), { title: "Edited", ...stamp }));
  await assertFails(deleteDoc(doc(a, "announcements/n1")));
  await assertFails(setDoc(doc(a, "responders/x2"), { name: "New", municipality: "Bambang", ...stamp }));
  await assertFails(updateDoc(doc(a, "responders/x1"), { name: "Edited", ...stamp }));
  await assertFails(deleteDoc(doc(a, "responders/x1")));
  await assertFails(setDoc(doc(a, "broadcasts/b1"), { title: "Alert", body: "x", municipality: "Bambang", urgent: false }));
  await assertFails(setDoc(doc(a, "public_settings/transparency"), { floodControlPublic: true, ...stamp }));
  await assertFails(setDoc(doc(a, "config/sla"), { hoursByPriority: { critical: 1 } }));
  await assertFails(updateDoc(doc(a, "users/citizen"), { name: "Renamed" }));
  await assertFails(updateDoc(doc(a, "users/aud"), { role: "super_admin" }));
  await assertFails(setDoc(doc(a, "roleRequests/q1"), {
    status: "pending", nominatedBy: "aud", targetUid: "citizen", requestedRole: "auditor" }));
  await assertFails(updateDoc(doc(a, "verificationRequests/v1"),
    { status: "approved", decidedBy: "aud", decidedAt: serverTimestamp() }));
  await assertFails(updateDoc(doc(a, "users/citizen/dataRequests/d1"),
    { status: "done", handledBy: "aud", handledAt: serverTimestamp() }));
  await assertFails(updateDoc(doc(a, "sos_alerts/s1"), { status: "resolved" }));
  await assertFails(setDoc(doc(a, "demo_meta/m1"), { x: 1 }));
});

test("only a super admin's approval can grant the Auditor role: admins may nominate for it", async () => {
  await assertSucceeds(setDoc(doc(as("prov"), "roleRequests/q2"), {
    status: "pending", nominatedBy: "prov", targetUid: "citizen", requestedRole: "auditor" }));
  await assertFails(updateDoc(doc(as("prov"), "roleRequests/q2"), { status: "approved" }));
  await assertSucceeds(updateDoc(doc(as("super"), "roleRequests/q2"), { status: "approved", decidedBy: "super" }));
});

// ── privacy and inbox tightening (Nov 2026) ────────────────────────────────

test("a resident cannot read other people's reports, solved or not", async () => {
  const { collectionGroup } = require("firebase/firestore");
  await env.withSecurityRulesDisabled((ctx) => setDoc(doc(ctx.firestore(), "users/other/reports/s1"),
    { userId: "other", userPhone: "+639222222222", municipality: "Bambang", status: "solved", reportedAt: Timestamp.now() }));
  const c = as("citizen");
  // The old community-feed query, and a direct read.
  await assertFails(getDocs(query(collectionGroup(c, "reports"),
    where("municipality", "==", "Bambang"), where("status", "==", "solved"))));
  await assertFails(getDoc(doc(c, "users/other/reports/s1")));
  // Their own reports, as the feed now reads them.
  await assertSucceeds(getDocs(collection(c, "users/citizen/reports")));
});

test("only the owner can read or write their notification inbox", async () => {
  await env.withSecurityRulesDisabled((ctx) => setDoc(doc(ctx.firestore(), "users/citizen/notifications/n1"), { title: "t" }));
  await assertFails(setDoc(doc(as("muni"), "users/citizen/notifications/x"), { title: "Fake", body: "Send money" }));
  await assertFails(setDoc(doc(as("prov"), "users/citizen/notifications/y"), { title: "Fake" }));
  await assertFails(getDoc(doc(as("muni"), "users/citizen/notifications/n1")));
  await assertSucceeds(getDoc(doc(as("citizen"), "users/citizen/notifications/n1")));
  await assertSucceeds(updateDoc(doc(as("citizen"), "users/citizen/notifications/n1"), { read: true }));
});

test("PAGASA weather data: any signed-in user reads it, nobody writes it, the cell cache is closed", async () => {
  await env.withSecurityRulesDisabled(async (ctx) => {
    await setDoc(doc(ctx.firestore(), "weather_pagasa/alerts"), { active: [] });
    await setDoc(doc(ctx.firestore(), "weather_pagasa_points/16.38_121.07"), { forecast: {} });
  });
  await assertSucceeds(getDoc(doc(as("citizen"), "weather_pagasa/alerts")));
  await assertFails(getDoc(doc(env.unauthenticatedContext().firestore(), "weather_pagasa/alerts")));
  await assertFails(setDoc(doc(as("prov"), "weather_pagasa/alerts"), { active: [{ title: "Fake warning" }] }));
  await assertFails(setDoc(doc(as("super"), "weather_pagasa/alerts"), { active: [] }));
  await assertFails(getDoc(doc(as("citizen"), "weather_pagasa_points/16.38_121.07")));
  await assertFails(setDoc(doc(as("super"), "weather_pagasa_points/x"), { a: 1 }));
});

test("Hazard Watch data: signed-in users read signals, admins read feed status, nobody writes", async () => {
  await env.withSecurityRulesDisabled(async (ctx) => {
    await setDoc(doc(ctx.firestore(), "hazard_signals/usgs_x"), { source: "usgs" });
    await setDoc(doc(ctx.firestore(), "hazard_feed_status/usgs"), { lastError: null });
  });
  await assertSucceeds(getDoc(doc(as("citizen"), "hazard_signals/usgs_x")));
  await assertFails(getDoc(doc(env.unauthenticatedContext().firestore(), "hazard_signals/usgs_x")));
  await assertFails(setDoc(doc(as("super"), "hazard_signals/fake"), { source: "phivolcs", magnitude: 7.9 }));
  await assertSucceeds(getDoc(doc(as("muni"), "hazard_feed_status/usgs")));
  await assertFails(getDoc(doc(as("citizen"), "hazard_feed_status/usgs")));
  await assertFails(setDoc(doc(as("prov"), "hazard_feed_status/usgs"), { enabled: true }));
});

test("Public settings: signed-in users read, only provincial admins set", async () => {
  const PATH = "public_settings/transparency";
  await assertSucceeds(setDoc(doc(as("prov"), PATH), { floodControlPublic: false }));
  await assertSucceeds(getDoc(doc(as("citizen"), PATH)));
  await assertFails(getDoc(doc(env.unauthenticatedContext().firestore(), PATH)));
  await assertFails(setDoc(doc(as("muni"), PATH), { floodControlPublic: true }));
  await assertFails(setDoc(doc(as("citizen"), PATH), { floodControlPublic: true }));
});

test("config/hub (where reports are sent) is super-admin only; other config stays provincial", async () => {
  await assertFails(setDoc(doc(as("prov"), "config/hub"), { forwardReports: true, hubUrl: "https://evil.example" }));
  await assertSucceeds(setDoc(doc(as("super"), "config/hub"), { forwardReports: false }));
  await assertSucceeds(getDoc(doc(as("prov"), "config/hub")));
  await assertSucceeds(setDoc(doc(as("prov"), "config/sla"), { provisional: true }));
});

test("AI usage counters are server-only", async () => {
  await assertFails(getDoc(doc(as("muni"), "ai_usage/muni_2026-11-23")));
  await assertFails(setDoc(doc(as("super"), "ai_usage/muni_2026-11-23"), { count: 0 }));
});

// ─── Privacy requests console page (apps/web/src/hooks/useDataRequests.ts) ───
// Same shape as the page: a collection-group listing with no orderBy (so no
// index), then an update that records the decision on the request.
test("privacy requests: provincial admin lists every request and records a decision", async () => {
  const { collectionGroup } = require("firebase/firestore");
  await env.withSecurityRulesDisabled((ctx) =>
    setDoc(doc(ctx.firestore(), "users/citizen/dataRequests/q1"), {
      type: "reqAccess", details: "Copy of my data", status: "pending", userId: "citizen", requestedAt: serverTimestamp(),
    }));
  const snap = await assertSucceeds(getDocs(collectionGroup(as("prov"), "dataRequests")));
  assert.equal(snap.size, 1);
  await assertSucceeds(updateDoc(doc(as("prov"), "users/citizen/dataRequests/q1"), {
    status: "completed", responseNote: "Sent by email", handledBy: "prov", handledByName: "DPO", handledAt: serverTimestamp(),
  }));
  // The resident's name for the card comes from their profile.
  await assertSucceeds(getDoc(doc(as("prov"), "users/citizen")));
});

test("privacy requests: a citizen cannot list other residents' requests", async () => {
  const { collectionGroup } = require("firebase/firestore");
  await assertFails(getDocs(collectionGroup(as("citizen"), "dataRequests")));
});

// ─── Actor stamps for the audit log (D7.1) ────────────────────────────────────
// The console stamps updatedBy/updatedAt (handledBy/handledAt, decidedBy/
// decidedAt) and the audit triggers name that admin. Writes without a stamp
// still work; a stamp naming someone else, or a client-chosen time, is refused.

const stamp = (uid) => ({ updatedBy: uid, updatedAt: serverTimestamp() });

test("report updates: an own stamp is accepted, a forged or back-dated one is refused", async () => {
  await assertSucceeds(updateDoc(doc(as("muni"), REPORT), { status: "acknowledged", ...stamp("muni") }));
  await assertSucceeds(updateDoc(doc(as("muni"), REPORT), { assignedResponder: "BFP Bambang", ...stamp("muni") }));
  await assertSucceeds(updateDoc(doc(as("prov"), REPORT), { status: "under_review", ...stamp("prov"), bulkId: "b1", bulkCount: 3 }));
  await assertFails(updateDoc(doc(as("muni"), REPORT), { status: "ongoing", ...stamp("prov") }));
  await assertFails(updateDoc(doc(as("muni"), REPORT), { status: "ongoing", updatedBy: "muni", updatedAt: Timestamp.now() }));
  // A new time on someone else's stamp (here prov's, from the line above) is refused too.
  await assertFails(updateDoc(doc(as("muni"), REPORT), { status: "ongoing", updatedAt: serverTimestamp() }));
  // Report updates are not covered by the super-admin bypass.
  await assertFails(updateDoc(doc(as("super"), REPORT), { status: "ongoing", ...stamp("muni") }));
  // Unstamped updates (older app versions) still work.
  await assertSucceeds(updateDoc(doc(as("muni"), REPORT), { status: "ongoing" }));
});

test("announcements: post, edit and stamp-then-delete with an own stamp; forged stamps refused", async () => {
  const A = "announcements/a1";
  const post = { title: "Road closed", body: "Bridge repair", municipality: "Bambang", urgent: false };
  await assertSucceeds(setDoc(doc(as("muni"), A), { ...post, ...stamp("muni") }));
  await assertFails(setDoc(doc(as("muni"), "announcements/a2"), { ...post, ...stamp("prov") }));
  await assertFails(updateDoc(doc(as("muni"), A), { body: "Open again", ...stamp("prov") }));
  await assertSucceeds(updateDoc(doc(as("prov"), A), stamp("prov")));
  await assertSucceeds(deleteDoc(doc(as("prov"), A)));
  // Unstamped posts (the app) still work.
  await assertSucceeds(setDoc(doc(as("muni"), "announcements/a3"), post));
});

test("responders: add and edit with an own stamp; forged stamps refused", async () => {
  const R = "responders/r1";
  const r = { name: "BFP Bambang", type: "fire", municipality: "Bambang", phone: "0917" };
  await assertSucceeds(setDoc(doc(as("muni"), R), { ...r, ...stamp("muni") }));
  await assertFails(updateDoc(doc(as("muni"), R), { phone: "0918", ...stamp("prov") }));
  await assertSucceeds(updateDoc(doc(as("muni"), R), { phone: "0918", ...stamp("muni") }));
  await assertSucceeds(updateDoc(doc(as("prov"), R), stamp("prov")));
  await assertSucceeds(deleteDoc(doc(as("prov"), R)));
});

test("public settings: the DPWH switch with an own stamp; a forged stamp is refused", async () => {
  const P = "public_settings/transparency";
  await assertSucceeds(setDoc(doc(as("prov"), P), { floodControlPublic: true, ...stamp("prov") }, { merge: true }));
  await assertFails(setDoc(doc(as("prov"), P), { floodControlPublic: false, ...stamp("muni") }, { merge: true }));
  await assertFails(setDoc(doc(as("muni"), P), { floodControlPublic: false, ...stamp("muni") }, { merge: true }));
});

test("privacy requests: the decision must be stamped with the acting admin and the server time", async () => {
  await env.withSecurityRulesDisabled((ctx) =>
    setDoc(doc(ctx.firestore(), "users/citizen/dataRequests/q2"), { type: "reqAccess", status: "pending", userId: "citizen" }));
  const Q = "users/citizen/dataRequests/q2";
  await assertFails(updateDoc(doc(as("prov"), Q), { status: "in_review", handledBy: "muni", handledAt: serverTimestamp() }));
  await assertFails(updateDoc(doc(as("prov"), Q), { status: "in_review", handledBy: "prov", handledAt: Timestamp.now() }));
  await assertSucceeds(updateDoc(doc(as("prov"), Q), { status: "in_review", handledBy: "prov", handledByName: "DPO", handledAt: serverTimestamp() }));
});

test("residency decisions must be stamped with the deciding admin", async () => {
  const V = "verificationRequests/v1";
  await env.withSecurityRulesDisabled((ctx) => setDoc(doc(ctx.firestore(), V),
    { uid: "citizen", status: "pending", municipality: "Bambang", barangay: "Poblacion" }));
  await assertFails(updateDoc(doc(as("muni"), V), { status: "approved", decidedBy: "prov", decidedAt: serverTimestamp() }));
  await assertFails(updateDoc(doc(as("muniOther"), V), { status: "approved", decidedBy: "muniOther", decidedAt: serverTimestamp() }));
  await assertSucceeds(updateDoc(doc(as("muni"), V), { status: "approved", decidedBy: "muni", decidedByName: "Ben", decidedAt: serverTimestamp() }));
});
