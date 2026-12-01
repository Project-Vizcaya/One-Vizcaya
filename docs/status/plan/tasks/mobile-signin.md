# Task: Mobile app review fixes — sign-in and setup side
Read MOBILE-REVIEW.md (in the scratchpad folder; the user approved fixing all items).
Your items: 7, 8, 9, 10, 11, 12, 13 (P2), 14, 16, 17 (P3), 19 (P4), 21, 22 (P5), 33 (P6), 37 (P7).
Another part does report-flow items (avoid report_problem_screen.dart, report_status_screen.dart, the offline queue). Another part changes account deletion and adds a `user-disabled` sign-in message for deleted numbers in its own small file: keep one central error→message function for login (e.g. lib/core/utils/auth_error_messages.dart) with a case for `user-disabled` ("This number belonged to a deleted One Vizcaya account and can't be used to sign up again for now. If this is a mistake, contact your MDRRMO.", EN/TL/IL) so the two parts converge. app_strings.dart is shared: one contiguous block per language map.
Files: lib/presentation/screens/login_screen.dart, setup_screen.dart, onboarding_screen.dart, splash_screen.dart, the auth service/provider, biometric sign-in code, privacy policy screen/text, app_strings.dart.
Decisions:
- 7: FirebaseAuthException codes → plain EN/TL/IL messages with a next step, inline under the field or a persistent banner, not a 3-second toast.
- 8: resend disabled with a visible countdown (~60 s); pass forceResendingToken on resend.
- 9: code field: autofillHints oneTimeCode, visible label, pasted "123 456"/"123-456" accepted (strip non-digits before limiting), 6 digits.
- 10: accept 09XXXXXXXXX, 9XXXXXXXXX, +639XXXXXXXXX, 639…, with spaces/dashes; normalize to +639XXXXXXXXX; clear validation text.
- 11: no "Failed to verify code" when sign-in succeeded (Android auto-verification race, or an error after credential sign-in such as a profile read) — find and fix the race.
- 12: a returning user on weak signal isn't sent to setup/consent: distinguish "no profile" from "couldn't load profile" (offline/timeout); retry/offline cache; retry state instead of setup.
- 13: every spinner has text ("Sending code…", "Checking…", "Getting your location…") and, where it can hang, a timeout with Cancel/Try again.
- 14: setup says on screen and in the consent that the location is saved (what for), with an option to skip saving GPS if the flow allows; consent/privacy wording EN/TL/IL; consistent with apps/web/src/routes/privacy.tsx and PRIVACY.md (if they don't say it, add a matching sentence and flag for legal review).
- 16: "Help" opens a sheet: how sign-in works, what to do if no SMS arrives, PDRRMO hotline (call button opens the dialer only).
- 17: "Sign in with Biometrics" must be honest: a real local-auth unlock of an existing session, or removed/hidden — pick the honest minimal option and explain. Clear the saved number on sign-out in the auth service's sign-out path (so account deletion, which signs out, clears it too).
- 19: language switch on login/setup (EN / Tagalog / Ilocano) using the app's existing language setting; login, setup and privacy policy translated (if the full policy is long: translate the in-app summary and headings, keep full legal text in English with "Full text in English"; say what you did). Natural Tagalog and Ilocano; list every new TL/IL string in docs/2-fill-in/translation-review.md.
- 21/22: contrast 4.5:1 text (3:1 field borders/large text) via AppColors and ColorUtils (readableAccent, readableTextOn) so Bagabag, Kasibu, Villaverde, Aritao and dark mode are readable on setup.
- 33: consent checkbox + label one tappable control (CheckboxListTile or MergeSemantics); disabled "Complete Setup" says why.
- 37: "Log in" → "Send code"; helper text under the field; setup gets "Not your number? Sign out".
Tests: normalizer unit tests (10), code-field paste (9), error mapping (7), 33. flutter test must pass. Keep the Nov redesign look.
