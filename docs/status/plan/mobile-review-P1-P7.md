# Mobile review findings P1–P7 (login screen + report submission flow review)
The user has now approved fixing ALL of these. Numbers are referenced by the agents.

## P1: Safety and lost reports (fix before residents use it)
1. SMS mode texts the placeholder `+639123456789` for every town (AppConstants.municipalityHotlines). Reports can go to a stranger. Hide the SMS step until each town has a verified number (treat the placeholder as "no number").
2. Offline reports are filed twice (queued and by SMS) with nothing linking them.
3. Offline mode turns off GPS and photos, so remote reports arrive with no location or photo.
4. Online reporting requires GPS, but the error says "You can still submit". Indoors, or with location denied, residents can't report.
5. A report that permanently fails to send shows "Pending" forever. Show "Not sent", with call, edit and delete options.
6. Offline, the filled form stays open with no confirmation. The next try then gets a 5-minute block worded like a spam warning.

## P2: Sign-in failures (people locked out or confused)
7. Login errors are raw Firebase text in a 3-second toast, in English, with no next step.
8. Resend is active right away and loses Firebase's resend token, which burns the SMS limit and can lock the phone out for 24 hours.
9. The code box has no SMS autofill and no label, and pasting `123 456` becomes `123 45`.
10. The phone field rejects `+63…` and numbers with spaces.
11. "Failed to verify code" can appear even when sign-in worked.
12. On weak signal, a returning user can be sent back through setup and consent.
13. Endless spinners with no text or cancel, on login, setup GPS and report upload.

## P3: Privacy and trust
14. Setup saves the resident's GPS location without saying so on screen or in the consent.
15. The share QR includes the user's account ID and exact GPS. Use only the report ID.
16. "Help" on the login screen does nothing.
17. "Sign in with Biometrics" just sends another SMS, and the saved number survives sign-out and account deletion.
18. Photo temp files stay on the phone, and "Clear Queue" deletes unsent reports without asking.

## P4: Language
19. Login, setup and the privacy policy are English only, and there's no language switch before Home.
20. Much of the report flow is English only: categories, errors, the success message and status.

## P5: Readability and accessibility
21. Login contrast fails: bright green 2.6:1, grey button 1.9:1, near-invisible field borders.
22. The setup screen is unreadable for Bagabag, Kasibu, Villaverde and Aritao (white on light town colors) and in dark mode.
23. In dark mode, the photo picker and rating sheets are white with unreadable text.
24. Priority tiles overflow with large text.
25. Status and priority colors in the report flow fail contrast.
26. Report card: small tap targets, and stars a screen reader can't use.
27. The send-mode choice and category search lack labels for screen readers.

## P6: Accuracy and clarity
28. "Attach GPS" erases the landmark the user typed.
29. "Photo attached with timestamp & GPS" shows even without GPS.
30. Gallery photos lose their "from gallery" tag.
31. The success message has no reference number and uses jargon, and tapping outside the dialog leaves a blank form.
32. The description must be 30–75 characters, with the counter red from the first keystroke.
33. The consent checkbox and its label are separate, and the greyed-out "Complete Setup" button doesn't say why.

## P7: Polish
34. Severity must be picked before category. Search works across all levels, but browsing doesn't.
35. The "for someone else" switch comes before the category.
36. Dates are written three different ways.
37. Copy: "Log in" should be "Send code", the helper text should sit under the field, and setup needs a "Not your number? Sign out" option.

Context: the app already has `AppColors` (lib/core/theme/app_colors.dart) and `ColorUtils.readableAccent/readableTextOn/textSafeAccent` (lib/core/utils/color_utils.dart) for contrast-safe town colours; use them for P5. Strings live in lib/core/constants/app_strings.dart (EN/TL/IL maps); add Tagalog and Ilocano for every new or newly-translated string and list them in docs/2-fill-in/translation-review.md for native-speaker review. Incident IDs (NV-<TOWN>-<date>-<6>) already exist on reports (use them as the reference number for 31). The user's test of the Nov redesign passed; keep its look.
