# Graph Report - graph-src  (2026-11-30)

## Corpus Check
- Large corpus: 515 files · ~287,964 words. Semantic extraction will be expensive (many Claude tokens). Consider running on a subfolder.

## Summary
- 4213 nodes · 8042 edges · 187 communities (155 shown, 32 thin omitted)
- Extraction: 99% EXTRACTED · 1% INFERRED · 0% AMBIGUOUS · INFERRED: 113 edges (avg confidence: 0.85)
- Token cost: 0 input · 0 output

## Community Hubs (Navigation)
- Mobile Admin Dashboard Screen
- Web Console Forms & Cards
- Mobile Report Problem Screen
- Web Report Detail & Directory
- PAGASA Mobile Feed Service
- Command Hub API Routes
- Web Analytics Charts
- Web Firebase Client & Alerts
- Mobile Weather Models
- Functions index.js & Alert Approval
- Command Hub Incidents Page
- Mobile PAGASA Product Model
- Mobile Profile Service & SOS List
- Web Map & Stats Grid
- Web App Layout & UI Kit
- Mobile Weather Detail Screen
- Mobile ProblemReport Model
- Mobile Privacy & Contact Screens
- Mobile App Entry (main.dart)
- Mobile Home Screen
- Web Route Tree
- Command Hub Calls & Geo
- Mobile App Settings Screen
- Mobile Weather Service
- Command Hub Store Types
- Mobile Color Utils & QR Sheet
- Web Hazards & Flood Control
- Command Hub Dependencies
- Command Hub Memory Store
- Mobile Broadcast Presenter & Splash
- Web Types & Role Requests
- Mobile Notifications & Background Delivery
- Mobile Profile Management Screen
- Mobile Announcements Carousel
- Mobile Data Export & Broadcast Queries
- Mobile Report Status Card
- Mobile SOS Alert Model
- Functions AI Post Assist
- Mobile QR Scanner & What's New
- Mobile Admin Sheets & Weather Widget
- Functions Hazards (Quakes)
- Mobile Weather Widget
- Mobile Announcements Screen
- Mobile Service Tiles
- Mobile App Constants
- Mobile Notification Feed
- Mobile Auth Repository & Alert Drafts
- Functions PAGASA Regional Watch
- Mobile Hub Progress & Android Activity
- Mobile Municipality State & Geolocation
- Mobile SOS Service
- Mobile PAGASA Forecast Section
- Mobile PAGASA Weather Panel
- Web PAGASA Panel
- Mobile Residency Verification
- Mobile pubspec Dependencies
- Web Runtime Dependencies
- Functions Audit Writer & Escalation Tests
- Mobile Flood Control Section
- Mobile Weather Repository Tests
- Mobile SMS Cooldown & Grid Items
- Mobile Admin Service & UserProfile
- Mobile Report Submitter
- Mobile Biometric Lock & Queue Flusher
- Mobile Login Screen
- Web Landing Page
- Functions Health Check
- Functions Dependencies
- Functions Incident ID & Hub Bridge Tests
- Mobile Emergency Contacts & Geofence
- Mobile Misc Screens (other_screens)
- Build Scripts & Configs
- Mobile My Data Screen
- Mobile Municipality Info Sheet
- Web Toast System
- Web tsconfig.app
- Functions Hub Bridge & Secrets
- Functions PAGASA Client Cache
- Mobile PAGASA Mapper
- Web Radix Dependencies
- iOS Runner Shell
- Mobile Notification Tap & Deep Links
- Mobile Report Status Screen
- Mobile Notification Bell
- Functions Report Retention
- Mobile Firebase Report Repository
- Mobile Weather Repository Sources
- Command Hub Session & Login
- Command Hub tsconfig
- Emulator Load Test
- Mobile Report Repository Interface
- Mobile Citizen Guide Screen
- Mobile Onboarding Screen
- Mobile Auth Gate
- Web Post Card Renderer
- Web tsconfig.node
- Mobile App Colors
- Mobile Recent Quakes
- Mobile Setup Screen
- Emulator Alert Draft Tests
- Emulator Rules Tests
- Mobile Gov Office Directory
- Mobile SMS Cooldown Manager
- Mobile Offline Queue Service
- Mobile AppUser Entity
- Web Entry & Query Client
- Functions Push Delivery
- Mobile Callable Helper
- Mobile Report Widget Tests
- Web Dev Dependencies
- Web Landing Municipality Map
- Web Site Chrome & Privacy
- Functions SLA Escalation
- Mobile Weather Advisory
- Web Vite Config
- Open-Zero Font Builder
- Root Monorepo Package
- Emulator Test Package
- Mobile Announcement & Color Tests
- Web Barangay Geo Data
- Emulator Hazards Tests
- Functions Callable Wrapper
- Mobile Municipality Info Service
- Mobile HubProgress Model
- Mobile Firebase PAGASA Source
- Mobile Link Metadata Service
- Mobile pubspec Metadata
- Command Hub Replay Script
- Command Hub Store Tests
- Emulator Broadcast Delivery Tests
- Emulator Referral Tests
- Mobile Weather Source Interface
- Emulator Status Notification Tests
- Mobile Geo Stamp Service
- Mobile Residency CTA & Routes
- Mobile Splash Config
- Mobile Assets & Fonts Config
- Mobile PAGASA Forecast Tests
- Emulator Delete Report Tests
- Staging Load Package
- Functions Report Deletion Audit
- Mobile ReportCategory Enum
- Barangay Boundary Fetch Script
- Staging Load Runner
- Functions Report Milestones
- Mobile SOS Entry Points
- Mobile Flood Control Tests
- Mobile Strings & QR Tests
- Mobile Service Tile Tests
- Load Test Mocks
- Mobile Lint Config
- Mobile Official Hazard Links
- Mobile ReportStatus Enum
- Mobile Weather Painters
- Mobile Dev Dependencies
- Mobile Hub Progress Tests
- Tailwind Configs
- Mobile PAGASA Product Tests
- Mobile Recent Quakes Tests
- Command Hub Root Layout
- Web npm Scripts
- Web Callable Error Messages
- Mobile App Strings
- Web tsconfig Root
- Mobile Weather Detail State
- Mobile Flutter SDK Dep
- Mobile Localizations Dep
- Web Firebase Dep
- Web Inter Font Dep
- Web jsPDF Dep
- Web jsPDF Autotable Dep
- Web Radix Avatar Dep
- Web Radix Checkbox Dep
- Web Radix Dialog Dep
- Web Radix Label Dep
- Web React Dep
- Web Recharts Dep

