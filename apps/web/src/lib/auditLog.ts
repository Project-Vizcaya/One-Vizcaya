// Copyright (c) 2026 Project Vizcaya Team. All rights reserved.
// One Vizcaya. Use is governed by the LICENSE file at the repository root.

// Audit Log page (D7.3): one shape for every entry, whatever wrote it, plus a
// readable sentence, labels and CSV. Entries are written only by Cloud
// Functions (apps/functions/lib/audit.js); current ones carry a `summary`
// sentence and the actor's name and role at the time. Older entries carry
// other fields (targetUid, reportId, decidedBy, reason, note…) and are
// described here from those. The oldest ones (written by the console before
// it stopped writing entries) only have `timestamp` and `details`.

import { Timestamp } from "firebase/firestore";

export interface AuditEntry {
  id: string;
  action: string;
  at: Date | null;
  actorUid: string | null;
  actorName: string | null;
  actorRole: string | null;
  actorMunicipality: string | null;
  municipality: string | null;
  targetType: string | null;
  targetId: string | null;
  summary: string | null;
  before: unknown;
  after: unknown;
  source: string | null;
  /** Written in the earliest format (timestamp + details, no `at`). */
  legacy: boolean;
  /** Every stored field, Timestamps as Dates. */
  raw: Record<string, unknown>;
}

export type AuditCategory =
  | "Reports" | "Emergencies" | "Broadcasts" | "Announcements" | "Responders" | "Users"
  | "Residency" | "Privacy requests" | "Settings" | "Sign-ins" | "Audit log" | "Other";

/** Every action name the log can hold, current and older ones. */
export const AUDIT_ACTIONS: Record<string, { label: string; category: AuditCategory }> = {
  report_status_changed: { label: "Report status changed", category: "Reports" },
  report_bulk_status_changed: { label: "Report status changed (bulk)", category: "Reports" },
  report_assigned: { label: "Responder assigned", category: "Reports" },
  report_referred: { label: "Referred to an office", category: "Reports" },
  report_closed_no_action: { label: "Closed without action", category: "Reports" },
  report_filed_for_resident: { label: "Filed for a resident", category: "Reports" },
  report_deleted: { label: "Report deleted", category: "Reports" },
  report_disposed: { label: "Closed without action (older entry)", category: "Reports" },
  report_reopened: { label: "Report re-opened (older entry)", category: "Reports" },
  report_rereferred: { label: "Re-referred (older entry)", category: "Reports" },
  escalation_approved: { label: "Escalation to the province approved", category: "Reports" },
  report_sla_breached: { label: "Report overdue", category: "Reports" },
  sos_opened: { label: "Emergency opened", category: "Emergencies" },
  sos_closed: { label: "Emergency closed", category: "Emergencies" },
  sos_marked_abuse: { label: "Emergency closed as abuse (older entry)", category: "Emergencies" },
  admin_alert_proposed: { label: "Alert sent for approval", category: "Broadcasts" },
  alert_draft_approved: { label: "Alert approved", category: "Broadcasts" },
  alert_draft_rejected: { label: "Alert rejected", category: "Broadcasts" },
  alert_draft_escalated: { label: "Alert passed to the province", category: "Broadcasts" },
  broadcast_sent: { label: "Broadcast sent", category: "Broadcasts" },
  admin_alert_approved: { label: "Admin alert approved (older entry)", category: "Broadcasts" },
  admin_alert_rejected: { label: "Admin alert rejected (older entry)", category: "Broadcasts" },
  automated_alert_approved: { label: "Automated alert approved (older entry)", category: "Broadcasts" },
  automated_alert_rejected: { label: "Automated alert rejected (older entry)", category: "Broadcasts" },
  announcement_created: { label: "Announcement posted", category: "Announcements" },
  announcement_updated: { label: "Announcement edited", category: "Announcements" },
  announcement_deleted: { label: "Announcement deleted", category: "Announcements" },
  responder_created: { label: "Responder added", category: "Responders" },
  responder_updated: { label: "Responder edited", category: "Responders" },
  responder_deleted: { label: "Responder removed", category: "Responders" },
  user_role_changed: { label: "User role changed", category: "Users" },
  user_deleted: { label: "User deleted", category: "Users" },
  user_deactivated: { label: "User deactivated", category: "Users" },
  user_reactivated: { label: "User reactivated", category: "Users" },
  user_marked_test: { label: "User marked as test account", category: "Users" },
  account_deleted: { label: "Resident deleted their account", category: "Users" },
  deleted_number_unblocked: { label: "Deleted number unblocked", category: "Users" },
  role_assigned_direct: { label: "Role assigned (older entry)", category: "Users" },
  role_request_approved: { label: "Role nomination approved", category: "Users" },
  role_request_rejected: { label: "Role nomination rejected", category: "Users" },
  legacy_admin_migration: { label: "Legacy admin accounts migrated", category: "Users" },
  residency_approved: { label: "Residency approved", category: "Residency" },
  residency_rejected: { label: "Residency rejected", category: "Residency" },
  residency_certified: { label: "Residency approved (older entry)", category: "Residency" },
  privacy_request_updated: { label: "Privacy request updated", category: "Privacy requests" },
  setting_changed: { label: "Setting changed", category: "Settings" },
  admin_signed_in: { label: "Signed in", category: "Sign-ins" },
  admin_sign_in_failed: { label: "Sign-in failed", category: "Sign-ins" },
  audit_exported: { label: "Audit log exported", category: "Audit log" },
  ai_post_draft: { label: "AI post draft (Post Maker)", category: "Other" },
};

