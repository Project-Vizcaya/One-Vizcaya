# Responder duplicates: which record stays

**Assign responder** (Live Reports → open a report) listed some offices twice.
The project lead decided (30 Nov 2026, decision 6) that we choose for now
which record stays, write down why, and change no Firestore record until the
lead approves a merge. This page records the choice. The lead can change it.

## Where the duplicates come from

The `responders` collection holds records from three places:

| Source | Record ids | What its records look like |
|---|---|---|
| **Old web_admin list** (`one_vizcaya/web_admin/js/responders.js`, May 2026) | Random. The old dashboard copied its 74 built-in entries into the empty collection on first load (commit `7c7775c`). | Types `mdrrmo`, `fire`, `police`, `hospital`, `health`, `dpwh`. Names like "BFP Bambang Fire Station". Map positions (`lat`, `lng`), addresses. The numbers were marked "unverified" only in code comments, so in Firestore they look confirmed, and some are wrong (below). No `verified` field. |
| **Sync Responder Directory** (`seedResponders`) | Fixed: `<town>_<type>_<name>`, e.g. `bambang_fire_bfp_bambang`. Re-running the sync updates these records. | Types `disaster`, `fire`, `police`, `medical`, `infrastructure`, `general`. Numbers checked against LGU records and the PDRRMO hotline poster (`verified: true`). An unconfirmed number ends in `#`, which makes it non-dialable. No map positions. |
| **Directory → Responders**, added by hand | Random | `verified: false` until someone edits it. |

So the duplicates are **real duplicate records from two sources**, not a
display bug. The screenshot's `BFP Bambang Fire Station · fire` and
`MDRRMO Bambang · mdrrmo` match the old list entry for entry. We can't read
the live database, so this comes from the code history. The dry run below
lists the live records.

## The rule

In each group of records that are the same office (same town, or the
provincial or regional tier; same office type; same distinctive name), the
record that stays is chosen in this order:

1. **Verified.** Someone confirmed the number.
2. **Seeded.** Sync Responder Directory keeps it up to date. If the seeded
   record were deleted, later corrections in the sync would no longer reach
   the directory, because the sync doesn't re-create an office that exists
   under another record.
3. **A confirmed number**, one without the trailing `#`. This comes third,
   because the old list's numbers lack the `#` without ever having been
   confirmed.
4. **The fuller name**, then the record id, so the choice is always the same.

This rule is `keepOrder` in `apps/functions/lib/offices.js`, mirrored in
`apps/web/src/lib/offices.ts`. Assign responder and the cleanup script use
the same rule, so the record the dropdown shows is the one the script
proposes to keep.

## The three pairs in the review

| Office | Stays | Hidden (merge later) | Why |
|---|---|---|---|
| BFP Bambang | **BFP Bambang**, `bambang_fire_bfp_bambang` (seeded, verified, 0917 544 4946) | **BFP Bambang Fire Station** (old list, random id, (078) 321-3022, never confirmed) | The verified number, kept up to date by the sync. The fuller name isn't lost: the dropdown shows it as **BFP — Bambang Fire Station**. |
| MDRRMO Bambang | **MDRRMO Bambang**, `bambang_disaster_mdrrmo_bambang` (seeded, verified from the PDRRMO hotline poster, 0956 019 3138) | **MDRRMO Bambang**, type `mdrrmo` (old list, 0906 563 0944) | The old record's number is the one the sync lists for **PNP Bambang**, so calling it would reach the police, not the MDRRMO. |
| NDRRMC | **NDRRMC Operations Center**, `all_disaster_ndrrmc_operations_center` (seeded, verified, 02-8911-5061, and 0917 899 0098 as its second number) | **NDRRMC Hotline**, `all_disaster_ndrrmc_hotline` (seeded, verified, 0917 899 0098) | The same national office with two numbers. Both are seeded and verified, so the official, fuller name decides. The hotline's mobile number is kept as the Operations Center's **second number** (`altPhone`; project lead, 1 Dec): Sync Responder Directory sets it, and the merge carries it over if the sync hasn't run. Directory → Responders shows both numbers. |

