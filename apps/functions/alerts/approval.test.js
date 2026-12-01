// Copyright (c) 2026 Project Vizcaya Team. All rights reserved.
// One Vizcaya. Use is governed by the LICENSE file at the repository root.

"use strict";

const { test } = require("node:test");
const assert = require("node:assert/strict");
const {
  needsSecondApprover, canPropose, decisionError, escalationNote, escalationError, eligibleApprovers, draftLabel,
} = require("./approval");

const NOW = 1_000_000;
const ts = (ms) => ({ toMillis: () => ms });
const draft = (x = {}) => ({ status: "pending", municipality: "Bambang", expiresAt: ts(NOW + 1), ...x });
const by = (uid, role, town, decision = "approve") => ({ uid, role, profileMunicipality: town, decision, nowMs: NOW });

test("urgent or province-wide needs a second approver; routine town alerts do not", () => {
  assert.equal(needsSecondApprover({ urgent: true, municipality: "Bambang" }), true);
  assert.equal(needsSecondApprover({ urgent: false, municipality: null }), true);
  assert.equal(needsSecondApprover({ urgent: false, municipality: "Bambang" }), false);
});

test("who may propose", () => {
  assert.equal(canPropose("provincial_admin", "", null), true);
  assert.equal(canPropose("municipal_admin", "Bambang", "Bambang"), true);
  assert.equal(canPropose("municipal_admin", "Bambang", "Solano"), false);
  assert.equal(canPropose("municipal_admin", "Bambang", null), false, "town admin cannot go province-wide");
  assert.equal(canPropose("municipal_admin", "", ""), false);
  assert.equal(canPropose("citizen", "Bambang", "Bambang"), false);
});

test("the proposer cannot approve their own alert, but can withdraw it", () => {
  const d = draft({ requestedBy: "a", urgent: true });
  assert.equal(decisionError(d, by("a", "municipal_admin", "Bambang")).code, "permission-denied");
  assert.equal(decisionError(d, by("a", "provincial_admin", "")).code, "permission-denied");
  assert.equal(decisionError(d, by("a", "municipal_admin", "Bambang", "reject")), null);
});

test("a second in-scope admin can approve", () => {
  const d = draft({ requestedBy: "a", urgent: true });
  assert.equal(decisionError(d, by("b", "municipal_admin", "Bambang")), null);
  assert.equal(decisionError(d, by("p", "provincial_admin", "")), null);
  assert.equal(decisionError(d, by("c", "municipal_admin", "Solano")).code, "permission-denied");
});

test("only provincial admins can decide a province-wide alert", () => {
  const d = draft({ requestedBy: "p1", municipality: null });
  assert.equal(decisionError(d, by("m", "municipal_admin", "Bambang")).code, "permission-denied");
  assert.equal(decisionError(d, by("p2", "provincial_admin", "")), null);
});

test("automated drafts (no requester) keep the one-approver rule", () => {
  assert.equal(decisionError(draft(), by("m", "municipal_admin", "Bambang")), null);
});

test("expired and already-decided drafts are refused", () => {
  assert.equal(decisionError(draft({ expiresAt: ts(NOW - 1) }), by("m", "municipal_admin", "Bambang")).code,
    "failed-precondition");
  assert.equal(decisionError(draft({ status: "approved" }), by("m", "municipal_admin", "Bambang")).code,
    "failed-precondition");
  // Rejecting an expired draft (dismissing it) is still allowed.
  assert.equal(decisionError(draft({ expiresAt: ts(NOW - 1) }), by("m", "municipal_admin", "Bambang", "reject")), null);
});

// ── decision 8: a municipal admin's urgent alert ────────────────────────────

const muniDraft = (x = {}) => draft({ requestedBy: "a", requestedByRole: "municipal_admin", urgent: true, ...x });

test("a municipal admin's alert needs another admin of the same town", () => {
  const d = muniDraft();
  assert.equal(decisionError(d, by("b", "municipal_admin", "Bambang")), null);
  assert.equal(decisionError(d, by("c", "municipal_admin", "Solano")).code, "permission-denied");
  assert.equal(decisionError(d, by("a", "municipal_admin", "Bambang")).code, "permission-denied", "not their own");
});

