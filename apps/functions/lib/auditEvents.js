// Copyright (c) 2026 Project Vizcaya Team. All rights reserved.
// One Vizcaya. Use is governed by the LICENSE file at the repository root.

"use strict";

// What the audit triggers record (D7.1): pure functions from a document's
// before/after data to entries for writeAudit() (./audit.js). No Firestore
// here, so they are unit-tested in auditEvents.test.js.
//
// Who did it. A Firestore trigger carries no caller, so the client stamps the
// acting admin on the write itself:
//   updatedBy + updatedAt   reports (status, responder), announcements,
//                           responders, public settings
//   handledBy + handledAt   privacy requests
//   decidedBy               residency decisions
//   dispositionBy, reopenedBy, resolutionBy, referral.by  (older, same idea)
// firestore.rules accept a stamp only when it names the caller and, for the
// *At fields, the server's time, so nobody can put a change on someone else.
// A write without a NEW stamp (an older app, the Firebase console) is logged
// with the actor unknown; it is never guessed from an earlier stamp.

const STATUS = {
  reported: "Reported",
  acknowledged: "Acknowledged",
  under_review: "Under review",
  ongoing: "Ongoing",
  solved: "Resolved",
  closed: "Closed",
  archived: "Archived",
};

const DISPOSITION = {
  false_report: "a false report",
  duplicate: "a duplicate",
  incomplete: "incomplete",
  unverifiable: "could not be verified",
};

const PRIVACY_STATUS = {
  pending: "New",
  in_review: "In review",
  completed: "Completed",
  declined: "Declined",
};

// Public setting keys the audit log names, by document. Other keys in the
// same documents are left to whoever owns them.
const SETTINGS = {
  transparency: {
    floodControlPublic: { id: "dpwh_show_to_residents", label: "\"Show to residents\" for the DPWH flood-control list" },
  },
};

/** Milliseconds of a Firestore Timestamp, Date or number; null otherwise. */
function ms(v) {
  if (v == null) return null;
  if (typeof v.toMillis === "function") return v.toMillis();
  if (v instanceof Date) return v.getTime();
  if (typeof v === "number") return v;
  return null;
}

/** A town name, or null for a province-wide value ("", "all", "All Province"). */
function town(m) {
  if (typeof m !== "string") return null;
  const t = m.trim();
  return t && !["all", "all province"].includes(t.toLowerCase()) ? t : null;
}

function clip(s, n = 160) {
  const t = String(s ?? "").replace(/\s+/g, " ").trim();
  return t.length > n ? `${t.slice(0, n - 1)}…` : t;
}

/** The uid stamped on THIS write (its time changed), or null. */
function freshStamp(before, after, byField = "updatedBy", atField = "updatedAt") {
  const uid = after && after[byField];
  if (typeof uid !== "string" || !uid) return null;
  const now = ms(after[atField]);
  if (now === null) return null;
  if (before && ms(before[atField]) === now) return null;
  return uid;
}

/**
 * For a delete: the console stamps updatedBy/updatedAt just before deleting,
 * so the stamp counts only when it is that recent.
 */
function deleteStamp(data, eventMs, windowMs = 2 * 60 * 1000) {
  const uid = data && data.updatedBy;
  const at = ms(data && data.updatedAt);
  if (typeof uid !== "string" || !uid || at === null) return null;
  return Math.abs(eventMs - at) <= windowMs ? uid : null;
}

/** Keys whose values differ, ignoring `ignore`. */
function changedKeys(before, after, ignore = []) {
  const keys = new Set([...Object.keys(before || {}), ...Object.keys(after || {})]);
  return [...keys].filter((k) => !ignore.includes(k) &&
    JSON.stringify((before || {})[k] ?? null) !== JSON.stringify((after || {})[k] ?? null)).sort();
}

function pick(obj, keys, n = 300) {
  const out = {};
  for (const k of keys) {
    const v = (obj || {})[k];
    out[k] = typeof v === "string" ? clip(v, n) : v ?? null;
  }
  return out;
}

// ── Reports ──────────────────────────────────────────────────────────────────

