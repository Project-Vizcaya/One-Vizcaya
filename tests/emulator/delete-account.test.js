// Copyright (c) 2026 Project Vizcaya Team. All rights reserved.
// One Vizcaya. Use is governed by the LICENSE file at the repository root.

"use strict";

// Account deletion (test finding 6.3, D8) against the Firestore emulator:
// deleteMyAccount, deleteUsers, setUserDeactivated, markTestAccount and
// unblockDeletedNumber. Firebase Auth is replaced by a recorder (only the
// Firestore emulator runs here), so the tests check which sign-in change
// each action asks for.

const { test, beforeEach, after } = require("node:test");
const assert = require("node:assert/strict");
const fft = require("firebase-functions-test")({ projectId: "demo-onevizcaya" });
const admin = require("firebase-admin");
const fns = require("../../apps/functions/index.js");

const db = admin.firestore();
let authCalls = [];
Object.assign(admin.auth(), {
  updateUser: async (uid, p) => { authCalls.push(["updateUser", uid, p]); },
  setCustomUserClaims: async (uid, c) => { authCalls.push(["setCustomUserClaims", uid, c]); },
  revokeRefreshTokens: async (uid) => { authCalls.push(["revokeRefreshTokens", uid]); },
  deleteUser: async (uid) => { authCalls.push(["deleteUser", uid]); },
});

const as = (fn) => (uid, data) => fft.wrap(fn)({ data, auth: uid ? { uid, token: {} } : undefined });
const deleteMine = as(fns.deleteMyAccount);
const deleteUsers = as(fns.deleteUsers);
const deactivate = as(fns.setUserDeactivated);
const markTest = as(fns.markTestAccount);
const unblock = as(fns.unblockDeletedNumber);
const setRole = as(fns.setAdminRole);
const code = (c) => (e) => e.code === c;
const audit = async (action) =>
  (await db.collection("audit_logs").where("action", "==", action).get()).docs.map((d) => d.data());

beforeEach(async () => {
  authCalls = [];
  for (const c of ["users", "audit_logs", "deleted_accounts", "roleRequests"]) {
    const snap = await db.collection(c).get();
    await Promise.all(snap.docs.map((d) => db.recursiveDelete(d.ref)));
  }
  await db.doc("users/super").set({ role: "super_admin", name: "Ana Super" });
  await db.doc("users/super2").set({ role: "super_admin", name: "Ben Super" });
  await db.doc("users/muni").set({ role: "municipal_admin", municipality: "Bambang", name: "Mia Muni" });
  await db.doc("users/citizen").set({
    role: "citizen", name: "Juan Dela Cruz", phoneNumber: "+639171234567", municipality: "Bambang", fcmToken: "tok",
  });
  await db.doc("users/tester").set({ role: "citizen", name: "Test Phone", phoneNumber: "+639170000001", testAccount: true });
  await db.doc("users/citizen/reports/r1").set({ userId: "citizen", status: "ongoing", category: "Flooding" });
  await db.doc("users/citizen/notifications/n1").set({ title: "x" });
  await db.doc("roleRequests/q1").set({ targetUid: "citizen", requestedRole: "barangay_admin", status: "pending" });
});
after(() => fft.cleanup());

test("a resident deleting their account: reports kept, profile gone, number blocked for 24 months", async () => {
  const r = await deleteMine("citizen", {});
  assert.deepEqual(r, { reportsArchived: 1, numberBlocked: true });

  const report = (await db.doc("users/citizen/reports/r1").get()).data();
  assert.equal(report.archived, true);
  assert.equal(report.status, "archived");
  assert.equal(report.statusBeforeArchive, "ongoing");
  assert.equal(report.archivedReason, "account_deleted");
  assert.equal(report.reporterName, "Juan Dela Cruz");

  assert.equal((await db.doc("users/citizen").get()).exists, false, "profile and FCM token removed");
  assert.equal((await db.doc("users/citizen/notifications/n1").get()).exists, false);
  assert.equal((await db.doc("roleRequests/q1").get()).exists, false);

  assert.deepEqual(authCalls.map((c) => c[0]), ["updateUser", "setCustomUserClaims", "revokeRefreshTokens"]);
  assert.deepEqual(authCalls[0][2], { disabled: true }, "disabled, not deleted");

  const block = (await db.doc("deleted_accounts/citizen").get()).data();
  assert.equal(block.deletedBy, "self");
  assert.equal(block.blockNumber, true);
  assert.equal(block.phoneHint, "…4567");
  const months = (block.blockedUntil.toMillis() - block.deletedAt.toMillis()) / (1000 * 60 * 60 * 24 * 30.44);
  assert.ok(months > 23.9 && months < 24.1);

  const [entry] = await audit("account_deleted");
  assert.equal(entry.targetId, "citizen");
  assert.equal(entry.actorUid, "citizen");
  assert.equal(entry.source, "app");
});

test("only a Super Admin can delete accounts, and not their own", async () => {
  await assert.rejects(deleteUsers("muni", { uids: ["tester"] }), code("permission-denied"));
  await assert.rejects(deleteUsers(null, { uids: ["tester"] }), code("unauthenticated"));
  await assert.rejects(deleteUsers("super", { uids: ["super"] }), code("failed-precondition"));
  assert.equal(authCalls.length, 0);
});