## God Nodes (most connected - your core abstractions)
1. `cn()` - 99 edges
2. `useAuthStore` - 65 edges
3. `toast()` - 58 edges
4. `Button` - 56 edges
5. `HubError` - 49 edges
6. `Card` - 45 edges
7. `CardContent` - 45 edges
8. `MemoryStore` - 45 edges
9. `_` - 42 edges
10. `ReportDetail()` - 37 edges

## Surprising Connections (you probably didn't know these)
- `svc()` --calls--> `HazardService`  [EXTRACTED]
  tests/emulator/hazards.test.js → apps/functions/hazards/service.js
- `svc()` --calls--> `PostAssistService`  [EXTRACTED]
  tests/emulator/post-assist.test.js → apps/functions/ai/service.js
- `call()` --calls--> `health()`  [EXTRACTED]
  tests/emulator/health.test.js → apps/functions/index.js
- `svc()` --calls--> `PagasaService`  [EXTRACTED]
  tests/emulator/pagasa-mobile.test.js → apps/functions/pagasa-mobile/service.js
- `ToastAction` --calls--> `cn()`  [EXTRACTED]
  apps/web/src/components/ui/toast.tsx → apps/web/src/lib/utils.ts

## Import Cycles
- None detected.

## Communities (187 total, 32 thin omitted)

### Community 0 - "Mobile Admin Dashboard Screen"
Cohesion: 0.02
Nodes (115): accent, _activeLguColor, _applyFiltersAndSort, askResolutionNote, _autofillFromLink, _bodyController, _brgy, build (+107 more)

### Community 1 - "Web Console Forms & Cards"
Cohesion: 0.06
Nodes (67): LoginForm(), handleSendOtp(), initRecaptcha(), PostAssistButton(), PRIORITIES, ProxyReportDialog(), reset(), submit() (+59 more)

### Community 2 - "Mobile Report Problem Screen"
Cohesion: 0.02
Nodes (79): _buildCategoryList, _buildPriorityGrid, _buildQueueItem, _buildSearchField, _buildSearchResults, _buildSelectedPriorityHeader, _buildSummary, buildTextSpan (+71 more)

### Community 3 - "Web Report Detail & Directory"
Cohesion: 0.07
Nodes (71): save(), AnnouncementsCard(), handleAutofill(), handleDelete(), handlePost(), BroadcastCard(), handleSend(), CANNED_RESPONSES (+63 more)

### Community 4 - "PAGASA Mobile Feed Service"
Cohesion: 0.05
Nodes (51): DEFAULT_RULES, matches(), norm(), nvAlerts(), resolveRules(), ALLOWED, PagasaBlocked, pagasaGet() (+43 more)

### Community 5 - "Command Hub API Routes"
Cohesion: 0.09
Nodes (44): dynamic, GET, POST(), POST, POST, dynamic, GET(), dynamic (+36 more)

### Community 6 - "Web Analytics Charts"
Cohesion: 0.12
Nodes (45): AnalyticsCharts(), COLORS, STATUS_COLORS, WeekRange, fmt(), hours(), ResponseTimeline(), stats() (+37 more)

### Community 7 - "Web Firebase Client & Alerts"
Cohesion: 0.07
Nodes (44): LABEL, decideAlertDraft, Draft, decide(), toDate(), usePendingDrafts(), Draft, draftFn (+36 more)

### Community 8 - "Mobile Weather Models"
Cohesion: 0.03
Nodes (60): alerts, asStale, available, barangay, briefingUrl, current, daily, DailyPoint (+52 more)

### Community 9 - "Functions index.js & Alert Approval"
Cohesion: 0.05
Nodes (41): canPropose(), decisionError(), needsSecondApprover(), PROVINCIAL_ROLES, assert, draft(), { test }, ts() (+33 more)

### Community 10 - "Command Hub Incidents Page"
Cohesion: 0.08
Nodes (50): CLOSING, Detail, IncidentsInner(), IncidentsPage(), PROGRESS, SOURCE, where(), FRESH_TEXT (+42 more)

### Community 11 - "Mobile PAGASA Product Model"
Cohesion: 0.03
Nodes (55): age, date, day, description, failedSince, forecastCoverage, forecastIssuedAt, forecastValidUntil (+47 more)

### Community 12 - "Mobile Profile Service & SOS List"
Cohesion: 0.04
Nodes (41): _firestore, getProfile, _instance, ProfileService, profileStream, saveProfile, build, _contactCard (+33 more)

### Community 13 - "Web Map & Stats Grid"
Cohesion: 0.06
Nodes (48): AnalyticsChartsProps, ICON_COLORS, StatCard(), StatCardProps, StatsGrid(), StatsGridProps, CameraController(), choroplethColor() (+40 more)

