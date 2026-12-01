# Task: Audit Log (D7.1, D7.2, D7.3) and time labels (D6)
Read FIXES.md sections D7 and D6.

Other parts own broadcasts (D4), users/deletion (D8), SOS (P0), responders dropdown (D2), weather/PAGASA toggle (D3): they write their own audit entries with the shared action names in BRIEF.md, so don't instrument those flows; but the Audit Log page must render every action name in BRIEF.md well (readable sentence from `summary`, plus a sensible fallback per action).

Known root cause for D7.1 (verify): apps/web/src/hooks/useUsers.ts `useAuditLog` orders by `timestamp`, but every server-written entry uses `at`, so they never show. Legacy entries use various fields (targetUid, reportId, draftId, requestedBy, reporterName, note, cause, deletedBy, reason…): render those readably too, and include legacy entries that only have `timestamp` if practical (else say they're hidden).

- D7.1: list every admin action (reports: status change, bulk status change, assign responder, refer to office, close without action, file for a resident; announcements create/edit/delete; responders add/edit/remove; residency approve/reject; privacy request status+note; DPWH "Show on map"/"Show to residents" toggles; admin sign-ins). Check which already write entries (grep audit_logs in apps/functions) and add the missing ones SERVER-SIDE with writeAudit: preferably Firestore triggers that diff before/after (actor from fields the client already stamps, e.g. updatedBy/lastUpdatedBy — check; if no actor field exists, add one to the client write; require it in rules only if low-risk and tested; otherwise log the actor as unknown and say so). Reuse/extend existing triggers (auditReportDisposition, auditReportReferral, stampReportMilestones…) rather than adding parallel ones; keep each existing function in its current region (some are asia-southeast1); a NEW Firestore trigger must use the database's region (look at how existing report triggers declare region). Successful admin sign-ins: a small callable the console calls once after sign-in (action admin_signed_in). Failed sign-ins: only if possible without an unauthenticated write path; otherwise skip and say why.
- D7.2: remove "Clear shown" and per-entry delete (and the now-unused deleteAuditLog/clearAuditLogs). Rules: audit_logs read-only from clients (no create/update/delete for anyone). Emulator tests. No retention job (open question 10).
- D7.3: readable sentences with actor name + role; links for report/emergency/broadcast IDs (link to the list page with a search param if no detail route exists — check routes); exact Manila date-time next to relative time; expandable details (before/after, raw IDs); filters (date range, municipality, action type, actor, target type) + search; pagination with a total count (getCountFromServer) instead of the last 50; respect the Scope selector / role (municipal admins only their municipality — check what the rules allow them to read; make rules and UI agree; rule change only if needed, tested); CSV export of the filtered view with readable columns, export logged via a callable (audit_exported). Add composite indexes your queries need to firestore.indexes.json (keep its formatting style). Skip the Auditor role (open question 10).
- D6: write privacy request createdAt with serverTimestamp only (check the mobile write in apps/mobile/lib; if it uses the phone clock switch to FieldValue.serverTimestamp() — a one-line app change is OK here), and make the shared relative-time formatter (apps/web/src/lib/utils.ts timeAgo) treat up to ~1 minute in the future as "just now"; make sure other "time ago" labels use it.
Keep the console's existing visual style (see privacy-requests.tsx). Use errorMessage() for errors.

## Project lead's decisions (DECISIONS.md 10) — now in scope
- ADD a read-only "Auditor / Oversight" role (role id `auditor`, label "Auditor / Oversight") for PPDO, PDRRMO and
  the Provincial Administrator's Office: can view and export the Audit Log and view Analytics (province-wide), can't
  change anything (no writes anywhere; check every rule that grants admins writes doesn't accidentally include it).
  Add it everywhere the role list lives (functions VALID_ROLES and role helpers, firestore.rules role helpers,
  web ADMIN_ROLES / nav filtering / role labels, and the mobile role enum/labels only if the mobile app would
  otherwise break or mislabel it — keep mobile changes minimal: an auditor signing into the app should see the
  resident view or a clear "use the web console" message). Only a super admin can grant it (through the existing
  setAdminRole / nomination path). Emulator tests: auditor can read audit_logs/analytics data, can't write anything.
- Retention: research Philippine law before deciding (WebSearch): RA 10173 (Data Privacy Act) and NPC circulars
  on retention; RA 9470 (National Archives of the Philippines Act) and NAP's General Records Disposition Schedule
  (GRDS) for LGUs/government agencies (look for audit trails, logs, administrative records); COA rules if relevant.
  Write docs/3-agencies-and-legal/audit-log-retention.md: the recommended period, the legal basis with links, and
  the disposal process. If government records can't be destroyed without NAP disposal authority, DON'T build
  automatic deletion: document the process (and optionally a super-admin "export for archiving" path). If an
  automated job is legally fine, build it disabled by default with the period as a constant. Mark it for the
  lead's and legal review.
- The 3 old test entries: keep them (no answer).
