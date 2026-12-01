# One Vizcaya: project status (what's done, being built, queued)

**Last updated:** 1 December 2026, ~21:45 UTC (end of the work session). **All nine parts and the round-2
follow-ups are built and merged into `main`** (PRs #139–#144). What is NOT done is listed in **§7** below.

**Where the work is:** `main`. At the project lead's request (1 Dec), every finished part is merged into
`main` as soon as it's done (through the work branch `claude/one-vizcaya-general-updates-QhJAr`). Nothing in
this file has been deployed; see §5 before deploying.

**How the remaining work is organised:** nine "parts", each built on its own local branch `fix/<part>`, then
checked by an independent reviewer, then corrected, then merged into the branch above. The task file for each
part is in [`plan/tasks/`](plan/tasks/); the shared rules are in [`plan/agent-brief.md`](plan/agent-brief.md);
your answers to the open questions are in [`plan/decisions-round-1.md`](plan/decisions-round-1.md) and
[`plan/decisions-round-2.md`](plan/decisions-round-2.md). Your website bug hunt is copied to
[`plan/website-bug-hunt-2026-11-30.md`](plan/website-bug-hunt-2026-11-30.md) (residents' names replaced) and the
app review list to [`plan/mobile-review-P1-P7.md`](plan/mobile-review-P1-P7.md).

> **Stopping point, night of 1 Dec (PH):** the builds in progress (Maps, Landing page, round-2 follow-ups) were
> finished and merged; nothing new was started. Left for January, in this order (details in §7):
> 1. (done) the three last builds;
> 2. the independent reviews of every merged part (task files in `plan/tasks/`; the reviewer's checklist is in
>    `plan/agent-brief.md`), with corrections as new PRs;
> 3. review Phases 2–5 and the combined summary (`plan/review-brief.md`), then Phase 6 with the project lead;
> 4. the app side of the SOS closure, once the mobile notes are in;
> 5. deploy (§5) and a new test build.

Legend: ✅ done · 🔀 built, tested and merged into `main` (PRs #139–#144); independent review NOT yet run · 🔨 built, waiting for review/merge · 🔄 being built now · ⏳ queued · ⏸ waiting for a decision ·
❌ not started

---

## 1. Device test results (Test Build Guide §5.1–§6.12)

| Section | Your result | Status |
|---|---|---|
| 5.1 Nov 4 redesign | All passed | ✅ Merged to `main` (PR #138) |
| 5.2 Home screen and colours | All passed | ✅ Merged to `main` (PR #138) |
| 6.1 Privacy, 6.2 Admin alert tap | No result recorded | Retest in the next build |
| 6.3 Account deletion | **MUST FIX**: the deleted number can sign up again | 🔀 Fixed on `fix/users` (merged): deletion disables the sign-in and blocks the number for 24 months; a Super Admin can unblock; test accounts don't block their number |
| 6.4 Hazard Watch | Works | ✅ (borders and map fixes come with D1 below) |
| 6.5 Post Maker | Works in the guide, but Download/Copy fail per the bug hunt | 🔀 Fixed (D5, PR #141) |
| 6.6–6.8 | No result recorded | Retest in the next build |
| 6.9 Privacy Requests | Works | ✅ |
| 6.10 Console stays signed in | No result recorded | Retest |
| 6.11 Public website | No result recorded | 🔀 Landing fixes merged (PR #144); retest |
| 6.12 End of Friday | — | — |

## 2. Website bug hunt (ONE-VIZCAYA-FIXES.md)

| Item | What | Status | Branch |
|---|---|---|---|
| Global | Every server function returns a readable error instead of a bare "internal" | ✅ on the branch | — |
| 2.1 | Slashed zero "Ø" on the site, console and Post Maker images | ✅ on the branch | — |
| P0 | SOS closure: close as resolved / false alarm / misuse; phone notified; location writes refused after closing; earlier false alarms shown to staff; warning messages (SOS never blocked) | 🔀 server + console side | `fix/sos` |
| P0 (app) | The app leaving the SOS screen and stopping location sharing when staff close it | ⏸ waiting for your mobile notes | — |
| D4.1 | Urgent "Request approval" error; second municipal admin, or the Province with a note | 🔀 | `fix/broadcast` |
| D4.2 | Each broadcast arriving twice | 🔀 | `fix/broadcast` |
| D7.1–D7.3 | Audit Log: everything logged on the server, undeletable, readable, filters, pages, CSV export; Auditor / Oversight role; retention write-up (keep ≥ 5 years; no automatic deletion without National Archives authority) | 🔀 | `fix/audit` |
| D6 | "in less than a minute" on new entries | 🔀 | `fix/audit` |
| D8 | Users page: delete (test accounts only for citizens), deactivate, remove role, test flag, confirmed role changes, missing roles/barangays | 🔀 | `fix/users` |
| D2 | Responder duplicates: each office once ("ABBREV — Name"), hotlines call-only, duplicates blocked, list-only cleanup script, choices documented | 🔀 | `fix/sos` |
| D3 | Weather: forecast error, PAGASA on/off (Super Admins), UV rounding, map centred on Nueva Vizcaya | 🔀 (PR #141) | `fix/weather` |
| D5 | Post Maker: Download/Copy (real cause: toBlob misuse, now fixed), text fitting, Image summary option | 🔀 (PR #141) | `fix/weather` |
| D1 | Hazard Watch borders, PSA/NAMRIA border data with an old/new switch (compare before deciding), clustering, sources status, Incident Map labels | 🔀 (PR #143). Business pins: needs a Map Style in Google Cloud Console (see map-boundaries.md) | `fix/maps` |
| P1 1.1–1.2 | Landing motion (hero phone plays the reporting flow, tab crossfade, alerts/pins/SOS animate in, scroll reveals, all off with reduced motion); endorsement removed everywhere (incl. "Reviewed by the Province") | 🔀 (PR #144) | `fix/landing` |
| P2 2.2–2.6 | Landing bugs (clipped button, header overlap, URL hash, tab width, empty phone) | 🔀 (PR #144) | `fix/landing` |
| P2 2.7 + Coverage map | Accurate but stylized Coverage map, labels | 🔀 (PR #143) | `fix/maps` |
| P3 copy | "Now in pilot…", "Archived, not erased" | ⏸ not changed without your approval | — |

Round-2 follow-ups (your answers of 1 Dec), 🔀 merged (PR #144): SOS history kept 24 months then deleted
(`deleteExpiredSosHistory`); escalation to the Province after 5 minutes (or at once when marked can't-wait); NDRRMC
Hotline number added to the kept Operations Center record; auditors see Analytics from server summaries without
personal data (`getAnalyticsSummary`; auditors can no longer read report documents); role changes go through
`setAdminRole` so the sign-in permission updates.

## 3. App review items P1–P7

Report-flow items: 🔀 built and MERGED (`fix/mobile-report`; independent review still to run). Sign-in/setup
items: 🔀 built and merged (`fix/mobile-signin`, PR #140; independent review still to run).

| # | Item | Status |
|---|---|---|
| **P1** | **Safety and lost reports** | |
| 1 | SMS to the placeholder number | 🔀 merged: SMS only to a confirmed town number |
| 2 | Offline reports filed twice | 🔀 merged: one report when offline |
| 3 | Offline turns off GPS and photos | 🔀 merged |
| 4 | GPS required online | 🔀 merged: GPS not required |
| 5 | "Pending" forever | 🔀 merged: "Not sent" with Call / Edit / Delete |
| 6 | Offline form stays open; spam-like block | 🔀 merged |
| **P2** | **Sign-in failures** | |
| 7–13 | Raw errors, resend, code box, +63 numbers, false "failed", setup loop, spinners | 🔀 merged: plain EN/TL/IL errors under the field, 60 s resend countdown with Firebase's resend token, code box with label/autofill/paste, any +63/09 format, no false "failed", no setup loop on weak signal, spinners with text and Cancel |
| **P3** | **Privacy and trust** | |
| 14 | Setup saves GPS without saying so | 🔀 merged: explained on screen and in the consent, with a switch (on by default; DPO to confirm) |
| 15 | QR holds account ID and GPS | 🔀 merged: report and incident IDs only |
| 16 | "Help" does nothing | 🔀 merged: Help sheet with PDRRMO call button |
| 17 | Biometrics just sends an SMS; saved number survives | 🔀 merged: misleading button removed (Settings → Biometric App Lock is the real one); number cleared on sign-out |
| 18 | Temp photos kept; Clear Queue doesn't ask | 🔀 merged |
| **P4** | **Language** | |
| 19 | Login, setup, privacy English only | 🔀 merged: language switch on login/setup; Tagalog/Ilocano (native-speaker review pending) |
| 20 | Report flow English only | 🔀 merged (Tagalog and Ilocano; native-speaker review in docs/2-fill-in/translation-review.md) |
| **P5** | **Readability and accessibility** | |
| 21, 22 | Login contrast; setup unreadable for light towns/dark mode | 🔀 merged |
| 23 | Dark-mode sheets white | 🔀 merged |
| 24 | Priority tiles overflow | 🔀 merged |
| 25–27 | Status colours, report card tap targets/stars, screen reader labels | 🔀 merged |
| **P6** | **Accuracy and clarity** | |
| 28 | Attach GPS erases landmark | 🔀 merged |
| 29, 30 | Photo messages; gallery tag | 🔀 merged |
| 31 | Success message: reference number, blank form | 🔀 merged |
| 32 | Description 30–75 characters | 🔀 merged: 10–500, counter red only when it matters |
| 33 | Consent checkbox; greyed-out button | 🔀 merged |
| **P7** | **Polish** | |
| 34, 35 | Category first; proxy switch after it | 🔀 merged |
| 36 | Three date formats | 🔀 merged |
| 37 | "Send code", helper text, "Not your number? Sign out" | 🔀 merged |

"Committed" means the change is on the part's branch but not yet reviewed, merged or tested on a phone.

## 4. Full project review (master prompt, Phases 1–5)

| Phase | Skills | Status | Output |
|---|---|---|---|
| 1 Map the codebase | graphify | ✅ | [`../review/1-codebase-map.md`](../review/1-codebase-map.md), [`../review/graphify/GRAPH_REPORT.md`](../review/graphify/GRAPH_REPORT.md) |
| 2 UX and flows | intent, evaluate, journey, fortify, include | ❌ not started (January) | `docs/review/2-ux-and-flows.md` |
| 3 Visual design | ui-ux-pro-max, impeccable critique, frontend-design | ❌ not started (January) | `docs/review/3-visual-design.md` |
| 4 Web | design-taste-frontend, impeccable audit | ❌ not started (January) | `docs/review/4-web.md` |
| 5 Security and quality | security-and-hardening, find-security-vulnerabilities-in-code, code-review-and-quality, performance-optimization (Strix not available here: not installed, Docker not running) | ❌ not started (January) | `docs/review/5-security-and-quality.md` |
| Combined report | — | ❌ not started (January) | `docs/review/00-summary.md` |
| 6 Fixes you choose | spec, plan, incremental-implementation, TDD, impeccable polish | ⏸ after you choose | — |

The review tool's brief is [`plan/review-brief.md`](plan/review-brief.md). Phases 2–5 were moved after the
merge because running them alongside the fixes hit the usage limit twice, and reviewing the fixed code avoids
re-reporting what's already fixed.

## 5. Before anything goes live (read before deploying `main`)

> ⚠️ **`main` now contains changes that are NOT deployed** (merged on 1 Dec at the project lead's request so
> nothing is lost). The rules, indexes, functions and website in `main` go together: **don't deploy only the
> website (hosting) from `main`**: the new console calls new functions and relies on the new rules. Deploy in
> this order, from `main`, in normal PowerShell: `firebase deploy --only firestore:indexes` (wait until the
> indexes say Enabled), `firebase deploy --only functions`, then `firebase deploy --only firestore:rules,storage`,
> then build and `firebase deploy --only hosting`. Then build the new APK.

1. Rules: deploying `firestore.rules` from `main` is the same as pasting it; the PRs list the changed blocks.
2. If a console button still says a bare "internal": Google Cloud console → Cloud Run → the function
   (`getwindyforecast`, `proposeadminalert`) → Security → "Allow unauthenticated invocations". The functions
   still check sign-in and roles themselves.
3. Build a new APK and run the next test round (the guide's new steps come with the merge).
4. Legal/DPO review: the new privacy wording on registration location (PRIVACY.md, in-app policy, setup), and whether the setup location switch should be opt-in.
5. The PAGASA switch (Weather page, Super Admins) starts OFF after deploy: the card says "turned off by the administrator" until it's switched on. One switch controls both the regional page and the PAGASA mobile API.
6. Decisions waiting for you: P3 copy changes; SOS app-side behaviour (with your mobile notes); confirming the
   24-month SOS-history period and the 5-year audit retention with legal.

## 6. If this isn't finished when you're back: continue from the backups

Every part's branch is pushed to GitHub as a backup and re-pushed every 10 minutes while the session runs
(committed work only):

| Part | Backup branch | Task file |
|---|---|---|
| Audit Log (D7, D6, Auditor role) | `claude/backup-fix-audit` | [`plan/tasks/audit.md`](plan/tasks/audit.md) |
| SOS closure + responders (P0, D2) | `claude/backup-fix-sos` | [`plan/tasks/sos.md`](plan/tasks/sos.md) |
| Broadcasts (D4) | `claude/backup-fix-broadcast` | [`plan/tasks/broadcast.md`](plan/tasks/broadcast.md) |
| Users + 6.3 (D8) | `claude/backup-fix-users` | [`plan/tasks/users.md`](plan/tasks/users.md) |
| App report flow (P1–P7 report side) | `claude/backup-fix-mobile-report` | [`plan/tasks/mobile-report.md`](plan/tasks/mobile-report.md) |
| App sign-in/setup (P1–P7 sign-in side) | `claude/backup-fix-mobile-signin` | [`plan/tasks/mobile-signin.md`](plan/tasks/mobile-signin.md) |
| Weather + Post Maker (D3, D5) | `claude/backup-fix-weather` | [`plan/tasks/weather.md`](plan/tasks/weather.md) |
| Maps + Coverage map (D1, 2.7) | `claude/backup-fix-maps` | [`plan/tasks/maps.md`](plan/tasks/maps.md) |
| Landing page (P1, P2) | `claude/backup-fix-landing` | [`plan/tasks/landing.md`](plan/tasks/landing.md) |
| Round-2 follow-ups (SOS history 24 months, 5-minute escalation, NDRRMC number, auditor summaries, role claims) | `claude/backup-fix-round2` (based on the merged branch, not `d474b14`) | [`plan/tasks/round2.md`](plan/tasks/round2.md) |

All backups start from commit `d474b14`. A part already merged into `claude/one-vizcaya-general-updates-QhJAr`
(see the tables above) may still get review corrections on its backup branch; merge those too.

**What to tell a new Claude Code session** (copy and adapt):

> Continue the One Vizcaya fixes. Read `docs/status/PROJECT-STATUS.md`, `docs/status/plan/agent-brief.md`
> (shared rules; ignore its scratchpad paths, the plan files are in `docs/status/plan/`) and both decision files.
> For each part not yet merged, check out its backup branch `claude/backup-fix-<part>`, compare it with its task
> file in `docs/status/plan/tasks/`, finish what's missing (don't redo committed items), run the checks, then merge
> it into `claude/one-vizcaya-general-updates-QhJAr`. Then do the round-2 follow-ups in
> `docs/status/plan/decisions-round-2.md`, and run review Phases 2–5 with `docs/status/plan/review-brief.md`.

Uncommitted work in progress at the moment a session ends is not in the backups; at most the last item of a part
may need redoing.

## 7. What is NOT done (end of 1 Dec 2026)

Everything in §1–§3 is built, tested with the automated suites (functions 201, rules/emulator 222, app 362,
web build, CI green on each PR) and merged into `main`. What remains:

### 7.1 Work not done yet
1. **Independent reviews** of every part (Audit, SOS + responders, Broadcasts, Users + 6.3, App report flow, App
   sign-in, Weather + Post Maker, Maps, Landing, Round-2). Each part was self-checked and tested, but the second,
   independent review was cut off by the usage limit every time. Do these first in January (reviewer checklist:
   `plan/agent-brief.md`; task files: `plan/tasks/`); put corrections in new PRs.
2. **Full project review Phases 2–5** and `docs/review/00-summary.md` (Phase 1 is done). Brief:
   `plan/review-brief.md`. Then Phase 6 (fixes you choose).
3. **SOS closure in the app (P0 app side):** the server already sends the phone a `sos_closed` message and refuses
   location writes after closing; the app still has to listen, leave the SOS screen, stop location sharing, and
   show the message. Waiting for your mobile notes. List of changes: `../4-app-and-website/sos-false-alarms.md`.
4. **Test Build Guide steps for this round** (how to test each new fix on the phones and the console) are not
   written yet. Use the PR descriptions #139–#144 as the checklist until then.
5. **Nothing tested on a real phone or in the signed-in console yet.** In particular: phone sign-in changes, SMS
   autofill, offline reports and background sending, FCM (one notification per phone, tag replacement), Post
   Maker download/copy in Chrome/Edge, the maps on real Google tiles.

### 7.2 Small known gaps
- Hazard Watch's PAGASA line says "not updating" instead of "turned off by the administrator" when the PAGASA
  switch is off.
- Google's business pins still show on the maps until a Map Style is attached to the Map ID in Google Cloud
  Console (steps in `../4-app-and-website/map-boundaries.md`).
- Barangay borders (and the barangay shown in Hazard Watch popups, marked "estimated") still use the old
  low-detail file.
- The app's first sign-in screen lets "Send code" be tapped again within 60 s for the same number (the code
  screen's Resend has the countdown).
- One PAGASA switch controls both the regional page and the PAGASA mobile API; two switches would be needed to
  turn on only one of them.

### 7.3 Decisions and reviews waiting for you (or legal / others)
- **Legal / DPO:** privacy wording for the location saved at setup (PRIVACY.md and in-app policy); whether that
  switch should be opt-in instead of on by default; the 24-month number block after account deletion; the
  24-month SOS-history period; the audit-log retention write-up (`../3-agencies-and-legal/audit-log-retention.md`,
  ≥ 5 years, National Archives disposal authority) and whether the existing 24-month report deletion job also
  needs National Archives authority.
- **Native speaker:** Tagalog and Ilocano strings in `../2-fill-in/translation-review.md`.
- **You:** compare the new PSA/NAMRIA borders with the previous ones (Border data switch) and choose; upgrade the
  barangay borders too?; redraw the logo/favicon outline from the new data?; confirm the responder records kept
  (`../4-app-and-website/responder-duplicates.md`; PDRRMO is seeded twice with different numbers); open question
  11 (admins fully deleting citizen accounts); the P3 landing copy items ("Now in pilot…", "Archived, not
  erased"); Post Maker landscape text size (judge from real exports).

### 7.4 Before deploying `main` (see §5 for the order)
- New Cloud Functions in this round: `defaultUserRole`, `deleteExpiredSosHistory`, `deleteMyAccount`,
  `deleteUsers`, `escalateAlertDraft`, `getAnalyticsSummary`, `liftExpiredNumberBlocks`, `markTestAccount`,
  `onFcmTokenClaimed`, `setPagasaFeed`, `setUserDeactivated`, `unblockDeletedNumber`, plus the audit triggers and
  `recordAdminSignIn` / `logAuditExport`. Every **callable** must allow unauthenticated invocations at the Cloud
  Run level (the "If a console button says internal" section of the Test Build Guide), or its button shows
  "Couldn't reach the server function".
- Deploy indexes (several new audit_logs indexes) and wait until they are Enabled, then functions, then rules and
  storage, then hosting; then build the APK.
- The PAGASA switch starts OFF after deploy.

