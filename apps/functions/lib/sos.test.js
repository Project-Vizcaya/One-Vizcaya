// Copyright (c) 2026 Project Vizcaya Team. All rights reserved.
// One Vizcaya. Use is governed by the LICENSE file at the repository root.

"use strict";

const { test } = require("node:test");
const assert = require("node:assert/strict");
const {
  closureOf, newlyAbuse, closureMessage, openedSummary, closedSummary, NOTICE_RESOLVED, NOTICE_CLOSED,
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

test("misuse counts once, when the reason first becomes abuse", () => {
  assert.equal(newlyAbuse(open, { ...open, status: "resolved", closureReason: "abuse" }), true);
  assert.equal(newlyAbuse(open, { ...open, status: "resolved", disposition: "abuse" }), true);
  const abused = { ...open, status: "resolved", closureReason: "abuse" };
  assert.equal(newlyAbuse(abused, { ...abused, note: "x" }), false);
  assert.equal(newlyAbuse(open, { ...open, status: "resolved", closureReason: "false_alarm" }), false);
});

test("the resident's push carries a data part and neutral text", () => {
  const m = closureMessage("tok", "s1", "resolved");
  assert.equal(m.token, "tok");
  assert.deepEqual(m.data, { type: "sos_closed", sosId: "s1", closureReason: "resolved", click_action: "FLUTTER_NOTIFICATION_CLICK" });
  assert.equal(m.notification.body, NOTICE_RESOLVED);
  for (const r of ["false_alarm", "abuse"]) {
    const n = closureMessage("tok", "s1", r);
    assert.equal(n.notification.body, NOTICE_CLOSED);
    assert.equal(n.data.closureReason, r);
    assert.doesNotMatch(JSON.stringify(n.notification), /false|abuse|misuse/i);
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
