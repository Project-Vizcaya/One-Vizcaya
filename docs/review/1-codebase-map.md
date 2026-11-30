# One Vizcaya: codebase map (review Phase 1)

**What this is:** a plain-language map of the repository, so the later review phases (and anyone fixing
things) know what talks to what, which files are load-bearing, and where the sensitive flows live.
It is a review document only: no code was changed.

- **Reviewed:** 30 Nov 2026, main checkout at commit `d474b14` (branch `claude/one-vizcaya-general-updates-QhJAr`,
  working tree clean). Other agents' worktrees under `.claude/worktrees/` were not read or graphed.
- **Skills used:** Loading skill: graphify (`/graphify` run on a clean export of the project files).
- **Companion file:** [`graphify/GRAPH_REPORT.md`](graphify/GRAPH_REPORT.md), the raw graph report.

---

## 0. How this map was made (and what it does not cover)

| Item | Status |
|---|---|
| graphify installed? | Yes. It was not installed; installed `graphifyy` 0.9.123 with `uv tool` in the session. |
| What was graphed | A clean `git archive HEAD` export of `apps/`, `command-hub/`, `docs/`, `scripts/`, `tests/`, `firestore.rules`, `storage.rules`, `firestore.indexes.json`, `firebase.json`, `PRIVACY.md`, `README.md`, `package.json` (515 supported files, ~288k words). Vendored skills (`.claude/skills`, `.agents/skills`), `node_modules` and worktrees were excluded. Run with `--no-viz`. |
| Code graph (AST) | 365 code files → 4,213 nodes, 8,042 edges, 187 communities. 99% of edges are EXTRACTED (read directly from code), 1% INFERRED, 0 AMBIGUOUS. Token cost 0 (AST needs no model). |
| Docs and images | **Not semantically extracted.** graphify's doc/image extraction needs parallel subagents (or a Gemini key), and neither was available. The 42 doc files (`docs/`, `README.md`, `PRIVACY.md`, fixtures) and 108 images (mostly app icons) are in the corpus count but have no nodes. The docs were read by hand where this map cites them. |
| `firestore.rules`, `storage.rules` | graphify has no parser for rules files, so they are **not in the graph**. Mapped by hand below (§2.4, §2.5). |
| Dart (Flutter app) | **Partly supported.** graphify parses Dart classes, fields and methods (1,929 Dart nodes), but **none of the 608 Dart imports resolved to a project file** and no Dart call edges were produced. So the graph cannot show which mobile file depends on which. The mobile app's dependencies were mapped **manually** (a small import parser over `apps/mobile/lib` + `test`, 320 internal import edges; script in the review scratchpad). |
| JS/TS import resolution | Good: web `.tsx` 1,129 of 1,296 imports resolved, `.ts` 390/432, functions `.js` 180/295. |
| Graph health warnings | 76 dangling-endpoint edges, 6 self-loops, 816 "collapsed" edges (the same pair linked several times, e.g. many `references` from one Dart file to `String`). The graph is usable but these are not bugs in the project. |
| Not graphed | `.github/workflows/ci.yml`, `turbo.json`, `vercel.json`, `render.yaml`, `.firebaserc` (not in the export list). Read by hand where relevant. |

**Where the graph lives:** `/tmp/claude-0/-home-user-One-Vizcaya/9b8884aa-47b6-53d5-80db-9973a7ec4528/scratchpad/graph-src/graphify-out/graph.json`
(scratchpad, not the repo). Only `GRAPH_REPORT.md` was copied into the repo.

---

## 1. The big picture

One Firebase project (`one-vizcaya-app`, real users, no staging) sits in the middle. Everything else is a
client of it, except the Command Hub prototype, which only talks to the Cloud Functions over a signed
HTTP bridge that is switched off.

```
 Residents (Android, weak signal)            LGU / PDRRMO staff
 ┌──────────────────────────────┐            ┌──────────────────────────────────────┐
 │ apps/mobile  (Flutter)        │            │ apps/web  (React + Vite)              │
 │  resident app  +  admin tab   │            │  /  /privacy   public site            │
 └──────────────┬───────────────┘            │  /login  /dashboard/*  LGU console     │
                │ Firestore SDK, Storage,     └──────────────┬───────────────────────┘
                │ callables, FCM push                         │ Firestore SDK, callables
                ▼                                              ▼
 ┌────────────────────────────────────────────────────────────────────────────────┐
 │ Firebase project  one-vizcaya-app                                               │
 │  Auth (phone OTP) · Firestore (+ firestore.rules) · Storage (+ storage.rules)   │
 │  Cloud Functions v2  apps/functions/index.js  (triggers, schedules, callables)   │
 │  Hosting: apps/web/dist                                                         │
 └───────────────┬─────────────────────────────────────────────┬──────────────────┘
                 │ outbound fetch (PAGASA, USGS, OpenWeather,    │ signed HTTPS (HMAC),
                 │ Windy, Anthropic, link previews)              │ OFF by default (config/hub)
                 ▼                                              ▼
        external public data / AI                 command-hub/  (Next.js prototype, mock data,
                                                  demo sign-in, in-memory store)
```

Key idea for every later phase: **the clients write to Firestore directly, and `firestore.rules` is the
only thing standing between a client and the data.** Cloud Functions react to those writes (audit, push
notifications, incident IDs, milestones) and own a few things clients may not write (alerts that need a
second approver, role grants, residency certification, deletion with a reason).

---

## 2. The main parts

### 2.1 Mobile app: `apps/mobile` (Flutter, Dart)

- **Who uses it:** residents (report a problem, SOS, weather, announcements, emergency numbers) **and**
  admins (an "Admin Dashboard" entry in Profile for barangay/municipal/provincial/super admins).
- **Size:** 97 Dart files in `lib/` (~33.6k lines), 16 test files. `lib/firebase_options.dart` is
  gitignored and missing, so the app does not compile from a clean checkout without it.