test("a real resident's account can't be deleted from the console, only a test account", async () => {
  await assert.rejects(deleteUsers("super", { uids: ["citizen"] }), code("failed-precondition"));
  await assert.rejects(deleteUsers("super", { uids: ["tester", "citizen"] }), code("failed-precondition"),
    "a bulk deletion with one real resident deletes nothing");
  assert.equal((await db.doc("users/tester").get()).exists, true);

  const r = await deleteUsers("super", { uids: ["tester"], reason: "Demo clean-up" });
  assert.equal(r.deleted, 1);
  assert.deepEqual(authCalls, [["deleteUser", "tester"]], "a test number is freed, not blocked");
  assert.equal((await db.doc("deleted_accounts/tester").get()).exists, false);
  const [entry] = await audit("user_deleted");
  assert.equal(entry.actorUid, "super");
  assert.equal(entry.actorName, "Ana Super");
  assert.equal(entry.reason, "Demo clean-up");
});

test("deleting a staff account blocks its number; the last Super Admin can't be deleted", async () => {
  await deleteUsers("super", { uids: ["muni"] });
  assert.deepEqual(authCalls[0], ["updateUser", "muni", { disabled: true }]);
  assert.equal((await db.doc("deleted_accounts/muni").get()).data().deletedBy, "super");

  await deleteUsers("super", { uids: ["super2"] });
  await assert.rejects(deleteMine("super", {}), code("failed-precondition"), "now the last Super Admin");
});

test("deactivate and reactivate keep the account and are logged", async () => {
  await assert.rejects(deactivate("muni", { uid: "citizen", deactivated: true }), code("permission-denied"));
  await assert.rejects(deactivate("super", { uid: "super", deactivated: true }), code("failed-precondition"));
  await deactivate("super", { uid: "citizen", deactivated: true });
  let p = (await db.doc("users/citizen").get()).data();
  assert.equal(p.deactivated, true);
  assert.equal(p.fcmToken, undefined, "no more pushes to that phone");
  assert.deepEqual(authCalls[0], ["updateUser", "citizen", { disabled: true }]);
  await deactivate("super", { uid: "citizen", deactivated: false });
  p = (await db.doc("users/citizen").get()).data();
  assert.equal(p.deactivated, undefined);
  assert.equal((await audit("user_deactivated")).length, 1);
  assert.equal((await audit("user_reactivated")).length, 1);
});

test("marking a test account is Super Admin only and logged", async () => {
  await assert.rejects(markTest("muni", { uid: "citizen", test: true }), code("permission-denied"));
  await markTest("super", { uid: "citizen", test: true });
  assert.equal((await db.doc("users/citizen").get()).data().testAccount, true);
  await markTest("super", { uid: "citizen", test: false });
  assert.equal((await db.doc("users/citizen").get()).data().testAccount, undefined);
  assert.equal((await audit("user_marked_test")).length, 2);
});

test("a Super Admin can lift a number block early", async () => {
  await deleteMine("citizen", {});
  authCalls = [];
  await assert.rejects(unblock("muni", { uid: "citizen" }), code("permission-denied"));
  await unblock("super", { uid: "citizen" });
  assert.deepEqual(authCalls, [["deleteUser", "citizen"]]);
  assert.equal((await db.doc("deleted_accounts/citizen").get()).exists, false);
  assert.equal((await audit("deleted_number_unblocked")).length, 1);
  await assert.rejects(unblock("super", { uid: "citizen" }), code("not-found"));
});

test("role changes: Barangay Admin needs a barangay; last Super Admin can't be demoted; logged", async () => {
  await assert.rejects(setRole("super", { uid: "citizen", role: "barangay_admin", municipality: "Bambang" }),
    code("failed-precondition"));
  await setRole("super", { uid: "citizen", role: "barangay_admin", municipality: "Bambang", barangay: "Poblacion" });
  assert.equal((await db.doc("users/citizen").get()).data().role, "barangay_admin");
  const [entry] = await audit("user_role_changed");
  assert.match(entry.summary, /Made Juan Dela Cruz a Barangay Admin/);
  assert.equal(entry.before.role, "citizen");

  await setRole("super", { uid: "super2", role: "citizen" });
  await assert.rejects(setRole("super", { uid: "super", role: "citizen" }), code("failed-precondition"));
});

test("a profile created without a role gets role citizen; an existing role is kept", async () => {
  const wrapped = fft.wrap(fns.defaultUserRole);
  await db.doc("users/tokenOnly").set({ fcmToken: "t" });
  await wrapped({ data: fft.firestore.makeDocumentSnapshot({ fcmToken: "t" }, "users/tokenOnly"), params: { userId: "tokenOnly" } });
  assert.equal((await db.doc("users/tokenOnly").get()).data().role, "citizen");
  await wrapped({ data: fft.firestore.makeDocumentSnapshot({}, "users/muni"), params: { userId: "muni" } });
  assert.equal((await db.doc("users/muni").get()).data().role, "municipal_admin");
});
