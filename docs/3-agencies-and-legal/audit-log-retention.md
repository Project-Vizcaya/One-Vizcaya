# Audit log retention

**Status: draft for the project lead's and legal review.** This is a summary of
what the research found, not legal advice. The Province's Records Officer and
legal counsel should confirm it before anything is deleted.

The audit log (`audit_logs` in Firestore, the Audit Log page in the console)
records every administrative action: report status changes, referrals,
broadcasts, user and role changes, privacy request handling, settings, admin
sign-ins and exports of the log itself.

## Recommendation

1. **Keep every entry for at least 5 years** from the date it was recorded (the
   upper end of the project lead's 3–5 year starting point). The final period
   is the one the National Archives approves for this kind of record (below);
   until then, nothing is deleted.
2. **No automatic deletion.** Audit log entries are public records, and public
   records may only be destroyed with the prior written authority of the
   National Archives of the Philippines (NAP). So no retention job was built:
   disposal is a manual, approved process (see "Disposal process").
3. **Never dispose of entries under a hold**: anything connected to a pending
   case, administrative complaint, investigation, privacy complaint or breach,
   COA audit, or FOI request, whatever their age.
4. **The 3 old test entries are kept** (no decision to remove them).

## Why

### RA 9470, National Archives of the Philippines Act of 2007

- Records made or received by a government office in the course of its work
  are public records. The audit log is the Province's record of how its
  administrators used the system, so it is one.
- No government office may dispose of or destroy public records in its custody
  without the prior written authority of the NAP Executive Director. The NAP
  issues a General Records Disposition Schedule (GRDS) for records common to
  all government offices, and the same rules apply to local government records.
  Records not covered by the GRDS need an agency Records Disposition Schedule
  (RDS) approved by the NAP.
- Violations carry a fine (the search results put the minimum at ₱500,000) and
  can be grounds for removal from office after an administrative proceeding.
- **Open point for the Records Officer:** the research did not find which GRDS
  item, if any, covers system audit logs (the GRDS text was not readable in the
  sources reached). Check NAP General Circular No. 5, s. 2023 (the current
  GRDS) and NAP General Circular No. 3 (GRDS for LGUs). If no item fits, add
  "One Vizcaya audit log (electronic)" to the Province's RDS, proposing 5 years,
  and submit it to the NAP for approval.

### RA 10173, Data Privacy Act of 2012

- The log holds personal data: administrators' names and roles, and some
  entries name residents (for example in a privacy request or a report filed
  for a resident).
- Section 11(e) allows personal data to be kept only as long as needed for its
  purpose, **or** for the establishment, exercise or defense of legal claims,
  **or** as provided by law. Keeping the log under RA 9470 and the NAP schedule
  is retention "provided by law", and the log's purpose (accountability of
  public officers) lasts as long as an action could still be questioned.
- NPC Circular No. 2023-06 (security of personal data, in effect since
  30 March 2024), Section 29 on logs: logs are kept as long as necessary under
  best practice and industry standards; logs of authentication attempts and
  security incidents are kept longer than general system logs; logs about an
  incident are kept as long as the NPC requires, even beyond the usual policy.
  The admin sign-in entries are such logs, so they get the same period as the
  rest of the log, not a shorter one.
- The Province's privacy notice should say that the audit log is kept under the
  NAP schedule (the Data Protection Officer to update it).

### Accountability of public officers

- Offenses under the Anti-Graft and Corrupt Practices Act (RA 3019) prescribe
  in 20 years (RA 10910, 2016). An audit trail can be evidence in such a case.
  Legal should weigh whether 5 years is enough for this log, or whether the
  RDS should propose a longer period. Entries tied to a known case fall under
  the hold above in any case.

### COA

- The research found no Commission on Audit rule specific to system audit logs.
  COA's records rules concern financial and accounting records, and One Vizcaya
  handles no funds. The log must still be available if the Province's COA
  auditor asks for it. Legal to confirm.

## Disposal process (when the approved period has passed)