### Community 14 - "Web App Layout & UI Kit"
Cohesion: 0.07
Nodes (42): AppLayout(), NAV_GROUPS, ROLE_LABELS, ROLE_RANK, SidebarContent(), SidebarContentProps, BadgeProps, badgeVariants (+34 more)

### Community 15 - "Mobile Weather Detail Screen"
Cohesion: 0.04
Nodes (49): _backgroundGradient, build, _buildActivity, _buildAdvisories, _buildAqi, _buildDaily, _buildDetailsGrid, _buildHourly (+41 more)

### Community 16 - "Mobile ProblemReport Model"
Cohesion: 0.04
Nodes (49): at, barangay, by, category, contact, description, disposition, dispositionAt (+41 more)

### Community 17 - "Mobile Privacy & Contact Screens"
Cohesion: 0.04
Nodes (51): build, _ContactCard, icon, iconColor, _launch, lines, _MetaLine, onTap (+43 more)

### Community 18 - "Mobile App Entry (main.dart)"
Cohesion: 0.04
Nodes (22): accent, _appLinks, base, bg, build, _buildDarkTheme, copyWith, createState (+14 more)

### Community 19 - "Mobile Home Screen"
Cohesion: 0.04
Nodes (39): _appBarColor, build, _buildSealImage, _categoryIcon, _checkConnectivity, _connectivityTimer, createState, didChangeDependencies (+31 more)

### Community 20 - "Web Route Tree"
Cohesion: 0.04
Nodes (48): Route, Route, Route, Route, Route, Route, Route, Route (+40 more)

### Community 21 - "Command Hub Calls & Geo"
Cohesion: 0.07
Nodes (44): CallsPage(), reset(), save(), set(), started(), EMPTY, toIso(), toLocal() (+36 more)

### Community 22 - "Mobile App Settings Screen"
Cohesion: 0.05
Nodes (44): _adminAlertOpensReport, _animate, AppSettingsScreen, _AppSettingsScreenState, _biometricLock, children, createState, _darkModeEnabled (+36 more)

### Community 23 - "Mobile Weather Service"
Cohesion: 0.04
Nodes (43): aqi, aqiLabel, _calcDewPoint, condition, conditionMain, daily, DailyForecast, date (+35 more)

### Community 24 - "Command Hub Store Types"
Cohesion: 0.09
Nodes (24): HubMapProps, ACTIVE, CITIZEN_STAGES, MemoryStoreOptions, SourceRow, MOCK_INCIDENTS, MOCK_ON_DUTY, MOCK_UNITS (+16 more)

### Community 25 - "Mobile Color Utils & QR Sheet"
Cohesion: 0.05
Nodes (29): ColorUtils, contrast, readableAccent, readableAccentOf, readableTextOn, textSafeAccent, townDarkOf, showError (+21 more)

### Community 26 - "Web Hazards & Flood Control"
Cohesion: 0.09
Nodes (35): FLOOD_CONTROL_META, FLOOD_CONTROL_PROJECTS, FloodControlProject, OFFICIAL_HAZARD_LINKS, REPORT_CATEGORIES, ReportCategoryName, FeedStatus, ms() (+27 more)

### Community 27 - "Command Hub Dependencies"
Cohesion: 0.06
Nodes (41): dependencies, leaflet@1.9.4, lucide-react@0.468.0, next@15.5.29, react@19.2.9, react-dom@19.2.9, react-leaflet@5.0.0, description (+33 more)

### Community 28 - "Command Hub Memory Store"
Cohesion: 0.18
Nodes (3): MemoryStore, view(), Session

### Community 29 - "Mobile Broadcast Presenter & Splash"
Cohesion: 0.05
Nodes (36): build, _controller, createState, dispose, _fadeAnim, initState, _scaleAnim, _ (+28 more)

### Community 30 - "Web Types & Role Requests"
Cohesion: 0.08
Nodes (31): AnnouncementsCardProps, Row, ROLE_LABEL, decide(), UsersCardProps, useAnnouncements(), toDate(), toReferral() (+23 more)

### Community 31 - "Mobile Notifications & Background Delivery"
Cohesion: 0.06
Nodes (22): BackgroundDelivery, backgroundDeliveryDispatcher, init, _ready, schedule, _supported, _taskName, _broadcastSubs (+14 more)

### Community 32 - "Mobile Profile Management Screen"
Cohesion: 0.06
Nodes (32): _auth, badgeColor, badgeText, bgColor, createState, dispose, icon, initState (+24 more)

### Community 33 - "Mobile Announcements Carousel"
Cohesion: 0.06
Nodes (32): accent, AnnouncementCard, announcementCardHeight, AnnouncementPager, AnnouncementsCarousel, _AnnouncementsCarouselState, build, color (+24 more)

### Community 34 - "Mobile Data Export & Broadcast Queries"
Cohesion: 0.06
Nodes (21): ConnectivityProbe, isOnline, citizenBroadcastQueries, col, hasTown, limit, profileMunicipality, collectUserData (+13 more)

### Community 35 - "Mobile Report Status Card"
Cohesion: 0.06
Nodes (29): ProblemReport, build, _buildClosedNotice, _buildQrPayload, _buildStepTracker, _captureQr, _checkFeedbackStatus, _checkingFeedback (+21 more)

### Community 36 - "Mobile SOS Alert Model"
Cohesion: 0.06
Nodes (30): accuracy, barangay, createdAt, dispatchedBy, disposition, flagged, flagReason, fromFirestore (+22 more)

### Community 37 - "Functions AI Post Assist"
Cohesion: 0.10
Nodes (20): AssistError, buildParams(), dayKey(), LANGS, parseResponse(), SCHEMA, TEMPLATES, assert (+12 more)

