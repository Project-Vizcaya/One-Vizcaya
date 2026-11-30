// Copyright (c) 2026 Project Vizcaya Team. All rights reserved.
// One Vizcaya. Use is governed by the LICENSE file at the repository root.

const test = require("node:test");
const assert = require("node:assert/strict");
const ev = require("./auditEvents");

const T = (n) => ({ toMillis: () => n });
const IDS = { userId: "citizen", reportId: "r1" };
const REPORT = {
  municipality: "Bambang", category: "Water & Sewage Systems", incidentId: "NV-BAM-20261130-3423B6",
  status: "reported",
};

test("freshStamp: only a stamp whose time changed on this write counts", () => {
  assert.equal(ev.freshStamp({}, { updatedBy: "a", updatedAt: T(2) }), "a");
  assert.equal(ev.freshStamp(null, { updatedBy: "a", updatedAt: T(2) }), "a");
  // Same stamp as before: an unstamped write by someone else.
  assert.equal(ev.freshStamp({ updatedBy: "a", updatedAt: T(2) }, { updatedBy: "a", updatedAt: T(2) }), null);
  assert.equal(ev.freshStamp({}, { updatedBy: "a" }), null);
  assert.equal(ev.freshStamp({}, { updatedAt: T(2) }), null);
  assert.equal(ev.freshStamp({ handledAt: T(1) }, { handledBy: "d", handledAt: T(5) }, "handledBy", "handledAt"), "d");
});

test("deleteStamp: counts only a stamp written just before the delete", () => {
  assert.equal(ev.deleteStamp({ updatedBy: "a", updatedAt: T(1000) }, 31_000), "a");
  assert.equal(ev.deleteStamp({ updatedBy: "a", updatedAt: T(1000) }, 1000 + 3 * 60 * 1000), null);
  assert.equal(ev.deleteStamp({ title: "x" }, 1000), null);
});

test("a status change reads as a sentence and names the stamped admin", () => {
  const [e] = ev.reportAuditEntries(REPORT,
    { ...REPORT, status: "acknowledged", updatedBy: "admin1", updatedAt: T(5) }, IDS);
  assert.equal(e.action, "report_status_changed");
  assert.equal(e.actorUid, "admin1");
  assert.equal(e.summary,
    "Changed report NV-BAM-20261130-3423B6 from Reported to Acknowledged · Bambang · Water & Sewage Systems");
  assert.equal(e.targetType, "report");
  assert.equal(e.targetId, "citizen/r1");
  assert.equal(e.municipality, "Bambang");
  assert.equal(e.extra.incidentId, "NV-BAM-20261130-3423B6");
  assert.deepEqual(e.before, { status: "reported" });
  assert.deepEqual(e.after, { status: "acknowledged" });
});

test("a status change without a new stamp is logged with the actor unknown", () => {
  const prev = { ...REPORT, updatedBy: "admin1", updatedAt: T(5) };
  const [e] = ev.reportAuditEntries(prev, { ...prev, status: "ongoing" }, IDS);
  assert.equal(e.action, "report_status_changed");
  assert.equal(e.actorUid, null);
});

test("solving falls back to the rule-enforced resolutionBy and quotes the resolution", () => {
  const [e] = ev.reportAuditEntries({ ...REPORT, status: "ongoing" },
    { ...REPORT, status: "solved", resolutionBy: "admin2", resolutionNote: "Pipe repaired by the water district." }, IDS);
  assert.equal(e.actorUid, "admin2");
  assert.match(e.summary, /to Resolved\. Resolution: "Pipe repaired by the water district\."/);
});

test("a bulk change is marked as one of N, only with a fresh stamp and a new bulk id", () => {
  const [e] = ev.reportAuditEntries(REPORT,
    { ...REPORT, status: "acknowledged", updatedBy: "a", updatedAt: T(5), bulkId: "b1", bulkCount: 4 }, IDS);
  assert.equal(e.action, "report_bulk_status_changed");
  assert.match(e.summary, /\(one of 4 reports changed together\)/);
  assert.equal(e.extra.bulkCount, 4);
  // A later single change keeps the old bulkId on the document.
  const prev = { ...REPORT, status: "acknowledged", updatedBy: "a", updatedAt: T(5), bulkId: "b1", bulkCount: 4 };
  const [s] = ev.reportAuditEntries(prev, { ...prev, status: "ongoing", updatedAt: T(9) }, IDS);
  assert.equal(s.action, "report_status_changed");
});

