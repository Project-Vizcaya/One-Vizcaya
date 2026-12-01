// Copyright (c) 2026 Project Vizcaya Team. All rights reserved.
// One Vizcaya. Use is governed by the LICENSE file at the repository root.

"use strict";

// Firestore rules for the SOS lifecycle (P0): the resident's app writes
// (create, live location, "I'm safe now") keep working while the emergency is
// open; once it is closed the resident can neither reopen it nor keep writing
// location to it; only in-scope staff set the closure fields. The writes below
// mirror apps/mobile/lib/data/services/sos_service.dart and
// apps/web/src/hooks/useSosAlerts.ts.

const { test, before, after, beforeEach } = require("node:test");
const fs = require("node:fs");
const path = require("node:path");
const {
  initializeTestEnvironment, assertSucceeds, assertFails,
} = require("@firebase/rules-unit-testing");
const {
  doc, getDoc, getDocs, setDoc, updateDoc, serverTimestamp, Timestamp,
  collection, query, where, orderBy,
} = require("firebase/firestore");

let env;
const SOS = "sos_alerts/s1";

const USERS = {
  prov: { role: "provincial_admin" },
  muni: { role: "municipal_admin", municipality: "Bambang" },
  muniOther: { role: "municipal_admin", municipality: "Solano" },
  brgy: { role: "barangay_admin", municipality: "Bambang", barangay: "Poblacion" },
  resident: { role: "citizen", municipality: "Bambang" },
  other: { role: "citizen", municipality: "Bambang" },
};

// The app's create (SosService.startEmergency), minus server timestamps.
const created = (extra = {}) => ({
  uid: "resident", name: "Juan", phone: "+639000000000",
  municipality: "Bambang", barangay: "Poblacion",
  lat: 16.38, lng: 121.1, accuracy: 12,
  status: "active", tracking: true, ...extra,
});

async function seed(data) {
  await env.withSecurityRulesDisabled(async (ctx) => {
    await setDoc(doc(ctx.firestore(), SOS), data);
  });
}

before(async () => {
  env = await initializeTestEnvironment({
    projectId: "demo-onevizcaya",
    firestore: { rules: fs.readFileSync(path.join(__dirname, "../../firestore.rules"), "utf8") },
  });
});
after(() => env.cleanup());

beforeEach(async () => {
  await env.clearFirestore();
  await env.withSecurityRulesDisabled(async (ctx) => {
    const db = ctx.firestore();
    for (const [uid, data] of Object.entries(USERS)) await setDoc(doc(db, "users", uid), data);
  });
});

const as = (uid) => env.authenticatedContext(uid).firestore();

// The app's live-location write (_pushLocation) and "I'm safe now" (cancelActive).
const location = () => ({ lat: 16.39, lng: 121.11, accuracy: 8, tracking: true, updatedAt: serverTimestamp() });
const safeNow = () => ({ status: "cancelled", tracking: false, updatedAt: serverTimestamp() });
// The dashboard's close (closeSos).
const staffClose = (uid, reason = "resolved", extra = {}) => ({
  status: "resolved", closureReason: reason, closedBy: uid, closedAt: serverTimestamp(),
  disposition: reason, resolvedBy: uid, resolvedAt: serverTimestamp(),
  tracking: false, updatedAt: serverTimestamp(), ...extra,
});

// ── resident: create / read ────────────────────────────────────────────────

test("a resident can start an SOS, and start a new one after a closed one", async () => {
  await seed(created({ status: "resolved", closureReason: "resolved" }));
  await assertSucceeds(setDoc(doc(as("resident"), "sos_alerts/s2"),
    { ...created(), createdAt: serverTimestamp(), updatedAt: serverTimestamp() }));
});

test("a resident can't create an SOS already closed or carrying closure fields", async () => {
  await assertFails(setDoc(doc(as("resident"), SOS), created({ status: "resolved" })));
  await assertFails(setDoc(doc(as("resident"), SOS), created({ closureReason: "resolved" })));
  await assertFails(setDoc(doc(as("resident"), SOS), created({ disposition: "false_alarm" })));
  await assertFails(setDoc(doc(as("resident"), SOS), created({ uid: "other" })));
});

test("a resident reads their own SOS status, open or closed; another resident can't", async () => {
  await seed(created());
  await assertSucceeds(getDoc(doc(as("resident"), SOS)));
  await assertFails(getDoc(doc(as("other"), SOS)));
  await seed(created({ status: "resolved", closureReason: "false_alarm" }));
  await assertSucceeds(getDoc(doc(as("resident"), SOS)));
});

// ── resident: while open ───────────────────────────────────────────────────

test("while open, the resident's live location writes pass (active and dispatched)", async () => {
  await seed(created());
  await assertSucceeds(setDoc(doc(as("resident"), SOS), location(), { merge: true }));
  await seed(created({ status: "dispatched" }));
  await assertSucceeds(setDoc(doc(as("resident"), SOS), location(), { merge: true }));
});

test("\"I'm safe now\" closes an open SOS as 'cancelled'", async () => {
  await seed(created({ status: "dispatched" }));
  await assertSucceeds(setDoc(doc(as("resident"), SOS), safeNow(), { merge: true }));
});

test("a resident can't set a staff status or any closure / operator field", async () => {
  await seed(created());
  const db = as("resident");
  for (const bad of [
    { status: "resolved" },
    { status: "dispatched" },
    { closureReason: "resolved" },
    { closedBy: "resident" },
    { closedAt: serverTimestamp() },
    { disposition: "resolved" },
    { verified: true },
    { flagged: false },
    { municipality: "Solano" },
  ]) {
    await assertFails(setDoc(doc(db, SOS), { ...bad, updatedAt: serverTimestamp() }, { merge: true }));
  }
});