- **Structure (loosely layered, not strictly):**
  - `lib/main.dart`: Firebase init, App Check (Play Integrity / DeviceCheck in release), named routes
    (`/home`, `/report`, `/status`, `/contacts`, `/admin`, `/settings`, `/privacy`, `/my-data`, ...),
    deep links (`app_links`), notification setup.
  - `lib/presentation/screens/*`: one big file per screen. Biggest: `admin_dashboard_screen.dart`
    (5,540 lines), `report_problem_screen.dart` (2,036), `weather_detail_screen.dart` (1,907),
    `home_screen.dart` (1,317).
  - `lib/presentation/widgets/*`: `auth_gate.dart` (login → onboarding → setup → home), `report_status_card.dart`,
    `call_first_strip.dart` (SOS entry), `pending_alert_drafts.dart` (admin alert approval), `broadcast_presenter.dart`.
  - `lib/data/services/*`: singletons that talk to Firebase: `report_submitter.dart`, `offline_queue_service.dart`,
    `sos_service.dart`, `notification_service.dart`, `background_delivery.dart` (Android WorkManager),
    `priority_service.dart`, `role_service.dart`, `admin_service.dart`, `profile_service.dart`, `data_export_service.dart`.
  - `lib/data/repositories_impl/firebase_report_repository.dart` behind `lib/domain/repositories/report_repository.dart`:
    the only repository abstraction in the app (reports only).
  - `lib/domain/models/*` (`problem_report.dart`, `sos_alert.dart`, `user_profile.dart`, `hub_progress.dart`) and
    `lib/domain/enums/*` (`report_status.dart`, `report_category.dart`, `report_priority.dart`, `handling_level.dart`).
  - `lib/features/*`: newer, feature-folder code (weather/PAGASA, announcements carousel, flood-control
    transparency, auth entity `app_user.dart`, hub progress view).
  - `lib/core/*`: constants (`app_constants.dart`: towns, town colour themes, SMS hotlines; `gov_office_directory.dart`),
    l10n (`app_strings.dart`, EN/TL/IL), theme (`app_colors.dart`), utils (`toast_utils.dart`, `color_utils.dart`,
    `callable.dart`, `connectivity_probe.dart`), services (weather, geofence, municipality info).
- **State management:** no Provider/Riverpod/Bloc. Global singletons with `ValueNotifier`s, chiefly
  `oneVizcayaState` in `lib/presentation/state/municipality_state.dart` (selected town, language, dark mode).
- **Firebase access is spread out:** 37 files import `cloud_firestore`, 19 of them UI files (screens/widgets)
  that query Firestore themselves. A change to a document's shape has to be chased through many screens.
- **Most-imported mobile files (manual import graph, importers within `lib/`):**

  | Importers | File | What it is |
  |---:|---|---|
  | 27 | `lib/core/utils/toast_utils.dart` | every error/success toast |
  | 22 | `lib/core/constants/app_constants.dart` | towns, colour themes, hotlines, version |
  | 22 | `lib/core/l10n/app_strings.dart` | all translated strings |
  | 20 | `lib/presentation/state/municipality_state.dart` | global town/language/theme state |
  | 20 | `lib/core/utils/color_utils.dart` | contrast-safe town colours |
  | 11 | `lib/core/theme/app_colors.dart` | palette |
  | 8 | `lib/features/weather/domain/weather_models.dart` | weather data shapes |
  | 6–7 | `lib/domain/models/problem_report.dart`, `lib/domain/enums/report_priority.dart` | report schema |

  Highest fan-out: `main.dart` (25 imports), `admin_dashboard_screen.dart` (21), `home_screen.dart` (16),
  `report_problem_screen.dart` (13).

### 2.2 Web: `apps/web` (React 18 + Vite + TanStack Router + Tailwind + Radix UI)

Two products in one build, deployed to Firebase Hosting (`firebase.json` → `apps/web/dist`; `vercel.json`
is an alternative host config).

- **Public site** (imports no Firebase code; the auth listener starts only under `/dashboard`): `/` → `src/components/landing/LandingPage.tsx` (+ `Phone.tsx`,
  `MunicipalityMap.tsx`, `SiteChrome.tsx`); `/privacy` → `src/routes/privacy.tsx`, which renders the
  repo-root `PRIVACY.md` directly (`import notice from "../../../../PRIVACY.md?raw"`), so editing
  `PRIVACY.md` changes the live privacy page.
- **LGU / PDRRMO console:** `/login` (`src/components/auth/LoginForm.tsx`, phone OTP + reCAPTCHA, then
  checks the `users/{uid}.role` is an admin role) and `/dashboard/*`. The guard is
  `src/routes/dashboard/route.tsx` (starts `useAuth()`, redirects to `/login` when no admin user).
  Layout and navigation: `src/components/layout/AppLayout.tsx` (also opens the shared reports listener).
- **Console pages → data hooks:**

  | Page (`src/routes/dashboard/…`) | Reads/writes through |
  |---|---|
  | `index.tsx` (home), `analytics.tsx`, `reports.tsx`, `map.tsx` | `hooks/useReports.ts` (+ `useResponders` on map) |
  | `emergencies.tsx` | `hooks/useSosAlerts.ts` |
  | `hazards.tsx` (Hazard Watch) | `useHazards`, `useReports`, `useSosAlerts`, `usePagasaProduct`, `useResponders`; writes `public_settings/transparency` |
  | `broadcasts.tsx` | `components/broadcasts/BroadcastCard.tsx` (routine → `broadcasts`; urgent/province-wide → `proposeAdminAlert`), `PendingAlertsCard.tsx` (`decideAlertDraft`), `RecentBroadcastsCard.tsx` |
  | `announcements.tsx` | `hooks/useAnnouncements.ts`, `fetchLinkPreview` callable |
  | `post-maker.tsx` | `lib/postCard.ts` (canvas), `PostAssistButton.tsx` (`postAssistStatus`, `draftPostText`) |
  | `weather.tsx` | `components/weather/PagasaPanel.tsx`, `getWindyForecast` callable |
  | `responders.tsx` | `hooks/useResponders.ts` |
  | `users.tsx` | `hooks/useUsers.ts`, `useRoleRequests.ts`, `MaintenanceCard.tsx` (`setAdminRole`, `seedResponders`, `migrateLegacyAdmins`) |
  | `verifications.tsx` | `verificationRequests` directly |
  | `privacy-requests.tsx` | `hooks/useDataRequests.ts` (`dataRequests` collection group) |
  | `audit.tsx` | `hooks/useUsers.ts` (reads and deletes `audit_logs`) |

