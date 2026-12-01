# Shared brief for every fix agent (One Vizcaya)

Repo: monorepo. Flutter app `apps/mobile`, React/Vite/TanStack console + public site `apps/web`,
Firebase Functions v2 (Node 22, JS, one big `apps/functions/index.js` + modules), Firestore rules
`firestore.rules`, emulator tests `tests/emulator`. Follow `CLAUDE.md` (surgical changes, no
speculative features, match existing style).

The review document is `FIXES.md` in this scratchpad folder
(docs/status/plan/website-bug-hunt-2026-11-30.md).
Read your sections of it in full, plus its "Open questions" and "Verified working: don't break these".

## Already done on the base commit (use these, don't redo)
- `apps/functions/lib/callable.js`: declare every callable with `callable("name", [opts], handler)`
  (not `onCall`). Throw `HttpsError` with a readable, safe message for expected failures.
- `apps/functions/lib/audit.js`: `writeAudit(db, { action, actorUid, municipality, targetType,
  targetId, summary, before, after, source, extra }, { batch | tx })` writes one audit_logs entry with
  the actor's name/role at the time and `at = serverTimestamp()`. Use it for every audit entry you add.
  (For a transaction, resolve `actor: await actorInfo(db, uid)` before the transaction.)
- `apps/web/src/lib/callableError.ts`: `errorMessage(e, fallback)` turns any Firebase error into a
  sentence. Never show a bare code like "internal" in the console.
- Fix 2.1 (slashed zero) is done globally (`apps/web/src/open-zero.css`); don't touch it.
- The announcements index is in `firestore.indexes.json`.

## Rules for your work
- You are in your own git worktree. Make small commits (one per item where practical) on your
  worktree branch. Do NOT push, do NOT open PRs, do NOT merge other branches.
- New source files start with the two-line copyright header used everywhere:
  `// Copyright (c) 2026 Project Vizcaya Team. All rights reserved.`
  `// One Vizcaya. Use is governed by the LICENSE file at the repository root.`
  (Dart/JS/TS `//`, CSS `/* */`, Python `#`.)
- End every commit message with exactly these two lines:
  `Co-Authored-By: Claude Opus 5.5 <noreply@anthropic.com>`
  `Claude-Session: https://claude.ai/code/session_01Py2b3DvNiwfvviTkgrWX8z`
  Never put a model name or ID anywhere in code, comments or commits.
- Never commit secrets or gitignored files (firebase_options.dart, google-services.json,
  key.properties, *.jks, secrets.dart …). Don't run `npm audit fix` or `flutter pub upgrade`.
- Never touch live data. Anything that cleans up or migrates existing Firestore/Auth records must be a
  script that LISTS (dry run by default) and only changes data with an explicit `--apply` flag; don't
  run it against the real project.
- Skip anything that depends on an unanswered "Open question" in FIXES.md; say what you skipped.
- Product constraints: PAGASA data keeps its "not an official PAGASA app" disclosure; PHIVOLCS stays
  off; no telephony or call recording; never auto-merge incidents; citizens never see a responder's
  position; no provincial seal changes; the `users` read rule stays as it is.
- Firestore rules changes: keep them minimal, add emulator tests in `tests/emulator/rules.test.js` (or a
  new test file) for every rule you change, and list the changed rule blocks verbatim in your final
  report (the user pastes rules into the console by hand).
- Other agents are working in parallel on other areas of the same files (`index.js`,
  `firestore.rules`, `app_strings.dart`). Keep edits local to your feature, add new code near related
  code or in new modules, and don't reformat or reorder unrelated code, to keep merges clean.

## Checks to run before you finish (only the ones your change touches)
- Functions: `cd apps/functions && npm test` (add unit tests for new pure logic).
- Web: `cd apps/web && npm run build` (tsc + vite). For UI changes, run `npx vite preview` and look
  at the page with Playwright (Chromium is preinstalled; `require('playwright')`), at 1366 and 390 px.
  Dashboard pages need sign-in; if you can't reach one, say so rather than claim you saw it.
