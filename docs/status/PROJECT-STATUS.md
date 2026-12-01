# One Vizcaya: project status (what's done, being built, queued)

**Last updated:** 1 December 2026, 04:50 UTC (12:50 PM Philippine time). Merged so far: Audit Log, SOS + responders, Broadcasts, Users + 6.3 (all tests pass: 187 functions, 204 rules/emulator, 106 app, web build). I update this file as each part
finishes. If it stops being updated, the newest state is whatever is on the branch below.

**Where the work is:** branch `claude/one-vizcaya-general-updates-QhJAr`. `main` holds everything up to the
Friday/Sunday test build (PR #137 and the UI/UX redesign, PR #138). Nothing in this file has been deployed.

**How the remaining work is organised:** nine "parts", each built on its own local branch `fix/<part>`, then
checked by an independent reviewer, then corrected, then merged into the branch above. The task file for each
part is in [`plan/tasks/`](plan/tasks/); the shared rules are in [`plan/agent-brief.md`](plan/agent-brief.md);
your answers to the open questions are in [`plan/decisions-round-1.md`](plan/decisions-round-1.md) and
[`plan/decisions-round-2.md`](plan/decisions-round-2.md). Your website bug hunt is copied to
[`plan/website-bug-hunt-2026-11-30.md`](plan/website-bug-hunt-2026-11-30.md) (residents' names replaced) and the
app review list to [`plan/mobile-review-P1-P7.md`](plan/mobile-review-P1-P7.md).

Legend: ✅ done · 🔀 built and merged into the branch, independent review still running · 🔨 built, waiting for review/merge · 🔄 being built now · ⏳ queued · ⏸ waiting for a decision ·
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
| 6.5 Post Maker | Works in the guide, but Download/Copy fail per the bug hunt | ⏳ Part "weather" (D5) |
| 6.6–6.8 | No result recorded | Retest in the next build |
| 6.9 Privacy Requests | Works | ✅ |
| 6.10 Console stays signed in | No result recorded | Retest |
| 6.11 Public website | No result recorded | Landing fixes ⏳ part "landing" |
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
| D3 | Weather: forecast error, PAGASA on/off (Super Admins), UV rounding, map centred on Nueva Vizcaya | ⏳ | `fix/weather` |
| D5 | Post Maker: Download/Copy, text fitting, Image summary option | ⏳ | `fix/weather` |
| D1 | Hazard Watch borders, PSA/NAMRIA border data with an old/new switch, clustering, no business pins, sources status, Incident Map labels | ⏳ | `fix/maps` |
| P1 1.1–1.2 | Landing motion; endorsement removed everywhere (incl. "Reviewed by the Province") | ⏳ | `fix/landing` |
| P2 2.2–2.6 | Landing bugs (clipped button, header overlap, URL hash, tab width, empty phone) | ⏳ | `fix/landing` |
| P2 2.7 + Coverage map | Accurate but stylized Coverage map, labels | ⏳ | `fix/maps` |
| P3 copy | "Now in pilot…", "Archived, not erased" | ⏸ not changed without your approval | — |

Round-2 follow-ups (your answers of 1 Dec), to do when merging: SOS history kept 24 months then deleted;
escalation to the Province after 5 minutes (or at once when marked can't-wait); NDRRMC Hotline number added to
the kept Operations Center record; auditors see Analytics built from summaries without personal data; the Users
page role change must also update the sign-in permission. ⏳

## 3. App review items P1–P7

Report-flow items are on `fix/mobile-report` (🔄 being built now); sign-in/setup items are on
`fix/mobile-signin` (🔄 just started).

| # | Item | Status |
|---|---|---|
| **P1** | **Safety and lost reports** | |
| 1 | SMS to the placeholder number | 🔄 committed: SMS only to a confirmed town number |
| 2 | Offline reports filed twice | 🔄 committed: one report when offline |
| 3 | Offline turns off GPS and photos | 🔄 committed |
| 4 | GPS required online | 🔄 committed: GPS not required |
| 5 | "Pending" forever | 🔄 committed: "Not sent" with Call / Edit / Delete |
| 6 | Offline form stays open; spam-like block | 🔄 committed |
| **P2** | **Sign-in failures** | |
| 7–13 | Raw errors, resend, code box, +63 numbers, false "failed", setup loop, spinners | 🔄 being built (`fix/mobile-signin`) |
| **P3** | **Privacy and trust** | |
| 14 | Setup saves GPS without saying so | 🔄 `fix/mobile-signin` |
| 15 | QR holds account ID and GPS | 🔄 committed: report and incident IDs only |
| 16 | "Help" does nothing | 🔄 `fix/mobile-signin` |
| 17 | Biometrics just sends an SMS; saved number survives | 🔄 `fix/mobile-signin` |
| 18 | Temp photos kept; Clear Queue doesn't ask | 🔄 committed |
| **P4** | **Language** | |
| 19 | Login, setup, privacy English only | 🔄 `fix/mobile-signin` |
| 20 | Report flow English only | 🔄 `fix/mobile-report` (not yet committed) |
| **P5** | **Readability and accessibility** | |
| 21, 22 | Login contrast; setup unreadable for light towns/dark mode | 🔄 `fix/mobile-signin` |
| 23 | Dark-mode sheets white | 🔄 `fix/mobile-report` |
| 24 | Priority tiles overflow | 🔄 committed |
| 25–27 | Status colours, report card tap targets/stars, screen reader labels | 🔄 `fix/mobile-report` |
| **P6** | **Accuracy and clarity** | |
| 28 | Attach GPS erases landmark | 🔄 committed |
| 29, 30 | Photo messages; gallery tag | 🔄 committed |
| 31 | Success message: reference number, blank form | 🔄 committed |
| 32 | Description 30–75 characters | 🔄 committed: 10–500, counter red only when it matters |
| 33 | Consent checkbox; greyed-out button | 🔄 `fix/mobile-signin` |
| **P7** | **Polish** | |
| 34, 35 | Category first; proxy switch after it | 🔄 committed |
| 36 | Three date formats | 🔄 `fix/mobile-report` |
| 37 | "Send code", helper text, "Not your number? Sign out" | 🔄 `fix/mobile-signin` |

"Committed" means the change is on the part's branch but not yet reviewed, merged or tested on a phone.

## 4. Full project review (master prompt, Phases 1–5)

| Phase | Skills | Status | Output |
|---|---|---|---|
| 1 Map the codebase | graphify | ✅ | [`../review/1-codebase-map.md`](../review/1-codebase-map.md), [`../review/graphify/GRAPH_REPORT.md`](../review/graphify/GRAPH_REPORT.md) |
| 2 UX and flows | intent, evaluate, journey, fortify, include | ⏳ after the fixes are merged | `docs/review/2-ux-and-flows.md` |
| 3 Visual design | ui-ux-pro-max, impeccable critique, frontend-design | ⏳ | `docs/review/3-visual-design.md` |
| 4 Web | design-taste-frontend, impeccable audit | ⏳ | `docs/review/4-web.md` |
| 5 Security and quality | security-and-hardening, find-security-vulnerabilities-in-code, code-review-and-quality, performance-optimization (Strix not available here: not installed, Docker not running) | ⏳ | `docs/review/5-security-and-quality.md` |
| Combined report | — | ⏳ | `docs/review/00-summary.md` |
| 6 Fixes you choose | spec, plan, incremental-implementation, TDD, impeccable polish | ⏸ after you choose | — |

The review tool's brief is [`plan/review-brief.md`](plan/review-brief.md). Phases 2–5 were moved after the
merge because running them alongside the fixes hit the usage limit twice, and reviewing the fixed code avoids
re-reporting what's already fixed.

## 5. Before anything goes live (when the parts are merged)

1. Paste the new Firestore rules (I'll list them in the PR) and deploy indexes, then functions, then hosting.
2. If a console button still says a bare "internal": Google Cloud console → Cloud Run → the function
   (`getwindyforecast`, `proposeadminalert`) → Security → "Allow unauthenticated invocations". The functions
   still check sign-in and roles themselves.
3. Build a new APK and run the next test round (the guide's new steps come with the merge).
4. Decisions waiting for you: P3 copy changes; SOS app-side behaviour (with your mobile notes); confirming the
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
