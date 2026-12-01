// Copyright (c) 2026 Project Vizcaya Team. All rights reserved.
// One Vizcaya. Use is governed by the LICENSE file at the repository root.

"use strict";

// onFcmTokenClaimed (D4.2) against the Firestore emulator: when a profile gets
// a phone's FCM token, no other profile keeps it.

const { test, beforeEach, after } = require("node:test");
const assert = require("node:assert/strict");
const fft = require("firebase-functions-test")({ projectId: "demo-onevizcaya" });
const admin = require("firebase-admin");
const fns = require("../../apps/functions/index.js");

const db = admin.firestore();
const claim = fft.wrap(fns.onFcmTokenClaimed);

beforeEach(async () => {
  const snap = await db.collection("users").get();
  await Promise.all(snap.docs.map((d) => d.ref.delete()));
  // One phone ("phone1") was used for an admin login, then for a citizen login.
  await db.doc("users/admin").set({ role: "super_admin", municipality: "Bambang", fcmToken: "phone1" });
  await db.doc("users/citizen").set({ role: "citizen", municipality: "Bambang", fcmToken: "phone1" });
  await db.doc("users/other").set({ role: "citizen", municipality: "Bambang", fcmToken: "phone2" });
});
after(() => fft.cleanup());

// The write that just happened to users/{uid}: `before` is the old data.
async function fire(uid, before) {
  const path = `users/${uid}`;
  const afterData = (await db.doc(path).get()).data();
  await claim({
    data: fft.makeChange(fft.firestore.makeDocumentSnapshot(before, path),
      fft.firestore.makeDocumentSnapshot(afterData, path)),
    params: { userId: uid },
  });
}
const tokenOf = async (uid) => (await db.doc(`users/${uid}`).get()).data().fcmToken;

test("the account that signs in on a phone takes its token from the previous account", async () => {
  await fire("citizen", { role: "citizen", municipality: "Bambang" });
  assert.equal(await tokenOf("citizen"), "phone1");
  assert.equal(await tokenOf("admin"), undefined, "admin no longer gets this phone's pushes");
  assert.equal(await tokenOf("other"), "phone2", "other phones untouched");
});

test("an edit that does not change the token removes nothing", async () => {
  await fire("citizen", { role: "citizen", municipality: "Bambang", fcmToken: "phone1" });
  assert.equal(await tokenOf("admin"), "phone1");
});
