// Copyright (c) 2026 Project Vizcaya Team. All rights reserved.
// One Vizcaya. Use is governed by the LICENSE file at the repository root.

"use strict";

// The one way an account is deleted (test finding 6.3, D8): used by
// deleteMyAccount (a resident in the app) and deleteUsers (a Super Admin in
// the console). The rules for who may delete what are in ./policy.js.
//
//   1. The person's reports are archived and kept as LGU records (PPDO
//      requirement), with their name copied on, as the app used to do itself.
//   2. Their notification inbox and pending role nominations are removed.
//   3. Their sign-in is DISABLED (blockNumber) so the number can't sign up
//      again until the block ends, or deleted outright for a test account.
//   4. deleted_accounts/{uid} records the block (no profile data), the audit
//      entry is written, and the profile document (with the FCM token) is
//      deleted.
// Each step can be repeated, so a failed deletion can simply be run again.

const admin = require("firebase-admin");
const { writeAudit } = require("../lib/audit");
const { accountArchiveFields, reporterNameOf, blockedUntil, phoneHint, nameOf } = require("./policy");

const BATCH = 400;

async function inBatches(db, docs, write) {
  for (let i = 0; i < docs.length; i += BATCH) {
    const batch = db.batch();
    for (const d of docs.slice(i, i + BATCH)) write(batch, d);
    await batch.commit();
  }
}

const notFound = (e) => e && (e.code === "auth/user-not-found" || e.errorInfo?.code === "auth/user-not-found");

/** Deletes `uid` everywhere except the Auth record, which is disabled when `blockNumber`. */
async function deleteAccount(db, auth, { uid, actorUid, self, blockNumber, reason = null, actor }) {
  const profileRef = db.collection("users").doc(uid);
  const snap = await profileRef.get();
  const profile = snap.exists ? snap.data() : {};
  const FieldValue = admin.firestore.FieldValue;

  // 1. Keep the reports as archived LGU records.
  const reports = await profileRef.collection("reports").get();
  const reporterName = reporterNameOf(profile);
  await inBatches(db, reports.docs, (b, d) =>
    b.update(d.ref, { ...accountArchiveFields(d.data(), reporterName), archivedAt: FieldValue.serverTimestamp() }));

  // 2. Personal inbox and nominations naming this account.
  const inbox = await profileRef.collection("notifications").get();
  const nominations = await db.collection("roleRequests").where("targetUid", "==", uid).get();
  await inBatches(db, [...inbox.docs, ...nominations.docs.filter((d) => d.data().status === "pending")],
    (b, d) => b.delete(d.ref));

  // 3. Sign-in.
  try {
    if (blockNumber) {
      await auth.updateUser(uid, { disabled: true });
      await auth.setCustomUserClaims(uid, null);
      await auth.revokeRefreshTokens(uid);
    } else {
      await auth.deleteUser(uid);
    }
  } catch (e) {
    if (!notFound(e)) throw e;
  }

  // 4. Block record, audit entry, then the profile.
  const at = Date.now();
  const batch = db.batch();
  if (blockNumber) {
    batch.set(db.collection("deleted_accounts").doc(uid), {
      deletedAt: admin.firestore.Timestamp.fromMillis(at),
      blockedUntil: admin.firestore.Timestamp.fromDate(blockedUntil(at)),
      deletedBy: self ? "self" : actorUid,
      reason: reason || null,
      blockNumber: true,
      phoneHint: phoneHint(profile.phoneNumber),
    });
  }
  const who = nameOf(profile);
  await writeAudit(db, {
    action: self ? "account_deleted" : "user_deleted",
    actorUid: self ? uid : actorUid,
    actor,
    municipality: profile.municipality || null,
    targetType: "user",
    targetId: uid,
    summary: self
      ? `${who} deleted their own account in the app. ${reports.size} report(s) kept as archived records.`
      : `Deleted the account of ${who} (${profile.role || "citizen"}${profile.municipality ? `, ${profile.municipality}` : ""})` +
        `${profile.testAccount === true ? ", a test account" : ""}. ${reports.size} report(s) kept as archived records.`,
    before: { name: profile.name || null, role: profile.role || "citizen", municipality: profile.municipality || null,
      barangay: profile.barangay || null, testAccount: profile.testAccount === true },
    after: { numberBlocked: blockNumber },
    source: self ? "app" : "dashboard",
    extra: { reason: reason || null },
  }, { batch });
  await batch.commit();
  if (snap.exists) {
    // Marked first so onUserDeleted knows this deletion is already logged.
    await profileRef.update({ deletionLogged: true });
    await profileRef.delete();
  }
  return { reportsArchived: reports.size, numberBlocked: blockNumber };
}

/** Lets the number sign up again: deletes the disabled sign-in and the block record. */
async function liftBlock(db, auth, uid) {
  try {
    await auth.deleteUser(uid);
  } catch (e) {
    if (!notFound(e)) throw e;
  }
  await db.collection("deleted_accounts").doc(uid).delete();
}

/** Lifts every block whose time is up. Returns how many. */
async function liftExpiredBlocks(db, auth, nowMs) {
  const due = await db.collection("deleted_accounts")
    .where("blockedUntil", "<=", admin.firestore.Timestamp.fromMillis(nowMs)).get();
  for (const d of due.docs) await liftBlock(db, auth, d.id);
  return due.size;
}

module.exports = { deleteAccount, liftBlock, liftExpiredBlocks };