export const CATEGORY_ORDER: AuditCategory[] = [
  "Reports", "Emergencies", "Broadcasts", "Announcements", "Responders", "Users",
  "Residency", "Privacy requests", "Settings", "Sign-ins", "Audit log", "Other",
];

export const TARGET_TYPES: Record<string, string> = {
  report: "Report",
  sos: "Emergency",
  broadcast: "Broadcast",
  alert_draft: "Alert for approval",
  announcement: "Announcement",
  responder: "Responder",
  user: "User",
  residency: "Residency request",
  privacy_request: "Privacy request",
  setting: "Setting",
  audit: "Audit log",
};

const ROLE_LABELS: Record<string, string> = {
  super_admin: "Super Admin",
  provincial_admin: "Provincial Admin",
  admin: "Provincial Admin",
  municipal_admin: "Municipal Admin",
  barangay_admin: "Barangay Admin",
  auditor: "Auditor / Oversight",
  responder: "Responder",
  citizen: "Resident",
};
const PROVINCIAL = ["super_admin", "provincial_admin", "admin", "auditor"];

export const roleLabel = (r: string | null | undefined) => (r ? ROLE_LABELS[r] ?? r : "");
export const actionLabel = (a: string) => AUDIT_ACTIONS[a]?.label ?? a.replace(/_/g, " ");

/** "(Super Admin, Province)" / "(Municipal Admin, Bambang)". */
export function roleAndScope(role: string | null, municipality: string | null): string {
  if (!role) return "";
  const scope = PROVINCIAL.includes(role) ? "Province" : municipality || "";
  return [roleLabel(role), scope].filter(Boolean).join(", ");
}

const toDate = (v: unknown) => (v instanceof Timestamp ? v.toDate() : v instanceof Date ? v : null);
const str = (v: unknown) => (typeof v === "string" && v.trim() ? v.trim() : null);

function plain(v: unknown): unknown {
  if (v instanceof Timestamp) return v.toDate();
  if (Array.isArray(v)) return v.map(plain);
  if (v && typeof v === "object" && !(v instanceof Date)) {
    return Object.fromEntries(Object.entries(v as Record<string, unknown>).map(([k, x]) => [k, plain(x)]));
  }
  return v;
}

export function toAuditEntry(id: string, data: Record<string, unknown>): AuditEntry {
  const raw = plain(data) as Record<string, unknown>;
  const at = toDate(data.at) ?? toDate(data.timestamp);
  return {
    id,
    action: str(data.action) ?? "unknown",
    at,
    actorUid: str(data.actorUid) ?? legacyActorUid(data),
    actorName: str(data.actorName),
    actorRole: str(data.actorRole),
    actorMunicipality: str(data.actorMunicipality),
    municipality: str(data.municipality),
    targetType: str(data.targetType),
    targetId: str(data.targetId),
    summary: str(data.summary),
    before: raw.before ?? null,
    after: raw.after ?? null,
    source: str(data.source),
    legacy: !data.at && !!data.timestamp,
    raw,
  };
}

/** Who acted, in entries from before actorUid existed. */
function legacyActorUid(d: Record<string, unknown>): string | null {
  for (const k of ["decidedBy", "approvedBy", "referredBy", "requestedBy", "deletedBy", "uid", "userId"]) {
    const v = str(d[k]);
    if (v) return v;
  }
  return null;
}

