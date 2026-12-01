// Copyright (c) 2026 Project Vizcaya Team. All rights reserved.
// One Vizcaya. Use is governed by the LICENSE file at the repository root.

"use strict";

const { test } = require("node:test");
const assert = require("node:assert/strict");
const {
  closureOf, historyChange, applyHistory, priorClosures, priorFlagReason, closureMessage,
  openedSummary, closedSummary, NOTICES, historyExpireAt, historyCutoff, historyExpired,
} = require("./sos");

const open = { uid: "res", name: "Juan Dela Cruz", municipality: "Bambang", barangay: "Poblacion", status: "active" };

test("a dashboard close is a staff closure with its reason and closer", () => {
  assert.deepEqual(
    closureOf(open, { ...open, status: "resolved", closureReason: "false_alarm", closedBy: "adm", disposition: "false_alarm", resolvedBy: "adm" }),
    { by: "staff", reason: "false_alarm", actorUid: "adm" });
});

test("the mobile admin's older close (disposition + resolvedBy) is read the same way", () => {
  assert.deepEqual(
    closureOf({ ...open, status: "dispatched" }, { ...open, status: "resolved", disposition: "abuse", resolvedBy: "adm" }),
    { by: "staff", reason: "abuse", actorUid: "adm" });
  // setStatus(resolved) with no disposition at all
  assert.deepEqual(closureOf(open, { ...open, status: "resolved", resolvedBy: "adm" }),
    { by: "staff", reason: "resolved", actorUid: "adm" });
});

test("\"I'm safe now\" is a resident closure", () => {
  assert.deepEqual(closureOf(open, { ...open, status: "cancelled" }), { by: "resident", reason: "cancelled", actorUid: "res" });
});

test("location updates, dispatch and edits to a closed SOS are not closures", () => {
  assert.equal(closureOf(open, { ...open, lat: 1 }), null);
  assert.equal(closureOf(open, { ...open, status: "dispatched" }), null);
  const closed = { ...open, status: "resolved", closureReason: "resolved" };
  assert.equal(closureOf(closed, { ...closed, note: "x" }), null);
  assert.equal(closureOf({ ...open, status: "cancelled" }, { ...open, status: "resolved" }), null);
});

test("a false alarm or misuse closure adds to the resident's record; resolved doesn't", () => {
  const closed = (reason) => ({ ...open, status: "resolved", closureReason: reason });
  assert.deepEqual(historyChange(open, closed("false_alarm")), { add: "false_alarm", remove: null });
  assert.deepEqual(historyChange(open, { ...open, status: "resolved", disposition: "abuse" }), { add: "abuse", remove: null });
  assert.equal(historyChange(open, closed("resolved")), null);
  assert.equal(historyChange(open, { ...open, status: "cancelled" }), null);
  // Edits to a closed SOS don't count twice; a changed reason moves the count.
  assert.equal(historyChange(closed("abuse"), { ...closed("abuse"), note: "x" }), null);
  assert.deepEqual(historyChange(closed("false_alarm"), closed("abuse")), { add: "abuse", remove: "false_alarm" });
  assert.deepEqual(historyChange(closed("abuse"), { ...open, status: "active" }), { add: null, remove: "abuse" });
  // Staff marking an SOS the resident ended themselves counts too.
  assert.deepEqual(historyChange({ ...open, status: "cancelled" }, closed("abuse")), { add: "abuse", remove: null });
});

test("the record keeps counts and the date of the last of each", () => {
  const first = applyHistory(undefined, { add: "false_alarm", remove: null }, "s1", "T1");
  assert.deepEqual(first, { falseAlarmCount: 1, abuseCount: 0, lastFalseAlarmAt: "T1", lastSosId: "s1" });
  const moved = applyHistory(first, { add: "abuse", remove: "false_alarm" }, "s1", "T2");
  assert.deepEqual(moved, { falseAlarmCount: 0, abuseCount: 1, lastAbuseAt: "T2", lastSosId: "s1" });
  assert.deepEqual(applyHistory({ abuseCount: 0 }, { add: null, remove: "abuse" }, "s1", "T3"),
    { falseAlarmCount: 0, abuseCount: 0 });
});

