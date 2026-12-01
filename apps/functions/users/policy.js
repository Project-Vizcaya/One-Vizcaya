// Copyright (c) 2026 Project Vizcaya Team. All rights reserved.
// One Vizcaya. Use is governed by the LICENSE file at the repository root.

"use strict";

// Who may delete, deactivate or re-role an account (D8, test finding 6.3).
// Pure rules only: the callables in index.js load the profiles, and
// ./account.js carries out the change.
//
// Deleting an account DISABLES its Firebase sign-in instead of deleting it,
// so the same phone number cannot sign up again straight away (create an
// account, file false reports, delete it, repeat). The block lasts as long as
// the account's archived reports are kept (reports/retention.js), then a
// nightly job deletes the sign-in for good. Test accounts are deleted outright,
// because test numbers get reused.

const { DELETE_AFTER_MONTHS } = require("../reports/retention");
const { ROLE_LABELS } = require("../lib/audit");

const BLOCK_MONTHS = DELETE_AFTER_MONTHS;

/** "Provincial Admin"; an unknown role shows as stored. */
const roleName = (role) => ROLE_LABELS[role] || role || "Citizen";

/** A profile with no role is a resident's (firestore.rules role() does the same). */
const isCitizen = (p) => !p.role || p.role === "citizen";

const nameOf = (p) => (typeof p.name === "string" && p.name.trim()) || p.phoneNumber || "This account";

/** When a deleted account's number may sign up again. */
function blockedUntil(deletedAtMs) {
  const d = new Date(deletedAtMs);
  d.setMonth(d.getMonth() + BLOCK_MONTHS);
  return d;
}

/** Self-deletion always blocks the number; an admin's deletion does unless it is a test account. */
function blocksNumber(profile, self) {
  return self || profile.testAccount !== true;
}

/** True when removing `removedUids` would leave no active Super Admin. */
function leavesNoSuperAdmin(activeSuperAdmins, removedUids) {
  const removed = new Set(removedUids);
  return activeSuperAdmins.some((u) => removed.has(u)) && activeSuperAdmins.every((u) => removed.has(u));
}

const LAST_SUPER =
  "This is the last active Super Admin account. Make someone else a Super Admin first.";

/**
 * Why a Super Admin may not delete these accounts, or null.
 * Residents' own accounts can only be deactivated here (open question 11):
 * an admin may delete a citizen account only when it is marked as a test account.
 */
function deleteRefusal({ callerUid, targets, activeSuperAdmins }) {
  for (const t of targets) {
    if (t.uid === callerUid) return "You can't delete your own account here.";
    if (isCitizen(t) && t.testAccount !== true) {
      return `${nameOf(t)} is a resident's account. A resident's account can only be deactivated here; ` +
        "residents delete their own account in the app. If it is a test account, mark it as one first.";
    }
  }
  if (leavesNoSuperAdmin(activeSuperAdmins, targets.map((t) => t.uid))) return LAST_SUPER;
  return null;
}

/** Why this person may not delete their own account in the app, or null. */
function selfDeleteRefusal({ uid, activeSuperAdmins }) {
  return leavesNoSuperAdmin(activeSuperAdmins, [uid]) ? LAST_SUPER : null;
}

/** Why a Super Admin may not deactivate (or reactivate) this account, or null. */
function deactivateRefusal({ callerUid, target, deactivate, activeSuperAdmins }) {
  if (target.uid === callerUid) return "You can't deactivate your own account.";
  if (deactivate && leavesNoSuperAdmin(activeSuperAdmins, [target.uid])) return LAST_SUPER;
  return null;
}

/** Why this role change may not be saved, or null. */
function roleChangeRefusal({ target, role, municipality, barangay, activeSuperAdmins }) {
  if ((role === "municipal_admin" || role === "barangay_admin") && !municipality) {
    return `Pick a municipality for a ${roleName(role)}.`;
  }
  if (role === "barangay_admin" && !barangay) {
    return "Pick a barangay for a Barangay Admin. Without one, the account can't see any reports.";
  }
  if (target.role === "super_admin" && role !== "super_admin" &&
      leavesNoSuperAdmin(activeSuperAdmins, [target.uid])) {
    return LAST_SUPER;
  }
  return null;
}

/** Fields written on each report of a deleted account: kept as an archived LGU record. */
function accountArchiveFields(report, reporterName) {
  return {
    archived: true,
    archivedReason: "account_deleted",
    status: "archived",
    ...(report.status && report.status !== "archived" ? { statusBeforeArchive: report.status } : {}),
    reporterName,
  };
}

/** The name kept on archived reports once the profile is gone. */
function reporterNameOf(profile) {
  return (typeof profile.name === "string" && profile.name.trim()) || "Former resident";
}

/** "…1234": enough for staff to match a blocked number, without keeping it. */
function phoneHint(phone) {
  const digits = typeof phone === "string" ? phone.replace(/\D/g, "") : "";
  return digits.length >= 4 ? `…${digits.slice(-4)}` : null;
}

module.exports = {
  BLOCK_MONTHS,
  roleName,
  isCitizen,
  nameOf,
  blockedUntil,
  blocksNumber,
  leavesNoSuperAdmin,
  deleteRefusal,
  selfDeleteRefusal,
  deactivateRefusal,
  roleChangeRefusal,
  accountArchiveFields,
  reporterNameOf,
  phoneHint,
};