- Rules/emulator: `cd tests/emulator && npm test` (needs Java; may take a few minutes).
- Mobile: `cd apps/mobile && flutter analyze` and `flutter test` (Flutter is at /root/flutter/bin).
  Format only the files you changed with `dart format <file>`, and only if they were formatted before
  (check `dart format --output=none --set-exit-if-changed <file>` on the original first).

## Final report (your last message), concise
1. Commits (hash + subject) on your branch, and the branch name.
2. Per item: done / partly done / skipped (why).
3. Firestore rules changed (verbatim blocks), new indexes, new functions, secrets or config docs the
   user must create, and any deploy steps.
4. What you verified and how; what you could not verify.
5. Anything the user must decide.

## Audit action names (shared by all agents; the Audit Log page renders these)
Use these `action` values with writeAudit, always with a readable `summary` sentence:
- Reports: report_status_changed, report_bulk_status_changed, report_assigned, report_referred,
  report_closed_no_action, report_filed_for_resident, report_deleted (exists)
- Emergencies (SOS): sos_opened, sos_closed (after.status = resolved | false_alarm | abuse)
- Broadcasts: admin_alert_proposed (exists; = approval requested), alert_draft_approved,
  alert_draft_rejected, broadcast_sent (extra: delivery counts)
- Announcements: announcement_created, announcement_updated, announcement_deleted
- Responders: responder_created, responder_updated, responder_deleted
- Users: user_role_changed, user_deleted, user_deactivated, user_reactivated, user_marked_test,
  account_deleted (exists; resident deleted own account), deleted_number_unblocked
- Residency: residency_approved, residency_rejected
- Privacy requests: privacy_request_updated
- Settings: setting_changed (targetType "setting", targetId e.g. "pagasa_feed", "dpwh_show_on_map",
  "dpwh_show_to_residents"; before/after values)
- Sign-in: admin_signed_in, admin_sign_in_failed
- Audit itself: audit_exported
targetType values: report, sos, broadcast, alert_draft, announcement, responder, user, residency,
privacy_request, setting, audit. For reports, targetId is "<ownerUid>/<reportId>" and put the incident ID
(if any) in extra.incidentId so the page can link it.

## Worktree setup (do this first)
1. You are given a FIXED worktree path for your part (/home/user/One-Vizcaya/.claude/worktrees/fix-<part>,
   branch fix/<part>). cd there and work only there. A previous attempt may have been cut off by a usage limit:
   FIRST run `git log --oneline d474b14..HEAD` and `git status`, then CONTINUE from what's there (finish or fix
   uncommitted changes; don't redo committed items). Base commit: d474b14.
2. COMMIT AFTER EVERY ITEM (a "wip:" commit is fine mid-item after a lot of work), so an interruption loses
   little. Never leave a large amount of work uncommitted.
3. Dependencies are already symlinked into the worktree (node_modules, apps/web/node_modules,
   apps/functions/node_modules, tests/emulator/node_modules). Never commit them; never run `npm ci` or
   `npm install` (except the lockfile-only case in a task file). If a symlink is missing, recreate it with
   ln -s pointing at the same folder under /home/user/One-Vizcaya. For Flutter run `flutter pub get` in
   apps/mobile of YOUR worktree (don't commit pubspec.lock changes; restore it with git checkout if it changes).
4. The emulator suite uses fixed port 8085 and another agent may run it at the same time. Always run it as
   `cd tests/emulator && flock /tmp/ov-emulator.lock npm test` from your worktree.
5. `flutter analyze` on the whole app fails because lib/firebase_options.dart is gitignored (CI skips analyze
   for this reason). Analyze only the files you changed (pass their paths to flutter analyze) and ignore only
   the "firebase_options.dart" URI error. `flutter test` works.
6. The machine has 4 CPUs and another agent runs in parallel: targeted tests while iterating, full suites once
   at the end.
7. The project lead answered the open questions: read DECISIONS.md in the scratchpad folder. It overrides
   "skip, open question N" in FIXES.md and in your task file.
8. Return your worktree's absolute path and branch in the structured output. Leave everything committed.