- **Most-imported web files (graph, file-level importers):** `src/lib/utils.ts` (36, the `cn()` class
  helper), `src/stores/authStore.ts` (32), `src/lib/firebase.ts` (31: app, auth, db, functions,
  `ADMIN_ROLES`, Maps key), `src/components/ui/button.tsx` (27), `src/types/index.ts` (26),
  `src/hooks/useToast.ts` (21), `src/components/ui/card.tsx` (21), `src/data/municipalities.ts` (12),
  `src/hooks/useReports.ts` (10).
- **Tests:** none in `apps/web` (0 test files). CI only builds it.

### 2.3 Cloud Functions: `apps/functions` (Node 22, Firebase Functions v2, plain JS)

- `index.js` (2,236 lines) declares **every** deployed function (40 exports). Logic has been moving
  into small, unit-tested modules that `index.js` requires: `lib/callable.js` (error wrapper for every
  callable), `health/`, `reports/{incidentId,milestones,sla,retention,deletion}.js`, `hub/bridge.js`,
  `messaging/delivery.js`, `links/preview.js`, `alerts/approval.js`, `pagasa-public/regional.js`,
  `pagasa-mobile/*`, `ai/*`, `hazards/*`.
- `lib/audit.js` (the shared audit writer) exists but **nothing requires it yet**: `index.js` still
  writes `audit_logs` directly in 13 places. Wiring it in is FIXES D7 (in flight).
- `pagasa/` (TenDay API client) is **prepared but not deployed** (its header says so; only its test requires it).
- Every scheduled job goes through `scheduled()` (`index.js` L20), which writes a heartbeat to
  `system_health/{job}`; the public `health` endpoint (L2211) reads those.

**All functions, by what triggers them** (line numbers in `apps/functions/index.js`):

| Trigger | Function (line) | What it does |
|---|---|---|
| `users/{uid}` deleted | `onUserDeleted` (41) | audit entry `account_deleted` |
| `users/{uid}/reports/{id}` created | `trackSubReportRate` (376) | counts reports per user in `rate_limits/{uid}` |
| 〃 created | `onReportCreated` (416) | stamps `incidentId` + `incidentUuid`; forwards to the Command Hub if `config/hub.forwardReports` |
| `users/{uid}/reports/{id}` updated | `auditEscalationApproval` (91) | audits escalatedToProvince false→true |
| 〃 updated | `auditReportDisposition` (124) | audits close-without-action / re-open |
| 〃 updated | `auditReportReferral` (156) | audits referral to an office |
| 〃 updated | `stampReportMilestones` (189) | server time for acknowledged/referred/resolved |
| 〃 updated | `notifyOnStatusChange` (325) | writes `users/{uid}/notifications/status_*` |
| `users/{uid}/reports/{id}` deleted | `cleanupReportImageOnDelete` (1910), `onReportDeleted` (1936) | deletes the photo; audits the deletion |
| `users/{uid}/notifications/{id}` created | `onNewNotification` (701) | sends the FCM push to the user's `fcmToken` |
| `verificationRequests/{id}` updated | `onResidencyDecision` (58) | approved → `users/{uid}.residencyStatus = 'certified'`; audit |
| `roleRequests/{id}` updated | `onRoleRequestDecision` (587) | approved → `applyRole()` (custom claim + profile); audit |
| `broadcasts/{id}` created | `onNewBroadcast` (778) | pushes to the target town or the whole province; writes `delivery` counts |
| `announcements/{id}` created | `onNewAnnouncement` (855) | same for announcements |
| `sos_alerts/{id}` created | `onSosAlertCreated` (913) | high-priority push to in-scope admins; soft abuse flag; `sos_rate` |
| `sos_alerts/{id}` updated | `onSosAlertUpdated` (1041) | on an `abuse` disposition, counts it against the caller; audit |
| Callable | `setAdminRole` (551), `migrateLegacyAdmins` (626), `seedResponders` (2058) | super-admin maintenance |
| Callable | `proposeAdminAlert` (1373), `decideAlertDraft` (1301) | second-approver alerts |
| Callable | `deleteReportWithReason` (1972) | the only way to delete a report |
| Callable | `fetchLinkPreview` (1090), `postAssistStatus` (1603), `draftPostText` (1610) | announcements / Post Maker helpers |
| Callable | `getWeather` (1707), `getWindyForecast` (1775), `getPagasaForecast` (1646) | weather proxies (keys stay server-side) |
| HTTPS | `incidentStatusUpdate` (461) | signed updates from the Command Hub (off unless `config/hub.citizenEtaUpdates`) |
| HTTPS | `health` (2211) | public health check |
| Schedule | `escalateOverdueReports` (220, every 15 min) | SLA breach pushes to admins (never auto-escalates the report) |
| Schedule | `resetRateLimits` (480, daily 00:00), `archiveOldReports` (651, 02:00), `deleteOldArchivedReports` (2007, 03:00) | housekeeping / retention |
| Schedule | `rainfallWatch` (1437, 3-hourly), `windyWindWatch` (1821, 3-hourly) | draft automated weather alerts into `alert_drafts` |
| Schedule | `pagasaMobileWatch` (1636, every 5 min), `pagasaRegionalWatch` (1656, hourly), `hazardWatch` (1628, every 10 min) | PAGASA forecasts/alerts, PAGASA regional products, USGS (PHIVOLCS off) quakes |

