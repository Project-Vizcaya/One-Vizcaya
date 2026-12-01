// Copyright (c) 2026 Project Vizcaya Team. All rights reserved.
// One Vizcaya. Use is governed by the LICENSE file at the repository root.

"use strict";

// firestore.rules for the official PAGASA switch (D3.2):
// config/weather.pagasaMobileEnabled may be changed only by a super admin.
// Provincial admins keep editing the document's other fields.

const { test, before, after, beforeEach } = require("node:test");
const fs = require("node:fs");
const path = require("node:path");
const { initializeTestEnvironment, assertSucceeds, assertFails } = require("@firebase/rules-unit-testing");
const { doc, getDoc, setDoc, updateDoc, deleteDoc } = require("firebase/firestore");

let env;
const USERS = {
  super: { role: "super_admin" },
  prov: { role: "provincial_admin" },
  legacy: { role: "admin" },
  muni: { role: "municipal_admin", municipality: "Bambang" },
  brgy: { role: "barangay_admin", municipality: "Bambang", barangay: "Poblacion" },
  citizen: { role: "citizen" },
};

before(async () => {
  env = await initializeTestEnvironment({
    projectId: "demo-onevizcaya",
    firestore: { rules: fs.readFileSync(path.join(__dirname, "../../firestore.rules"), "utf8") },
  });
});
after(() => env.cleanup());

const seed = (weather) => env.withSecurityRulesDisabled(async (ctx) => {
  const db = ctx.firestore();
  for (const [uid, data] of Object.entries(USERS)) await setDoc(doc(db, "users", uid), data);
  if (weather) await setDoc(doc(db, "config/weather"), weather);
});
beforeEach(() => env.clearFirestore());

const as = (uid) => env.authenticatedContext(uid).firestore();
const weather = (uid) => doc(as(uid), "config/weather");

test("only a super admin may turn PAGASA on", async () => {
  await seed({ pagasaMobileEnabled: false, mode: "pagasaPrimary" });
  for (const uid of ["prov", "legacy", "muni", "brgy", "citizen"]) {
    await assertFails(updateDoc(weather(uid), { pagasaMobileEnabled: true }));
  }
  await assertSucceeds(updateDoc(weather("super"), { pagasaMobileEnabled: true }));
});

test("only a super admin may turn PAGASA off, or delete the switch", async () => {
  await seed({ pagasaMobileEnabled: true });
  await assertFails(updateDoc(weather("prov"), { pagasaMobileEnabled: false }));
  await assertFails(setDoc(weather("prov"), { mode: "internationalOnly" })); // drops the field = off
  await assertFails(deleteDoc(weather("prov")));
  await assertSucceeds(updateDoc(weather("super"), { pagasaMobileEnabled: false }));
});

test("a provincial admin may not create the document switched on", async () => {
  await seed(null);
  await assertFails(setDoc(weather("prov"), { pagasaMobileEnabled: true }));
  await assertSucceeds(setDoc(weather("prov"), { mode: "sideBySide" }));
});

test("provincial admins still edit the other fields; other config is unchanged", async () => {
  await seed({ pagasaMobileEnabled: true, mode: "pagasaPrimary" });
  await assertSucceeds(updateDoc(weather("prov"), { mode: "sideBySide" }));
  await assertSucceeds(setDoc(weather("prov"), { pagasaMobileEnabled: true, mode: "pagasaOnly" }));
  await assertFails(updateDoc(weather("muni"), { mode: "sideBySide" }));
  await assertSucceeds(setDoc(doc(as("prov"), "config/sla"), { provisional: true }));
  await assertFails(setDoc(doc(as("prov"), "config/hub"), { forwardReports: true }));
});

test("admins may read the switch; barangay admins and citizens may not", async () => {
  await seed({ pagasaMobileEnabled: false });
  await assertSucceeds(getDoc(weather("muni")));
  await assertSucceeds(getDoc(weather("prov")));
  await assertFails(getDoc(weather("brgy")));
  await assertFails(getDoc(weather("citizen")));
});

test("the public mirror on pagasa_products is server-only", async () => {
  await seed(null);
  await assertSucceeds(getDoc(doc(as("citizen"), "pagasa_products/nueva_vizcaya")));
  await assertFails(setDoc(doc(as("super"), "pagasa_products/nueva_vizcaya"), { enabled: true }));
  await assertFails(setDoc(doc(as("prov"), "pagasa_products/nueva_vizcaya"), { enabled: false }));
});
