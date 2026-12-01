// Copyright (c) 2026 Project Vizcaya Team. All rights reserved.
// One Vizcaya. Use is governed by the LICENSE file at the repository root.

"use strict";

// Integration tests for the decideAlertDraft callable (P1, PDRRMO §2) against
// the Firestore emulator: real transactions and documents, no mocks of
// Firestore. It is the only path by which an automated weather alert reaches
// the public, so its gate is tested end to end here.

const { test, before, beforeEach, after } = require("node:test");
const assert = require("node:assert/strict");

// Must be initialised before requiring the functions so the Admin SDK binds to
// the emulator project (FIRESTORE_EMULATOR_HOST is set by emulators:exec).
const fft = require("firebase-functions-test")({ projectId: "demo-onevizcaya" });
const admin = require("firebase-admin");
const fns = require("../../apps/functions/index.js");

const decide = fft.wrap(fns.decideAlertDraft);
const db = admin.firestore();

// "Approval needed" pushes are recorded instead of sent.
let pushes = [];
const { Messaging } = require("firebase-admin/messaging");
Messaging.prototype.sendEachForMulticast = async function (msg) {
  pushes.push(msg);
  return { responses: msg.tokens.map(() => ({ success: true })) };
};

const USERS = {
  prov: { role: "provincial_admin" },
  muni: { role: "municipal_admin", municipality: "Bambang" },
  muniOther: { role: "municipal_admin", municipality: "Solano" },
  citizen: { role: "citizen", municipality: "Bambang" },
};
const call = (uid, data) => decide({ data, auth: uid ? { uid, token: {} } : undefined });

async function clear() {
  for (const c of ["alert_drafts", "broadcasts", "audit_logs", "users"]) {
    const snap = await db.collection(c).get();
    await Promise.all(snap.docs.map((d) => d.ref.delete()));
  }
}

async function seedDraft(id, extra = {}) {
  await db.collection("alert_drafts").doc(id).set({
    title: "🌀 Severe winds expected — Bambang",
    body: "Wind gusts up to about 95 km/h are expected.",
    municipality: "Bambang",
    urgent: true,
    type: "weather",
    source: "windyWindWatch",
    status: "pending",
    expiresAt: admin.firestore.Timestamp.fromMillis(Date.now() + 3600e3),
    ...extra,
  });
}

const broadcasts = async () => (await db.collection("broadcasts").get()).docs.map((d) => d.data());
const audits = async () => (await db.collection("audit_logs").get()).docs.map((d) => d.data());

before(async () => { await clear(); });
beforeEach(async () => {
  pushes = [];
  await clear();
  await Promise.all(Object.entries(USERS).map(([uid, u]) => db.collection("users").doc(uid).set(u)));
});
after(() => fft.cleanup());

const rejectsWith = (code) => (e) => e.code === code;

test("the town's admin approves: broadcast created with approvedBy, draft decided, audited", async () => {
  await seedDraft("d1");
  const r = await call("muni", { draftId: "d1", decision: "approve" });
  assert.equal(r.status, "approved");

  const [b] = await broadcasts();
  assert.equal(b.scope, "Bambang");
  assert.equal(b.urgent, true);
  assert.equal(b.approvedBy, "muni");
  assert.equal(b.draftId, "d1");

  const d = (await db.collection("alert_drafts").doc("d1").get()).data();
  assert.equal(d.status, "approved");
  assert.equal(d.decidedBy, "muni");
  assert.equal(d.broadcastId, r.broadcastId);

  const [a] = await audits();
  assert.equal(a.action, "alert_draft_approved");
  assert.equal(a.decidedBy, "muni");
  assert.equal(a.actorUid, "muni");
  assert.equal(a.actorRole, "municipal_admin");
  assert.equal(a.targetType, "alert_draft");
  assert.equal(a.targetId, "d1");
  assert.equal(a.broadcastId, r.broadcastId);
  assert.ok(a.at instanceof admin.firestore.Timestamp, "server time");
  assert.match(a.summary, /^Approved and sent an urgent automated alert to Bambang/);
});

