# Project lead's answers, round 2 (2026-12-01) — follow-ups on the built parts
1. SOS messages and REPEAT_MISUSE = 2: approved as drafted (incl. "may be reported to your LGU", "your LGU may contact you").
2. sos_history: keep it for a SET period, then delete it. Chosen: 24 months after the resident's last SOS event
   (same as archived reports), also when the account is deleted; a scheduled job deletes expired records
   (it's a derived counter, not an official record; the sos_alerts themselves follow the report retention policy).
   Document it in sos-false-alarms.md and the privacy notice; flag the period for the lead's confirmation.
3. Escalating a municipal urgent alert to the Province: allowed after the draft has waited 5 minutes without a
   municipal decision; RIGHT AWAY only if the requester marks it as can't-wait (life-threatening / imminent) and
   gives the reason in the note. Provincial admins stopping (rejecting) a town alert they can't approve: no
   answer → keep current behaviour (they may reject).
4. NDRRMC Hotline's mobile number: add it to the kept NDRRMC Operations Center record (seed data + merge plan;
   show both numbers). No live Firestore edits by us.
5. Auditor access: auditors get the WHOLE Analytics report, built from summaries without personal data (no
   reporter name/phone/exact GPS). Remove the auditor's read on full report documents; serve Analytics to
   auditors from server-side aggregates (callable or scheduled summary). Admins keep their current Analytics.
6. Failed admin sign-ins: not logged (approved).
Also at integration: the Users page's role change must update the Auth custom claim (or go through setAdminRole),
otherwise a demoted admin keeps their powers.