**Nine triggers fire on the report document** (2 on create, 5 on update, 2 on delete), and several
server writes to the report (incident ID stamp, milestones, `slaEscalatedAt`, archiving, Hub updates)
fire the five update triggers again. Each one returns early when its field did not change, but any
change to report fields must be checked against all five.

### 2.4 Firestore collections: who reads and who writes

"Rules" is the client access in `firestore.rules`; Cloud Functions use the Admin SDK and bypass rules.
A super admin can read everything and write everything except the server-only list (§3).

| Collection | Written by | Read by | Rules (client access) |
|---|---|---|---|
| `users/{uid}` | mobile: `auth_gate`, `setup_screen`, `profile_management_screen`, `notification_service` (`fcmToken`); web `useUsers` (admin edits); functions `applyRole`, `onResidencyDecision`, `onSosAlertUpdated` | mobile (own profile, role), web `useAuth`/`LoginForm`/`useUsers`, rules `role()`/`actorMunicipality()`, functions | owner or any municipal+ admin reads (not barangay admins); owner updates but not `role`, `certified`, or (for admins) own town; provincial edits non-role fields; owner or provincial deletes |
| `users/{uid}/reports/{id}` | mobile `report_submitter` → `FirebaseReportRepository.submitReport`; web `ProxyReportDialog` (proxy filing); admin updates from web `useReports` and mobile `firebase_report_repository`; functions (incident ID, milestones, SLA, archive, Hub) | owner; admins by scope (collection group); functions | create: owner only, `status=='reported'`, residency gate, no server fields; update: in-scope admins with disposition/referral/lifecycle checks; owner only to archive on account deletion; delete: never (callable only) |
| `users/{uid}/notifications` | functions (`notifyOnStatusChange`, Hub bridge) | mobile `notification_feed`, `notification_bell`, `notification_service` | owner only |
| `users/{uid}/feedback` | mobile `report_status_card` (rating) | mobile admin dashboard; admins (collection group) | owner; admins read |
| `users/{uid}/dataRequests` | mobile `data_request_screen` | web `privacy-requests.tsx` | owner creates/reads; admins read/update (collection group) |
| `sos_alerts` | mobile `sos_service` (citizen create + live location; admin verify/dispatch/resolve); web `useSosAlerts`; functions | mobile admin `sos_alerts_screen`, web `emergencies.tsx`, `hazards.tsx` | create own `active`+unverified; owner may not change `verified`/`flagged`/`disposition`; in-scope admins update anything |
| `announcements` | web `useAnnouncements`; mobile admin dashboard | mobile carousel/screen/feed | any signed-in user reads; provincial any scope, municipal only own town |
| `broadcasts` | web (routine single-town); functions `decideAlertDraft` | mobile `citizen_broadcasts` inbox; web Recent/Post Maker | residents read province-wide or own town; client create only routine + single town |
| `alert_drafts` | functions only (`rainfallWatch`, `windyWindWatch`, `proposeAdminAlert`, `decideAlertDraft`) | web `PendingAlertsCard`, mobile `pending_alert_drafts` | read: provincial or same-town municipal; no client write |
| `verificationRequests` | mobile `residency_verification_screen` (create); web `verifications.tsx` (decide) | same; functions | own create/read; decide by scope (barangay / municipal / provincial) |
| `roleRequests` | mobile `role_service`, web `useRoleRequests` (nominate); super admin decides (web) | admins | any municipal+ admin nominates; only super admin decides |
| `audit_logs` | functions only | web `audit.tsx` via `useUsers` | admins read; no client create; super admin may update/delete (FIXES D7.2) |
| `responders` | web `useResponders`; functions `seedResponders` | web map, report detail, Hazard Watch | signed-in read; municipal+ write; provincial delete. The mobile app does not read it. |
| `config/{doc}` | web `SlaSettingsCard` (`config/sla`); console (`config/hub` super admin only) | functions (`sla`, `hub`, `ai`, `hazards`, `weather`); mobile `admin_service` reads `config/admins` (dead code) | admins read; provincial write except `hub` |
| `public_settings/transparency` | web `hazards.tsx` | mobile `flood_control_section` | signed-in read; provincial write |
| `pagasa_products` | functions `pagasaRegionalWatch` | web `usePagasaProduct`, mobile `pagasa_weather_panel` | signed-in read; server-only |
| `weather_pagasa`, `weather_pagasa_points` | functions `pagasaMobileWatch`, `getPagasaForecast` | mobile `firebase_pagasa_source`, `pagasa_alerts_live`; web `useHazards` | signed-in read (`points`: none); server-only |
| `hazard_signals`, `hazard_feed_status` | functions `hazardWatch` | mobile `recent_quakes`; web `useHazards` | signals: signed-in; status: admins; server-only |
| `system_health` | functions `scheduled()` | functions `health` | server-only |
| `rate_limits` | functions `trackSubReportRate`, `resetRateLimits` | nobody enforces it (see §6) | owner or admin read **and write** |
| `ai_usage`, `sos_rate`, `weather_alerts`, `demo_meta`, `_ping` | functions / mobile connectivity probe (`_ping`) | functions | server-only or no rule (super admin only) |

Storage (`storage.rules`): `report_images/{uid}_{reportId}.jpg` (report photos, from `report_submitter.dart`)
and `residency_proofs/{uid}_…` (residency documents). Read: owner by filename prefix, or any admin
(including barangay admins); create: any signed-in user, image ≤10 MB; never updated or deleted by clients.

### 2.5 Security rules: `firestore.rules` (673 lines), `storage.rules` (83)

The rules are the real authorisation layer (the header says so). The parts everything else depends on:

