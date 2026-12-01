# Task: SOS closure (P0, website/backend side) and Assign-responder list (D2)
Read FIXES.md sections P0 and D2 and open questions 4 and 6.

P0 — website/backend side only this round (the user sends mobile feedback separately; do NOT change apps/mobile, but read it to learn the SOS doc shape and the app's "I'm safe now" flow):
- Find how an SOS is stored (sos_alerts? see onSosAlertCreated/onSosAlertUpdated in apps/functions/index.js, useSosAlerts.ts, /dashboard/emergencies, the app's SOS service) and how the dashboard closes it. Make the dashboard's close action write ONE clear terminal status using the SAME field and values the app's "I'm safe now" flow uses, plus closedAt (serverTimestamp), closedBy, closureReason ∈ resolved | false_alarm | abuse (if the app knows only one terminal status, keep it and put the distinction in closureReason). Close dialog with a reason choice (Resolved / False alarm / Misuse). The resident-facing false-alarm/abuse wording is open question 4: don't invent final wording.
- When status becomes terminal by staff (onSosAlertUpdated), send the resident's device an FCM DATA message (type "sos_closed", sosId, closureReason) so a future app version can stop location sharing in the background; the visible notification text stays neutral: resolved → "Your emergency has been marked resolved. If you still need help, call 911 or press SOS again."; false_alarm/abuse → "This emergency was closed by responders. If you still need help, call 911 or press SOS again." (mark as pending wording approval).
- Firestore rules: residents read their own SOS status; once closed, residents can't reopen it or keep writing location to it; only authorized staff can set closure statuses/fields. The app's existing writes must still pass (read the app's SOS write code carefully: the resident "I'm safe now" close must keep working and keep clearing Live Emergencies). Emulator tests for each case.
- Audit (server-side, writeAudit): sos_opened on create, sos_closed with who, when, reason.
- In your report, list the exact app-side changes still needed (listen to the doc, teardown on terminal status, resume check, stop the location service on rejected writes).
D2 — Assign responder dropdown (Live Reports → open a report): find where the list comes from (Directory → Responders collection, seeded defaults via seedResponders, any merged hotline list) and whether duplicates are real records or a merge of sources; fix at the source. Fixed office-type list matching "Refer to office" (MDRRMO, BDRRMC, PDRRMO, BFP, PNP, MHO/RHU, MSWDO, MEO, DPWH, Other); map old free-text tags (mdrrmo/disaster → MDRRMO, fire → BFP, health/medical → MHO/RHU, infrastructure → MEO or DPWH by name, general → Other). Show like "Refer to office": `ABBREV — Full office name`, grouped by type, report's municipality first, then provincial, then regional/national. Hotlines (open question 6): don't remove them; put them in a last, clearly labelled group ("Hotlines (call only)") and make them non-assignable if simple. Directory → Responders: warn/block adding an office with the same municipality + type + name (case-insensitive). Cleanup: a dry-run-by-default script in scripts/ that LISTS duplicate groups, proposes which record to keep, and lists reports/assignments/audit entries pointing at each; --apply only after approval; don't run it against the real project. Check assign vs refer don't clash and the audit log says which happened (report_assigned / report_referred; if an existing trigger already logs assignment, leave it — the Audit part may also touch report triggers, so keep your changes to report triggers minimal).

## Project lead's decisions (DECISIONS.md 4 and 6) — now in scope
- False alarm / misuse closures give the resident a WARNING but SOS is NEVER limited or blocked. First research
  (WebSearch) how emergency services and apps handle false alarms and nuisance use without blocking access
  (e.g. PSAP/911 nuisance-call handling, NENA guidance, accidental-SOS handling on phones, PH 911 prank-call
  policy), and summarise it with links in docs/4-app-and-website/sos-false-alarms.md. Then implement, server and
  console side:
  * a per-resident record of staff closures (count of false_alarm and abuse closures, last dates) written by the
    server (not client-writable), and shown to staff on the Emergencies page/detail ("2 earlier false alarms") so
    responders can verify by call-back first — never auto-rejecting or delaying dispatch;
  * resident-facing messages (in the closure push notification; EN, and TL/IL if the app's push localisation
    supports it — check onNewNotification / how other pushes are localised): resolved (as before); false alarm:
    calm, no blame, explains accidental presses and how to cancel; misuse: a clear but respectful warning that
    misuse delays help for others and may be reported to the LGU, and that SOS stays available for real
    emergencies. Write the exact texts in the doc above under "Messages (draft for the lead's review)".
  * no automatic limits, cooldowns or blocks on SOS, and no penalties. If repeated misuse should reach a human
    (e.g. a note for the MDRRMO), make that a staff-visible flag only.
  The app-side handling (showing the message in-app, teardown) stays for the mobile round; list it in your report.
- D2 duplicates: decide for now which record stays for each duplicate pair (BFP Bambang vs BFP Bambang Fire Station,
  the two MDRRMO Bambang entries, NDRRMC Hotline vs NDRRMC Operations Center), based on what in the code and data
  model depends on each (assignments referencing IDs, seeded defaults, which has the fuller name/contact). Make the
  dropdown show only the kept record now (display-level; no Firestore deletes), keep the dry-run merge script for
  later, and document the choices + reasons in docs/4-app-and-website/responder-duplicates.md for the lead to
  confirm. Hotlines: your call too (keep them out of assignment or in a call-only group) — document it.