test("a provincial admin cannot approve it until the requester asks the province", () => {
  for (const role of ["provincial_admin", "super_admin", "admin"]) {
    const e = decisionError(muniDraft(), by("p", role, ""));
    assert.equal(e.code, "permission-denied", role);
    assert.match(e.message, /Another Bambang admin must approve/);
  }
  // A provincial admin may still reject it (oversight), as before.
  assert.equal(decisionError(muniDraft(), by("p", "provincial_admin", "", "reject")), null);
  // Once escalated with a note, a provincial admin may approve; a town admin still may too.
  const esc = muniDraft({ escalatedToProvince: true, escalationNote: "No other Bambang admin reachable" });
  assert.equal(decisionError(esc, by("p", "provincial_admin", "")), null);
  assert.equal(decisionError(esc, by("b", "municipal_admin", "Bambang")), null);
  assert.equal(decisionError(esc, by("a", "municipal_admin", "Bambang")).code, "permission-denied", "still not their own");
});

test("a town alert from a provincial admin keeps the existing rule", () => {
  const d = draft({ requestedBy: "p1", requestedByRole: "super_admin", urgent: true });
  assert.equal(decisionError(d, by("p2", "provincial_admin", "")), null);
  assert.equal(decisionError(d, by("b", "municipal_admin", "Bambang")), null);
  assert.equal(decisionError(d, by("p1", "super_admin", "")).code, "permission-denied");
});

test("escalation note: trimmed, at least 5 characters, at most 500", () => {
  assert.equal(escalationNote("  No other Bambang admin reachable; typhoon signal 3 "),
    "No other Bambang admin reachable; typhoon signal 3");
  assert.equal(escalationNote("    "), null);
  assert.equal(escalationNote("ok"), null);
  assert.equal(escalationNote(undefined), null);
  assert.equal(escalationNote("x".repeat(600)).length, 500);
});

test("only the requester can ask the province, with a note, while it waits for a town admin", () => {
  const note = "No other Bambang admin reachable; typhoon signal 3";
  const as = (uid, n = note) => ({ uid, note: n, nowMs: NOW });
  assert.equal(escalationError(muniDraft(), as("a")), null);
  assert.equal(escalationError(muniDraft(), as("b")).code, "permission-denied", "someone else");
  assert.equal(escalationError(muniDraft(), as("a", "")).code, "invalid-argument", "note is required");
  assert.equal(escalationError(muniDraft({ escalatedToProvince: true }), as("a")).code, "failed-precondition");
  assert.equal(escalationError(muniDraft({ status: "rejected" }), as("a")).code, "failed-precondition");
  assert.equal(escalationError(muniDraft({ expiresAt: ts(NOW - 1) }), as("a")).code, "failed-precondition");
  // Nothing to escalate: province-wide, a provincial requester, or an automated draft.
  assert.equal(escalationError(draft({ requestedBy: "a", requestedByRole: "provincial_admin", municipality: null }), as("a")).code,
    "failed-precondition");
  assert.equal(escalationError(draft({ requestedBy: "a", requestedByRole: "super_admin" }), as("a")).code,
    "failed-precondition");
  assert.equal(escalationError(draft(), as("a")).code, "permission-denied");
});

test("eligible approvers follow the same rule", () => {
  const admins = [
    { uid: "a", role: "municipal_admin", municipality: "Bambang" },
    { uid: "b", role: "municipal_admin", municipality: "Bambang" },
    { uid: "s", role: "municipal_admin", municipality: "Solano" },
    { uid: "p", role: "provincial_admin" },
    { uid: "su", role: "super_admin", municipality: "Bambang" },
  ];
  const ids = (d, list = admins) => eligibleApprovers(d, list, NOW).map((u) => u.uid);
  assert.deepEqual(ids(muniDraft()), ["b"]);
  assert.deepEqual(ids(muniDraft(), admins.filter((u) => u.uid !== "b")), [], "no other Bambang admin");
  assert.deepEqual(ids(muniDraft({ escalatedToProvince: true })), ["b", "p", "su"]);
  assert.deepEqual(ids(draft({ requestedBy: "p", requestedByRole: "provincial_admin", municipality: null })), ["su"]);
  assert.deepEqual(ids(draft({ requestedBy: "su", requestedByRole: "super_admin" })), ["a", "b", "p"]);
  assert.deepEqual(ids(draft()), ["a", "b", "p", "su"], "automated draft: any in-scope admin");
});

test("audit summaries name the alert readably", () => {
  assert.equal(draftLabel({ title: "Evacuate", urgent: true, municipality: "Bambang", requestedBy: "a" }),
    "an urgent alert to Bambang: “Evacuate”");
  assert.equal(draftLabel({ title: "Signal 2", urgent: false, municipality: null, requestedBy: "a" }),
    "an alert to the whole province: “Signal 2”");
  assert.equal(draftLabel({ title: "Rain", urgent: false, municipality: "Solano" }),
    "an automated alert to Solano: “Rain”");
  assert.equal(draftLabel({ title: "Wind", urgent: true, municipality: "Solano" }),
    "an urgent automated alert to Solano: “Wind”");
});