### Community 38 - "Mobile QR Scanner & What's New"
Cohesion: 0.06
Nodes (27): build, ChangeEntry, changes, ChangeType, date, kReleaseNotes, null, ReleaseNote (+19 more)

### Community 39 - "Mobile Admin Sheets & Weather Widget"
Cohesion: 0.11
Nodes (28): WeatherWidget, _WeatherWidgetState, _NewTag, _NewTagState, _AddAnnouncementSheet, _AddAnnouncementSheetState, AdminDashboardScreen, _AdminDashboardScreenState (+20 more)

### Community 40 - "Functions Hazards (Quakes)"
Cohesion: 0.14
Nodes (20): assert, fs, path, { test }, decode(), distanceKm(), finish(), inWindow() (+12 more)

### Community 41 - "Mobile Weather Widget"
Cohesion: 0.07
Nodes (27): build, _capitalize, _condition, createState, _fetchedLat, _fetchedLon, _fetchWeather, _getWeatherIcon (+19 more)

### Community 42 - "Mobile Announcements Screen"
Cohesion: 0.07
Nodes (28): _agencyFilter, _animating, _AnnouncementCard, _AnnouncementCardState, _AnnouncementsList, _AnnouncementsListState, AnnouncementsScreen, _bookmarkedIds (+20 more)

### Community 43 - "Mobile Service Tiles"
Cohesion: 0.07
Nodes (25): accent, build, createState, didChangeDependencies, dispose, _down, icon, iconContainerSize (+17 more)

### Community 44 - "Mobile App Constants"
Cohesion: 0.07
Nodes (27): adminPortalUrl, AppConstants, appVersion, appVersionDisplay, buildNumber, buildSignature, copyrightNotice, defaultHotline (+19 more)

### Community 45 - "Mobile Notification Feed"
Cohesion: 0.07
Nodes (27): announcements, _asDate, body, broadcasts, broadcastSubs, cancelled, controller, db (+19 more)

### Community 46 - "Mobile Auth Repository & Alert Drafts"
Cohesion: 0.07
Nodes (21): AuthRepository, getCurrentUser, getUserRole, build, CommunityFeed, _empty, municipality, build (+13 more)

### Community 47 - "Functions PAGASA Regional Watch"
Cohesion: 0.14
Nodes (23): pagasaRegionalWatch(), childDivs(), datesForLabels(), ENTITIES, extractObjectLiteral(), innerOfDivById(), MONTHS, ParseError (+15 more)

### Community 48 - "Mobile Hub Progress & Android Activity"
Cohesion: 0.08
Nodes (15): MainActivity, HubProgress, accent, build, etaText, hub, HubProgressView, incidentId (+7 more)

### Community 49 - "Mobile Municipality State & Geolocation"
Cohesion: 0.07
Nodes (20): _, detectNearest, kNvMunicipalityCoords, LocationMunicipalityService, GeolocatorService, getCurrentLocation, activeTheme, autoSelectFromLocation (+12 more)

### Community 50 - "Mobile SOS Service"
Cohesion: 0.07
Nodes (24): _activeAlertId, _bestEffortFix, cancelActive, _col, _db, dispatch, hasActive, _instance (+16 more)

### Community 51 - "Mobile PAGASA Forecast Section"
Cohesion: 0.07
Nodes (27): WeatherSnapshot, _ago, _box, build, _chip, _current, d, _daily (+19 more)

### Community 52 - "Mobile PAGASA Weather Panel"
Cohesion: 0.07
Nodes (26): _accent, _advisories, _amber, build, card, CardBuilder, _chip, _coverageNote (+18 more)

### Community 53 - "Web PAGASA Panel"
Cohesion: 0.15
Nodes (25): Freshness(), KIND_LABEL, Meta(), Note(), PagasaPanel(), Period(), Thunderstorm(), Verbatim() (+17 more)

### Community 54 - "Mobile Residency Verification"
Cohesion: 0.08
Nodes (21): _barangay, build, color, createState, _docType, _docTypes, initState, _load (+13 more)

### Community 55 - "Mobile pubspec Dependencies"
Cohesion: 0.07
Nodes (27): dependencies, app_links, cloud_firestore, firebase_app_check, firebase_auth, firebase_core, firebase_messaging, firebase_storage (+19 more)

### Community 56 - "Web Runtime Dependencies"
Cohesion: 0.07
Nodes (27): dependencies, class-variance-authority@^0.7.1, date-fns@^4.1.0, lucide-react@^0.468.0, @radix-ui/react-dropdown-menu@^2.1.4, @radix-ui/react-scroll-area@^1.2.2, @radix-ui/react-separator@^1.1.1, @radix-ui/react-slot@^1.1.1 (+19 more)

### Community 57 - "Functions Audit Writer & Escalation Tests"
Cohesion: 0.09
Nodes (17): actorInfo(), admin, buildEntry(), clean(), ROLE_LABELS, writeAudit(), admin, assert (+9 more)

### Community 58 - "Mobile Flood Control Section"
Cohesion: 0.08
Nodes (20): build, _cache, color, completedDate, contractCost, contractor, description, FloodControlList (+12 more)

### Community 59 - "Mobile Weather Repository Tests"
Cohesion: 0.08
Nodes (22): PagasaForecast, alerts, calls, fails, fetch, _forecast, intl, load (+14 more)

### Community 60 - "Mobile SMS Cooldown & Grid Items"
Cohesion: 0.08
Nodes (20): build, _checkCooldown, createState, dispose, _handleSend, initState, onSend, _secondsLeft (+12 more)

