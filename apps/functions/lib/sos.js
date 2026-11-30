// Copyright (c) 2026 Project Vizcaya Team. All rights reserved.
// One Vizcaya. Use is governed by the LICENSE file at the repository root.

"use strict";

// SOS lifecycle (P0). An sos_alerts document is open while its status is
// 'active' or 'dispatched'. It ends in one of two ways:
//   - staff close it: status 'resolved', with closureReason (resolved |
//     false_alarm | abuse), closedBy and closedAt. The mobile admin app still
//     writes only `disposition` and `resolvedBy`, so those are read as fallbacks;
//   - the resident taps "I'm safe now": status 'cancelled'.
// firestore.rules allow only staff to set 'resolved' and the closure fields.

const OPEN = ["active", "dispatched"];
const REASONS = ["resolved", "false_alarm", "abuse"];
const REASON_LABELS = { resolved: "resolved", false_alarm: "a false alarm", abuse: "misuse" };

// PENDING WORDING APPROVAL (FIXES.md open question 4): what the resident's
// phone shows when staff close their emergency. Neutral on purpose: a false
// alarm or misuse closure gets the same text as any other non-resolved close.
const NOTICE_TITLE = "Emergency closed";
const NOTICE_RESOLVED =
  "Your emergency has been marked resolved. If you still need help, call 911 or press SOS again.";
const NOTICE_CLOSED =
  "This emergency was closed by responders. If you still need help, call 911 or press SOS again.";

function reasonOf(d) {
  return (d && (d.closureReason || d.disposition)) || null;
}

/**
 * How this update ended the SOS, or null if it didn't.
 * @returns {{by: "staff"|"resident", reason: string, actorUid: string|null}|null}
 */
function closureOf(before, after) {
  if (!before || !after || !OPEN.includes(before.status)) return null;
  if (after.status === "resolved") {
    const r = reasonOf(after);
    return {
      by: "staff",
      reason: REASONS.includes(r) ? r : "resolved",
      actorUid: after.closedBy || after.resolvedBy || null,
    };
  }
  if (after.status === "cancelled") {
    return { by: "resident", reason: "cancelled", actorUid: after.uid || null };
  }
  return null;
}

/** True when this update newly marks the SOS as misuse (counts toward the flag). */
function newlyAbuse(before, after) {
  return reasonOf(after) === "abuse" && reasonOf(before) !== "abuse";
}

/**
 * The push to the resident's phone when staff close their SOS. The data part
 * lets a future app version stop location sharing in the background
 * (type "sos_closed"); the notification part is what today's app shows.
 */
function closureMessage(token, sosId, reason) {
  return {
    token,
    notification: { title: NOTICE_TITLE, body: reason === "resolved" ? NOTICE_RESOLVED : NOTICE_CLOSED },
    android: { priority: "high", notification: { channelId: "one_vizcaya_reports" } },
    data: { type: "sos_closed", sosId, closureReason: reason, click_action: "FLUTTER_NOTIFICATION_CLICK" },
  };
}

function place(d) {
  return [d.barangay ? `Brgy. ${d.barangay}` : null, d.municipality || null].filter(Boolean).join(", ");
}

function resident(d, startOfSentence = false) {
  const n = typeof d.name === "string" ? d.name.trim() : "";
  return n || (startOfSentence ? "A resident" : "a resident");
}

/** Audit sentence for a new SOS. */
function openedSummary(d, flagReason) {
  const where = place(d);
  return `${resident(d, true)} sent an SOS${where ? ` from ${where}` : ""}.`
    + (flagReason ? ` Flagged: ${flagReason}.` : "");
}

/** Audit sentence for a closed SOS. */
function closedSummary(d, closure, actorName) {
  const where = place(d);
  if (closure.by === "resident") {
    return `${resident(d, true)} ended their SOS${where ? ` from ${where}` : ""} ("I'm safe now").`;
  }
  return `${actorName || "An admin"} closed the SOS from ${resident(d)}${where ? ` (${where})` : ""}`
    + ` as ${REASON_LABELS[closure.reason] || closure.reason}.`;
}

module.exports = {
  OPEN, REASONS, closureOf, newlyAbuse, closureMessage, openedSummary, closedSummary,
  NOTICE_RESOLVED, NOTICE_CLOSED,
};