- **Role resolution** `role()` (L44): Auth custom claim first, else `users/{uid}.role`, else `citizen`.
  Helpers: `isSuperAdmin` (L61), `isProvincialAdmin` (L71, includes legacy `admin`), `isMunicipalAdmin`
  (L75), `isAdmin` (L81, excludes barangay admins), `actorMunicipality`/`actorBarangay` (L91/L98, read the
  caller's profile), `municipalScoped`/`barangayScoped` (L106/L115).
- **Report guards:** `approvingEscalation` (L122), `validDisposition` (L145), `validReferral` (L171),
  `validLifecycle` (L191, `solved` only from `ongoing` with a note), `validOnBehalf` (L211, proxy filing).
- **Super-admin bypass** (L235–250) with the server-only list `serverOnlyCollections()` (L257) and the
  exclusions for report update/delete and `broadcasts`.
- **Reports rule is written twice:** nested `users/{uid}/reports/{id}` (L316) **and** collection-group
  `{path=**}/reports/{id}` (L423). Firestore ORs matching rules, so every update constraint must be kept
  identical in both (the comment at L427 says a missing copy was once a real bypass).
- Rules tests: `tests/emulator/rules.test.js` (+ alert-drafts, escalation, referral, delete-report, etc.),
  run by CI against the emulator.

### 2.6 Command Hub: `command-hub/` (Next.js 15, React 19, prototype)

- PDRRMO operator console + responder site, **mock data in memory** (`src/lib/store/memoryStore.ts`,
  `mockData.ts`), demo sign-in (`src/lib/session.ts`, `src/app/api/auth/*`), feature flags
  (`src/lib/flags.ts`). Hosted for demos on Render (`render.yaml`); resets when it sleeps.
- Pages: `src/app/hub/{page,incidents,calls,replay,audit}`; responder: `src/app/responder`.
- Link to One Vizcaya: `src/app/api/ingest-app-report/route.ts` receives reports signed with HMAC
  (`src/lib/signature.ts`), `src/lib/bridgeOut.ts` sends stage/ETA back to `incidentStatusUpdate`.
  Both ends are off until `config/hub` is switched on and `HUB_BRIDGE_SECRET` exists.
- Incident ID format is duplicated: `command-hub/src/lib/incidentId.ts` mirrors
  `apps/functions/reports/incidentId.js` (both tested).
- Graph god nodes `HubError` (49 edges) and `MemoryStore` (45) are Hub-internal; nothing in the
  production apps imports the Hub.

### 2.7 Tests, CI, scripts, docs

- `apps/functions/**/*.test.js` (16, `node --test`), `tests/emulator/*.test.js` (13, Firestore emulator:
  rules + triggers), `tests/emulator/load` and `tests/staging-load` (load tests; staging refuses production),
  `apps/mobile/test` (16), `command-hub` (2). **Web: none.**
- CI (`.github/workflows/ci.yml`): functions tests + category check + web build; emulator rules/integration
  + load; Command Hub test/typecheck/build; `flutter test` (no `flutter analyze`, because
  `firebase_options.dart` is missing).
- `scripts/gen-report-categories.mjs`: generates `apps/web/src/data/reportCategories.ts` from the Dart
  enum `apps/mobile/lib/domain/enums/report_category.dart` (single source of truth; CI `--check`).
- `docs/`: `1-build-and-test/` (Test Build Guide), `2-fill-in/` (hotlines, translations), `3-agencies-and-legal/`
  (governance, PDRRMO brief, cost), `4-app-and-website/` (operator guide, Command Hub, weather, hazards,
  design system, municipal colour guide). `PRIVACY.md` at the root is also the live `/privacy` page.

---

## 3. Where the key flows live

### 3.1 Report flow (resident → LGU → resident)

1. **Compose:** `apps/mobile/lib/presentation/screens/report_problem_screen.dart` (`_submitReport` L153;
   SMS fallback `_sendSmsReport` L336 using `AppConstants.hotlineFor`). Category list from
   `lib/domain/enums/report_category.dart`. GPS/photo stamp: `lib/data/services/geo_stamp_service.dart`,
   `geolocator_service.dart`. "Emergency? Call first" strip: `lib/presentation/widgets/call_first_strip.dart`.
2. **Queue + deliver:** `lib/data/services/report_submitter.dart` (`newReportId` L64, `deliver` L74,
   `QueueFlusher` L181 retries on start/sign-in/resume/every 60 s), `offline_queue_service.dart`
   (SharedPreferences queue), `background_delivery.dart` (Android WorkManager). Photo →
   Storage `report_images/{uid}_{reportId}.jpg`. Priority: `priority_service.dart`.
3. **Write:** `lib/data/repositories_impl/firebase_report_repository.dart` `submitReport` (L19) →
   `users/{uid}/reports/{reportId}`. Rule: `firestore.rules` L325–345 (owner, phone, not anonymous,
   residency gate `gps_verified|certified|grandfathered`, `status=='reported'`, filing time window).
   Proxy filing from the web: `apps/web/src/components/reports/ProxyReportDialog.tsx`.
4. **Server reacts:** `trackSubReportRate`, `onReportCreated` (incident ID `NV-<TOWN>-<date>-<hex>`,
   `apps/functions/reports/incidentId.js`; optional Hub forward).
5. **Staff work it:** web `apps/web/src/hooks/useReports.ts` (listener L92; `updateReportStatus` L168,
   `closeReportWithDisposition` L130, `reopenReport` L151, `transferReportLevel` L181, `referReport` L200,
   `assignResponder` L220, `addReportNote` L227, `deleteReport` L241 → callable) via
   `components/reports/ReportDetail.tsx`, `ReportsTable.tsx`, `ReferralSection.tsx`, `DuplicatesSection.tsx`.
   Mobile admin: `admin_dashboard_screen.dart` + `firebase_report_repository.dart`
   (`updateReportStatus` L148, `escalateToProvince` L289, `transferToLevel` L312, `deleteReport` L341).
   Status set: `reported → acknowledged → under_review → ongoing → solved`, or `closed` (with a
   disposition), or `archived` (`lib/domain/enums/report_status.dart`, `apps/web/src/types/index.ts` L10).
6. **Server reacts to changes:** audits, `stampReportMilestones`, `notifyOnStatusChange` →
   `onNewNotification` (FCM). SLA: `escalateOverdueReports` + `apps/functions/reports/sla.js` (`config/sla`).
7. **Resident sees it:** `lib/presentation/screens/report_status_screen.dart`,
   `lib/presentation/widgets/report_status_card.dart` (step tracker, rating → `feedback`),
   `lib/features/reports/presentation/widgets/hub_progress_view.dart` (PDRRMO stage/ETA once the bridge is on),
   notification bell/feed.
8. **Retention / deletion:** `archiveOldReports` + `deleteOldArchivedReports` (`apps/functions/reports/retention.js`);
   account deletion archives the user's reports from the phone (`app_settings_screen.dart` `_deleteAccount` L667;
   TEST 6.3 in flight).

