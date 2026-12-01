// Copyright (c) 2026 Project Vizcaya Team. All rights reserved.
// One Vizcaya. Use is governed by the LICENSE file at the repository root.

"use strict";

// Integration test for the SOS triggers (P0) against the Firestore emulator:
// onSosAlertCreated audits sos_opened and shows staff the resident's earlier
// closures; onSosAlertUpdated pushes "sos_closed" to the resident when staff
// close the SOS, keeps the resident's record of false alarms and misuse
// (sos_history), and audits every closure. FCM is replaced by a stub.

const { test, beforeEach, after } = require("node:test");
const assert = require("node:assert/strict");
const fft = require("firebase-functions-test")({ projectId: "demo-onevizcaya" });
const admin = require("firebase-admin");
const fns = require("../../apps/functions/index.js");
const { NOTICES } = require("../../apps/functions/lib/sos.js");

const db = admin.firestore();
const PATH = "sos_alerts/s1";
let sent;
const { Messaging } = require("firebase-admin/messaging");
Messaging.prototype.send = async function (msg) { sent.push(msg); return "id"; };
Messaging.prototype.sendEachForMulticast = async function (msg) {
  sent.push(msg);
  return { responses: msg.tokens.map(() => ({ success: true })) };
};

const open = { uid: "res", name: "Juan Dela Cruz", municipality: "Bambang", barangay: "Poblacion", status: "active", tracking: true };

beforeEach(async () => {
  sent = [];
  for (const c of ["users", "audit_logs", "sos_alerts", "sos_rate", "sos_history"]) {
    const snap = await db.collection(c).get();
    await Promise.all(snap.docs.map((d) => d.ref.delete()));
  }
  await db.doc("users/res").set({ name: "Juan Dela Cruz", role: "citizen", municipality: "Bambang", fcmToken: "tok-res" });
  await db.doc("users/adm").set({ name: "Ana Reyes", role: "municipal_admin", municipality: "Bambang", fcmToken: "tok-adm" });
});
after(() => fft.cleanup());

const update = (before, afterData, id) => fft.wrap(fns.onSosAlertUpdated)({
  ...(id ? { id } : {}),
  data: fft.makeChange(
    fft.firestore.makeDocumentSnapshot(before, PATH),
    fft.firestore.makeDocumentSnapshot(afterData, PATH)),
  params: { alertId: "s1" },
});
const audits = async () => (await db.collection("audit_logs").get()).docs.map((d) => d.data());
const history = async () => (await db.doc("sos_history/res").get()).data();
const create = async (data) => {
  await db.doc(PATH).set(data);
  await fft.wrap(fns.onSosAlertCreated)({ data: await db.doc(PATH).get(), params: { alertId: "s1" } });
  return (await db.doc(PATH).get()).data();
};
const close = (reason) => ({ ...open, status: "resolved", tracking: false, closureReason: reason, closedBy: "adm", disposition: reason, resolvedBy: "adm" });

test("a new SOS is audited as sos_opened, attributed to the resident", async () => {
  await db.doc(PATH).set(open);
  await fft.wrap(fns.onSosAlertCreated)({ data: await db.doc(PATH).get(), params: { alertId: "s1" } });
  const [a] = await audits();
  assert.equal(a.action, "sos_opened");
  assert.equal(a.actorUid, "res");
  assert.equal(a.actorName, "Juan Dela Cruz");
  assert.equal(a.targetType, "sos");
  assert.equal(a.targetId, "s1");
  assert.equal(a.municipality, "Bambang");
  assert.equal(a.summary, "Juan Dela Cruz sent an SOS from Brgy. Poblacion, Bambang.");
  assert.ok(a.at);
  // Responders are still alerted.
  assert.deepEqual(sent[0].tokens, ["tok-adm"]);
});