test("another resident can't write to someone's SOS", async () => {
  await seed(created());
  await assertFails(setDoc(doc(as("other"), SOS), location(), { merge: true }));
});

// ── resident: once closed ──────────────────────────────────────────────────

for (const closed of [
  { label: "staff closed it", data: { status: "resolved", closureReason: "resolved", tracking: false } },
  { label: "staff closed it (older mobile admin close)", data: { status: "resolved", disposition: "false_alarm", tracking: false } },
  { label: "the resident ended it", data: { status: "cancelled", tracking: false } },
]) {
  test(`once ${closed.label}, the resident can't write location, cancel or reopen`, async () => {
    await seed(created(closed.data));
    const db = as("resident");
    await assertFails(setDoc(doc(db, SOS), location(), { merge: true }));
    await assertFails(setDoc(doc(db, SOS), safeNow(), { merge: true }));
    await assertFails(setDoc(doc(db, SOS), { status: "active", tracking: true }, { merge: true }));
  });
}

// ── staff ──────────────────────────────────────────────────────────────────

for (const reason of ["resolved", "false_alarm", "abuse"]) {
  test(`an in-scope municipal admin closes an SOS as ${reason}`, async () => {
    await seed(created());
    await assertSucceeds(updateDoc(doc(as("muni"), SOS), staffClose("muni", reason)));
  });
}

test("provincial and in-scope barangay admins can close; an out-of-scope admin can't", async () => {
  await seed(created());
  await assertFails(updateDoc(doc(as("muniOther"), SOS), staffClose("muniOther")));
  await assertSucceeds(updateDoc(doc(as("brgy"), SOS), staffClose("brgy")));
  await seed(created());
  await assertSucceeds(updateDoc(doc(as("prov"), SOS), staffClose("prov", "false_alarm")));
});

test("closure fields are validated: reason, the closer's own uid, server time", async () => {
  await seed(created());
  const db = as("muni");
  await assertFails(updateDoc(doc(db, SOS), staffClose("muni", "spam")));
  await assertFails(updateDoc(doc(db, SOS), staffClose("muni", "resolved", { closedBy: "prov" })));
  await assertFails(updateDoc(doc(db, SOS), staffClose("muni", "resolved", { closedAt: Timestamp.fromMillis(0) })));
});

test("the mobile admin's older close (status + disposition) still passes", async () => {
  await seed(created());
  await assertSucceeds(setDoc(doc(as("muni"), SOS), {
    status: "resolved", disposition: "false_alarm", resolvedBy: "muni",
    resolvedAt: serverTimestamp(), tracking: false, updatedAt: serverTimestamp(),
  }, { merge: true }));
});

test("Live Emergencies only lists open SOS, so a cancelled one drops off", async () => {
  await seed(created({ status: "cancelled", tracking: false, createdAt: Timestamp.now() }));
  await env.withSecurityRulesDisabled(async (ctx) => {
    await setDoc(doc(ctx.firestore(), "sos_alerts/s2"), created({ createdAt: Timestamp.now() }));
  });
  const snap = await assertSucceeds(getDocs(query(collection(as("muni"), "sos_alerts"),
    where("municipality", "==", "Bambang"), where("status", "in", ["active", "dispatched"]),
    orderBy("createdAt", "desc"))));
  if (snap.docs.map((d) => d.id).join() !== "s2") throw new Error(`unexpected ${snap.docs.map((d) => d.id)}`);
});

// ── earlier closures (sos_history, priorClosures) ─────────────────────────
// The resident's record of SOS closed as false alarm / misuse is written only
// by the server (onSosAlertUpdated) and copied onto their next SOS by
// onSosAlertCreated; no client writes either.

test("a resident can't put an earlier-closures record on their own SOS", async () => {
  await assertFails(setDoc(doc(as("resident"), SOS),
    created({ priorClosures: { falseAlarmCount: 0, abuseCount: 0 } })));
  await seed(created({ priorClosures: { falseAlarmCount: 2, abuseCount: 0 } }));
  await assertFails(setDoc(doc(as("resident"), SOS),
    { priorClosures: { falseAlarmCount: 0, abuseCount: 0 }, updatedAt: serverTimestamp() }, { merge: true }));
  // Their location writes still pass on a beacon that carries the record.
  await assertSucceeds(setDoc(doc(as("resident"), SOS), location(), { merge: true }));
});

test("no client writes sos_history, not even a super admin; the resident can't read it", async () => {
  await env.withSecurityRulesDisabled(async (ctx) => {
    await setDoc(doc(ctx.firestore(), "users/super"), { role: "super_admin" });
    await setDoc(doc(ctx.firestore(), "sos_history/resident"), { falseAlarmCount: 1, abuseCount: 1 });
  });
  for (const uid of ["resident", "muni", "prov", "super"]) {
    await assertFails(setDoc(doc(as(uid), "sos_history/resident"), { falseAlarmCount: 0, abuseCount: 0 }));
    await assertFails(setDoc(doc(as(uid), "sos_history/other"), { falseAlarmCount: 0, abuseCount: 0 }));
  }
  await assertFails(getDoc(doc(as("resident"), "sos_history/resident")));
  await assertFails(getDoc(doc(as("muni"), "sos_history/resident")));
});
