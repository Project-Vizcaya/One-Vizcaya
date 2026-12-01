// Copyright (c) 2026 Project Vizcaya Team. All rights reserved.
// One Vizcaya. Use is governed by the LICENSE file at the repository root.

"use strict";

// "Sync Responder Directory" (seedResponders) against the Firestore emulator
// (D2): records get an officeType, re-syncing stays idempotent, and an office
// that already exists under another record is not added again.

const { test, beforeEach, after } = require("node:test");
const assert = require("node:assert/strict");
const fft = require("firebase-functions-test")({ projectId: "demo-onevizcaya" });
const admin = require("firebase-admin");
const fns = require("../../apps/functions/index.js");

const db = admin.firestore();
const seed = () => fft.wrap(fns.seedResponders)({ data: {}, auth: { uid: "sup", token: { role: "super_admin" } } });
const all = async () => (await db.collection("responders").get()).docs;

beforeEach(async () => {
  const snap = await db.collection("responders").get();
  await Promise.all(snap.docs.map((d) => d.ref.delete()));
});
after(() => fft.cleanup());

test("a first sync writes every entry with an office type; a second changes nothing", async () => {
  const first = await seed();
  const docs = await all();
  assert.equal(docs.length, first.total);
  assert.deepEqual(first.skipped, []);
  const bfp = docs.find((d) => d.id === "bambang_fire_bfp_bambang").data();
  assert.equal(bfp.officeType, "BFP");
  assert.equal(bfp.type, "fire"); // the old tag stays for older screens
  assert.equal(docs.find((d) => d.data().name === "PDRRMO Nueva Vizcaya").data().officeType, "PDRRMO");
  // The NDRRMC Hotline's mobile number is the Operations Center's second number.
  const ops = docs.find((d) => d.id === "all_disaster_ndrrmc_operations_center").data();
  assert.deepEqual([ops.phone, ops.altPhone], ["02-8911-5061", "09178990098"]);

  const second = await seed();
  assert.equal(second.total, first.total);
  assert.deepEqual(second.skipped, []);
  assert.equal((await all()).length, first.total);
});

test("an office kept under another record is not re-created by a sync", async () => {
  await seed();
  // The lead merged "BFP Bambang" into a hand-added "BFP Bambang Fire Station".
  await db.doc("responders/bambang_fire_bfp_bambang").delete();
  await db.doc("responders/manual1").set({ name: "BFP Bambang Fire Station", type: "fire", municipality: "Bambang", phone: "09175444946" });
  const before = (await all()).length;
  const res = await seed();
  assert.deepEqual(res.skipped, ["BFP Bambang (Bambang)"]);
  assert.equal((await all()).length, before);
  assert.equal((await db.doc("responders/bambang_fire_bfp_bambang").get()).exists, false);
});