test("closing without action and re-opening use the rule-enforced actors", () => {
  const closed = {
    ...REPORT, status: "closed", disposition: "duplicate", dispositionReason: "Same as NV-BAM-1",
    dispositionBy: "m1", duplicateOf: "NV-BAM-1",
  };
  const [c] = ev.reportAuditEntries(REPORT, closed, IDS);
  assert.equal(c.action, "report_closed_no_action");
  assert.equal(c.actorUid, "m1");
  assert.match(c.summary, /^Closed report NV-BAM-20261130-3423B6 without action as a duplicate of NV-BAM-1: "Same as NV-BAM-1"/);
  const [r] = ev.reportAuditEntries(closed, { ...REPORT, status: "under_review", reopenedBy: "m2" }, IDS);
  assert.equal(r.action, "report_status_changed");
  assert.equal(r.actorUid, "m2");
  assert.match(r.summary, /^Re-opened .* \(closed as a duplicate\) and moved it to Under review/);
  assert.equal(ev.reportAuditEntries(closed, closed, IDS).length, 0);
});

test("assigning, reassigning and removing a responder", () => {
  const s = { updatedBy: "a", updatedAt: T(5) };
  const [a] = ev.reportAuditEntries(REPORT, { ...REPORT, ...s, assignedResponder: "BFP Bambang" }, IDS);
  assert.equal(a.action, "report_assigned");
  assert.equal(a.actorUid, "a");
  assert.match(a.summary, /^Assigned report NV-BAM-20261130-3423B6 to BFP Bambang/);
  const [b] = ev.reportAuditEntries({ ...REPORT, assignedResponder: "BFP Bambang" },
    { ...REPORT, assignedResponder: "PNP Bambang" }, IDS);
  assert.match(b.summary, /^Reassigned .* from BFP Bambang to PNP Bambang/);
  const [c] = ev.reportAuditEntries({ ...REPORT, assignedResponder: "PNP Bambang" }, REPORT, IDS);
  assert.match(c.summary, /^Removed PNP Bambang from report/);
});

test("archiving by the retention job is not an admin action; other edits write nothing", () => {
  assert.equal(ev.reportAuditEntries(REPORT, { ...REPORT, status: "archived" }, IDS).length, 0);
  assert.equal(ev.reportAuditEntries(REPORT, { ...REPORT, notes: [{ text: "x" }], acknowledgedAt: T(1) }, IDS).length, 0);
});

test("referral and re-referral", () => {
  const r1 = { officeType: "MDRRMO", officeName: "MDRRMO Bambang", by: "m1", at: T(1) };
  const e = ev.referralAuditEntry(REPORT, { ...REPORT, referral: r1 }, IDS);
  assert.equal(e.action, "report_referred");
  assert.equal(e.actorUid, "m1");
  assert.match(e.summary, /^Referred report NV-BAM-20261130-3423B6 to MDRRMO — MDRRMO Bambang · Bambang/);
  const r2 = { officeType: "BFP", officeName: "BFP Bambang", by: "m2", at: T(2), note: "Fire risk" };
  const re = ev.referralAuditEntry({ ...REPORT, referral: r1 }, { ...REPORT, referral: r2 }, IDS);
  assert.match(re.summary, /^Re-referred .* from MDRRMO — MDRRMO Bambang to BFP — BFP Bambang .*\. Note: "Fire risk"$/);
  assert.equal(re.extra.previousOffice, "MDRRMO MDRRMO Bambang");
  assert.equal(ev.referralAuditEntry({ ...REPORT, referral: r1 }, { ...REPORT, referral: r1, status: "ongoing" }, IDS), null);
});

test("a report filed for a resident names the filer and the resident", () => {
  const e = ev.proxyFilingEntry({ ...REPORT, onBehalfOf: { name: "Lola Maria", relationship: "grandmother" } },
    { userId: "brgyAdmin", reportId: "r9" });
  assert.equal(e.action, "report_filed_for_resident");
  assert.equal(e.actorUid, "brgyAdmin");
  assert.equal(e.targetId, "brgyAdmin/r9");
  assert.match(e.summary, /^Filed report NV-BAM-20261130-3423B6 for Lola Maria \(grandmother\)/);
  assert.equal(ev.proxyFilingEntry(REPORT, IDS), null);
});