function reportLabel(data, reportId) {
  return typeof data.incidentId === "string" && data.incidentId
    ? `report ${data.incidentId}`
    : `report ${reportId}`;
}

function reportBase(data, { userId, reportId }) {
  return {
    municipality: town(data.municipality),
    targetType: "report",
    targetId: `${userId}/${reportId}`,
    extra: { incidentId: data.incidentId || null, category: data.category || null },
  };
}

function withTail(text, data) {
  const tail = [data.municipality, data.category].filter(Boolean).join(" · ");
  return tail ? `${text} · ${tail}` : text;
}

/**
 * Status, disposition (close without action / re-open) and responder changes
 * on one report update. Referrals are auditReportReferral's.
 */
function reportAuditEntries(before, after, ids) {
  if (!before || !after) return [];
  const out = [];
  const label = reportLabel(after, ids.reportId);
  const base = reportBase(after, ids);
  const stamp = freshStamp(before, after);

  const was = before.disposition || null;
  const now = after.disposition || null;
  const dispChanged = was !== now || (now && before.dispositionReason !== after.dispositionReason);

  if (dispChanged && now) {
    const dup = now === "duplicate" && after.duplicateOf ? ` of ${after.duplicateOf}` : "";
    out.push({
      ...base,
      action: "report_closed_no_action",
      // Rule-enforced to be the acting admin (validDisposition).
      actorUid: after.dispositionBy || null,
      summary: withTail(`Closed ${label} without action as ${DISPOSITION[now] || now}${dup}: "${clip(after.dispositionReason)}"`, after),
      before: { status: before.status || null, disposition: was },
      after: { status: after.status || null, disposition: now, reason: after.dispositionReason || null, duplicateOf: after.duplicateOf || null },
    });
  } else if (dispChanged && !now) {
    out.push({
      ...base,
      action: "report_status_changed",
      // Rule-enforced when re-opening.
      actorUid: after.reopenedBy || stamp,
      summary: withTail(`Re-opened ${label} (closed as ${DISPOSITION[was] || was}) and moved it to ${STATUS[after.status] || after.status}`, after),
      before: { status: before.status || null, disposition: was },
      after: { status: after.status || null, disposition: null },
      extra: { ...base.extra, reopened: true },
    });
  } else if (before.status !== after.status) {
    // Archiving by the retention job or by the reporter's account deletion is
    // not an admin action (the deletion has its own entry).
    if (!(after.status === "archived" && !stamp)) {
      const bulk = typeof after.bulkId === "string" && after.bulkId && after.bulkId !== before.bulkId && stamp
        ? Number(after.bulkCount) || null : null;
      const solved = after.status === "solved" && after.resolutionNote ? `. Resolution: "${clip(after.resolutionNote)}"` : "";
      out.push({
        ...base,
        action: bulk ? "report_bulk_status_changed" : "report_status_changed",
        // resolutionBy is rule-enforced to be the admin who marks it solved.
        actorUid: stamp || (after.status === "solved" ? after.resolutionBy || null : null),
        summary: withTail(`Changed ${label} from ${STATUS[before.status] || before.status || "no status"} to ` +
          `${STATUS[after.status] || after.status}${bulk ? ` (one of ${bulk} reports changed together)` : ""}${solved}`, after),
        before: { status: before.status || null },
        after: { status: after.status || null, ...(after.status === "solved" ? { resolutionNote: after.resolutionNote || null } : {}) },
        extra: bulk ? { ...base.extra, bulkId: after.bulkId, bulkCount: bulk } : base.extra,
      });
    }
  }

  const a0 = before.assignedResponder || null;
  const a1 = after.assignedResponder || null;
  if (a0 !== a1) {
    out.push({
      ...base,
      action: "report_assigned",
      actorUid: stamp,
      summary: withTail(!a0 ? `Assigned ${label} to ${a1}`
        : !a1 ? `Removed ${a0} from ${label}`
          : `Reassigned ${label} from ${a0} to ${a1}`, after),
      before: { assignedResponder: a0 },
      after: { assignedResponder: a1 },
    });
  }
  return out;
}