### 3.2 The approval / verification gate (municipal verify → provincial approve)

What the code actually does today:

- **Report escalation is a one-step gate held by the town.** A municipal admin of the report's own town
  (or a super admin) "approves for escalation" by setting `escalatedToProvince: true` and
  `escalatedBy: <own uid>`.
  - Rule: `firestore.rules` `approvingEscalation()` L122, used in the report update rule L357–362 and the
    collection-group copy L431–436. A provincial admin **cannot** make this flip themselves.
  - Mobile: "Escalate to Province" button `admin_dashboard_screen.dart` L2362–2370 (hidden in provincial
    view) → `firebase_report_repository.dart` `escalateToProvince` L289; routing to a tier
    `transferToLevel` L312 (provincial/Region II sets the same flag).
  - Web: tier picker in `components/reports/ReportDetail.tsx` `handleTransfer` L116 →
    `hooks/useReports.ts` `transferReportLevel` L181.
  - Audit: `auditEscalationApproval` (`index.js` L91).
- **The provincial side is a view filter, not a second approval.** The province-wide list only queries
  escalated reports: web `useReports.ts` L105–112, mobile `getAllProvincialReports` L106. The rules
  still let provincial admins read every report (L317–320, L424). There is no separate "provincial approve"
  field: once escalated, the province works the report through the normal status/disposition/referral
  actions. "Verify" in practice means moving the status to `acknowledged`/`under_review`; the rules only
  enforce the final step (`solved` from `ongoing` with a note, `validLifecycle` L191). The README
  ("Current Limitations") says report review is operator practice, not an enforced gate.
- **Other two-person / verification gates in the system:**
  - Alerts (second approver): `apps/functions/alerts/approval.js` (`needsSecondApprover`, `canPropose`,
    `decisionError`) used by `proposeAdminAlert` (L1373) and `decideAlertDraft` (L1301); rules
    `broadcasts` L472–505 (client may only send routine single-town alerts) and `alert_drafts` L520.
    UI: web `components/broadcasts/BroadcastCard.tsx` L56, `PendingAlertsCard.tsx` L79; mobile
    `lib/presentation/widgets/pending_alert_drafts.dart` L139.
  - Residency certification: resident files `verificationRequests` (`residency_verification_screen.dart`),
    barangay/municipal/provincial admin decides (`apps/web/src/routes/dashboard/verifications.tsx` L79;
    rules L589–614), server grants `certified` (`onResidencyDecision` L58).
  - Role elevation: nominate (`roleRequests`, rules L622–637; mobile `data/services/role_service.dart`,
    web `hooks/useRoleRequests.ts`) → super admin approves → `onRoleRequestDecision` L587 → `applyRole` L517.
  - SOS "verify before dispatch": operator buttons only (see §3.4).

### 3.3 Auth and roles

- **Sign-in:** phone OTP everywhere. Mobile `lib/presentation/screens/login_screen.dart` → `auth_gate.dart`
  (onboarding flag in SharedPreferences, profile completeness check, setup screen). Web
  `apps/web/src/components/auth/LoginForm.tsx` (L47 `signInWithPhoneNumber`, L67–68 admin-role check) →
  `hooks/useAuth.ts` (profile lookup, signs out non-admins, 30-minute idle timeout) →
  `stores/authStore.ts` (user, province/municipal view switch, persisted `viewAs`).
- **Roles:** `citizen`, `barangay_admin`, `municipal_admin`, `provincial_admin`, `super_admin`, plus the
  retired `admin` (treated as provincial). Where the role list lives (all must change together):
  `firestore.rules` L44–83, `storage.rules` (`isAnyAdmin`), `apps/functions/index.js` `VALID_ROLES` L507,
  `apps/functions/alerts/approval.js` `PROVINCIAL_ROLES`, `apps/functions/lib/audit.js` `ROLE_LABELS`,
  `apps/web/src/lib/firebase.ts` `ADMIN_ROLES`, `apps/web/src/stores/authStore.ts` `PROVINCIAL_ROLES`,
  `apps/web/src/components/layout/AppLayout.tsx` (`ROLE_LABELS`/`ROLE_RANK`),
  `apps/mobile/lib/features/auth/domain/entities/app_user.dart` (`UserRole`, `roleFromString` L68).
- **Where a role is stored:** both the Auth custom claim and `users/{uid}.role`, written together only by
  `applyRole` (`index.js` L517). The rules and callables trust the **claim first** (`role()`,
  `resolveCallerRole` L537), while the web console and mobile app read the **profile document**
  (`useAuth.ts`, `admin_service.dart` `getUserRole` L27). If the two ever differ (a direct console
  edit of the profile), the UI and the rules disagree.