test("announcements: created, edited (content only), deleted", () => {
  const a = { title: "Road closed", body: "Bridge repair", municipality: "Bambang", urgent: false, updatedBy: "m1", updatedAt: T(1) };
  const c = ev.announcementAuditEntry(null, a, "a1", 1);
  assert.equal(c.action, "announcement_created");
  assert.equal(c.actorUid, "m1");
  assert.equal(c.summary, "Posted an announcement \"Road closed\" for Bambang");
  // onNewAnnouncement's delivery counts, and a stamp-only write, are not edits.
  assert.equal(ev.announcementAuditEntry(a, { ...a, delivery: { attempted: 3 } }, "a1", 2), null);
  assert.equal(ev.announcementAuditEntry(a, { ...a, updatedBy: "p1", updatedAt: T(9) }, "a1", 9), null);
  const u = ev.announcementAuditEntry(a, { ...a, body: "Bridge repair until Friday", updatedBy: "p1", updatedAt: T(9) }, "a1", 9);
  assert.equal(u.action, "announcement_updated");
  assert.equal(u.actorUid, "p1");
  assert.deepEqual(u.after, { body: "Bridge repair until Friday" });
  const d = ev.announcementAuditEntry({ ...a, municipality: "all", updatedBy: "p1", updatedAt: T(10_000) }, null, "a1", 20_000);
  assert.equal(d.action, "announcement_deleted");
  assert.equal(d.actorUid, "p1");
  assert.equal(d.municipality, null);
  assert.equal(d.summary, "Deleted the announcement \"Road closed\" (province-wide)");
});

test("responders: added, edited, removed", () => {
  const r = { name: "BFP Bambang", type: "fire", municipality: "Bambang", phone: "0917", updatedBy: "m1", updatedAt: T(1) };
  assert.equal(ev.responderAuditEntry(null, r, "x", 1).summary, "Added the responder \"BFP Bambang\" (fire, Bambang, 0917)");
  const u = ev.responderAuditEntry(r, { ...r, phone: "0918", updatedAt: T(2) }, "x", 2);
  assert.equal(u.action, "responder_updated");
  assert.equal(u.summary, "Edited the responder \"BFP Bambang\" (phone)");
  assert.equal(ev.responderAuditEntry(r, null, "x", 3).action, "responder_deleted");
});

test("residency decisions name the resident and the deciding admin", () => {
  const e = ev.residencyAuditEntry({ status: "approved", name: "Juan Dela Cruz", barangay: "Poblacion", municipality: "Bambang", decidedBy: "b1", uid: "c1" }, "q1");
  assert.equal(e.action, "residency_approved");
  assert.equal(e.actorUid, "b1");
  assert.equal(e.summary, "Approved the residency request of Juan Dela Cruz (Brgy. Poblacion, Bambang)");
  assert.equal(ev.residencyAuditEntry({ status: "pending" }, "q1"), null);
});

test("privacy request status and note changes", () => {
  const b = { type: "reqAccess", typeLabel: "Access my data", status: "pending" };
  const e = ev.privacyAuditEntry(b, { ...b, status: "completed", responseNote: "Sent by email", handledBy: "dpo", handledAt: T(3) },
    { userId: "c1", requestId: "q1" }, "Juan Dela Cruz");
  assert.equal(e.action, "privacy_request_updated");
  assert.equal(e.actorUid, "dpo");
  assert.equal(e.summary, "Marked the privacy request \"Access my data\" from Juan Dela Cruz as Completed (was New). Note: \"Sent by email\"");
  assert.equal(ev.privacyAuditEntry(b, { ...b, handledAt: T(4) }, { userId: "c1", requestId: "q1" }), null);
});

test("settings: only the keys the audit log knows, with before and after", () => {
  const [e] = ev.settingAuditEntries({ floodControlPublic: false },
    { floodControlPublic: true, updatedBy: "p1", updatedAt: T(1) }, "transparency");
  assert.equal(e.action, "setting_changed");
  assert.equal(e.targetId, "dpwh_show_to_residents");
  assert.equal(e.actorUid, "p1");
  assert.deepEqual([e.before, e.after], [{ value: false }, { value: true }]);
  assert.match(e.summary, /^Turned on "Show to residents" for the DPWH flood-control list$/);
  assert.equal(ev.settingAuditEntries(null, { somethingElse: 1 }, "transparency").length, 0);
  assert.equal(ev.settingAuditEntries(null, { x: true }, "other_doc").length, 0);
});
