// Copyright (c) 2026 Project Vizcaya Team. All rights reserved.
// One Vizcaya. Use is governed by the LICENSE file at the repository root.

// One shape for every audit_logs entry (D7). Entries are written only here, on
// the server; Firestore rules deny every client create, update and delete.
//
//   action      machine name, e.g. "report_status_changed"
//   at          serverTimestamp() — the field the console sorts and filters on
//   actorUid, actorName, actorRole, actorMunicipality
//               who did it, as they were at the time (null for system jobs)
//   municipality  the scope the action applies to (null = province-wide)
//   targetType, targetId   e.g. "report" + "<uid>/<reportId>", "broadcast" + id
//   summary     one readable sentence for the console
//   before, after  changed values, where useful
//   source      "dashboard" | "app" | "function" | "system"
// Older entries carry other fields (targetUid, reportId, draftId…); the console
// reads those too, so callers may pass extra fields through `extra`.
const admin = require("firebase-admin");

const ROLE_LABELS = {
  super_admin: "Super Admin",
  provincial_admin: "Provincial Admin",
  municipal_admin: "Municipal Admin",
  barangay_admin: "Barangay Admin",
  admin: "Admin",
  responder: "Responder",
  citizen: "Citizen",
};

/** Name, role and municipality of `uid` now, for the "at the time" fields. */
async function actorInfo(db, uid) {
  if (!uid) return { actorUid: null, actorName: null, actorRole: null, actorMunicipality: null };
  let data = {};
  try {
    const snap = await db.collection("users").doc(uid).get();
    data = snap.exists ? snap.data() : {};
  } catch (e) {
    console.error("audit actorInfo:", e);
  }
  return {
    actorUid: uid,
    actorName: typeof data.name === "string" && data.name.trim() ? data.name.trim() : null,
    actorRole: typeof data.role === "string" ? data.role : null,
    actorMunicipality: typeof data.municipality === "string" ? data.municipality : null,
  };
}

function clean(v) {
  if (v === undefined) return null;
  // Timestamps and FieldValue sentinels (serverTimestamp) are kept as they
  // are: copying their fields would store an empty map instead of the time.
  if (v && typeof v === "object" && !Array.isArray(v) && !(v instanceof admin.firestore.Timestamp) &&
      !(v instanceof admin.firestore.FieldValue)) {
    const out = {};
    for (const [k, x] of Object.entries(v)) if (x !== undefined) out[k] = clean(x);
    return out;
  }
  return v;
}

/** Builds the entry without writing it (used by tests and batch callers). */
function buildEntry(actor, e) {
  return clean({
    action: e.action,
    ...actor,
    municipality: e.municipality ?? null,
    targetType: e.targetType ?? null,
    targetId: e.targetId ?? null,
    summary: e.summary ?? null,
    before: e.before ?? null,
    after: e.after ?? null,
    source: e.source ?? "function",
    ...(e.extra || {}),
    at: admin.firestore.FieldValue.serverTimestamp(),
  });
}

/**
 * Writes one entry. `e.actorUid` is resolved to name/role unless `e.actor` is
 * given already. Pass `{ batch }` or `{ tx }` to write inside one; for a
 * transaction, resolve the actor before the transaction starts.
 */
async function writeAudit(db, e, { batch, tx } = {}) {
  const actor = e.actor || (await actorInfo(db, e.actorUid));
  const ref = db.collection("audit_logs").doc();
  const entry = buildEntry(actor, e);
  if (batch) batch.set(ref, entry);
  else if (tx) tx.set(ref, entry);
  else await ref.set(entry);
  return ref.id;
}

module.exports = { writeAudit, actorInfo, buildEntry, ROLE_LABELS };