test("a staff close pushes sos_closed to the resident and audits who, when and why", async () => {
  await update(open, close("resolved"));
  assert.equal(sent.length, 1);
  assert.equal(sent[0].token, "tok-res");
  assert.deepEqual(sent[0].data, { type: "sos_closed", sosId: "s1", closureReason: "resolved", click_action: "FLUTTER_NOTIFICATION_CLICK" });
  assert.match(sent[0].notification.body, /marked resolved/);
  const [a] = await audits();
  assert.equal(a.action, "sos_closed");
  assert.equal(a.actorUid, "adm");
  assert.equal(a.actorName, "Ana Reyes");
  assert.equal(a.actorRole, "municipal_admin");
  assert.deepEqual(a.before, { status: "active" });
  assert.deepEqual(a.after, { status: "resolved" });
  assert.equal(a.residentUid, "res");
  assert.equal(a.summary, "Ana Reyes closed the SOS from Juan Dela Cruz (Brgy. Poblacion, Bambang) as resolved.");
  assert.ok(a.at);
});

test("a false-alarm close gets the calm notice and goes on the resident's record", async () => {
  await update({ ...open, status: "dispatched" }, close("false_alarm"));
  assert.deepEqual([sent[0].notification.title, sent[0].notification.body], NOTICES.false_alarm);
  assert.equal(sent[0].data.closureReason, "false_alarm");
  const h = await history();
  assert.equal(h.falseAlarmCount, 1);
  assert.equal(h.abuseCount, 0);
  assert.ok(h.lastFalseAlarmAt);
  assert.equal(h.lastSosId, "s1");
  const [a] = await audits();
  assert.deepEqual(a.after, { status: "false_alarm" });
  assert.equal(a.falseAlarmCount, 1);
  // The profile is not where it is kept (the resident can edit their profile).
  assert.equal((await db.doc("users/res").get()).data().sosAbuseCount, undefined);
});

test("a misuse close warns, and a repeat says the LGU may contact them; counts are audited", async () => {
  await update(open, close("abuse"));
  assert.equal(sent[0].notification.body, NOTICES.abuse[1]);
  assert.equal((await history()).abuseCount, 1);
  await update(open, close("abuse"));
  assert.equal(sent[1].notification.body, NOTICES.abuse_repeat[1]);
  const h = await history();
  assert.equal(h.abuseCount, 2);
  assert.ok(h.lastAbuseAt);
  const last = (await audits()).find((a) => a.abuseCount === 2);
  assert.deepEqual(last.after, { status: "abuse" });
});

test("a retried delivery of the same closure is counted once", async () => {
  await update(open, close("false_alarm"), "evt-1");
  await update(open, close("false_alarm"), "evt-1");
  assert.equal((await history()).falseAlarmCount, 1);
});

test("a resolved close adds nothing to the resident's record", async () => {
  await update(open, close("resolved"));
  assert.equal(await history(), undefined);
});

test("a new SOS shows staff the earlier closures; false alarms alone don't flag it", async () => {
  await db.doc("sos_history/res").set({ falseAlarmCount: 2, abuseCount: 0, lastFalseAlarmAt: admin.firestore.Timestamp.now() });
  const d = await create(open);
  assert.equal(d.priorClosures.falseAlarmCount, 2);
  assert.equal(d.priorClosures.abuseCount, 0);
  assert.ok(d.priorClosures.lastFalseAlarmAt);
  assert.equal(d.flagged, undefined);
  assert.equal(d.status, "active");
  assert.equal(sent[0].notification.title, "🚨 EMERGENCY SOS");
});

test("repeated misuse flags a new SOS for a call-back; it is still alerted to responders at once", async () => {
  await db.doc("sos_history/res").set({ falseAlarmCount: 0, abuseCount: 2 });
  const d = await create(open);
  assert.equal(d.flagged, true);
  assert.equal(d.flagReason, "2 earlier SOS closed as misuse");
  assert.equal(d.priorClosures.abuseCount, 2);
  assert.equal(d.status, "active");
  assert.deepEqual(sent[0].tokens, ["tok-adm"]);
  assert.match((await audits())[0].summary, /Flagged: 2 earlier SOS closed as misuse/);
});