/** A referral set or replaced (null when it did not change). */
function referralAuditEntry(before, after, ids) {
  if (!before || !after || !after.referral) return null;
  if (JSON.stringify(before.referral || null) === JSON.stringify(after.referral)) return null;
  const r = after.referral;
  const p = before.referral || null;
  const office = (x) => [x.officeType, x.officeName].filter(Boolean).join(" — ");
  const label = reportLabel(after, ids.reportId);
  const base = reportBase(after, ids);
  return {
    ...base,
    action: "report_referred",
    // Rule-enforced to be the acting admin (validReferral).
    actorUid: r.by || null,
    summary: withTail(p ? `Re-referred ${label} from ${office(p)} to ${office(r)}` : `Referred ${label} to ${office(r)}`, after) +
      (r.note ? `. Note: "${clip(r.note)}"` : ""),
    before: p ? { officeType: p.officeType || null, officeName: p.officeName || null } : null,
    after: { officeType: r.officeType || null, officeName: r.officeName || null, contact: r.contact || null, note: r.note || null },
    extra: {
      ...base.extra,
      officeType: r.officeType || null,
      officeName: r.officeName || null,
      previousOffice: p ? `${p.officeType || ""} ${p.officeName || ""}`.trim() : null,
    },
  };
}

/** A report filed for a resident without a smartphone (onBehalfOf). */
function proxyFilingEntry(data, ids) {
  const p = data && data.onBehalfOf;
  if (!p || typeof p !== "object") return null;
  const who = clip(p.name, 80) + (p.relationship ? ` (${clip(p.relationship, 40)})` : "");
  return {
    ...reportBase(data, ids),
    action: "report_filed_for_resident",
    // Rules let a report be created only under the filer's own uid.
    actorUid: ids.userId,
    summary: withTail(`Filed ${reportLabel(data, ids.reportId)} for ${who}`, data),
    after: { onBehalfOf: pick(p, ["name", "contact", "relationship"], 80) },
  };
}

// ── Announcements and responders ─────────────────────────────────────────────

const STAMP_KEYS = ["updatedBy", "updatedAt"];

function announcementAuditEntry(before, after, id, eventMs) {
  const d = after || before;
  if (!d) return null;
  const title = `"${clip(d.title, 100)}"`;
  const scope = town(d.municipality) ? `for ${d.municipality}` : "province-wide";
  const base = { municipality: town(d.municipality), targetType: "announcement", targetId: id };
  if (!before) {
    return {
      ...base,
      action: "announcement_created",
      actorUid: freshStamp(null, after),
      summary: `Posted ${d.urgent === true || d.isUrgent === true ? "an urgent" : "an"} announcement ${title} ${scope}`,
      after: pick(after, ["title", "body", "municipality", "urgent", "postedBy"]),
    };
  }
  if (!after) {
    return {
      ...base,
      action: "announcement_deleted",
      actorUid: deleteStamp(before, eventMs),
      summary: `Deleted the announcement ${title} (${scope})`,
      before: pick(before, ["title", "body", "municipality", "urgent", "postedBy"]),
    };
  }
  // delivery (push counts) is written by onNewAnnouncement, not a person.
  const keys = changedKeys(before, after, ["delivery", ...STAMP_KEYS]);
  if (!keys.length) return null;
  return {
    ...base,
    action: "announcement_updated",
    actorUid: freshStamp(before, after),
    summary: `Edited the announcement ${title} (${keys.join(", ")})`,
    before: pick(before, keys),
    after: pick(after, keys),
  };
}