The same rule applies in every town. By the code history there are 49
duplicate groups in all: the three above; in every town, the old list's
"PNP … Municipal Station", "BFP … Fire Station", "MDRRMO …" and some
hospitals, wherever a seeded record exists; and two offices that the sync
itself seeds twice:

- **PDRRMO Nueva Vizcaya** is seeded twice, once province-wide (0917 122 7150)
  and once for Bayombong (0917 658 4579). Different numbers: confirm which is
  current before merging.
- **The provincial hospital** is seeded as "NV Provincial Hospital"
  (Bambang) and "Nueva Vizcaya Prov. Hospital" (Bayombong), with the same
  number.

## What changes now (display only)

- **Assign responder** shows one entry per office: the record that stays. A
  report already assigned to a hidden record shows the office that stays
  instead. Names that are only "ABBREV Town" read like Refer to office:
  "BFP — Bambang Fire Station", "PNP — Bambang Municipal Police Station",
  "MDRRMO — Bambang Municipal DRRM Office".
- **Hazard Watch's hotline box** used to pick records tagged `mdrrmo`, and
  only the old list has that tag. In Bambang it showed 0906 563 0944 (PNP's
  number) as the MDRRMO. It now picks DRRM offices by office type, one per
  office, so Bambang shows the verified MDRRMO number and the PDRRMO.
- **Directory → Responders** still lists every record, so admins can see and
  edit the duplicates. Adding an office with the same town, office type and
  name (any case) is blocked.
- **The Incident Map** still shows responder pins from the old records,
  because only they have map positions. A merge copies the position to the
  record that stays (below).

## Hotlines

Hotlines (911, the DPWH Region II hotline, and any record named "hotline")
stay in **Assign responder**, in a last group headed **Hotlines (call only)**.
They are greyed out and can't be picked, because a report can't be assigned
to a phone number. Staff still see the numbers while choosing who goes on
site. The NDRRMC hotline is hidden there as a duplicate of the NDRRMC
Operations Center (above).

## What depends on these records

| Uses a record | How | Merge-safe? |
|---|---|---|
| Reports: `assignedResponderId` (since D2) | Record id | The merge re-points them to the record that stays. Until then, the display maps them. |
| Reports: `assignedResponder` (older reports) | Name only | Left as it was, so the report still shows the office it was assigned to. |
| Audit Log | Ids and names in old entries | Never edited. The merge adds one `responder_deleted` entry per removed record, with `mergedInto`. |
| Sync Responder Directory | Seeded ids | It updates the seeded record that stays. It doesn't re-create a removed one when the office exists under another record. |
| Incident Map pins, address, email | `lat`, `lng`, `address`, `email` on old records | The merge copies any of these the kept record lacks. It never copies names, and copies a phone number only from a verified hotline, as the kept record's second number (`altPhone`, the NDRRMC case). |
| Hazard Watch hotlines | Office type | Fixed above. |
| Resident app | Doesn't read `responders` (its hotlines are in the app) | Not affected. |

## Cleaning up later (only after the lead approves)

`scripts/find-duplicate-responders.mjs`:

1. Dry run. It changes nothing. It lists each group, the proposed record to
   keep, and the reports and audit entries pointing at each record, then
   saves the proposal:

       node scripts/find-duplicate-responders.mjs --project one-vizcaya-app --out plan.json

2. The lead reviews `plan.json`. They can change `keep` for a group, or delete
   a group that isn't a duplicate (for example PDRRMO until its number is
   confirmed). A group with `altPhone` gives the kept record that number as
   its second number (the NDRRMC Hotline's mobile); delete the line to leave
   it out.
3. Apply only the approved plan:

       node scripts/find-duplicate-responders.mjs --project one-vizcaya-app --apply plan.json

   A group is skipped if any of its records changed after the plan was made.

It hasn't been run against the real project.

## For the lead to confirm

- The rule above, and the three pairs.
- PDRRMO Nueva Vizcaya: which number is current (0917 122 7150 or
  0917 658 4579)?
- When to run the merge.
