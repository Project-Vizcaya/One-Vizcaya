# Task: round-2 follow-ups (project lead's answers of 1 Dec) on the already-merged parts
Read DECISIONS-2.md (scratchpad) — also in the repo at docs/status/plan/decisions-round-2.md. Your worktree is
based on the merged work branch (it already contains the Audit, SOS, Broadcast, Users, mobile and Weather parts),
so base your diffs on the commit you start from (`git log -1` at start), not d474b14.

1. sos_history retention: kept 24 months after the resident's last SOS event, then deleted (also after account
   deletion). Add an expiry field (e.g. expireAt = last event + 24 months, set by onSosAlertUpdated/Created where
   sos_history is written) and a scheduled job (declare it with the existing `scheduled()` helper so it reports
   health) that deletes expired sos_history docs in batches. Unit-test the date math; emulator-test the job logic
   if practical. Update docs/4-app-and-website/sos-false-alarms.md and the privacy notice (PRIVACY.md, and the
   in-app policy text if it lists SOS data) with one sentence; mark the period for the lead's confirmation.
2. Escalating a municipal urgent alert to the Province: allowed only after the draft has been pending 5 minutes
   without a municipal decision, OR at once when the requester marks it "can't wait" (life-threatening /
   imminent) and gives the reason in the note. Enforce on the server (escalateAlertDraft and the propose path —
   check apps/functions/alerts/approval.js and index.js), show the remaining wait and the can't-wait option in
   the console (BroadcastCard / PendingAlertsCard), record canWait/reason in the draft and the audit entry. Keep
   provincial admins able to reject as now. Unit + emulator tests.
3. Add the NDRRMC Hotline's mobile number to the kept NDRRMC Operations Center record in the seed data (whatever
   seedResponders reads, and lib/offices.js if the kept-record logic lives there) as a second number (e.g.
   `altPhone` or a phones array — match the existing schema; check how the console and app display numbers and
   show both). Make the dry-run merge script carry it over too. Don't edit live Firestore data.
4. Auditor access: auditors get the WHOLE Analytics report built from summaries without personal data. Remove the
   auditor's read on full report documents (rules: reports collection group read for isAuditor), and serve the
   Analytics page to auditors from a server-side summary: a callable (e.g. getAnalyticsSummary, auditor and
   admins allowed, scope-aware) that aggregates exactly what the Analytics page charts need (counts by category,
   status, priority, municipality, barangay, time buckets, SLA/response times, resolution rates, and any map
   layer at a coarsened precision such as barangay centroid or 2-decimal lat/lng — never reporter name, phone,
   uid, photos, descriptions or exact GPS). Make the Analytics page use the summary when the user is an auditor
   (admins keep the current client-side Analytics). Check analytics.tsx and its components to match every chart.
   Emulator tests: auditor can't read report docs; the callable refuses citizens.
5. Check the Users page role change goes through setAdminRole (updates the Auth custom claim). If anything still
   writes users/{uid}.role directly from the console or mobile admin app, route it through setAdminRole too.
Run all affected checks (functions, emulator with flock, web build, flutter test if you touch apps/mobile).
Commit after every item. Report rules changes verbatim.
