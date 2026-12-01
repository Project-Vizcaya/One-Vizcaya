// Copyright (c) 2026 Project Vizcaya Team. All rights reserved.
// One Vizcaya. Use is governed by the LICENSE file at the repository root.

"use strict";

// Audit log entries for admin actions that had none (D7.1), plus the console's
// sign-in and export records (D7.3). Re-exported from index.js. The entries
// themselves are built in ./auditEvents.js; who acted comes from the stamps
// described there. The Firestore triggers use the default region, like the
// other triggers in index.js.

const { onDocumentWritten, onDocumentUpdated } = require("firebase-functions/v2/firestore");
const { HttpsError } = require("firebase-functions/v2/https");
const admin = require("firebase-admin");
const { callable } = require("./callable");
const { writeAudit, actorInfo } = require("./audit");
const ev = require("./auditEvents");

const ADMIN_ROLES = ["barangay_admin", "municipal_admin", "provincial_admin", "super_admin", "admin", "auditor"];
// Read the whole province's audit log: provincial admins and the read-only
// Auditor / Oversight role.
const PROVINCE_READERS = ["provincial_admin", "super_admin", "admin", "auditor"];

const eventMs = (event) => Date.parse(event.time) || Date.now();
const dataOf = (snap) => (snap && snap.exists ? snap.data() : null);

// Announcements: posted, edited, deleted (web console and the app).
exports.auditAnnouncementChange = onDocumentWritten("announcements/{announcementId}", async (event) => {
  const e = ev.announcementAuditEntry(dataOf(event.data.before), dataOf(event.data.after),
    event.params.announcementId, eventMs(event));
  if (e) await writeAudit(admin.firestore(), e);
});

// Responders directory: added, edited, removed.
exports.auditResponderChange = onDocumentWritten("responders/{responderId}", async (event) => {
  const e = ev.responderAuditEntry(dataOf(event.data.before), dataOf(event.data.after),
    event.params.responderId, eventMs(event));
  if (e) await writeAudit(admin.firestore(), e);
});

// Privacy (RA 10173) requests: status and reply changes by the DPO.
exports.auditPrivacyRequest = onDocumentUpdated("users/{userId}/dataRequests/{requestId}", async (event) => {
  const before = dataOf(event.data.before);
  const after = dataOf(event.data.after);
  const ids = { userId: event.params.userId, requestId: event.params.requestId };
  if (!ev.privacyAuditEntry(before, after, ids)) return;
  const db = admin.firestore();
  let name = null;
  try {
    const n = (await db.collection("users").doc(ids.userId).get()).get("name");
    if (typeof n === "string" && n.trim()) name = n.trim();
  } catch (e) {
    console.error("auditPrivacyRequest: profile read failed:", e);
  }
  await writeAudit(db, ev.privacyAuditEntry(before, after, ids, name));
});

// Switches the resident app reads (public_settings), e.g. the DPWH
// flood-control list's "Show to residents".
exports.auditPublicSettings = onDocumentWritten("public_settings/{docId}", async (event) => {
  const db = admin.firestore();
  for (const e of ev.settingAuditEntries(dataOf(event.data.before), dataOf(event.data.after), event.params.docId)) {
    await writeAudit(db, e);
  }
});

async function caller(request) {
  if (!request.auth) throw new HttpsError("unauthenticated", "Sign in first.");
  const db = admin.firestore();
  const actor = await actorInfo(db, request.auth.uid);
  // Same order as firestore.rules' role(): the Auth claim, then the profile.
  const role = request.auth.token.role || actor.actorRole;
  return { db, actor: { ...actor, actorRole: role || null }, role };
}

// The console calls this once, right after an admin confirms their sign-in
// code. Failed sign-ins (a wrong code) never reach the server, so they cannot
// be recorded without an unauthenticated write path, which is not added.
exports.recordAdminSignIn = callable("recordAdminSignIn", async (request) => {
  const { db, actor, role } = await caller(request);
  if (!ADMIN_ROLES.includes(role)) {
    throw new HttpsError("permission-denied", "Only admin sign-ins are recorded.");
  }
  // One entry per sign-in, even if the console calls twice.
  const authTime = Number(request.auth.token.auth_time) || null;
  if (authTime) {
    const dup = await db.collection("audit_logs")
      .where("action", "==", "admin_signed_in")
      .where("actorUid", "==", request.auth.uid)
      .where("authTime", "==", authTime)
      .limit(1).get();
    if (!dup.empty) return { recorded: false };
  }
  await writeAudit(db, {
    action: "admin_signed_in",
    actor,
    municipality: PROVINCE_READERS.includes(role) ? null : actor.actorMunicipality,
    targetType: "user",
    targetId: request.auth.uid,
    summary: "Signed in to the One Vizcaya console",
    source: "dashboard",
    extra: { authTime },
  });
  return { recorded: true };
});

// The Audit Log page calls this before it hands over a CSV, so every export
// is itself in the log. `filters` is the page's own one-line description.
exports.logAuditExport = callable("logAuditExport", async (request) => {
  const { db, actor, role } = await caller(request);
  const provincial = PROVINCE_READERS.includes(role);
  if (!provincial && role !== "municipal_admin") {
    throw new HttpsError("permission-denied", "Only admins who can read the audit log can export it.");
  }
  const { count, filters, municipality } = request.data || {};
  if (!Number.isInteger(count) || count < 0) {
    throw new HttpsError("invalid-argument", "The number of exported entries is missing.");
  }
  const desc = typeof filters === "string" ? filters.replace(/\s+/g, " ").trim().slice(0, 300) : "";
  // A municipal admin can only export their own town's entries.
  const town = provincial ? ev.town(municipality) : actor.actorMunicipality;
  await writeAudit(db, {
    action: "audit_exported",
    actor,
    municipality: town,
    targetType: "audit",
    targetId: null,
    summary: `Exported ${count} audit log ${count === 1 ? "entry" : "entries"} to CSV${desc ? ` (${desc})` : ""}`,
    source: "dashboard",
    extra: { rowCount: count, filters: desc || null },
  });
  return { ok: true };
});
