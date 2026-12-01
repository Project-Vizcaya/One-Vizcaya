// Copyright (c) 2026 Project Vizcaya Team. All rights reserved.
// One Vizcaya. Use is governed by the LICENSE file at the repository root.

"use strict";

const { test } = require("node:test");
const assert = require("node:assert/strict");
const p = require("./policy");

const SUPERS = ["s1", "s2"];
const citizen = (extra = {}) => ({ uid: "c1", name: "Gio Aduca", role: "citizen", ...extra });

test("the number stays blocked for 24 months, as long as archived reports are kept", () => {
  const at = Date.UTC(2026, 11, 1, 3, 0);
  assert.equal(p.blockedUntil(at).toISOString(), "2028-12-01T03:00:00.000Z");
  assert.equal(p.BLOCK_MONTHS, 24);
});

test("self-deletion and real accounts block the number; test accounts don't", () => {
  assert.equal(p.blocksNumber(citizen(), true), true);
  assert.equal(p.blocksNumber(citizen({ testAccount: true }), true), true, "self-deletion always blocks");
  assert.equal(p.blocksNumber({ role: "municipal_admin" }, false), true);
  assert.equal(p.blocksNumber(citizen({ testAccount: true }), false), false);
});

test("nobody deletes their own account from the console", () => {
  const r = p.deleteRefusal({ callerUid: "s1", targets: [{ uid: "s1", role: "super_admin" }], activeSuperAdmins: SUPERS });
  assert.match(r, /your own account/);
});

test("a resident's account can be deleted by an admin only when marked as a test account", () => {
  const args = (t) => ({ callerUid: "s1", targets: [t], activeSuperAdmins: SUPERS });
  assert.match(p.deleteRefusal(args(citizen())), /Gio Aduca is a resident's account/);
  assert.match(p.deleteRefusal(args(citizen({ role: undefined }))), /resident's account/, "no role = citizen");
  assert.equal(p.deleteRefusal(args(citizen({ testAccount: true }))), null);
  // Staff accounts may be deleted (usually Remove admin role or Deactivate is better).
  assert.equal(p.deleteRefusal(args({ uid: "m1", role: "municipal_admin" })), null);
});

test("one refused account refuses the whole bulk deletion", () => {
  const r = p.deleteRefusal({
    callerUid: "s1",
    targets: [citizen({ testAccount: true }), citizen({ uid: "c2", name: "Real Resident" })],
    activeSuperAdmins: SUPERS,
  });
  assert.match(r, /Real Resident/);
});

test("the last active Super Admin can't be deleted, deactivated, demoted or self-deleted", () => {
  // s2 is the only active super admin left.
  assert.equal(p.leavesNoSuperAdmin(["s2"], ["s2"]), true);
  assert.equal(p.leavesNoSuperAdmin(["s1", "s2"], ["s2"]), false);
  assert.equal(p.leavesNoSuperAdmin(["s1", "s2"], ["s1", "s2"]), true);
  assert.equal(p.leavesNoSuperAdmin(["s1"], ["c1"]), false, "removing others is fine");
  assert.equal(p.leavesNoSuperAdmin([], ["c1"]), false);

  assert.match(p.deleteRefusal({ callerUid: "x", targets: [{ uid: "s2", role: "super_admin" }], activeSuperAdmins: ["s2"] }),
    /last active Super Admin/);
  assert.match(p.selfDeleteRefusal({ uid: "s2", activeSuperAdmins: ["s2"] }), /last active Super Admin/);
  assert.equal(p.selfDeleteRefusal({ uid: "s2", activeSuperAdmins: SUPERS }), null);
  assert.equal(p.selfDeleteRefusal({ uid: "c1", activeSuperAdmins: ["s2"] }), null);

  const target = { uid: "s2", role: "super_admin" };
  assert.match(p.deactivateRefusal({ callerUid: "x", target, deactivate: true, activeSuperAdmins: ["s2"] }), /last active/);
  assert.equal(p.deactivateRefusal({ callerUid: "x", target, deactivate: false, activeSuperAdmins: [] }), null, "reactivating is fine");
  assert.match(p.roleChangeRefusal({ target, role: "citizen", activeSuperAdmins: ["s2"] }), /last active/);
  assert.equal(p.roleChangeRefusal({ target, role: "super_admin", activeSuperAdmins: ["s2"] }), null);
  assert.equal(p.roleChangeRefusal({ target, role: "citizen", activeSuperAdmins: SUPERS }), null);
});

test("nobody deactivates their own account", () => {
  assert.match(p.deactivateRefusal({ callerUid: "s1", target: { uid: "s1" }, deactivate: true, activeSuperAdmins: SUPERS }),
    /your own account/);
});

test("a Barangay Admin needs a municipality and a barangay; a Municipal Admin a municipality", () => {
  const t = citizen();
  assert.match(p.roleChangeRefusal({ target: t, role: "barangay_admin", municipality: "Bayombong", activeSuperAdmins: SUPERS }),
    /Pick a barangay/);
  assert.match(p.roleChangeRefusal({ target: t, role: "barangay_admin", barangay: "Don Mariano Marcos", activeSuperAdmins: SUPERS }),
    /Pick a municipality/);
  assert.match(p.roleChangeRefusal({ target: t, role: "municipal_admin", activeSuperAdmins: SUPERS }), /Pick a municipality/);
  assert.equal(p.roleChangeRefusal({ target: t, role: "barangay_admin", municipality: "Bayombong",
    barangay: "Don Mariano Marcos", activeSuperAdmins: SUPERS }), null);
  assert.equal(p.roleChangeRefusal({ target: t, role: "provincial_admin", activeSuperAdmins: SUPERS }), null);
});

test("reports of a deleted account are archived and kept with the reporter's name", () => {
  assert.deepEqual(p.accountArchiveFields({ status: "ongoing" }, "Juan Dela Cruz"), {
    archived: true, archivedReason: "account_deleted", status: "archived",
    statusBeforeArchive: "ongoing", reporterName: "Juan Dela Cruz",
  });
  assert.equal("statusBeforeArchive" in p.accountArchiveFields({ status: "archived" }, "x"), false,
    "an already archived report keeps the status it had");
  assert.equal(p.reporterNameOf({ name: "  Ana  " }), "Ana");
  assert.equal(p.reporterNameOf({ name: " " }), "Former resident");
  assert.equal(p.reporterNameOf({}), "Former resident");
});

test("only the last 4 digits of a blocked number are kept", () => {
  assert.equal(p.phoneHint("+639171234567"), "…4567");
  assert.equal(p.phoneHint(undefined), null);
  assert.equal(p.phoneHint("12"), null);
});