test("a resident with no earlier closures gets no record on the beacon", async () => {
  const d = await create(open);
  assert.equal(d.priorClosures, undefined);
  assert.equal(d.flagged, undefined);
});

test("the mobile admin's older close (disposition only) is handled the same way", async () => {
  await update(open, { ...open, status: "resolved", disposition: "false_alarm", resolvedBy: "adm" });
  assert.equal(sent[0].data.closureReason, "false_alarm");
  assert.equal((await audits())[0].actorUid, "adm");
});

test("\"I'm safe now\" is audited as the resident's own closure, with no push", async () => {
  await update(open, { ...open, status: "cancelled", tracking: false });
  assert.equal(sent.length, 0);
  const [a] = await audits();
  assert.equal(a.action, "sos_closed");
  assert.equal(a.actorUid, "res");
  assert.equal(a.source, "app");
  assert.deepEqual(a.after, { status: "cancelled" });
});

test("location updates and dispatch write nothing and push nothing", async () => {
  await update(open, { ...open, lat: 16.4 });
  await update(open, { ...open, status: "dispatched" });
  assert.equal(sent.length, 0);
  assert.equal((await audits()).length, 0);
});

test("a resident without a device token still gets the closure audited", async () => {
  await db.doc("users/res").update({ fcmToken: admin.firestore.FieldValue.delete() });
  await update(open, close("resolved"));
  assert.equal(sent.length, 0);
  assert.equal((await audits()).length, 1);
});

// ── sos_history retention (decisions round 2) ─────────────────────────────
const DAY = 24 * 3600e3;
const near = (ts, ms) => assert.ok(Math.abs(ts.toMillis() - ms) < DAY, `${ts.toDate().toISOString()} ≈ ${new Date(ms).toISOString()}`);
const in24Months = () => { const d = new Date(); d.setMonth(d.getMonth() + 24); return d.getTime(); };

test("the resident's record expires 24 months after their last SOS event", async () => {
  await update(open, close("false_alarm"));
  near((await history()).expireAt, in24Months());

  // A new SOS moves the date on; it creates no record for anyone without one.
  await db.doc("sos_history/res").update({ expireAt: admin.firestore.Timestamp.fromMillis(Date.now() + DAY) });
  await create(open);
  near((await history()).expireAt, in24Months());
  await db.doc("sos_history/res").delete();
  await create(open);
  assert.equal(await history(), undefined);
});

test("the daily job deletes expired records only, also of deleted accounts", async () => {
  const T = admin.firestore.Timestamp;
  const ago = (m) => { const d = new Date(); d.setMonth(d.getMonth() - m); return T.fromDate(d); };
  await db.doc("sos_history/expired").set({ falseAlarmCount: 1, abuseCount: 0, expireAt: T.fromMillis(Date.now() - DAY) });
  await db.doc("sos_history/kept").set({ falseAlarmCount: 1, abuseCount: 0, expireAt: T.fromMillis(Date.now() + DAY) });
  // A later SOS moved expireAt on: an old last update doesn't delete it.
  await db.doc("sos_history/extended").set({ abuseCount: 1, updatedAt: ago(30), expireAt: T.fromMillis(Date.now() + DAY) });
  // Written before expireAt existed.
  await db.doc("sos_history/oldNoExpiry").set({ abuseCount: 1, updatedAt: ago(25) });
  await db.doc("sos_history/recentNoExpiry").set({ abuseCount: 1, updatedAt: ago(23) });
  await fft.wrap(fns.deleteExpiredSosHistory)({});
  const left = (await db.collection("sos_history").get()).docs.map((d) => d.id).sort();
  assert.deepEqual(left, ["extended", "kept", "recentNoExpiry"]);
  assert.ok((await db.doc("system_health/deleteExpiredSosHistory").get()).data().lastSuccessAt);
});