### Community 61 - "Mobile Admin Service & UserProfile"
Cohesion: 0.08
Nodes (20): AdminService, _cacheDuration, clearCache, _firestoreAdminUids, _getFirestoreAdmins, getUserRole, _instance, isAdmin (+12 more)

### Community 62 - "Mobile Report Submitter"
Cohesion: 0.08
Nodes (15): compressPhoto, _deletePhoto, didChangeAppLifecycleState, flush, instance, isNetworkError, newReportId, persistPhoto (+7 more)

### Community 63 - "Mobile Biometric Lock & Queue Flusher"
Cohesion: 0.08
Nodes (20): QueueFlusher, _auth, _authenticate, _authenticating, BiometricLockOverlay, _BiometricLockOverlayState, build, busy (+12 more)

### Community 64 - "Mobile Login Screen"
Cohesion: 0.08
Nodes (23): _biometricFailCount, _checkBiometricAvailability, _checkInput, _codeController, createState, _currentVerificationId, dispose, _fadeAnimation (+15 more)

### Community 65 - "Web Landing Page"
Cohesion: 0.16
Nodes (21): Card(), FEATURES, LandingPage(), NAV, PILOT_LGUS, PROBLEMS, ROLES, Section() (+13 more)

### Community 66 - "Functions Health Check"
Cohesion: 0.10
Nodes (13): assessHealth(), JOB_INTERVAL_MIN, assert, NOW, { test }, health(), admin, assert (+5 more)

### Community 67 - "Functions Dependencies"
Cohesion: 0.10
Nodes (23): dependencies, @anthropic-ai/sdk@^1.12.0, firebase-admin@^12.0.0, google-auth-library@^11.3.4, description, devDependencies, firebase-functions-test@^3.4.1, engines (+15 more)

### Community 68 - "Functions Incident ID & Hub Bridge Tests"
Cohesion: 0.13
Nodes (18): BY_PLAIN, crypto, idsForReport(), incidentCode(), incidentUuidFor(), manilaDate(), plain(), assert (+10 more)

### Community 69 - "Mobile Emergency Contacts & Geofence"
Cohesion: 0.09
Nodes (17): contains, NvGeofence, _ring, build, _buildContactTile, _buildSubHeader, _categoryOfType, _categoryOrder (+9 more)

### Community 70 - "Mobile Misc Screens (other_screens)"
Cohesion: 0.09
Nodes (22): build, _contactOptions, createState, dispose, _empty, _expandedIndex, _faqs, _formatTime (+14 more)

### Community 71 - "Build Scripts & Configs"
Cohesion: 0.11
Nodes (15): nextConfig, vitest, body, cats, dart, root, BY_PLAIN, data (+7 more)

### Community 72 - "Mobile My Data Screen"
Cohesion: 0.10
Nodes (17): build, _buildContent, _buildPdf, _copyJson, createState, _data, _exporting, _exportPdf (+9 more)

### Community 73 - "Mobile Municipality Info Sheet"
Cohesion: 0.10
Nodes (19): build, child, color, context, createState, icon, initState, _loadingWiki (+11 more)

### Community 74 - "Web Toast System"
Cohesion: 0.16
Nodes (17): Toast, ToastAction, ToastActionElement, ToastClose, ToastDescription, ToastProps, ToastTitle, toastVariants (+9 more)

### Community 75 - "Web tsconfig.app"
Cohesion: 0.09
Nodes (21): compilerOptions, allowImportingTsExtensions, baseUrl, isolatedModules, jsx, lib, module, moduleDetection (+13 more)

### Community 76 - "Functions Hub Bridge & Secrets"
Cohesion: 0.16
Nodes (18): cache, { GoogleAuth }, projectId(), readSecret(), applyStatusUpdate(), crypto, etaRange(), forwardReport() (+10 more)

### Community 77 - "Functions PAGASA Client Cache"
Cohesion: 0.15
Nodes (11): createCache(), classify(), ENDPOINTS, KINDS, once(), PagasaError, request(), matchMunicipalities() (+3 more)

### Community 78 - "Mobile PAGASA Mapper"
Cohesion: 0.10
Nodes (20): current, daily, _day, f, fetched, hourly, links, _list (+12 more)

### Community 79 - "Web Radix Dependencies"
Cohesion: 0.10
Nodes (20): clsx@^2.1.1, @radix-ui/react-alert-dialog@^1.1.4, @radix-ui/react-popover@^1.1.4, @radix-ui/react-select@^2.1.4, @radix-ui/react-tabs@^1.1.2, @radix-ui/react-tooltip@^1.1.6, tailwind-merge@^2.5.5, @tanstack/react-query-devtools@^5.62.2 (+12 more)

### Community 80 - "iOS Runner Shell"
Cohesion: 0.11
Nodes (7): AppDelegate, SceneDelegate, RunnerTests, FirebaseCore, Flutter, UIKit, XCTest

### Community 81 - "Mobile Notification Tap & Deep Links"
Cohesion: 0.13
Nodes (11): _handleNotificationTap, initialize, _listenForStatusNotifications, _handleDeepLink, _buildBottomNav, _buildHomePage, _buildProfileRedirect, _buildReportsPage (+3 more)

### Community 82 - "Mobile Report Status Screen"
Cohesion: 0.11
Nodes (14): build, createState, didChangeDependencies, dispose, _filterPriority, _highlightedReportId, _reportRepository, ReportSort (+6 more)

### Community 83 - "Mobile Notification Bell"
Cohesion: 0.11
Nodes (16): build, createState, dispose, iconColor, _init, initState, _items, _lastSeen (+8 more)