test("a provincial admin may approve any town's draft", async () => {
  await seedDraft("d1");
  await call("prov", { draftId: "d1", decision: "approve" });
  assert.equal((await broadcasts()).length, 1);
});

test("another town's admin is refused and nothing is sent", async () => {
  await seedDraft("d1");
  await assert.rejects(call("muniOther", { draftId: "d1", decision: "approve" }), rejectsWith("permission-denied"));
  assert.equal((await broadcasts()).length, 0);
  assert.equal((await db.collection("alert_drafts").doc("d1").get()).data().status, "pending");
});

test("a citizen is refused", async () => {
  await seedDraft("d1");
  await assert.rejects(call("citizen", { draftId: "d1", decision: "approve" }), rejectsWith("permission-denied"));
  assert.equal((await broadcasts()).length, 0);
});

test("unauthenticated callers are refused", async () => {
  await seedDraft("d1");
  await assert.rejects(call(null, { draftId: "d1", decision: "approve" }), rejectsWith("unauthenticated"));
});

test("a draft can be decided only once", async () => {
  await seedDraft("d1");
  await call("muni", { draftId: "d1", decision: "approve" });
  await assert.rejects(call("prov", { draftId: "d1", decision: "approve" }), rejectsWith("failed-precondition"));
  assert.equal((await broadcasts()).length, 1, "no second broadcast");
});

test("an expired draft cannot be approved (a stale weather alert must not go out late)", async () => {
  await seedDraft("d1", { expiresAt: admin.firestore.Timestamp.fromMillis(Date.now() - 1000) });
  await assert.rejects(call("muni", { draftId: "d1", decision: "approve" }), rejectsWith("failed-precondition"));
  assert.equal((await broadcasts()).length, 0);
});

test("rejection sends nothing, records the note, and is audited", async () => {
  await seedDraft("d1");
  await call("muni", { draftId: "d1", decision: "reject", note: "Gusts already easing per MDRRMO." });
  assert.equal((await broadcasts()).length, 0);
  const d = (await db.collection("alert_drafts").doc("d1").get()).data();
  assert.equal(d.status, "rejected");
  assert.equal(d.note, "Gusts already easing per MDRRMO.");
  const [a] = await audits();
  assert.equal(a.action, "alert_draft_rejected");
  assert.match(a.summary, /^Rejected .*Gusts already easing/);
});

test("invalid input is refused", async () => {
  await assert.rejects(call("muni", { draftId: "d1", decision: "send" }), rejectsWith("invalid-argument"));
  await assert.rejects(call("muni", { decision: "approve" }), rejectsWith("invalid-argument"));
  await assert.rejects(call("muni", { draftId: "missing", decision: "approve" }), rejectsWith("not-found"));
});

// ── second approver for admin alerts (P2) ──────────────────────────────────

const propose = fft.wrap(fns.proposeAdminAlert);
const proposeAs = (uid, data) => propose({ data, auth: { uid, token: {} } });
const drafts = async () => (await db.collection("alert_drafts").get()).docs;

test("an urgent town alert waits for a second admin, then goes out", async () => {
  await db.doc("users/muni2").set({ role: "municipal_admin", municipality: "Bambang" });
  const { draftId } = await proposeAs("muni",
    { title: "Evacuate Purok 3", body: "River rising fast; go to the school.", urgent: true, municipality: "Bambang" });
  assert.equal((await broadcasts()).length, 0, "nothing sent on one person's say-so");
  const d = (await db.doc(`alert_drafts/${draftId}`).get()).data();
  assert.equal(d.requestedBy, "muni");
  assert.equal(d.status, "pending");

  await assert.rejects(call("muni", { draftId, decision: "approve" }), rejectsWith("permission-denied"));
  await assert.rejects(call("muniOther", { draftId, decision: "approve" }), rejectsWith("permission-denied"));
  await call("muni2", { draftId, decision: "approve" });

  const [b] = await broadcasts();
  assert.equal(b.scope, "Bambang");
  assert.equal(b.urgent, true);
  assert.equal(b.sentBy, "muni");
  assert.equal(b.approvedBy, "muni2");
  const actions = (await audits()).map((a) => a.action).sort();
  assert.deepEqual(actions, ["admin_alert_proposed", "alert_draft_approved"]);
});

