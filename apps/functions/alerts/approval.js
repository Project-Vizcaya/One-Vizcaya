// Copyright (c) 2026 Project Vizcaya Team. All rights reserved.
// One Vizcaya. Use is governed by the LICENSE file at the repository root.

"use strict";

// Second approver for admin alerts (P2, PDRRMO §2).
//
// An admin-composed alert that is URGENT (sound, full-screen takeover) or
// PROVINCE-WIDE (reaches everyone) is not sent on one person's say-so. It is
// stored as a pending draft and needs approval by a DIFFERENT admin who is in
// scope for it. Routine single-town alerts still go out directly.
//
// Automated weather drafts (no requester) keep their existing rule: any
// in-scope admin may approve.
//
// Who is the second approver (project lead, decision 8):
//   • An urgent alert a MUNICIPAL admin requests for their town: another
//     municipal admin of the same town. If none decides it, the requester
//     may ask the provincial admins instead, with a short note saying why
//     (the draft is then `escalatedToProvince`). Until then a provincial admin
//     may not approve it. The requester may ask the province once the draft
//     has waited 5 minutes, or at once if they mark it "can't wait"
//     (life-threatening or imminent) and give the reason in the note
//     (project lead, decisions round 2). A provincial admin may still reject
//     it at any time.
//   • A province-wide alert: another provincial-tier admin.
//   • A town alert a provincial-tier admin requests: another provincial-tier
//     admin or a municipal admin of that town (unchanged).
// Nobody ever approves their own alert.

const PROVINCIAL_ROLES = ["admin", "provincial_admin", "super_admin"];
const NOTE_MIN = 5;
const NOTE_MAX = 500;
// How long a municipal admin's urgent alert waits for a town admin before
// the requester may ask the province without marking it "can't wait".
const ESCALATE_AFTER_MS = 5 * 60 * 1000;

/** @param {{urgent?: boolean, municipality?: string|null}} a */
function needsSecondApprover(a) {
  return a.urgent === true || !a.municipality;
}

/** May this caller propose an alert for `municipality` (null = province-wide)? */
function canPropose(role, profileMunicipality, municipality) {
  if (PROVINCIAL_ROLES.includes(role)) return true;
  return role === "municipal_admin" && !!profileMunicipality && !!municipality &&
    profileMunicipality === municipality;
}

/**
 * A municipal admin's town alert that has not been passed to the province:
 * only another admin of that town may approve it.
 * @param {object} d  the draft
 */
function awaitsTownAdmin(d) {
  return !!d.municipality && d.requestedByRole === "municipal_admin" && d.escalatedToProvince !== true;
}

const EXPIRED = {
  code: "failed-precondition",
  message: "This draft has expired; conditions may have changed, so it was not sent.",
};

/**
 * Why this caller may NOT make this decision on this draft, or null if they may.
 * @param {object} d  the draft
 * @param {{uid: string, role: string, profileMunicipality?: string,
 *          decision: "approve"|"reject", nowMs: number}} c
 * @returns {null | {code: string, message: string}}
 */
function decisionError(d, c) {
  if (d.status !== "pending") {
    return { code: "failed-precondition", message: `This alert was already ${d.status}.` };
  }
  const isRequester = !!d.requestedBy && d.requestedBy === c.uid;
  // The proposer may always withdraw their own alert.
  if (isRequester && c.decision === "reject") return null;

  const provinceWide = !d.municipality;
  const isProvincial = PROVINCIAL_ROLES.includes(c.role);
  const inScope = isProvincial ||
    (!provinceWide && c.role === "municipal_admin" && !!c.profileMunicipality &&
      c.profileMunicipality === d.municipality);
  if (!inScope) {
    return {
      code: "permission-denied",
      message: provinceWide
        ? "Only a provincial admin can decide a province-wide alert."
        : "Only an admin for this municipality can decide this alert.",
    };
  }
  if (c.decision === "approve") {
    if (isRequester) {
      return {
        code: "permission-denied",
        message: "A second admin must approve this alert; you cannot approve your own.",
      };
    }
    if (isProvincial && awaitsTownAdmin(d)) {
      return {
        code: "permission-denied",
        message: `Another ${d.municipality} admin must approve this alert. A provincial admin can approve it ` +
          "only after the requesting admin asks the province, with a note.",
      };
    }
    if (d.expiresAt && d.expiresAt.toMillis() < c.nowMs) return EXPIRED;
  }
  return null;
}