/** Actions done by the system or the resident, not by an admin. */
export function systemActor(e: AuditEntry): string | null {
  if (e.action === "report_sla_breached") return "Automatic overdue check";
  if (e.action === "account_deleted") return "The resident";
  if (e.action === "report_deleted" && e.raw.cause === "retention_purge") return "Automatic retention";
  return null;
}

/** The report an entry is about: owner uid, report id and incident ID. */
export function reportRef(e: AuditEntry): { ownerUid: string | null; reportId: string; incidentId: string | null } | null {
  const incidentId = str(e.raw.incidentId);
  if (e.targetType === "report" && e.targetId?.includes("/")) {
    const [ownerUid, reportId] = e.targetId.split("/");
    return { ownerUid, reportId, incidentId };
  }
  const reportId = str(e.raw.reportId);
  if (!reportId) return null;
  return { ownerUid: str(e.raw.reportOwnerUid) ?? str(e.raw.targetUid), reportId, incidentId };
}

/** Emergency (SOS) or broadcast the entry is about, for a link. */
export function otherRef(e: AuditEntry): { kind: "sos" | "broadcast"; id: string } | null {
  if (e.targetType === "sos" && e.targetId) return { kind: "sos", id: e.targetId };
  const alertId = str(e.raw.alertId);
  if (alertId) return { kind: "sos", id: alertId };
  if ((e.targetType === "broadcast" || e.targetType === "alert_draft") && e.targetId) return { kind: "broadcast", id: e.targetId };
  const b = str(e.raw.broadcastId) ?? str(e.raw.draftId);
  return b ? { kind: "broadcast", id: b } : null;
}

const DISPOSITIONS: Record<string, string> = {
  false_report: "false report", duplicate: "duplicate", incomplete: "incomplete", unverifiable: "could not be verified",
};
const DELETION_CAUSE: Record<string, string> = {
  operator_deletion: "", retention_purge: " by the 24-month retention rule", unattributed: " outside the console (not attributed)",
};

/**
 * One readable sentence. Current entries carry it as `summary`; older ones are
 * described from their fields. `nameOf` turns a uid into a name when known.
 */
export function describe(e: AuditEntry, nameOf: (uid: string | null) => string | null = () => null): string {
  if (e.summary) return e.summary;
  const r = e.raw;
  const s = (k: string) => str(r[k]);
  const ref = reportRef(e);
  const report = ref ? `report ${ref.incidentId ?? ref.reportId}` : "a report";
  const tail = [s("municipality"), s("category")].filter(Boolean).join(" · ");
  const withTail = (t: string) => (tail ? `${t} · ${tail}` : t);
  const where = [s("barangay") ? `Brgy. ${s("barangay")}` : null, s("municipality")].filter(Boolean).join(", ");
  const person = (k: string) => nameOf(s(k)) ?? "a user";
  const town = s("municipality") ? `for ${s("municipality")}` : "province-wide";

  if (e.legacy) {
    const d = r.details && typeof r.details === "object" ? Object.entries(r.details as Record<string, unknown>) : [];
    return `${actionLabel(e.action)}${d.length ? ` — ${d.map(([k, v]) => `${k}: ${String(v)}`).join(" · ")}` : ""}`;
  }
  switch (e.action) {
    case "account_deleted":
      return `${s("reporterName") ?? "A resident"} deleted their account${s("note") ? `. ${s("note")}` : ""}`;
    case "residency_certified":
    case "residency_approved":
      return `Approved a residency request${where ? ` (${where})` : ""}`;
    case "residency_rejected":
      return `Rejected a residency request${where ? ` (${where})` : ""}`;
    case "escalation_approved":
      return withTail(`Approved ${report} for escalation to the province`);
    case "report_disposed":
      return withTail(`Closed ${report} without action as ${DISPOSITIONS[s("disposition") ?? ""] ?? s("disposition")}${s("reason") ? `: "${s("reason")}"` : ""}`);
    case "report_reopened":
      return withTail(`Re-opened ${report}`);
    case "report_referred":
    case "report_rereferred":
      return withTail(`${e.action === "report_rereferred" ? "Re-referred" : "Referred"} ${report} to ${[s("officeType"), s("officeName")].filter(Boolean).join(" — ")}`);
    case "report_sla_breached":
      return withTail(`${report[0].toUpperCase()}${report.slice(1)} passed its ${r.hoursAllowed ?? "?"} h response target ` +
        `(${s("priority") ?? "unknown"} priority, open ${r.hoursOpen ?? "?"} h); ${r.notifiedAdmins ?? 0} admin device(s) alerted`);
    case "report_deleted":
      return withTail(`Deleted ${report}${DELETION_CAUSE[s("cause") ?? ""] ?? ""}${s("reason") ? `: "${s("reason")}"` : ""}`);
    case "role_assigned_direct":
      return `Set ${person("targetUid")}'s role to ${roleLabel(s("role")) || s("role")}${where ? ` (${where})` : ""}`;
    case "role_request_approved":
    case "role_request_rejected":
      return `${e.action.endsWith("approved") ? "Approved" : "Rejected"} the nomination of ${person("targetUid")} as ${roleLabel(s("role")) || s("role")}`;
    case "legacy_admin_migration":
      return `Moved ${r.count ?? 0} legacy admin account(s) to Provincial Admin`;
    case "sos_marked_abuse":
      return `Closed an emergency as abuse (${r.abuseCount ?? "?"} so far for this resident)${s("municipality") ? ` · ${s("municipality")}` : ""}`;
    case "admin_alert_proposed":
      return `Asked a second admin to approve ${r.urgent ? "an urgent" : "a"} alert ${town}`;
    case "admin_alert_approved":
    case "admin_alert_rejected":
    case "automated_alert_approved":
    case "automated_alert_rejected": {
      const kind = e.action.startsWith("admin") ? "admin" : "automated";
      const verb = e.action.endsWith("approved") ? "Approved" : "Rejected";
      return `${verb} ${r.urgent ? "an urgent" : "an"} ${kind} alert ${town}${s("note") ? `: "${s("note")}"` : ""}`;
    }
    case "ai_post_draft":
      return `Drafted post text with the AI helper (${[s("template"), s("lang")].filter(Boolean).join(", ")})`;
    default: {
      const t = e.targetType ? `${TARGET_TYPES[e.targetType] ?? e.targetType}${e.targetId ? ` ${e.targetId}` : ""}` : "";
      return `${actionLabel(e.action)}${t ? ` · ${t}` : ""}`;
    }
  }
}