test("a province-wide alert needs a second PROVINCIAL admin and goes out with scope 'all'", async () => {
  await db.doc("users/prov2").set({ role: "provincial_admin" });
  const { draftId } = await proposeAs("prov", { title: "Typhoon signal no. 2", body: "Prepare and stay indoors.", urgent: false });
  await assert.rejects(call("muni", { draftId, decision: "approve" }), rejectsWith("permission-denied"));
  await assert.rejects(call("prov", { draftId, decision: "approve" }), rejectsWith("permission-denied"));
  await call("prov2", { draftId, decision: "approve" });
  const [b] = await broadcasts();
  assert.equal(b.scope, "all");
});

test("the proposer can withdraw their own alert", async () => {
  await db.doc("users/muni2").set({ role: "municipal_admin", municipality: "Bambang" });
  const { draftId } = await proposeAs("muni", { title: "Test alert", body: "Sent by mistake.", urgent: true, municipality: "Bambang" });
  await call("muni", { draftId, decision: "reject", note: "Sent by mistake" });
  assert.equal((await db.doc(`alert_drafts/${draftId}`).get()).data().status, "rejected");
  assert.equal((await broadcasts()).length, 0);
});

test("proposals are scope-checked and only for alerts that need approval", async () => {
  await assert.rejects(proposeAs("muni", { title: "Hello all", body: "Province-wide please.", urgent: false }),
    rejectsWith("permission-denied"));
  await assert.rejects(proposeAs("muni", { title: "Solano alert", body: "Not my town.", urgent: true, municipality: "Solano" }),
    rejectsWith("permission-denied"));
  await assert.rejects(proposeAs("citizen", { title: "Fake alert", body: "Not an admin.", urgent: true, municipality: "Bambang" }),
    rejectsWith("permission-denied"));
  await assert.rejects(proposeAs("muni", { title: "Routine", body: "Water interruption.", urgent: false, municipality: "Bambang" }),
    rejectsWith("invalid-argument"));
  assert.equal((await drafts()).length, 0);
});

// ── decision 8: the second approver for a municipal urgent alert ───────────

const escalate = fft.wrap(fns.escalateAlertDraft);
const escalateAs = (uid, data) => escalate({ data, auth: { uid, token: {} } });
const urgentBambang = { title: "Evacuate Purok 3", body: "River rising fast; go to the school.", urgent: true, municipality: "Bambang" };
const NOTE = "No other Bambang admin reachable; typhoon signal 3";
const pushedTo = () => pushes.flatMap((m) => m.tokens).sort();

test("a provincial admin cannot approve a municipal admin's alert that was not passed to the province", async () => {
  await db.doc("users/muni2").set({ role: "municipal_admin", municipality: "Bambang", fcmToken: "tok-muni2" });
  await db.doc("users/prov").set({ ...USERS.prov, fcmToken: "tok-prov" });
  const r = await proposeAs("muni", urgentBambang);
  assert.equal(r.approvers, 1);
  assert.deepEqual(pushedTo(), ["tok-muni2"], "only the other Bambang admin is asked");
  await assert.rejects(call("prov", { draftId: r.draftId, decision: "approve" }), rejectsWith("permission-denied"));
  assert.equal((await broadcasts()).length, 0);
});

