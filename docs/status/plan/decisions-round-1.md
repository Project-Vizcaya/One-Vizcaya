# Project lead's answers to FIXES.md open questions (2026-11-30) — these override "skip" in FIXES.md
1. Endorsement / Ref. No. G-373: REMOVE IT ENTIRELY from the public website, including Privacy → "Reviewed by
   the Province" (lead: keeping it implies the app is official when it isn't yet; talks with the PLGU are going
   well). Remove wording that claims or implies provincial endorsement/review on public pages. Don't add new claims.
2. Features tabs auto-advance: no answer → no auto-advance (click only).
3. Coverage map: geographically accurate if possible, but stylized so it's easy to understand.
4. SOS closed as false alarm / misuse: give a WARNING, but NEVER limit or block SOS (a real emergency must always
   get through). Research how emergency services and apps handle false alarms / nuisance use without blocking
   access, and design accordingly (e.g. escalating, respectful warnings; flag repeat misuse for staff so
   responders verify by call-back first; never automatic penalties). The resident-facing warning messages are
   ours to write; the lead will review and revise them.
5. Map borders: the current polygons come from a 2023 GitHub repo. Replace them with PSA/NAMRIA-derived
   boundaries IF a source with a licence that allows this use can be obtained — but the lead must be able to
   TEST and compare before the final decision (keep the old polygons available and easy to switch back).
6. Responder duplicates: we decide for now which record stays (check what in the code depends on each record),
   document it; the lead may change it later. Still no deletion/merge of Firestore records without approval.
7. PAGASA feed toggle: Super Admins only, until further notice. (No answer on a resident "Show to residents"
   toggle → don't add it.)
8. Second approver for a municipal urgent alert: ANOTHER MUNICIPAL ADMIN of the same town. If no other
   municipal admin is available, a PROVINCIAL admin may approve it, with a notice/note from the requesting
   (first) municipal admin. The requester can never approve their own alert.
9. Post Maker: BOTH — add an "Image summary" field and let the user choose what the image shows: the summary or
   the Details text (auto-fitted). The caption keeps the full text.
10. Audit Log: ADD a read-only "Auditor / Oversight" role (for PPDO, PDRRMO and the Provincial Administrator's
    Office): can view and export the Audit Log and Analytics, can't change anything. Retention: 3–5 years is
    the lead's starting point, but RESEARCH Philippine law (RA 10173 Data Privacy Act + NPC rules, RA 9470
    National Archives / NAP General Records Disposition Schedule for LGUs, COA rules, anything else relevant)
    and follow the law. If the law requires NAP disposal authority before destroying government records, don't
    build automatic deletion — document the required process instead. The 3 old test entries: no answer → keep.
11. Deleting users: no answer → keep the conservative default (admins delete citizen accounts only when
    flagged as test accounts; real citizens can only be deactivated; residents delete their own via the app).
