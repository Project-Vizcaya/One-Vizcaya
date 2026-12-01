// Copyright (c) 2026 Project Vizcaya Team. All rights reserved.
// One Vizcaya. Use is governed by the LICENSE file at the repository root.

"use strict";

// Integration test for push delivery accounting (P2) on onNewBroadcast and
// onNewAnnouncement, against the Firestore emulator. FCM is replaced by a stub
// that reports a fixed result per token.

const { test, beforeEach, after } = require("node:test");
const assert = require("node:assert/strict");
const fft = require("firebase-functions-test")({ projectId: "demo-onevizcaya" });
const admin = require("firebase-admin");
const fns = require("../../apps/functions/index.js");

const db = admin.firestore();
const RESULT = {
  good: { success: true },
  dead: { success: false, error: { code: "messaging/registration-token-not-registered" } },
  busy: { success: false, error: { code: "messaging/server-unavailable" } },
};
let sent;
let beforeSend = async () => {};
// admin.messaging is a read-only getter, so stub the method on the class.
const { Messaging } = require("firebase-admin/messaging");
Messaging.prototype.sendEachForMulticast = async function (msg) {
  await beforeSend();
  sent.push(msg);
  return { responses: msg.tokens.map((t) => RESULT[t.split("-")[0]]) };
};

beforeEach(async () => {
  sent = [];
  beforeSend = async () => {};
  for (const c of ["users", "broadcasts", "announcements", "audit_logs"]) {
    const snap = await db.collection(c).get();
    await Promise.all(snap.docs.map((d) => d.ref.delete()));
  }
  await db.doc("users/a").set({ municipality: "Bambang", fcmToken: "good-a" });
  await db.doc("users/b").set({ municipality: "Bambang", fcmToken: "dead-b" });
  await db.doc("users/c").set({ municipality: "Bambang", fcmToken: "busy-c" });
  await db.doc("users/d").set({ municipality: "Bambang" });
  await db.doc("users/e").set({ municipality: "Solano", fcmToken: "good-e" });
});
after(() => fft.cleanup());

async function fire(fn, path, data) {
  await db.doc(path).set(data);
  await fft.wrap(fn)({ data: await db.doc(path).get(), params: {} });
  return (await db.doc(path).get()).data().delivery;
}

test("a town broadcast records delivered/failed counts and prunes only dead tokens", async () => {
  const d = await fire(fns.onNewBroadcast, "broadcasts/b1",
    { title: "Flood watch", body: "Avoid the river.", scope: "municipality", municipality: "Bambang" });
  assert.deepEqual(sent[0].tokens.sort(), ["busy-c", "dead-b", "good-a"]);
  assert.equal(d.attempted, 3);
  assert.equal(d.delivered, 1);
  assert.equal(d.failed, 2);
  assert.equal(d.invalidTokensRemoved, 1);
  assert.ok(d.completedAt);
  assert.equal((await db.doc("users/b").get()).data().fcmToken, undefined, "dead token removed");
  assert.equal((await db.doc("users/c").get()).data().fcmToken, "busy-c", "transient failure keeps token");
});

test("a token the app replaced during the send is not removed", async () => {
  // The app registers a fresh token while the broadcast is going out.
  beforeSend = () => db.doc("users/b").update({ fcmToken: "good-b-new" });
  await fire(fns.onNewBroadcast, "broadcasts/b2",
    { title: "t", body: "b", scope: "municipality", municipality: "Bambang" });
  assert.equal((await db.doc("users/b").get()).data().fcmToken, "good-b-new");
});

test("no recipients still records a delivery of zero", async () => {
  const d = await fire(fns.onNewBroadcast, "broadcasts/b3",
    { title: "t", body: "b", scope: "municipality", municipality: "Kayapa" });
  assert.equal(sent.length, 0);
  assert.deepEqual([d.attempted, d.delivered, d.failed], [0, 0, 0]);
});

test("a phone signed in to two accounts gets ONE copy and counts as one phone (D4.2)", async () => {
  // The same phone used for an admin and a citizen login: both profiles hold its token.
  await db.doc("users/admin").set({ role: "super_admin", municipality: "Bambang", fcmToken: "good-a" });
  const d = await fire(fns.onNewBroadcast, "broadcasts/b4",
    { title: "Flood watch", body: "Avoid the river.", scope: "municipality", municipality: "Bambang" });
  assert.equal(sent.length, 1);
  assert.deepEqual(sent[0].tokens.sort(), ["busy-c", "dead-b", "good-a"], "each token once");
  assert.equal(d.attempted, 3, "phones, not profiles");
  // Any copy that still slips through replaces the first in the tray.
  assert.equal(sent[0].android.notification.tag, "b4");
  assert.equal(sent[0].apns.headers["apns-collapse-id"], "b4");
});

test("a dead token shared by two profiles is removed from both", async () => {
  await db.doc("users/admin").set({ role: "super_admin", municipality: "Bambang", fcmToken: "dead-b" });
  const d = await fire(fns.onNewBroadcast, "broadcasts/b5",
    { title: "t", body: "b", scope: "municipality", municipality: "Bambang" });
  assert.equal(d.invalidTokensRemoved, 1, "one phone");
  assert.equal((await db.doc("users/b").get()).data().fcmToken, undefined);
  assert.equal((await db.doc("users/admin").get()).data().fcmToken, undefined);
});

test("an urgent broadcast goes out high priority with sound on Android and iOS", async () => {
  await fire(fns.onNewBroadcast, "broadcasts/b6",
    { title: "Evacuate", body: "River rising.", scope: "Bambang", urgent: true });
  const m = sent[0];
  assert.equal(m.android.priority, "high");
  assert.equal(m.android.notification.channelId, "one_vizcaya_urgent");
  assert.equal(m.android.notification.defaultSound, true);
  assert.equal(m.apns.headers["apns-priority"], "10");
  assert.equal(m.apns.payload.aps.sound, "default");
});

test("each send is in the Audit Log with its sender and delivery counts", async () => {
  await db.doc("users/sender").set({ role: "municipal_admin", municipality: "Bambang", name: "Bambang MDRRMO" });
  await fire(fns.onNewBroadcast, "broadcasts/b7",
    { title: "Flood watch", body: "Avoid the river.", scope: "municipality", municipality: "Bambang", sentBy: "sender" });
  const log = (await db.collection("audit_logs").get()).docs.map((d) => d.data());
  assert.equal(log.length, 1);
  const [a] = log;
  assert.equal(a.action, "broadcast_sent");
  assert.equal(a.targetType, "broadcast");
  assert.equal(a.targetId, "b7");
  assert.equal(a.actorUid, "sender");
  assert.equal(a.actorName, "Bambang MDRRMO");
  assert.equal(a.municipality, "Bambang");
  assert.deepEqual(a.delivery, { attempted: 3, delivered: 1, failed: 2, invalidTokensRemoved: 1 });
  assert.ok(a.at instanceof admin.firestore.Timestamp);
  assert.match(a.summary, /Accepted for 1 of 3 phones/);
});

test("announcements are accounted for the same way", async () => {
  const d = await fire(fns.onNewAnnouncement, "announcements/a1",
    { title: "Road closed", body: "Use the bypass.", municipality: "Bambang" });
  assert.deepEqual([d.attempted, d.delivered, d.failed, d.invalidTokensRemoved], [3, 1, 2, 1]);
});