// The draft waited this long for a town admin (round 2: 5 minutes).
const age = (draftId, ms) => db.doc(`alert_drafts/${draftId}`)
  .update({ createdAt: admin.firestore.Timestamp.fromMillis(Date.now() - ms) });
const tooEarly = (e) => e.code === "failed-precondition" && e.details.reason === "too_early" && e.details.waitMs > 0;

test("no other admin in town: the alert is drafted, and the province can be asked once it has waited 5 minutes", async () => {
  await db.doc("users/prov").set({ ...USERS.prov, fcmToken: "tok-prov" });
  const r = await proposeAs("muni", urgentBambang);
  assert.equal(r.approvers, 0);
  assert.equal(r.escalateAfterMs, 5 * 60e3);
  assert.deepEqual(pushedTo(), [], "nobody can approve it yet");
  await assert.rejects(call("prov", { draftId: r.draftId, decision: "approve" }), rejectsWith("permission-denied"));
  await assert.rejects(escalateAs("muni", { draftId: r.draftId, note: NOTE }), tooEarly);
  await age(r.draftId, 4 * 60e3);
  await assert.rejects(escalateAs("muni", { draftId: r.draftId, note: NOTE }), tooEarly);

  await age(r.draftId, 5 * 60e3 + 1000);
  await escalateAs("muni", { draftId: r.draftId, note: NOTE });
  assert.deepEqual(pushedTo(), ["tok-prov"]);
  const d = (await db.doc(`alert_drafts/${r.draftId}`).get()).data();
  assert.equal(d.escalatedToProvince, true);
  assert.equal(d.cantWait, false);
  const esc = (await audits()).find((a) => a.action === "alert_draft_escalated");
  assert.equal(esc.cantWait, false);
  assert.match(esc.summary, /no other Bambang admin has acted on it/);
  await call("prov", { draftId: r.draftId, decision: "approve" });
  assert.equal((await broadcasts()).length, 1);
});

test("a provincial admin may still reject a town alert it can't approve yet", async () => {
  await db.doc("users/muni2").set({ role: "municipal_admin", municipality: "Bambang" });
  const { draftId } = await proposeAs("muni", urgentBambang);
  await call("prov", { draftId, decision: "reject", note: "Not an emergency" });
  assert.equal((await db.doc(`alert_drafts/${draftId}`).get()).data().status, "rejected");
  assert.equal((await broadcasts()).length, 0);
});