function responderAuditEntry(before, after, id, eventMs) {
  const d = after || before;
  if (!d) return null;
  const name = `"${clip(d.name, 100)}"`;
  const where = [d.type, town(d.municipality) || "province-wide"].filter(Boolean).join(", ");
  const base = { municipality: town(d.municipality), targetType: "responder", targetId: id };
  const FIELDS = ["name", "type", "municipality", "phone", "altPhone", "email", "address", "verified"];
  if (!before) {
    return {
      ...base,
      action: "responder_created",
      actorUid: freshStamp(null, after),
      summary: `Added the responder ${name} (${where}${d.phone ? `, ${d.phone}` : ""})`,
      after: pick(after, FIELDS),
    };
  }
  if (!after) {
    return {
      ...base,
      action: "responder_deleted",
      actorUid: deleteStamp(before, eventMs),
      summary: `Removed the responder ${name} (${where})`,
      before: pick(before, FIELDS),
    };
  }
  const keys = changedKeys(before, after, STAMP_KEYS);
  if (!keys.length) return null;
  return {
    ...base,
    action: "responder_updated",
    actorUid: freshStamp(before, after),
    summary: `Edited the responder ${name} (${keys.join(", ")})`,
    before: pick(before, keys),
    after: pick(after, keys),
  };
}

// ── Residency, privacy requests, settings ───────────────────────────────────

function residencyAuditEntry(after, reqId) {
  if (!after || (after.status !== "approved" && after.status !== "rejected")) return null;
  const who = after.name ? clip(after.name, 80) : "a resident";
  const where = [after.barangay ? `Brgy. ${after.barangay}` : null, after.municipality].filter(Boolean).join(", ");
  const approved = after.status === "approved";
  return {
    action: approved ? "residency_approved" : "residency_rejected",
    // Rule-enforced to be the deciding admin.
    actorUid: after.decidedBy || null,
    municipality: town(after.municipality),
    targetType: "residency",
    targetId: reqId,
    summary: `${approved ? "Approved" : "Rejected"} the residency request of ${who}${where ? ` (${where})` : ""}`,
    before: { status: "pending" },
    after: { status: after.status },
    extra: { targetUid: after.uid || null, barangay: after.barangay || null },
  };
}

function privacyAuditEntry(before, after, ids, residentName) {
  if (!before || !after) return null;
  const s0 = before.status || "pending";
  const s1 = after.status || "pending";
  const n0 = before.responseNote || "";
  const n1 = after.responseNote || "";
  if (s0 === s1 && n0 === n1) return null;
  const what = `the privacy request "${clip(after.typeLabel || after.type || "Request", 60)}"` +
    (residentName ? ` from ${clip(residentName, 80)}` : "");
  const note = n1 && n1 !== n0 ? `. Note: "${clip(n1)}"` : "";
  return {
    action: "privacy_request_updated",
    actorUid: freshStamp(before, after, "handledBy", "handledAt"),
    municipality: null,
    targetType: "privacy_request",
    targetId: `${ids.userId}/${ids.requestId}`,
    summary: s0 !== s1
      ? `Marked ${what} as ${PRIVACY_STATUS[s1] || s1} (was ${PRIVACY_STATUS[s0] || s0})${note}`
      : `Changed the note on ${what}${note}`,
    before: { status: s0, responseNote: n0 || null },
    after: { status: s1, responseNote: n1 || null },
  };
}

function settingAuditEntries(before, after, docId) {
  const known = SETTINGS[docId];
  if (!known) return [];
  const out = [];
  const stamp = freshStamp(before, after);
  for (const [key, s] of Object.entries(known)) {
    const v0 = (before || {})[key] ?? null;
    const v1 = (after || {})[key] ?? null;
    if (v0 === v1) continue;
    out.push({
      action: "setting_changed",
      actorUid: stamp,
      municipality: null,
      targetType: "setting",
      targetId: s.id,
      summary: typeof v1 === "boolean"
        ? `Turned ${v1 ? "on" : "off"} ${s.label}`
        : `Changed ${s.label} from ${JSON.stringify(v0)} to ${JSON.stringify(v1)}`,
      before: { value: v0 },
      after: { value: v1 },
    });
  }
  return out;
}

module.exports = {
  ms, town, freshStamp, deleteStamp, changedKeys,
  reportAuditEntries, referralAuditEntry, proxyFilingEntry,
  announcementAuditEntry, responderAuditEntry,
  residencyAuditEntry, privacyAuditEntry, settingAuditEntries,
  STATUS,
};
