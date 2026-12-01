// Copyright (c) 2026 Project Vizcaya Team. All rights reserved.
// One Vizcaya. Use is governed by the LICENSE file at the repository root.

"use strict";

// Integration tests for the D7.1 audit triggers and the console's sign-in and
// export callables, against the Firestore emulator: each admin action writes
// one entry naming the actor (name and role at the time) with a readable
// summary and the server time.

const { test, beforeEach, after } = require("node:test");
const assert = require("node:assert/strict");
const fft = require("firebase-functions-test")({ projectId: "demo-onevizcaya" });
const admin = require("firebase-admin");
const fns = require("../../apps/functions/index.js");

const db = admin.firestore();
const T = (ms) => admin.firestore.Timestamp.fromMillis(ms);
const snap = (data, path) => fft.firestore.makeDocumentSnapshot(data, path);
const change = (b, a, path) => fft.makeChange(snap(b, path), snap(a, path));
const audits = async () => (await db.collection("audit_logs").get()).docs.map((d) => d.data());
const code = (c) => (e) => e.code === c;

beforeEach(async () => {
  for (const c of ["audit_logs", "users"]) {
    const s = await db.collection(c).get();
    await Promise.all(s.docs.map((d) => d.ref.delete()));
  }
  await db.doc("users/prov").set({ role: "provincial_admin", name: "Ana Prov" });
  await db.doc("users/muni").set({ role: "municipal_admin", municipality: "Bambang", name: "Ben Muni" });
  await db.doc("users/citizen").set({ role: "citizen", municipality: "Bambang", name: "Carla Cruz" });
});
after(() => fft.cleanup());

test("a report status change is logged with the stamped admin's name and role", async () => {
  const path = "users/citizen/reports/r1";
  const r = { municipality: "Bambang", category: "Flooding", incidentId: "NV-BAM-20261130-AAAAAA", status: "reported" };
  await fft.wrap(fns.auditReportDisposition)({
    data: change(r, { ...r, status: "acknowledged", updatedBy: "muni", updatedAt: T(Date.now()) }, path),
    params: { userId: "citizen", reportId: "r1" },
  });
  const [e] = await audits();
  assert.equal(e.action, "report_status_changed");
  assert.equal(e.actorName, "Ben Muni");
  assert.equal(e.actorRole, "municipal_admin");
  assert.equal(e.municipality, "Bambang");
  assert.equal(e.incidentId, "NV-BAM-20261130-AAAAAA");
  assert.match(e.summary, /from Reported to Acknowledged · Bambang · Flooding$/);
  assert.ok(e.at, "server time");
});

test("a report filed for a resident is logged once, even when the event is re-delivered", async () => {
  const path = "users/muni/reports/p1";
  await db.doc(path).set({
    userId: "muni", municipality: "Bambang", category: "Flooding", status: "reported",
    reportedAt: T(Date.parse("2026-11-24T01:00:00Z")), onBehalfOf: { name: "Lola Maria", relationship: "neighbour" },
  });
  const run = fft.wrap(fns.onReportCreated);
  for (let i = 0; i < 2; i++) await run({ params: { userId: "muni", reportId: "p1" }, data: await db.doc(path).get() });
  const got = await audits();
  assert.equal(got.length, 1);
  assert.equal(got[0].action, "report_filed_for_resident");
  assert.equal(got[0].actorName, "Ben Muni");
  assert.match(got[0].summary, /^Filed report NV-BAM-20261124-[0-9A-F]{6} for Lola Maria \(neighbour\) · Bambang · Flooding$/);
  await db.recursiveDelete(db.doc(path));
});

test("announcements: a stamped post and a stamp-then-delete name the admin", async () => {
  const path = "announcements/a1";
  const run = fft.wrap(fns.auditAnnouncementChange);
  const a = { title: "Road closed", body: "Bridge repair", municipality: "all", updatedBy: "prov", updatedAt: T(Date.now()) };
  await run({ data: change({}, a, path), params: { announcementId: "a1" } });
  await run({ data: change(a, {}, path), params: { announcementId: "a1" } });
  const got = (await audits()).sort((x, y) => x.action.localeCompare(y.action));
  assert.deepEqual(got.map((x) => x.action), ["announcement_created", "announcement_deleted"]);
  assert.ok(got.every((x) => x.actorName === "Ana Prov" && x.municipality === null));
});

test("a privacy request decision names the DPO and the resident", async () => {
  const path = "users/citizen/dataRequests/q1";
  const q = { type: "reqAccess", typeLabel: "Access my data", status: "pending" };
  await fft.wrap(fns.auditPrivacyRequest)({
    data: change(q, { ...q, status: "in_review", handledBy: "prov", handledAt: T(Date.now()) }, path),
    params: { userId: "citizen", requestId: "q1" },
  });
  const [e] = await audits();
  assert.equal(e.action, "privacy_request_updated");
  assert.equal(e.actorName, "Ana Prov");
  assert.equal(e.summary, "Marked the privacy request \"Access my data\" from Carla Cruz as In review (was New)");
});

test("admin sign-ins are recorded once per sign-in; residents are refused", async () => {
  const run = fft.wrap(fns.recordAdminSignIn);
  const auth = { uid: "muni", token: { auth_time: 1764500000 } };
  assert.deepEqual(await run({ data: {}, auth }), { recorded: true });
  assert.deepEqual(await run({ data: {}, auth }), { recorded: false });
  await assert.rejects(run({ data: {}, auth: { uid: "citizen", token: { auth_time: 1 } } }), code("permission-denied"));
  await assert.rejects(run({ data: {} }), code("unauthenticated"));
  const [e] = await audits();
  assert.equal(e.action, "admin_signed_in");
  assert.equal(e.municipality, "Bambang");
  assert.equal((await audits()).length, 1);
});

test("exports are logged; a municipal admin's export is filed under their town", async () => {
  const run = fft.wrap(fns.logAuditExport);
  await run({ data: { count: 12, filters: "Reports · 1–30 Nov 2026", municipality: "Solano" }, auth: { uid: "muni", token: {} } });
  const [e] = await audits();
  assert.equal(e.action, "audit_exported");
  assert.equal(e.municipality, "Bambang");
  assert.equal(e.summary, "Exported 12 audit log entries to CSV (Reports · 1–30 Nov 2026)");
  await assert.rejects(run({ data: { count: 1 }, auth: { uid: "citizen", token: {} } }), code("permission-denied"));
  await assert.rejects(run({ data: {}, auth: { uid: "prov", token: {} } }), code("invalid-argument"));
});

test("the read-only Auditor's sign-ins and province-wide exports are logged", async () => {
  await db.doc("users/aud").set({ role: "auditor", name: "Pia PPDO" });
  const auth = { uid: "aud", token: { role: "auditor", auth_time: 1764500001 } };
  assert.deepEqual(await fft.wrap(fns.recordAdminSignIn)({ data: {}, auth }), { recorded: true });
  await fft.wrap(fns.logAuditExport)({ data: { count: 3, filters: "all entries", municipality: null }, auth });
  const got = await audits();
  assert.deepEqual(got.map((e) => e.action).sort(), ["admin_signed_in", "audit_exported"]);
  for (const e of got) {
    assert.equal(e.actorName, "Pia PPDO");
    assert.equal(e.actorRole, "auditor");
    assert.equal(e.municipality, null);
  }
});
