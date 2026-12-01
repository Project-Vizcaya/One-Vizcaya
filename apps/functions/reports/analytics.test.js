// Copyright (c) 2026 Project Vizcaya Team. All rights reserved.
// One Vizcaya. Use is governed by the LICENSE file at the repository root.

"use strict";

const { test } = require("node:test");
const assert = require("node:assert/strict");
const { analyticsScope, summarizeReports, manilaDay, FIELDS } = require("./analytics");
const { resolveSla } = require("./sla");

const NOW = Date.UTC(2026, 11, 1, 4, 0); // 1 Dec 2026, 12:00 Manila
const H = 3600e3;
const at = (hoursAgo) => ({ toMillis: () => NOW - hoursAgo * H });

test("scope: auditors and provincial admins choose; town and barangay admins see their own", () => {
  for (const role of ["auditor", "provincial_admin", "super_admin", "admin"]) {
    assert.deepEqual(analyticsScope(role, {}, null), { escalatedOnly: true }, role);
    assert.deepEqual(analyticsScope(role, {}, " Bambang "), { municipality: "Bambang" }, role);
  }
  const muni = { municipality: "Bambang" };
  assert.deepEqual(analyticsScope("municipal_admin", muni, null), { municipality: "Bambang" });
  assert.deepEqual(analyticsScope("municipal_admin", muni, "Bambang"), { municipality: "Bambang" });
  assert.equal(analyticsScope("municipal_admin", muni, "Solano").code, "permission-denied");
  assert.equal(analyticsScope("municipal_admin", {}, null).code, "permission-denied");
  assert.deepEqual(analyticsScope("barangay_admin", { ...muni, barangay: "Poblacion" }, "Bambang"),
    { municipality: "Bambang", barangay: "Poblacion" });
  assert.equal(analyticsScope("barangay_admin", muni, null).code, "permission-denied");
  for (const role of ["citizen", "responder", undefined, null]) {
    assert.equal(analyticsScope(role, muni, "Bambang").code, "permission-denied", String(role));
  }
});

test("the summary reads no personal field", () => {
  for (const f of ["userId", "userName", "userPhone", "name", "phone", "description", "location", "latitude",
    "longitude", "imageUrl", "photoLatitude", "photoLongitude", "notes", "onBehalfOf", "barangay"]) {
    assert.equal(FIELDS.includes(f), false, f);
  }
});

test("the page's figures: cards, breakdowns, daily trend and response times", () => {
  const sla = resolveSla(null); // critical 2 h, high 24 h, medium 72 h, low 168 h
  const reports = [
    // critical, open 3 h, unassigned: overdue
    { status: "reported", priority: "critical", category: "Flood", municipality: "Bambang", reportedAt: at(3) },
    // critical, ongoing, assigned, acknowledged after 1 h, referred after 2 h
    { status: "ongoing", priority: "critical", category: "Flood", municipality: "Bambang", reportedAt: at(1.5),
      acknowledgedAt: at(0.5), assignedResponder: "BFP Bambang" },
    // solved after 10 h; not open, so never overdue or unassigned
    { status: "solved", priority: "high", category: "Road", municipality: "Solano", reportedAt: at(100),
      acknowledgedAt: at(99), referredAt: at(98), resolvedAt: at(90) },
    // archived: not open
    { status: "archived", priority: "low", category: "Road", municipality: "Solano", reportedAt: at(24 * 400) },
    // no priority -> low (168 h); open 200 h: overdue; no category -> Other
    { status: "acknowledged", municipality: "Solano", reportedAt: at(200), acknowledgedAt: at(196) },
    // a timestamp before the report is ignored
    { status: "under_review", priority: "medium", category: "Road", municipality: "Bambang", reportedAt: at(5),
      acknowledgedAt: at(6), assignedResponder: "MEO" },
  ];
  const s = summarizeReports(reports, sla, NOW);
  assert.deepEqual(
    [s.total, s.criticalOpen, s.ongoing, s.resolved, s.unassigned, s.overdue],
    [6, 2, 1, 1, 2, 2]);
  assert.deepEqual(s.byCategory, { Flood: 2, Road: 3, Other: 1 });
  assert.deepEqual(s.byStatus, { reported: 1, ongoing: 1, solved: 1, archived: 1, acknowledged: 1, under_review: 1 });
  assert.deepEqual(s.byMunicipality, { Bambang: 3, Solano: 3 });
  // Daily totals for the last 13 weeks only, by Manila date.
  assert.deepEqual(s.daily, { "2026-12-01": 3, "2026-11-27": 1, "2026-11-23": 1 });
  assert.deepEqual(s.timeline.response, { median: 1, mean: 2, n: 3 });
  assert.deepEqual(s.timeline.referral, { median: 2, mean: 2, n: 1 });
  assert.deepEqual(s.timeline.resolution, { median: 10, mean: 10, n: 1 });

  // Province SLA targets apply.
  const strict = resolveSla({ hoursByPriority: { low: 300, critical: 4 } });
  assert.equal(summarizeReports(reports, strict, NOW).overdue, 0);
  assert.equal(summarizeReports([], sla, NOW).timeline.response, null);
});

test("Manila dates roll over at midnight Manila time", () => {
  assert.equal(manilaDay(Date.UTC(2026, 10, 30, 15, 59)), "2026-11-30");
  assert.equal(manilaDay(Date.UTC(2026, 10, 30, 16, 0)), "2026-12-01");
});
