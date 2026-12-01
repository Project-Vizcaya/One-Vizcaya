# Brief for the One Vizcaya full review (Phases 1–5, REVIEW ONLY)

## The project
One Vizcaya: civic reporting + emergency platform for the Provincial Government of Nueva Vizcaya (PH).
Residents report hazards/problems; municipal staff verify; the provincial PDRRMO approves and responds.
Monorepo at /home/user/One-Vizcaya (read-only for you, see rules):
- apps/mobile: Flutter + Firebase resident and admin app (main users: residents on low-end Android, weak/no signal)
- apps/web: React + Vite + TanStack Router + Tailwind: public landing page (/, /privacy) and the LGU/PDRRMO console (/dashboard/*)
- apps/functions: Firebase Cloud Functions v2 (Node 22, JS; big index.js + modules)
- firestore.rules, storage.rules, firestore.indexes.json; tests/emulator (rules + function tests)
- command-hub: Next.js PDRRMO Command Hub prototype (mock data, not production)
- docs/: guides, agency/legal docs. PRIVACY.md. RA 10173 (Data Privacy Act) applies.
Must look like a trustworthy provincial government service (not generic/AI-made).

## Rules (strict)
- REVIEW ONLY. Do not modify any tracked file except creating files under docs/review/. Do not run git
  commands that change state (no checkout/stash/commit/reset/add). Read-only git (log/diff/show/grep) is fine.
- Temporary harnesses, screenshots and notes go in /tmp/claude-0/-home-user-One-Vizcaya/9b8884aa-47b6-53d5-80db-9973a7ec4528/scratchpad/review-parts/ (create subfolders as needed).
- If a skill wants to create a context file (e.g. a design-context or product file), write it under
  docs/review/context/ instead of the repo root, and say so.
- Never deploy, never touch Firebase/production/live systems or real data, never print or commit secrets.
- Read the actual code; don't guess. If you can't check something, say so explicitly.
- Each time you load a skill, say "Loading skill: <name>" in your notes and in the doc you write.
- Skip anything that would need Agent Reach or Claude Mem (not installed).
- Another set of agents is CURRENTLY FIXING code in separate git worktrees under .claude/worktrees/ —
  ignore those folders entirely (don't read, scan or graph them). Review the main checkout.

## Work already decided or in progress (tag overlaps, don't re-report them as new)
When a finding matches one of these, keep it but tag it `inFlight: "<id>"` (e.g. "FIXES D7.1", "MOBILE P1.5",
"TEST 6.3") and don't count it as a new discovery. New angles on an in-flight item are welcome as notes.
1. FIXES.md (the project lead's website bug hunt): docs/status/plan/website-bug-hunt-2026-11-30.md
   Items P0 (SOS closure), D1 (maps), D2 (responder duplicates), D3 (weather), D4 (broadcasts), D5 (post maker),
   D6 (time labels), D7 (audit log), D8 (users/deletion), landing P1/P2/P3, 2.1 slashed zero (DONE).
   Its "Open questions" 1–11 are unanswered: findings that depend on them must say so.
2. MOBILE-REVIEW.md: the earlier login + report-flow review, items 1–37 grouped P1–P7, approved and being fixed:
   docs/status/plan/mobile-review-P1-P7.md
   (tag as "MOBILE <n>")
3. Device test results (Test Build Guide §5–6, docs/1-build-and-test/Test-Build-Guide.md): 5.1 and 5.2 (Nov
   UI/UX redesign + municipal colour guide) all PASSED and the user likes them — don't propose undoing them.
   6.3 MUST FIX (deleted account's number can sign up again) is being fixed: deletion will disable the Auth
   user and block the number for 24 months (super admin can unblock; test-flagged accounts exempt) — approved.
   6.4 Hazard Watch works; 6.5 Post Maker download/copy broken (FIXES D5); 6.9 Privacy Requests works.
4. Already done on the current branch: every callable wrapped for readable errors (apps/functions/lib/callable.js),
   shared audit writer (apps/functions/lib/audit.js), web errorMessage() (apps/web/src/lib/callableError.ts),
   open-zero font fix, announcements index.

## Product constraints (don't recommend against these without flagging them as a decision)
PAGASA data keeps its "not an official PAGASA app" disclosure; PHIVOLCS feed stays off until permission;
no telephony/call recording; never auto-merge incidents; citizens never see a responder's position; no
provincial seal without written permission; the Firestore `users` read rule stays until PDRRMO feedback;
reports are archived (not cascade-deleted) when an account is deleted (PPDO requirement); one Firebase
project with real users (no staging yet).

## Screenshots (base visual review on them where possible)
- Web public pages: build into your OWN folder and port (other agents build too):
  `cd /home/user/One-Vizcaya/apps/web && npx vite build --outDir <scratch>/dist-<you> --emptyOutDir && npx vite preview --outDir <scratch>/dist-<you> --port <free port>`
  then Playwright (Chromium preinstalled: require('playwright')) at 1440 and 390 px. Console pages need
  sign-in: if you can't reach them, review from code and say so.
- Flutter: lib/firebase_options.dart is gitignored and missing, so `flutter run -d chrome` won't compile as is.
  Option A: render individual screens/widgets in a temporary flutter test under the scratchpad that loads the
  app's real fonts (assets in apps/mobile) and writes PNGs (tester.binding + RepaintBoundary.toImage). Put the
  harness file temporarily in apps/mobile/test/zz_review_*.dart ONLY if it can't run from elsewhere, and delete
  it when done (it must not remain). Firebase-dependent screens may need fakes; if too costly, review from code.
- Say in the doc which screens you actually saw rendered and which you reviewed from code only.

## Finding format (use consistently)
Severity: critical / major / minor / cosmetic (security: critical / high / medium / low).
Each finding: id, title, severity, skill that found it, file(s) with line numbers, what's wrong (evidence),
who it hurts (resident / municipal staff / PDRRMO / review committee), the exact fix, effort S/M/L, inFlight tag or null.
