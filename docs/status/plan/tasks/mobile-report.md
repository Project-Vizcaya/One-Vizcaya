# Task: Mobile app review fixes — report submission side
Read MOBILE-REVIEW.md (in the scratchpad folder; the user approved fixing all items).
Your items: 1, 2, 3, 4, 5, 6 (P1), 15, 18 (P3), 20 (P4), 23, 24, 25, 26, 27 (P5), 28, 29, 30, 31, 32 (P6), 34, 35, 36 (P7).
Another part does sign-in/setup (7–14, 16, 17, 19, 21, 22, 33, 37) and another changes account deletion: avoid login_screen.dart, setup_screen.dart and the app_settings_screen.dart delete flow. app_strings.dart is shared: add your strings in one contiguous block per language map.
Start from: lib/presentation/screens/report_problem_screen.dart, report_status_screen.dart, the offline queue / WorkManager background delivery, SMS fallback code, lib/core/constants/app_constants.dart (municipalityHotlines are all the placeholder +639123456789), app_strings.dart, the report card widget, photo picker and rating sheets, the share-QR code.
Decisions:
- 1: placeholder or missing number = no verified SMS number: hide/disable SMS send for that town with a short explanation; keep code so real numbers work later. Don't invent numbers.
- 2: offline → one report only: queued for upload. If SMS is used at all, queued report and SMS share the reference ID so staff can link them, and the app must not file both silently — pick the minimal clear behaviour and explain it.
- 3/4: GPS and photos work offline; online reporting doesn't REQUIRE GPS — allow submitting with a typed landmark/barangay; accurate message.
- 5: permanent failures show "Not sent" with Call (dialer with the town hotline/911 — never auto-dial), Edit and Delete.
- 6: offline submit closes the form with "Saved — will send when you're back online"; the cooldown doesn't treat a queued offline report as spam, and its wording isn't a spam warning.
- 15: QR has only the report/incident ID (no uid, no GPS).
- 18: delete temp photo files after upload/discard; "Clear Queue" asks first and says how many unsent reports will be deleted.
- 20: categories, errors, success and status messages in EN/TL/IL (natural Tagalog and Ilocano; list every new TL/IL string in docs/2-fill-in/translation-review.md).
- 23–27: AppColors / ColorUtils for contrast (4.5:1 text); dark-mode sheets use the theme surface; priority tiles don't overflow at textScaler 2.0; 48dp tap targets; star rating has Semantics ("Rate N of 5 stars", selected state); Semantics labels for send-mode choice and category search.
- 28: "Attach GPS" keeps the typed landmark. 29: "with timestamp & GPS" only when GPS attached. 30: keep the "from gallery" tag. 31: success shows the incident ID (or "Reference will appear in My Reports" until assigned), plain words; dismissing (incl. tapping outside) leaves a consistent state (form reset + back to Home or My Reports). 32: find why 30–75 chars; sensible min (~10) and max (~500) unless a rule/backend requires otherwise (check firestore.rules report create validation and keep them consistent; if a rule must change, list it verbatim); counter red only when actually violated on submit/blur.
- 34/35: category first (browse across all severities), then severity/priority; "for someone else" after category. 36: one date format app-wide via one helper (e.g. "30 Nov 2026, 3:45 PM", Manila time).
Widget tests for key behaviours (P1 items, 24 overflow at textScale 2, 26 semantics, 28, 31). flutter test must pass. Keep the Nov redesign look.