1. **Records Officer** confirms the entries' dates are past the approved
   period (GRDS item or the Province's approved RDS) and that none are under a
   hold.
2. **Export for archiving.** A Super Admin opens the Audit Log, sets the scope
   to Province-wide and the date range to the entries due for disposal, and
   uses Export CSV. The export is itself recorded in the log (`audit_exported`).
   One export holds up to 10,000 entries; for more, export in shorter date
   ranges. Keep the files as the schedule requires (for example, transfer to
   the NAP if the record is marked for permanent retention).
3. **Request authority.** The Records Officer files a request for authority to
   dispose of records with the NAP (NAP Form 3, with the inventory of the
   entries: date range, number of entries, description) and waits for the
   NAP's written authority.
4. **Delete only after the written authority.** Clients cannot delete audit
   entries at all (firestore.rules refuse every client create, update and
   delete, for every role). Deletion needs the Admin SDK: the system
   administrator writes a one-off script for that date range which lists the
   entries by default and deletes only with an explicit `--apply` flag, runs it
   once with the lead's approval, and records the disposal (NAP authority
   number and date, date range, number of entries) as a new audit entry.
5. **Keep the paperwork**: the NAP authority, the inventory and the record of
   disposal, as the NAP requires.

Anyone with Owner or Editor access to the Google Cloud project can still delete
documents from the Firebase console. Keep those roles to the system
administrators, and treat any deletion outside this process as an incident.

## Related item for the same review

`deleteOldArchivedReports` (apps/functions/index.js) deletes citizen reports
24 months after they are filed, as the privacy policy promises. Reports are
also public records, so the same RA 9470 question applies to them: legal should
confirm whether that job needs NAP authority (or an approved RDS item) before it
keeps running. This change does not touch it.

## Sources

The primary texts could not be opened from the build environment (the hosts
were blocked), so the points above come from search results quoting them.
Check each against the official text before relying on it.

- RA 9470, National Archives of the Philippines Act of 2007:
  [LawPhil](https://www.lawphil.net/statutes/repacts/ra2007/ra_9470_2007.html),
  [Supreme Court E-Library](https://elibrary.judiciary.gov.ph/thebookshelf/showdocs/2/19575)
- [IRR of RA 9470 (NAP)](https://nationalarchives.gov.ph/wp-content/uploads/2024/09/IRR-of-R.A.-9470.pdf)
- [NAP circulars (GRDS 2009, GRDS for LGUs, GRDS 2023)](https://nationalarchives.gov.ph/downloads/nap-circulars/)
- NAP General Circular No. 5, s. 2023 (disposal of valueless records and the new
  GRDS), as forwarded in
  [DOLE Region XII Memorandum No. 96, s. 2024](https://ro12.dole.gov.ph/wp-content/uploads/2024/02/Memo-no.-96-24-NAP-General-Circular-no.5-Guidelines-on-the-Disposal-of-Valueless-Records-in-Government-Agency-and-New-NAP-General-Records-Disposition-Schedule-1.pdf)
  and [DepEd Dasmariñas DM No. 851, s. 2024](https://www.depeddasma.edu.ph/dm-no-851-s-2024-submission-of-updated-inventory-of-public-records/)
- [NAP General Circular No. 3, GRDS for LGUs (copy)](https://www.scribd.com/document/379466048/NAP-Gen-Circular-3-GRDS-for-LGUs-pdf)
- [IRR of RA 10173, as amended (NPC)](https://privacy.gov.ph/wp-content/uploads/2023/06/IRR_RA-10173-as-amended.pdf)
- [NPC Circular No. 2023-06](https://privacy.gov.ph/wp-content/uploads/2024/03/NPC-Circular-Repeal-16-01-Signed.pdf)
  and [its FAQ](https://privacy.gov.ph/wp-content/uploads/2024/12/v12-19-2024_FAQ-NPC-Circular-2023-06_NNJ_JDN.pdf)
- [RA 10910 (Senate Legislative Digital Resources)](https://ldr.senate.gov.ph/subject/ra-------10910)
