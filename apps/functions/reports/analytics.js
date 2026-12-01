// Copyright (c) 2026 Project Vizcaya Team. All rights reserved.
// One Vizcaya. Use is governed by the LICENSE file at the repository root.

"use strict";

// The Analytics page for the read-only Auditor (project lead, round 2):
// every figure the page shows, computed on the server, so an auditor never
// reads a report document. Only counts, daily totals and response-time
// statistics leave the server: no reporter name, phone or uid, photo,
// description, address or GPS position. getAnalyticsSummary (index.js) reads
// only the fields below.
//
// Admins keep the page computed in the browser from the reports. Keep the two
// in step: StatsGrid, ResponseTimeline and AnalyticsCharts in apps/web.

const { priorityOf } = require("./sla");

/** The only report fields the summary reads. */
const FIELDS = ["status", "priority", "category", "municipality", "reportedAt",
  "acknowledgedAt", "referredAt", "resolvedAt", "assignedResponder"];

const PROVINCIAL_ROLES = ["admin", "provincial_admin", "super_admin"];
// The trend chart shows up to 12 weeks, from the Monday of the first week.
const TREND_DAYS = 13 * 7;
const HOUR = 3600e3;

/**
 * Which reports this caller's Analytics covers, the same as the page's query
 * (useReports): a town's reports, or province-wide the reports escalated to
 * the Province. Auditors and provincial admins choose; a municipal admin sees
 * their town, a barangay admin their barangay.
 * @returns {{municipality?: string, barangay?: string, escalatedOnly?: true} | {code: string, message: string}}
 */
function analyticsScope(role, profile, requested) {
  const town = typeof requested === "string" && requested.trim() ? requested.trim() : null;
  if (role === "auditor" || PROVINCIAL_ROLES.includes(role)) {
    return town ? { municipality: town } : { escalatedOnly: true };
  }
  if (role === "municipal_admin" || role === "barangay_admin") {
    const own = (profile && profile.municipality) || "";
    if (!own || (town && town !== own)) {
      return { code: "permission-denied", message: "You can only see Analytics for your own municipality." };
    }
    if (role === "municipal_admin") return { municipality: own };
    if (!profile.barangay) return { code: "permission-denied", message: "Your profile has no barangay." };
    return { municipality: own, barangay: profile.barangay };
  }
  return { code: "permission-denied", message: "Only administrators and auditors can see Analytics." };
}

const ms = (v) => (v && typeof v.toMillis === "function" ? v.toMillis() : v instanceof Date ? v.getTime() : null);
const isOpen = (status) => !["solved", "closed", "archived"].includes(status);

/** "YYYY-MM-DD" in Asia/Manila (UTC+8, no daylight saving). */
function manilaDay(t) {
  return new Date(t + 8 * HOUR).toISOString().slice(0, 10);
}

/** Median, mean and count of hours, or null when there are none. */
function hourStats(values) {
  if (values.length === 0) return null;
  const s = [...values].sort((x, y) => x - y);
  const mid = Math.floor(s.length / 2);
  const median = s.length % 2 ? s[mid] : (s[mid - 1] + s[mid]) / 2;
  return { median, mean: s.reduce((a, b) => a + b, 0) / s.length, n: s.length };
}

function hoursBetween(a, b) {
  if (a === null || b === null) return null;
  const h = (b - a) / HOUR;
  return h >= 0 ? h : null;
}

/**
 * The Analytics page's figures for `reports` (report data, as read with
 * FIELDS), with the SLA targets (reports/sla.js resolveSla) at `nowMs`.
 */
function summarizeReports(reports, sla, nowMs) {
  const out = {
    total: 0, criticalOpen: 0, ongoing: 0, resolved: 0, unassigned: 0, overdue: 0,
    byCategory: {}, byStatus: {}, byMunicipality: {}, daily: {},
  };
  const response = [];
  const referral = [];
  const resolution = [];
  const since = nowMs - TREND_DAYS * 24 * HOUR;
  const add = (map, key) => { map[key] = (map[key] || 0) + 1; };

  for (const r of reports) {
    const status = r.status ?? "reported";
    const priority = r.priority ?? "low";
    const reported = ms(r.reportedAt);
    out.total += 1;
    if (isOpen(status)) {
      if (priority === "critical") out.criticalOpen += 1;
      if (!r.assignedResponder) out.unassigned += 1;
      if (reported !== null && (nowMs - reported) / HOUR > sla.hoursByPriority[priorityOf(priority)]) out.overdue += 1;
    }
    if (status === "ongoing") out.ongoing += 1;
    if (status === "solved") out.resolved += 1;
    add(out.byCategory, r.category ?? "Other");
    add(out.byStatus, status);
    add(out.byMunicipality, r.municipality ?? "");
    if (reported !== null && reported >= since) add(out.daily, manilaDay(reported));

    const h1 = hoursBetween(reported, ms(r.acknowledgedAt));
    if (h1 !== null) response.push(h1);
    const h2 = hoursBetween(reported, ms(r.referredAt));
    if (h2 !== null) referral.push(h2);
    const h3 = status === "solved" ? hoursBetween(reported, ms(r.resolvedAt)) : null;
    if (h3 !== null) resolution.push(h3);
  }
  out.timeline = { response: hourStats(response), referral: hourStats(referral), resolution: hourStats(resolution) };
  return out;
}

module.exports = { FIELDS, TREND_DAYS, analyticsScope, summarizeReports, manilaDay };