/** The requester's note to the provincial admins, trimmed, or null if too short. */
function escalationNote(raw) {
  const note = typeof raw === "string" ? raw.trim().slice(0, NOTE_MAX) : "";
  return note.length >= NOTE_MIN ? note : null;
}

/**
 * How long until the requester may ask the province without marking the
 * alert "can't wait": 0 once the draft has waited ESCALATE_AFTER_MS. A draft
 * not yet saved (no createdAt time) has the whole wait ahead.
 */
function escalationWaitMs(d, nowMs) {
  const created = d.createdAt && typeof d.createdAt.toMillis === "function" ? d.createdAt.toMillis() : nowMs;
  return Math.max(0, created + ESCALATE_AFTER_MS - nowMs);
}

/**
 * Why this caller may NOT ask the provincial admins to approve this draft
 * (decision 8, round 2), or null if they may.
 * @param {object} d  the draft
 * @param {{uid: string, note: unknown, cantWait?: boolean, nowMs: number}} c
 * @returns {null | {code: string, message: string, details?: object}}
 */
function escalationError(d, c) {
  if (d.status !== "pending") {
    return { code: "failed-precondition", message: `This alert was already ${d.status}.` };
  }
  if (!d.requestedBy || d.requestedBy !== c.uid) {
    return {
      code: "permission-denied",
      message: "Only the admin who requested this alert can ask a provincial admin to approve it.",
    };
  }
  if (!awaitsTownAdmin(d)) {
    return {
      code: "failed-precondition",
      message: d.escalatedToProvince === true
        ? "The provincial admins have already been asked to approve this alert."
        : "A provincial admin can already approve this alert.",
    };
  }
  if (d.expiresAt && d.expiresAt.toMillis() < c.nowMs) return EXPIRED;
  const waitMs = escalationWaitMs(d, c.nowMs);
  if (c.cantWait !== true && waitMs > 0) {
    return {
      code: "failed-precondition",
      message: `You can ask the provincial admins once the alert has waited ${ESCALATE_AFTER_MS / 60000} minutes ` +
        `for a ${d.municipality} admin, or now if it can't wait (life-threatening or imminent), with the reason in the note.`,
      details: { reason: "too_early", waitMs },
    };
  }
  if (!escalationNote(c.note)) {
    return {
      code: "invalid-argument",
      message: c.cantWait === true
        ? "Add a short note for the provincial admins saying why it can't wait (life-threatening or imminent)."
        : `Add a short note for the provincial admins saying why no other ${d.municipality} admin can approve it.`,
    };
  }
  return null;
}

/**
 * The admins (other than the requester) who may approve this draft now,
 * using the same rule as decideAlertDraft.
 * @param {object} d  the draft
 * @param {{uid: string, role: string, municipality?: string}[]} admins
 * @param {number} nowMs
 */
function eligibleApprovers(d, admins, nowMs) {
  return admins.filter((u) => decisionError(d, {
    uid: u.uid, role: u.role, profileMunicipality: u.municipality, decision: "approve", nowMs,
  }) === null);
}

/** "an urgent alert to Bambang: “Title”", for Audit Log summaries. */
function draftLabel(d) {
  const noun = [d.urgent ? "urgent" : null, d.requestedBy ? null : "automated", "alert"].filter(Boolean).join(" ");
  return `${/^[aeiou]/.test(noun) ? "an" : "a"} ${noun} to ${d.municipality || "the whole province"}: “${d.title}”`;
}

module.exports = {
  needsSecondApprover, canPropose, decisionError, awaitsTownAdmin,
  escalationNote, escalationWaitMs, escalationError, eligibleApprovers, draftLabel, PROVINCIAL_ROLES,
  ESCALATE_AFTER_MS,
};
