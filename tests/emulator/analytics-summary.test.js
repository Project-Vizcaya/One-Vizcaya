// Copyright (c) 2026 Project Vizcaya Team. All rights reserved.
// One Vizcaya. Use is governed by the LICENSE file at the repository root.

"use strict";

// getAnalyticsSummary against the Firestore emulator (round 2): the read-only
// Auditor gets the Analytics page's figures from the server, for the same
// reports the page would show, with no personal data; residents are refused
// and town admins see only their town. (That an auditor can read no report
// document itself is in rules.test.js.)

const { test, beforeEach, after } = require("node:test");
const assert = require("node:assert/strict");
const fft = require("firebase-functions-test")({ projectId: "demo-onevizcaya" });
const admin = require("firebase-admin");
const fns = require("../../apps/functions/index.js");

const db = admin.firestore();
const T = admin.firestore.Timestamp;
const hoursAgo = (h) => T.fromMillis(Date.now() - h * 3600e3);
const summary = (uid, data = {}) =>
  fft.wrap(fns.getAnalyticsSummary)({ data, auth: uid ? { uid, token: {} } : undefined });
const code = (c) => (e) => e.code === c;

const REPORTER = {
  userId: "res", userName: "Juan Dela Cruz", userPhone: "+639171234567", description: "Flood near my house",
  location: "Purok 3, Poblacion", latitude: 16.38712, longitude: 121.10945, imageUrl: "https://example.test/p.jpg",
};

// Leaves nothing behind for the other test files (escalation.test.js counts
// every overdue report).
async function wipe() {
  const reps = await db.collectionGroup("reports").get();
  await Promise.all(reps.docs.map((d) => d.ref.delete()));
  const users = await db.collection("users").get();
  await Promise.all(users.docs.map((d) => d.ref.delete()));
  await db.doc("config/sla").delete();
}

beforeEach(async () => {
  await wipe();
  await db.doc("users/aud").set({ role: "auditor", name: "Pia PPDO" });
  await db.doc("users/muni").set({ role: "municipal_admin", municipality: "Bambang" });
  await db.doc("users/res").set({ role: "citizen", municipality: "Bambang" });
  await db.doc("users/res/reports/r1").set({ ...REPORTER, municipality: "Bambang", category: "Flood", priority: "critical",
    status: "reported", reportedAt: hoursAgo(3), escalatedToProvince: true });
  await db.doc("users/res/reports/r2").set({ ...REPORTER, municipality: "Bambang", category: "Road", priority: "low",
    status: "solved", reportedAt: hoursAgo(30), acknowledgedAt: hoursAgo(29), resolvedAt: hoursAgo(20),
    assignedResponder: "MEO Bambang", escalatedToProvince: false });
  await db.doc("users/res/reports/r3").set({ ...REPORTER, municipality: "Solano", category: "Flood", priority: "high",
    status: "ongoing", reportedAt: hoursAgo(1), assignedResponder: "BFP Solano", escalatedToProvince: true });
});
after(async () => {
  await wipe();
  fft.cleanup();
});

test("the auditor gets the province view: the reports escalated to the Province, as counts only", async () => {
  const s = await summary("aud");
  assert.deepEqual([s.total, s.criticalOpen, s.ongoing, s.resolved, s.unassigned, s.overdue], [2, 1, 1, 0, 1, 1]);
  assert.deepEqual(s.byCategory, { Flood: 2 });
  assert.deepEqual(s.byMunicipality, { Bambang: 1, Solano: 1 });
  assert.deepEqual(s.byStatus, { reported: 1, ongoing: 1 });
  assert.equal(Object.values(s.daily).reduce((a, b) => a + b, 0), 2);
  assert.ok(s.generatedAt);
  // Nothing personal: no name, phone, uid, description, place, position or photo.
  const json = JSON.stringify(s);
  for (const v of ["Juan", "+63917", "\"res\"", "Flood near", "Purok 3", "16.38", "121.10", "example.test", "MEO Bambang"]) {
    assert.equal(json.includes(v), false, v);
  }
});

test("a town: every report of that town, with response times and the Province's SLA targets", async () => {
  await db.doc("config/sla").set({ hoursByPriority: { critical: 4 }, provisional: false });
  const s = await summary("aud", { municipality: "Bambang" });
  assert.deepEqual([s.total, s.criticalOpen, s.resolved, s.overdue], [2, 1, 1, 0]);
  assert.deepEqual(s.timeline.response, { median: 1, mean: 1, n: 1 });
  assert.deepEqual(s.timeline.resolution, { median: 10, mean: 10, n: 1 });
  assert.equal(s.timeline.referral, null);
});

test("a municipal admin sees only their own town", async () => {
  assert.equal((await summary("muni")).total, 2);
  await assert.rejects(summary("muni", { municipality: "Solano" }), code("permission-denied"));
});

test("residents and signed-out callers are refused", async () => {
  await assert.rejects(summary("res"), code("permission-denied"));
  await assert.rejects(summary("res", { municipality: "Bambang" }), code("permission-denied"));
  await assert.rejects(summary(null), code("unauthenticated"));
});