test("staff see earlier closures; only repeated misuse flags, false alarms never do", () => {
  assert.equal(priorClosures(undefined), null);
  assert.equal(priorClosures({ falseAlarmCount: 0, abuseCount: 0 }), null);
  const p = priorClosures({ falseAlarmCount: 3, lastFalseAlarmAt: "T", lastSosId: "s9", lastEventId: "e" });
  assert.deepEqual(p, { falseAlarmCount: 3, abuseCount: 0, lastFalseAlarmAt: "T", lastAbuseAt: null });
  assert.equal(priorFlagReason(p, {}), null);
  assert.equal(priorFlagReason(priorClosures({ abuseCount: 1 }), {}), null);
  assert.equal(priorFlagReason(priorClosures({ abuseCount: 2 }), {}), "2 earlier SOS closed as misuse");
  // Misuse counted on the profile before sos_history existed still flags.
  assert.equal(priorFlagReason(null, { sosAbuseCount: 2 }), "prior false / abuse reports");
  assert.equal(priorFlagReason(null, { sosFlagged: true }), "prior false / abuse reports");
  assert.equal(priorFlagReason(null, undefined), null);
});

test("the resident's push carries a data part and the notice for how it ended", () => {
  const m = closureMessage("tok", "s1", "resolved");
  assert.equal(m.token, "tok");
  assert.deepEqual(m.data, { type: "sos_closed", sosId: "s1", closureReason: "resolved", click_action: "FLUTTER_NOTIFICATION_CLICK" });
  assert.deepEqual([m.notification.title, m.notification.body], NOTICES.resolved);
  assert.match(m.notification.body, /call 911 or press SOS again/);

  const f = closureMessage("tok", "s1", "false_alarm");
  assert.equal(f.data.closureReason, "false_alarm");
  assert.deepEqual([f.notification.title, f.notification.body], NOTICES.false_alarm);
  assert.match(f.notification.body, /accidental presses happen/);
  assert.match(f.notification.body, /I'm safe now/);

  // Misuse warns; a repeat says the LGU may contact them. No text suggests a
  // limit or a block, and every one says how to get help.
  assert.equal(closureMessage("tok", "s1", "abuse").notification.body, NOTICES.abuse[1]);
  assert.equal(closureMessage("tok", "s1", "abuse", 1).notification.body, NOTICES.abuse[1]);
  assert.equal(closureMessage("tok", "s1", "abuse", 2).notification.body, NOTICES.abuse_repeat[1]);
  assert.match(NOTICES.abuse[1], /never blocked/);
  assert.match(NOTICES.abuse_repeat[1], /LGU may contact you/);
  for (const [, body] of Object.values(NOTICES)) {
    assert.match(body, /call 911/);
    assert.doesNotMatch(body, /suspend|disabled|\bban/i);
  }
});

test("audit sentences name the resident, the place and the reason", () => {
  assert.equal(openedSummary(open), "Juan Dela Cruz sent an SOS from Brgy. Poblacion, Bambang.");
  assert.equal(openedSummary({ municipality: "Solano" }, "rapid repeated SOS"),
    "A resident sent an SOS from Solano. Flagged: rapid repeated SOS.");
  assert.equal(closedSummary(open, { by: "staff", reason: "false_alarm" }, "Ana Reyes"),
    "Ana Reyes closed the SOS from Juan Dela Cruz (Brgy. Poblacion, Bambang) as a false alarm.");
  assert.equal(closedSummary({}, { by: "staff", reason: "abuse" }, null), "An admin closed the SOS from a resident as misuse.");
  assert.equal(closedSummary(open, { by: "resident", reason: "cancelled" }),
    "Juan Dela Cruz ended their SOS from Brgy. Poblacion, Bambang (\"I'm safe now\").");
});

test("the record is kept 24 months after the resident's last SOS event", () => {
  const at = Date.UTC(2026, 11, 1, 5, 30);
  assert.equal(historyExpireAt(at).getTime(), Date.UTC(2028, 11, 1, 5, 30));
  assert.equal(historyExpireAt(Date.UTC(2026, 0, 31)).getTime(), Date.UTC(2028, 0, 31));
  assert.equal(historyCutoff(Date.UTC(2028, 11, 1, 5, 30)).getTime(), at);

  const ts = (ms) => ({ toMillis: () => ms });
  const now = Date.UTC(2028, 11, 1, 5, 30);
  assert.equal(historyExpired({ expireAt: ts(now) }, now), true);
  assert.equal(historyExpired({ expireAt: ts(now + 1) }, now), false);
  // A later SOS moved expireAt on; an old last update doesn't matter then.
  assert.equal(historyExpired({ expireAt: ts(now + 1), updatedAt: ts(Date.UTC(2020, 0, 1)) }, now), false);
  // Written before expireAt existed: counts from the last update.
  assert.equal(historyExpired({ updatedAt: ts(at) }, now), true);
  assert.equal(historyExpired({ updatedAt: ts(at + 1) }, now), false);
  assert.equal(historyExpired({}, now), false);
});
