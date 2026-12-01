// Copyright (c) 2026 Project Vizcaya Team. All rights reserved.
// One Vizcaya. Use is governed by the LICENSE file at the repository root.

"use strict";

// The official PAGASA switch (D3.2) against the Firestore emulator: who may
// flip it, what it writes (config, the public mirror, the Audit Log), and that
// pagasaRegionalWatch makes no PAGASA request while it is off. PAGASA itself
// is never called: global fetch is replaced for the watch tests.

const { test, beforeEach, after } = require("node:test");
const assert = require("node:assert/strict");
const fft = require("firebase-functions-test")({ projectId: "demo-onevizcaya" });
const admin = require("firebase-admin");
const fns = require("../../apps/functions/index.js");

const db = admin.firestore();
const setFeed = fft.wrap(fns.setPagasaFeed);
const regionalWatch = fft.wrap(fns.pagasaRegionalWatch);
const call = (uid, data) => setFeed({ data, auth: uid ? { uid, token: {} } : undefined });
const code = (c) => (e) => e.code === c;
const flag = async () => (await db.doc("config/weather").get()).get("pagasaMobileEnabled");
const mirror = async () => (await db.doc("pagasa_products/nueva_vizcaya").get()).get("enabled");
const audits = async () => (await db.collection("audit_logs").where("targetId", "==", "pagasa_feed").get())
  .docs.map((d) => d.data());

beforeEach(async () => {
  for (const c of ["users", "config", "pagasa_products", "audit_logs"]) {
    const snap = await db.collection(c).get();
    await Promise.all(snap.docs.map((d) => d.ref.delete()));
  }
  await db.doc("users/super").set({ role: "super_admin", name: "Ana Super" });
  await db.doc("users/prov").set({ role: "provincial_admin" });
  await db.doc("users/muni").set({ role: "municipal_admin", municipality: "Bambang" });
  await db.doc("users/citizen").set({ role: "citizen" });
});
after(() => fft.cleanup());

test("a super admin turns it on and off; each change is audited once", async () => {
  assert.deepEqual(await call("super", { enabled: true }), { enabled: true, changed: true });
  assert.equal(await flag(), true);
  assert.equal(await mirror(), true);

  // Setting the same value again changes nothing and logs nothing.
  assert.deepEqual(await call("super", { enabled: true }), { enabled: true, changed: false });

  await call("super", { enabled: false });
  assert.equal(await flag(), false);
  assert.equal(await mirror(), false);

  const log = (await audits()).sort((a, b) => a.at.toMillis() - b.at.toMillis());
  assert.equal(log.length, 2);
  assert.ok(log.every((e) => e.at instanceof admin.firestore.Timestamp), "at is the server time");
  assert.equal(log[0].action, "setting_changed");
  assert.equal(log[0].targetType, "setting");
  assert.deepEqual(log[0].before, { enabled: false });
  assert.deepEqual(log[0].after, { enabled: true });
  assert.equal(log[0].actorUid, "super");
  assert.equal(log[0].actorName, "Ana Super");
  assert.equal(log[0].actorRole, "super_admin");
  assert.match(log[0].summary, /on/);
  assert.deepEqual(log[1].after, { enabled: false });
});

test("keeps the other config/weather fields", async () => {
  await db.doc("config/weather").set({ mode: "sideBySide", pagasaMobileEnabled: false });
  await call("super", { enabled: true });
  const cfg = (await db.doc("config/weather").get()).data();
  assert.equal(cfg.mode, "sideBySide");
  assert.equal(cfg.pagasaMobileEnabled, true);
});

test("everyone else is refused and nothing changes", async () => {
  await assert.rejects(call("prov", { enabled: true }), code("permission-denied"));
  await assert.rejects(call("muni", { enabled: true }), code("permission-denied"));
  await assert.rejects(call("citizen", { enabled: true }), code("permission-denied"));
  await assert.rejects(call(null, { enabled: true }), code("unauthenticated"));
  await assert.rejects(call("super", { enabled: "yes" }), code("invalid-argument"));
  assert.equal(await flag(), undefined);
  assert.equal((await audits()).length, 0);
});

test("pagasaRegionalWatch: off makes no PAGASA request; on fetches", async () => {
  const realFetch = global.fetch;
  const urls = [];
  global.fetch = async (url) => { urls.push(String(url)); throw new Error("offline in tests"); };
  try {
    await regionalWatch({});
    assert.equal(urls.length, 0, "no request while the switch is off (the default)");
    assert.equal(await mirror(), false);

    await call("super", { enabled: true });
    await regionalWatch({});
    assert.equal(urls.length, 1);
    assert.match(urls[0], /pagasa\.dost\.gov\.ph/);
    const doc = (await db.doc("pagasa_products/nueva_vizcaya").get()).data();
    assert.equal(doc.enabled, true);
    assert.match(doc.lastError, /offline in tests/);
  } finally {
    global.fetch = realFetch;
  }
});
