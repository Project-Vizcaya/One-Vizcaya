// Copyright (c) 2026 Project Vizcaya Team. All rights reserved.
// One Vizcaya. Use is governed by the LICENSE file at the repository root.

"use strict";

// Integration test for the SOS triggers (P0) against the Firestore emulator:
// onSosAlertCreated audits sos_opened; onSosAlertUpdated pushes "sos_closed"
// to the resident when staff close the SOS, counts misuse, and audits every
// closure. FCM is replaced by a stub.

const { test, beforeEach, after } = require("node:test");
const assert = require("node:assert/strict");
const fft = require("firebase-functions-test")({ projectId: "demo-onevizcaya" });
const admin = require("firebase-admin");
const fns = require("../../apps/functions/index.js");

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
  for (const c of ["users", "audit_logs", "sos_alerts", "sos_rate"]) {
    const snap = await db.collection(c).get();
    await Promise.all(snap.docs.map((d) => d.ref.delete()));
  }
  await db.doc("users/res").set({ name: "Juan Dela Cruz", role: "citizen", municipality: "Bambang", fcmToken: "tok-res" });
  await db.doc("users/adm").set({ name: "Ana Reyes", role: "municipal_admin", municipality: "Bambang", fcmToken: "tok-adm" });
});
after(() => fft.cleanup());

const update = (before, afterData) => fft.wrap(fns.onSosAlertUpdated)({
  data: fft.makeChange(
    fft.firestore.makeDocumentSnapshot(before, PATH),
    fft.firestore.makeDocumentSnapshot(afterData, PATH)),
  params: { alertId: "s1" },
});
const audits = async () => (await db.collection("audit_logs").get()).docs.map((d) => d.data());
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

test("a false-alarm close gets the neutral text and no misuse count", async () => {
  await update({ ...open, status: "dispatched" }, close("false_alarm"));
  assert.match(sent[0].notification.body, /closed by responders/);
  assert.equal(sent[0].data.closureReason, "false_alarm");
  assert.equal((await db.doc("users/res").get()).data().sosAbuseCount, undefined);
  assert.deepEqual((await audits())[0].after, { status: "false_alarm" });
});

test("a misuse close counts toward the resident's flag and is in the audit entry", async () => {
  await db.doc("users/res").set({ sosAbuseCount: 1 }, { merge: true });
  await update(open, close("abuse"));
  const u = (await db.doc("users/res").get()).data();
  assert.equal(u.sosAbuseCount, 2);
  assert.equal(u.sosFlagged, true);
  const [a] = await audits();
  assert.deepEqual(a.after, { status: "abuse" });
  assert.equal(a.abuseCount, 2);
  assert.match(sent[0].notification.body, /closed by responders/);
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