### Community 84 - "Functions Report Retention"
Cohesion: 0.16
Nodes (14): archiveOldReports(), cleanupReportImageOnDelete(), deleteImageByUrl(), deleteOldArchivedReports(), assert, { test }, archiveUpdate(), dueForDeletion() (+6 more)

### Community 85 - "Mobile Firebase Report Repository"
Cohesion: 0.11
Nodes (16): _adminQueryLimit, closeWithDisposition, deleteReport, escalateToProvince, _firestore, flagReport, getAllMunicipalityReports, getAllProvincialReports (+8 more)

### Community 86 - "Mobile Weather Repository Sources"
Cohesion: 0.12
Nodes (13): fetch, OpenWeatherSource, summarize, international, _lastAlerts, load, _official, pagasa (+5 more)

### Community 87 - "Command Hub Session & Login"
Cohesion: 0.19
Nodes (12): POST(), HubLayout(), LoginPage(), HubNav(), logout(), LoginButtons(), decodeSession(), DEMO_ACCOUNTS (+4 more)

### Community 88 - "Command Hub tsconfig"
Cohesion: 0.11
Nodes (18): compilerOptions, allowJs, esModuleInterop, incremental, isolatedModules, jsx, lib, module (+10 more)

### Community 89 - "Emulator Load Test"
Cohesion: 0.11
Nodes (13): admin, assert, { CollectionReference }, db, { doc, setDoc, Timestamp }, fcm(), fft, fs (+5 more)

### Community 90 - "Mobile Report Repository Interface"
Cohesion: 0.11
Nodes (15): FirebaseReportRepository, closeWithDisposition, deleteReport, escalateToProvince, flagReport, getAllMunicipalityReports, getAllProvincialReports, getBarangayReports (+7 more)

### Community 91 - "Mobile Citizen Guide Screen"
Cohesion: 0.12
Nodes (16): build, _buildCategoryList, _buildSearchList, _call, CitizenGuideScreen, _CitizenGuideScreenState, color, createState (+8 more)

### Community 92 - "Mobile Onboarding Screen"
Cohesion: 0.12
Nodes (15): build, _buildPage, color, _completeOnboarding, createState, _currentPage, dispose, icon (+7 more)

### Community 93 - "Mobile Auth Gate"
Cohesion: 0.12
Nodes (10): AuthGate, _AuthGateState, build, _cachedUid, createState, _needsOnboarding, _needsProfileSetup, _onboardingFuture (+2 more)

### Community 94 - "Web Post Card Renderer"
Cohesion: 0.14
Nodes (13): cover(), Ctx2D, drawPostCard(), fitText(), FORMATS, PostAssets, PostFormat, PostSpec (+5 more)

### Community 95 - "Web tsconfig.node"
Cohesion: 0.11
Nodes (17): compilerOptions, allowImportingTsExtensions, isolatedModules, lib, module, moduleDetection, moduleResolution, noEmit (+9 more)

### Community 96 - "Mobile App Colors"
Cohesion: 0.12
Nodes (16): AppColors, background, darkBackground, darkSurface, darkSurfaceHigh, disabled, emergency, info (+8 more)

### Community 97 - "Mobile Recent Quakes"
Cohesion: 0.12
Nodes (16): _ago, all, build, distanceKm, fromMap, id, level, magnitude (+8 more)

### Community 98 - "Mobile Setup Screen"
Cohesion: 0.12
Nodes (12): _checkResidency, _completeSetup, createState, dispose, _formKey, _getMunicipalityColor, _hasAcceptedPrivacy, _isSaving (+4 more)

### Community 99 - "Emulator Alert Draft Tests"
Cohesion: 0.13
Nodes (10): admin, assert, call(), db, decide, fft, propose, proposeAs() (+2 more)

### Community 100 - "Emulator Rules Tests"
Cohesion: 0.12
Nodes (7): assert, {
  doc, getDoc, getDocs, setDoc, updateDoc, deleteDoc, deleteField, serverTimestamp, Timestamp,
  collection, query, where,
}, fs, {
  initializeTestEnvironment, assertSucceeds, assertFails,
}, path, { test, before, after, beforeEach }, USERS

### Community 101 - "Mobile Gov Office Directory"
Cohesion: 0.12
Nodes (15): address, color, email, GovOffice, hasAddress, hasDialablePhone, hours, icon (+7 more)

### Community 102 - "Mobile SMS Cooldown Manager"
Cohesion: 0.12
Nodes (10): canSend, _cooldownSeconds, _key, recordSmsSent, secondsRemaining, SmsCooldownManager, OfflineQueueService, _item (+2 more)

### Community 103 - "Mobile Offline Queue Service"
Cohesion: 0.12
Nodes (11): clearQueue, count, _decodeList, enqueue, getQueue, maxAttempts, newId, _queueKey (+3 more)

### Community 104 - "Mobile AppUser Entity"
Cohesion: 0.13
Nodes (15): AppUser, copyWith, fromMap, isAnyAdmin, isProvincialAdmin, isSuperAdmin, municipality, name (+7 more)

### Community 105 - "Web Entry & Query Client"
Cohesion: 0.14
Nodes (11): @fontsource/atkinson-hyperlegible-mono@^5.3.0, @fontsource/atkinson-hyperlegible-next@^5.3.0, @tanstack/react-query@^5.62.2, queryClient, router, @tanstack/react-router, Register, routeTree (+3 more)

### Community 106 - "Functions Push Delivery"
Cohesion: 0.18
Nodes (9): finishDelivery(), onNewAnnouncement(), onNewBroadcast(), DEAD_TOKEN_CODES, recipientsFrom(), sendWithAccounting(), assert, ok (+1 more)

### Community 107 - "Mobile Callable Helper"
Cohesion: 0.13
Nodes (11): CallableException, callFunction, code, decoded, idToken, message, projectId, resp (+3 more)