/** Exact Philippine time, e.g. "Nov 30, 2026, 2:14:05 PM". */
export function manilaTime(d: Date | null): string {
  if (!d) return "Time not recorded";
  return d.toLocaleString("en-PH", { timeZone: "Asia/Manila", dateStyle: "medium", timeStyle: "medium" });
}

/** Start/end of a yyyy-mm-dd day in Manila time. */
export function manilaDay(day: string, end: boolean): Date | null {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(day)) return null;
  return new Date(`${day}T${end ? "23:59:59.999" : "00:00:00"}+08:00`);
}

export function targetLabel(e: AuditEntry): string {
  const ref = reportRef(e);
  if (ref) return `Report ${ref.incidentId ?? ref.reportId}`;
  if (!e.targetType) return "";
  return `${TARGET_TYPES[e.targetType] ?? e.targetType}${e.targetId ? ` ${e.targetId}` : ""}`;
}

/** A CSV cell: quoted, and never read as a spreadsheet formula. */
function cell(v: string): string {
  const safe = /^[=+\-@\t\r]/.test(v) ? `'${v}` : v;
  return `"${safe.replace(/"/g, '""')}"`;
}

export function auditCsv(rows: AuditEntry[], actorOf: (e: AuditEntry) => { name: string; role: string }, nameOf: (uid: string | null) => string | null): string {
  const head = ["Date and time (Manila)", "Actor", "Role", "Municipality", "Action", "Target", "Summary", "Target ID", "Entry ID"];
  const lines = rows.map((e) => {
    const a = actorOf(e);
    return [
      manilaTime(e.at), a.name, a.role, e.municipality ?? "Province-wide", actionLabel(e.action),
      targetLabel(e), describe(e, nameOf), e.targetId ?? "", e.id,
    ].map(cell).join(",");
  });
  return "﻿" + [head.map(cell).join(","), ...lines].join("\r\n");
}

/** Lower-cased text a search looks through. */
export function searchText(e: AuditEntry, nameOf: (uid: string | null) => string | null): string {
  return [
    describe(e, nameOf), e.actorName, nameOf(e.actorUid), e.action, actionLabel(e.action), e.municipality,
    e.targetId, reportRef(e)?.incidentId, reportRef(e)?.reportId, e.id, JSON.stringify(e.raw),
  ].filter(Boolean).join(" ").toLowerCase();
}