- **Jurisdiction** comes from the admin's own profile fields `municipality`/`barangay` (rules
  `actorMunicipality`/`actorBarangay`), which is why the rules stop an admin editing their own town.
- **App Check:** activated in the mobile app (`main.dart` L83–91). No callable sets `enforceAppCheck`;
  whether Firestore/Storage enforcement is on in the Firebase console cannot be checked from the repo.

### 3.4 SOS (live-location emergency)

- **Resident:** SOS button on home (`home_screen.dart` L97 `_triggerSos`) and the call-first strip both call
  `startSosFlow` (`lib/presentation/widgets/call_first_strip.dart` L16) → `lib/data/services/sos_service.dart`
  `startEmergency` (L43, creates `sos_alerts` doc with `status: 'active'`, then streams location into it)
  → `lib/presentation/screens/sos_active_screen.dart` (live screen, "I'm safe now" → `cancelActive` L146).
- **Server:** `onSosAlertCreated` (`index.js` L913) pushes to provincial admins, the town's municipal admins
  and the barangay admin; `onSosAlertUpdated` (L1041) handles the `abuse` disposition tally.
- **Staff:** web `apps/web/src/routes/dashboard/emergencies.tsx` + `hooks/useSosAlerts.ts`
  (`verifySos` L80, `dispatchSos` L87, `resolveSos` L96); mobile admin red banner
  (`admin_dashboard_screen.dart` `_buildSosBanner`) → `lib/presentation/screens/sos_alerts_screen.dart`
  → `sos_service` `verify` L206 / `dispatch` L217 / `resolveWith` L221.
- **Rules:** `firestore.rules` L646–671.
- **Known open item:** the resident's screen does not end when staff close the SOS (FIXES P0, in flight).

### 3.5 Emergency contacts and hotlines

- **Mobile "Emergency contacts" screen:** `lib/presentation/screens/emergency_contacts_screen.dart`, with the
  national hotlines hard-coded at L17+ (911, NDRRMC, DSWD, DOH, PNP, …) and per-town entries in the same
  file; plus `lib/core/constants/gov_office_directory.dart` (offices), `official_hazard_links.dart`,
  PAGASA alerts and recent quakes widgets.
- **SMS report numbers:** `lib/core/constants/app_constants.dart` `municipalityHotlines` (L381),
  `defaultHotline` placeholder `+639123456789` (L387, MOBILE 1 in flight), `pdrrmoHotline` (L392, used by the
  SOS/call-first flow).
- **Web:** `apps/web/src/components/landing/SiteChrome.tsx` (`PDRRMO_HOTLINE`); responders/agencies
  directory in the `responders` collection (`components/responders/ResponderDirectory.tsx`,
  `hooks/useResponders.ts`; duplicates are FIXES D2). The mobile app does not read `responders`.
- **Verification sheet:** `docs/2-fill-in/hotline-verification.md`.

---

## 4. God nodes and what is risky to change

### 4.1 What the graph calls god nodes (symbol level)

From `graphify/GRAPH_REPORT.md`: `cn()` (99 edges, `apps/web/src/lib/utils.ts`), `useAuthStore` (65,
`apps/web/src/stores/authStore.ts`), `toast()` (58, `apps/web/src/hooks/useToast.ts`), `Button` (56),
`Card`/`CardContent` (45 each), `ReportDetail()` (37), and two Command Hub internals (`HubError` 49,
`MemoryStore` 45). One Dart node `_` (42) is a parsing artefact. No import cycles were found.
Weakest-knit large communities (cohesion ≈0.02): the mobile admin dashboard and report screen, i.e. huge
files whose parts barely relate to each other.

### 4.2 Files everything depends on (file level, plus the hand-mapped parts)

| File | Why it is load-bearing | Risk when changing |
|---|---|---|
| `firestore.rules` | the only authorisation layer for all client writes; not in the graph | **Highest.** One wrong condition is a data leak or a lock-out for every user. Reports rule must stay identical in two places (L316 & L423). Change only with `tests/emulator/rules.test.js` extended. |
| `apps/functions/index.js` | all 40 deployed functions, 13 direct audit writes, 9 report triggers | High. One file for everything: a load-time error breaks every function's deploy, and trigger chains on the report document can loop or double-notify. |
| Report schema: `apps/mobile/lib/domain/models/problem_report.dart`, `apps/web/src/types/index.ts` + `hooks/useReports.ts` `toReport`, `firestore.rules` report rule, functions (`notifyOnStatusChange`, `sla.js`, `retention.js`, `incidentId.js`, `hub/bridge.js`) | the same document shape is defined by hand in Dart, TS, JS and the rules | High. A renamed/added field must be changed in all four, plus the indexes in `firestore.indexes.json`. `category` is stored as the display name, so renaming a category's display text splits history. |
| `apps/web/src/stores/authStore.ts`, `src/hooks/useAuth.ts`, `src/lib/firebase.ts` | every console page's identity, role and scope | Medium-high: a mistake shows the wrong town's data in the UI (rules still protect the data). |
| `apps/web/src/lib/utils.ts`, `components/ui/*` (button, card, select, toast) | shared UI primitives, 20–36 importers each | Medium: visual regressions everywhere, low data risk. |
| `apps/mobile/lib/presentation/state/municipality_state.dart` | global town/language/theme singleton read by 20 files | Medium: town scoping and colours across the app. |
| `apps/mobile/lib/core/constants/app_constants.dart` | towns, colour themes, SMS hotlines, version | Medium-high: wrong number = report sent to a stranger (MOBILE 1). |
| `apps/mobile/lib/core/l10n/app_strings.dart` | all EN/TL/IL strings (22 importers) | Low-medium; new strings need native-speaker review (`docs/2-fill-in/translation-review.md`). |
| `apps/mobile/lib/presentation/screens/admin_dashboard_screen.dart` (5,540 lines) | the entire mobile admin experience in one file | High for merges: other agents are editing it; any change conflicts easily. |
| `apps/mobile/lib/presentation/screens/report_problem_screen.dart` (2,036) + `report_submitter.dart` | the resident report path, offline queue | High: a regression loses reports silently (MOBILE P1 in flight). |
| `PRIVACY.md` | rendered live on `/privacy` | Legal text: changes need the project lead's OK. |