### Community 108 - "Mobile Report Widget Tests"
Cohesion: 0.16
Nodes (7): main, _r, main, _host, main, _report, statuses

### Community 109 - "Web Dev Dependencies"
Cohesion: 0.13
Nodes (15): devDependencies, autoprefixer@^10.4.20, postcss@^8.4.49, tailwindcss@^3.4.17, @types/jspdf@^2.0.0, @types/react@^18.3.18, @types/react-dom@^18.3.5, typescript@^5.7.2 (+7 more)

### Community 110 - "Web Landing Municipality Map"
Cohesion: 0.15
Nodes (14): all, H, k, LABEL_SHIFT, MAP_VIEWBOX, maxLat, maxLng, minLat (+6 more)

### Community 111 - "Web Site Chrome & Privacy"
Cohesion: 0.22
Nodes (13): ProvinceMark(), APK_AVAILABLE, APK_SIZE_MB, APK_URL, PDRRMO_HOTLINE, PDRRMO_TEL, SiteFooter(), SiteHeader() (+5 more)

### Community 112 - "Functions SLA Escalation"
Cohesion: 0.20
Nodes (11): escalateOverdueReports(), DEFAULT_SLA_HOURS, OPEN_STATUSES, PRIORITIES, priorityOf(), resolveSla(), slaBreach(), assert (+3 more)

### Community 113 - "Mobile Weather Advisory"
Cohesion: 0.14
Nodes (12): advise, AdvisorySeverity, body, _calmAdvisory, _capitalize, headline, _peakPop, _rainNextHours (+4 more)

### Community 114 - "Web Vite Config"
Cohesion: 0.14
Nodes (9): @tanstack/router-plugin@^1.95.1, vite@^6.0.5, @vitejs/plugin-react@^4.3.4, APK, apkAvailable, ownershipBanner(), @tanstack/router-plugin, vite (+1 more)

### Community 115 - "Open-Zero Font Builder"
Cohesion: 0.19
Nodes (5): bbox(), contours(), main(), open_zero(), rename()

### Community 116 - "Root Monorepo Package"
Cohesion: 0.15
Nodes (13): devDependencies, turbo@^2.9.16, name, packageManager, private, scripts, build, build:web (+5 more)

### Community 117 - "Emulator Test Package"
Cohesion: 0.18
Nodes (13): @firebase/rules-unit-testing, firebase-tools, description, devDependencies, firebase@^11.0.0, @firebase/rules-unit-testing@^4.0.1, firebase-tools@^13.0.0, firebase (+5 more)

### Community 118 - "Mobile Announcement & Color Tests"
Cohesion: 0.17
Nodes (7): _ann, _host, main, _now, cr, main, towns

### Community 119 - "Web Barangay Geo Data"
Cohesion: 0.21
Nodes (11): BARANGAY_BOUNDARIES, BarangayBoundaryCollection, BarangayFeature, BarangayGeometry, barangayNamesOf(), BarangayShape, barangayShapesOf(), cache (+3 more)

### Community 120 - "Emulator Hazards Tests"
Cohesion: 0.18
Nodes (10): admin, assert, db, fakeFetch(), fft, fs, fx(), path (+2 more)

### Community 121 - "Functions Callable Wrapper"
Cohesion: 0.21
Nodes (9): callable(), { onCall, HttpsError }, { randomBytes }, assert, { HttpsError }, test, wrap(), firebase-functions@^6.0.0 (+1 more)

### Community 122 - "Mobile Municipality Info Service"
Cohesion: 0.17
Nodes (10): about, curated, fetchWikipediaSummary, founded, infoFor, MunicipalityInfo, MunicipalityInfoService, trivia (+2 more)

### Community 123 - "Mobile HubProgress Model"
Cohesion: 0.17
Nodes (8): agency, etaMax, etaMin, fromMap, hasEta, stage, stageIndex, stages

### Community 124 - "Mobile Firebase PAGASA Source"
Cohesion: 0.17
Nodes (9): alerts, _db, FirebasePagasaSource, municipalityForecast, _muniDocId, pointForecast, status, PagasaSource (+1 more)

### Community 125 - "Mobile Link Metadata Service"
Cohesion: 0.18
Nodes (9): _decode, description, fetch, isEmpty, LinkMetadata, LinkMetadataService, _meta, siteName (+1 more)

### Community 126 - "Mobile pubspec Metadata"
Cohesion: 0.18
Nodes (10): description, environment, sdk, flutter_launcher_icons, android, image_path, ios, name (+2 more)

### Community 127 - "Command Hub Replay Script"
Cohesion: 0.22
Nodes (9): hub, main(), offline, rows, send(), sleep(), speed, trackPath (+1 more)

### Community 128 - "Command Hub Store Tests"
Cohesion: 0.18
Nodes (6): BAM_AMB, BAM_OP, BAM_RES, clock, EOC, SOL_OP

### Community 129 - "Emulator Broadcast Delivery Tests"
Cohesion: 0.20
Nodes (8): admin, assert, beforeSend(), db, fft, { Messaging }, RESULT, { test, beforeEach, after }

### Community 130 - "Emulator Referral Tests"
Cohesion: 0.18
Nodes (7): admin, assert, base, db, fft, run, { test, beforeEach, after }

### Community 131 - "Mobile Weather Source Interface"
Cohesion: 0.20
Nodes (9): alerts, fetch, mode, municipalityForecast, PagasaStatus, pointForecast, status, summarize (+1 more)

### Community 132 - "Emulator Status Notification Tests"
Cohesion: 0.22
Nodes (8): admin, assert, base, db, fft, fire(), run, { test, beforeEach, after }

