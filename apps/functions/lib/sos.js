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

// Misuse closures that make a pattern: the resident's notice says the LGU may
// contact them, and their next SOS is flagged for staff to call back first.
// Nothing ever limits, delays or blocks an SOS (project lead, DECISIONS 4).
const REPEAT_MISUSE = 2;

// DRAFT FOR THE PROJECT LEAD'S REVIEW (docs/4-app-and-website/sos-false-alarms.md):
// what the resident's phone shows when staff close their SOS. English only:
// the app keeps the chosen language on the phone, so the server can't pick one.
const NOTICES = {
  resolved: ["Emergency resolved",
    "Your emergency has been marked resolved. If you still need help, call 911 or press SOS again."],
  false_alarm: ["SOS closed: false alarm",
    "Responders closed this SOS as a false alarm. That's okay, accidental presses happen. "
    + "To cancel an SOS yourself, tap \u201cI'm safe now\u201d. If you need help, call 911 or press SOS again."],
  abuse: ["SOS closed: for emergencies only",
    "Responders found no emergency and closed this SOS as misuse. An SOS without an emergency "
    + "delays help for others and may be reported to your LGU. SOS is never blocked: "
    + "in a real emergency, call 911 or press SOS."],
  abuse_repeat: ["SOS closed: for emergencies only",
    "Responders closed another SOS from you as misuse. An SOS without an emergency delays help "
    + "for others, and your LGU may contact you about it. SOS is never blocked: "
    + "in a real emergency, call 911 or press SOS."],
};

// The resident's record of staff closures (sos_history/{uid}): written only
// here, on the server (firestore.rules: server-only collection).
const COUNTED = {
  false_alarm: ["falseAlarmCount", "lastFalseAlarmAt"],
  abuse: ["abuseCount", "lastAbuseAt"],
};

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

/** How staff closed this SOS, or null while it isn't closed by staff. */
function staffReason(d) {
  if (!d || d.status !== "resolved") return null;
  const r = reasonOf(d);
  return REASONS.includes(r) ? r : "resolved";
}

/**
 * How this update changes the resident's record of staff closures, or null.
 * A false alarm or misuse closure adds one; if staff later change the reason
 * (or reopen the SOS), the count moves with it.
 * @returns {{add: string|null, remove: string|null}|null}
 */
function historyChange(before, after) {
  const was = staffReason(before);
  const now = staffReason(after);
  if (was === now) return null;
  const add = COUNTED[now] ? now : null;
  const remove = COUNTED[was] ? was : null;
  return add || remove ? { add, remove } : null;
}

/** The sos_history record after `change`; `at` dates an added closure. */
function applyHistory(prev, change, sosId, at) {
  const next = { falseAlarmCount: (prev && prev.falseAlarmCount) || 0, abuseCount: (prev && prev.abuseCount) || 0 };
  if (change.remove) {
    const [count] = COUNTED[change.remove];
    next[count] = Math.max(0, next[count] - 1);
  }
  if (change.add) {
    const [count, last] = COUNTED[change.add];
    next[count] += 1;
    next[last] = at;
    next.lastSosId = sosId;
  }
  return next;
}

// How long the record is kept (project lead, decisions round 2; the period is
// still to be confirmed): 24 months after the resident's last SOS event, like
// archived reports, also after the account is deleted. Each write sets
// expireAt; deleteExpiredSosHistory (index.js) deletes the record after it.
const HISTORY_KEEP_MONTHS = 24;

const addMonths = (ms, months) => {
  const d = new Date(ms);
  d.setMonth(d.getMonth() + months);
  return d;
};

/** expireAt for a record whose resident's last SOS event was at `atMs`. */
function historyExpireAt(atMs) {
  return addMonths(atMs, HISTORY_KEEP_MONTHS);
}

/** Records last updated at or before this date expire, if they have no expireAt. */
function historyCutoff(nowMs) {
  return addMonths(nowMs, -HISTORY_KEEP_MONTHS);
}

/**
 * True when the record is past its keep period. A record written before
 * expireAt existed counts from its last update.
 */
function historyExpired(h, nowMs) {
  if (h.expireAt) return h.expireAt.toMillis() <= nowMs;
  return !!h.updatedAt && h.updatedAt.toMillis() <= historyCutoff(nowMs).getTime();
}

/** What staff see on a new SOS: the resident's earlier staff closures, or null. */
function priorClosures(h) {
  if (!h || !((h.falseAlarmCount || 0) > 0 || (h.abuseCount || 0) > 0)) return null;
  return {
    falseAlarmCount: h.falseAlarmCount || 0,
    abuseCount: h.abuseCount || 0,
    lastFalseAlarmAt: h.lastFalseAlarmAt || null,
    lastAbuseAt: h.lastAbuseAt || null,
  };
}

/**
 * Flag for a new SOS from someone with a pattern of misuse, or null: staff
 * call back first. False alarms alone never flag (accidental presses happen).
 * `legacyUser` is the profile, where misuse was counted before sos_history.
 */
function priorFlagReason(prior, legacyUser) {
  if (prior && prior.abuseCount >= REPEAT_MISUSE) return `${prior.abuseCount} earlier SOS closed as misuse`;
  if (legacyUser && (legacyUser.sosFlagged === true || (legacyUser.sosAbuseCount || 0) >= REPEAT_MISUSE)) {
    return "prior false / abuse reports";
  }
  return null;
}

/** [title, body] the resident sees; `abuseCount` includes this closure. */
function closureNotice(reason, abuseCount = 0) {
  if (reason === "abuse") return NOTICES[abuseCount >= REPEAT_MISUSE ? "abuse_repeat" : "abuse"];
  return NOTICES[reason] || NOTICES.resolved;
}

/**
 * The push to the resident's phone when staff close their SOS. The data part
 * lets a future app version stop location sharing in the background
 * (type "sos_closed"); the notification part is what today's app shows.
 */
function closureMessage(token, sosId, reason, abuseCount = 0) {
  const [title, body] = closureNotice(reason, abuseCount);
  return {
    token,
    notification: { title, body },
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
  OPEN, REASONS, REPEAT_MISUSE, NOTICES, closureOf, historyChange, applyHistory, priorClosures,
  priorFlagReason, closureNotice, closureMessage, openedSummary, closedSummary,
  HISTORY_KEEP_MONTHS, historyExpireAt, historyCutoff, historyExpired,
};