**Lists that are copied by hand and drift easily:** the role list (at least 9 places, §3.3); the 15 towns and
their codes/coordinates (`app_constants.dart`, `apps/web/src/data/municipalities.ts`, `index.js`
`NV_MUNICIPALITY_COORDS` L1212, `reports/incidentId.js`, `command-hub/src/lib/incidentId.ts`, PAGASA
station/location tables, weather screens); report categories (generated, CI-checked, so safe).

---

## 5. Pointers for the next phases

| Topic | Start here |
|---|---|
| Report flow | `apps/mobile/lib/presentation/screens/report_problem_screen.dart` L153 → `lib/data/services/report_submitter.dart` L74 → `lib/data/repositories_impl/firebase_report_repository.dart` L19 → `firestore.rules` L325 → `apps/functions/index.js` L376/L416 |
| Approval gate | `firestore.rules` L122, L357–362, L431–436; mobile `firebase_report_repository.dart` L289/L312; web `hooks/useReports.ts` L105–112, L181; audit `index.js` L91 |
| Alerts approval | `apps/functions/alerts/approval.js`; `index.js` L1301/L1373; rules L472–523 |
| Auth / roles | `firestore.rules` L44–118; `index.js` L507–537; web `hooks/useAuth.ts`, `stores/authStore.ts`, `components/auth/LoginForm.tsx`; mobile `widgets/auth_gate.dart`, `features/auth/domain/entities/app_user.dart`, `data/services/admin_service.dart` |
| SOS | mobile `widgets/call_first_strip.dart` L16, `data/services/sos_service.dart`, `screens/sos_active_screen.dart`, `screens/sos_alerts_screen.dart`; web `routes/dashboard/emergencies.tsx`, `hooks/useSosAlerts.ts`; `index.js` L913/L1041; rules L646 |
| Emergency contacts | mobile `screens/emergency_contacts_screen.dart`, `core/constants/app_constants.dart` L381–392, `core/constants/gov_office_directory.dart`; web `components/landing/SiteChrome.tsx`, `components/responders/ResponderDirectory.tsx` |
| Privacy / RA 10173 | `PRIVACY.md` (+ `/privacy`), mobile `screens/my_data_screen.dart`, `data_request_screen.dart`, `data/services/data_export_service.dart`, `app_settings_screen.dart` L667; web `routes/dashboard/privacy-requests.tsx`; retention `apps/functions/reports/retention.js` |
| Public site | `apps/web/src/components/landing/*`, `apps/web/src/routes/{index,privacy}.tsx`, `apps/web/index.html`, `apps/web/public/` |
| Hosting / headers | `firebase.json` (hosting), `vercel.json` |

## 6. Things noticed while mapping (leads for Phases 2–5, not yet verified as findings)

These were seen in the code while building the map. They are recorded here so they are not lost; each
needs confirming (and a severity) in the phase that owns it. Items already being fixed are tagged.

1. **SOS "verify before dispatch" is not enforced.** README L45 says "rules-enforced human verification of
   every SOS before any dispatch", but `firestore.rules` L660–669 lets any in-scope admin set
   `status: 'dispatched'` whether or not `verified` is true, and both UIs show Dispatch next to Verify
   (`apps/web/src/routes/dashboard/emergencies.tsx` L150–158, `sos_alerts_screen.dart` L275–286). Either the
   claim or the rule is wrong. (Related to FIXES P0 but a different point.)
2. **Report rate limiting is counted but never enforced.** `trackSubReportRate` (`index.js` L376) writes
   `rate_limits/{uid}`; nothing reads `count`, and the rule (L574–576) lets the owner write their own counter.
3. **The crowd "duplicate" boost probably never works for residents.** `priority_service.dart` L35–40 runs a
   collection-group query over all users' reports, which the rules deny to residents (L423–426); the
   error is swallowed, so `duplicateCount` is always 0 for resident-filed reports.
4. **Storage create does not check ownership.** `storage.rules` `report_images` / `residency_proofs` allow
   create by any signed-in user without `isOwner(imageId)`, while reads trust the filename prefix.
5. **Firebase Hosting has no security headers.** `vercel.json` sets CSP, `X-Frame-Options`, `nosniff`,
   Referrer-Policy; `firebase.json` hosting (the live `one-vizcaya-app.web.app`) sets only Cache-Control.
6. **Client clocks for official times on the web.** `transferReportLevel` (`useReports.ts` L188–195) and the
   SOS actions (`useSosAlerts.ts` L80–101) stamp `Timestamp.now()` from the browser, where mobile uses
   `serverTimestamp()` (affects FIXES D6 time labels / audit accuracy).
7. **Bulk status change can hit the `solved` rule.** `ReportsTable.tsx` L140 calls `updateReportStatus`
   without a resolution note, which `validLifecycle` rejects for `solved`.
8. **Dead or unwired code:** `apps/functions/lib/audit.js` and `apps/web/src/lib/callableError.ts` are not
   imported anywhere yet (FIXES D7 / brief item 4 in flight); `AdminService.isAdmin` + `config/admins`
   (`admin_service.dart` L16–60) is unused; `apps/functions/pagasa/` is intentionally inactive.
9. **Role claim vs profile can disagree** (§3.3): UI reads the profile, rules read the claim first.
10. **No web tests**, and `flutter analyze` is not in CI.
11. Already known and in flight, seen again: placeholder SMS hotline (MOBILE 1), audit entries deletable
    (FIXES D7.2), responder duplicates (FIXES D2), SOS closure (FIXES P0), deleted number can re-register
    (TEST 6.3).