### Community 133 - "Mobile Geo Stamp Service"
Cohesion: 0.22
Nodes (4): _fmt, GeoStampService, stamp, _weekdays

### Community 134 - "Mobile Residency CTA & Routes"
Cohesion: 0.22
Nodes (4): build, _buildResidencyCta, build, _promptVerifyResidency

### Community 135 - "Mobile Splash Config"
Cohesion: 0.22
Nodes (9): icon_background_color, image, flutter_native_splash, android_12, color, color_dark, fullscreen, image (+1 more)

### Community 136 - "Mobile Assets & Fonts Config"
Cohesion: 0.22
Nodes (9): flutter, assets, fonts, generate, uses-material-design, asset, family, fonts (+1 more)

### Community 137 - "Mobile PAGASA Forecast Tests"
Cohesion: 0.22
Nodes (6): _alert, _forecast, _host, main, _now, pump

### Community 138 - "Emulator Delete Report Tests"
Cohesion: 0.25
Nodes (7): admin, assert, call(), db, del, fft, { test, beforeEach, after }

### Community 139 - "Staging Load Package"
Cohesion: 0.25
Nodes (8): dependencies, firebase-admin@^12.0.0, description, firebase-admin, name, private, scripts, start

### Community 140 - "Functions Report Deletion Audit"
Cohesion: 0.29
Nodes (5): onReportDeleted(), deletionAudit(), assert, NOW, { test }

### Community 141 - "Mobile ReportCategory Enum"
Cohesion: 0.25
Nodes (5): basePriority, description, displayName, fromString, ReportCategory

### Community 142 - "Barangay Boundary Fetch Script"
Cohesion: 0.36
Nodes (3): main(), rnd(), round_coords()

### Community 143 - "Staging Load Runner"
Cohesion: 0.43
Nodes (7): admin, args(), main(), pct(), pool(), summary(), waitFor()

### Community 144 - "Functions Report Milestones"
Cohesion: 0.38
Nodes (5): stampReportMilestones(), milestoneUpdates(), assert, run(), { test }

### Community 145 - "Mobile SOS Entry Points"
Cohesion: 0.29
Nodes (6): _openDetail, _buildSosBanner, build, _loginWithPhone, build, startSosFlow

### Community 146 - "Mobile Flood Control Tests"
Cohesion: 0.29
Nodes (3): FloodProject, all, main

### Community 148 - "Mobile Service Tile Tests"
Cohesion: 0.29
Nodes (4): _host, main, _scaleOf, _tile

### Community 150 - "Mobile Lint Config"
Cohesion: 0.33
Nodes (5): analyzer, exclude, include, linter, rules

### Community 151 - "Mobile Official Hazard Links"
Cohesion: 0.33
Nodes (5): agency, name, OfficialHazardLink, officialHazardLinks, url

### Community 152 - "Mobile ReportStatus Enum"
Cohesion: 0.33
Nodes (4): fromString, ReportStatus, ReportStatusExtension, toShortString

### Community 153 - "Mobile Weather Painters"
Cohesion: 0.33
Nodes (5): _MoonPhasePainter, _PressureGaugePainter, _RainChartPainter, _SunriseSunsetPainter, _WindCompassPainter

### Community 154 - "Mobile Dev Dependencies"
Cohesion: 0.33
Nodes (6): dev_dependencies, flutter_launcher_icons, flutter_lints, flutter_native_splash, flutter_test, sdk

### Community 158 - "Mobile Recent Quakes Tests"
Cohesion: 0.40
Nodes (3): main, now, q

### Community 161 - "Web npm Scripts"
Cohesion: 0.50
Nodes (4): scripts, build, dev, preview

## Knowledge Gaps
- **1602 isolated node(s):** `FirebaseCore`, `XCTest`, `AppConstants`, `kAdminAlertOpensReportKey`, `appVersion` (+1597 more)
  These have ≤1 connection - possible missing edges. (Counts symbols only; 2496 node(s) total have ≤1 connection when file, concept and rationale nodes are included.)
- **32 thin communities (<3 nodes) omitted from report** — run `graphify query` to explore isolated nodes.

## Suggested Questions
_Questions this graph is uniquely positioned to answer:_

- **Why does `ReportRepository` connect `Mobile Report Repository Interface` to `Mobile Admin Dashboard Screen`, `Mobile Report Status Screen`?**
  _High betweenness centrality (0.010) - this node is a cross-community bridge._
- **What connects `FirebaseCore`, `XCTest`, `AppConstants` to the rest of the system?**
  _1602 weakly-connected nodes found - possible missing edges._
- **Should `Mobile Admin Dashboard Screen` be split into smaller, more focused modules?**
  _Cohesion score 0.016260162601626018 - nodes in this community are weakly interconnected._
- **Why does `toast()` connect `Web Report Detail & Directory` to `Web Console Forms & Cards`, `Web Analytics Charts`, `Web Firebase Client & Alerts`, `Web Toast System`, `Web Map & Stats Grid`, `Web Hazards & Flood Control`, `Web Types & Role Requests`?**
  _High betweenness centrality (0.009) - this node is a cross-community bridge._
- **Should `Web Console Forms & Cards` be split into smaller, more focused modules?**
  _Cohesion score 0.058177278401997504 - nodes in this community are weakly interconnected._
- **Should `Mobile Report Problem Screen` be split into smaller, more focused modules?**
  _Cohesion score 0.024670109007458405 - nodes in this community are weakly interconnected._
- **Should `Web Report Detail & Directory` be split into smaller, more focused modules?**
  _Cohesion score 0.06553041434028799 - nodes in this community are weakly interconnected._