test("can't wait: asked the province at once with the reason; a provincial admin approves, every step audited", async () => {
  await db.doc("users/prov").set({ ...USERS.prov, name: "PDRRMO Officer", fcmToken: "tok-prov" });
  // Without "can't wait", the province can't be asked from the start.
  await assert.rejects(proposeAs("muni", { ...urgentBambang, escalationNote: NOTE }), tooEarly);
  assert.equal((await drafts()).length, 0);

  const r = await proposeAs("muni", { ...urgentBambang, escalationNote: `  ${NOTE} `, cantWait: true });
  assert.equal(r.escalatedToProvince, true);
  const d = (await db.doc(`alert_drafts/${r.draftId}`).get()).data();
  assert.equal(d.escalatedToProvince, true);
  assert.equal(d.escalationNote, NOTE);
  assert.equal(d.cantWait, true);
  assert.equal(d.escalatedBy, "muni");
  assert.equal(d.requestedByRole, "municipal_admin");
  assert.deepEqual(pushedTo(), ["tok-prov"]);
  assert.match(pushes[0].notification.body, /typhoon signal 3/);

  await assert.rejects(call("muni", { draftId: r.draftId, decision: "approve" }), rejectsWith("permission-denied"),
    "still never their own");
  await call("prov", { draftId: r.draftId, decision: "approve" });
  const [b] = await broadcasts();
  assert.equal(b.urgent, true);
  assert.equal(b.approvedBy, "prov");

  const log = await audits();
  assert.deepEqual(log.map((a) => a.action).sort(),
    ["admin_alert_proposed", "alert_draft_approved", "alert_draft_escalated"]);
  for (const a of log) {
    assert.ok(a.at instanceof admin.firestore.Timestamp);
    assert.equal(a.targetType, "alert_draft");
    assert.equal(a.targetId, r.draftId);
  }
  const esc = log.find((a) => a.action === "alert_draft_escalated");
  assert.match(esc.summary, /typhoon signal 3/);
  assert.match(esc.summary, /can't wait/);
  assert.equal(esc.cantWait, true);
  assert.equal(esc.after.cantWait, true);
  assert.equal(log.find((a) => a.action === "alert_draft_approved").actorName, "PDRRMO Officer");
});

test("a reason is required to ask the province at once", async () => {
  await assert.rejects(proposeAs("muni", { ...urgentBambang, escalationNote: "  ", cantWait: true }),
    (e) => e.code === "invalid-argument" && /why it can't wait/.test(e.message));
  assert.equal((await drafts()).length, 0);
});

test("nobody at all to approve: a plain refusal", async () => {
  await db.doc("users/prov").delete();
  await assert.rejects(proposeAs("muni", urgentBambang), (e) =>
    e.code === "failed-precondition" && e.details.canEscalate === false &&
    e.message === "No other admin is available to approve this alert.");
  await assert.rejects(proposeAs("muni", { ...urgentBambang, escalationNote: NOTE, cantWait: true }), (e) =>
    e.code === "failed-precondition" && e.details.reason === "no_second_admin");
  // A province-wide alert with no second provincial admin is refused the same way.
  await db.doc("users/prov").set(USERS.prov);
  await assert.rejects(proposeAs("prov", { title: "Signal 2", body: "Prepare.", urgent: false }), (e) =>
    e.code === "failed-precondition" && e.message === "No other admin is available to approve this alert.");
  assert.equal((await drafts()).length, 0);
});

test("a pending alert no town admin acted on: the requester asks the province, then a provincial admin approves", async () => {
  await db.doc("users/muni2").set({ role: "municipal_admin", municipality: "Bambang", fcmToken: "tok-muni2" });
  await db.doc("users/prov").set({ ...USERS.prov, fcmToken: "tok-prov" });
  const { draftId } = await proposeAs("muni", urgentBambang);
  pushes = [];

  await assert.rejects(escalateAs("muni2", { draftId, note: NOTE, cantWait: true }), rejectsWith("permission-denied"),
    "only the requester");
  await assert.rejects(escalateAs("muni", { draftId, note: NOTE }), tooEarly, "the other Bambang admin has 5 minutes");
  await assert.rejects(escalateAs("muni", { draftId, note: "", cantWait: true }), rejectsWith("invalid-argument"));
  const r = await escalateAs("muni", { draftId, note: NOTE, cantWait: true });
  assert.equal(r.escalatedToProvince, true);
  assert.deepEqual(pushedTo(), ["tok-prov"]);
  assert.equal((await db.doc(`alert_drafts/${draftId}`).get()).data().cantWait, true);
  await assert.rejects(escalateAs("muni", { draftId, note: NOTE, cantWait: true }), rejectsWith("failed-precondition"),
    "only once");

  await call("prov", { draftId, decision: "approve" });
  assert.equal((await broadcasts()).length, 1);
  assert.deepEqual((await audits()).map((a) => a.action).sort(),
    ["admin_alert_proposed", "alert_draft_approved", "alert_draft_escalated"]);
});

test("a provincial admin's town alert keeps the existing rule (another provincial or a town admin)", async () => {
  await db.doc("users/super").set({ role: "super_admin" });
  const { draftId } = await proposeAs("super", urgentBambang);
  await assert.rejects(escalateAs("super", { draftId, note: NOTE }), rejectsWith("failed-precondition"));
  await call("prov", { draftId, decision: "approve" });
  assert.equal((await broadcasts()).length, 1);
});
