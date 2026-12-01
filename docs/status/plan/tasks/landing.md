# Task: Public landing page (P1.1, P1.2, P2.2–P2.7)
Files: apps/web/src/components/landing/* (LandingPage.tsx, Phone.tsx, MunicipalityMap.tsx, SiteChrome.tsx), route apps/web/src/routes/index.tsx, styles in apps/web/src/index.css under `.site`. React + Vite + Tailwind on Firebase Hosting.
Read FIXES.md "Landing page: instructions for Claude Code", P1, P2, P3, and open questions 1–3. If the Skill tool offers `impeccable`, `frontend-design` or `anthropic-skills:frontend-ui-engineering`, use them for the motion/layout work.
One small commit each:
- 1.2 Remove the hero endorsement block ("Endorsed by the Office of the Provincial Administrator… Ref. No. G-373 · June 11, 2026") incl. its yellow border. Leave Privacy → "Reviewed by the Province" unchanged (open question 1).
- 1.1 Motion: hero phone loops the real reporting flow (category → live camera capture → location/GPS fills → description types → Submit report → status notification Received → In Progress), gentle pace, pause before looping; paused offscreen (IntersectionObserver) and when the tab is hidden; static final frame under prefers-reduced-motion. Subtle scroll reveals for headings/cards (CSS + IntersectionObserver; content must be visible without JS and for reduced motion). Features tabs: crossfade the phone screen + slide the text — NO auto-advance (open question 2). Extras: alert cards slide into the Alerts phone one by one, soft pulse on the SOS button, pins dropping on the LGU/Coverage map, Coverage map municipalities highlight on hover/focus linked both ways with the name list. Less empty feel: tighter vertical spacing, alternating light tinted section bands extending the Coverage off-white rhythm. Keep the brand (deep green, emergency red, yellow accent, Atkinson typeface).
- 2.2 "Submit report" clipped at the bottom of the hero phone: fit or scroll inside the frame.
- 2.3 scroll-margin/scroll-padding so sections clear the sticky header after nav clicks, uniformly.
- 2.4 URL hash follows the scroll-spy via history.replaceState (no new history entries), or isn't set — not stuck on #download.
- 2.5 Same max-width for all three Features tab panels; switching tabs doesn't shift page height.
- 2.6 Fill the empty bottom half of the Alerts phone (one or two more sample alerts, e.g. a typhoon signal and a "Report received" receipt), animated per 1.1.
- 2.7 Coverage map labels overlapping borders (Dupax del Norte, Dupax del Sur, Villaverde, Solano): reposition / leader lines / names on hover; keep the 15-name list as the text alternative; don't redraw shapes (open question 3).
- 2.1 slashed zero is already fixed globally; just confirm tel: links are 09171227150 (or +639171227150) and 911.
Hard constraints: "Call 911" and "PDRRMO 0917 122 7150" always visible, readable, clickable; no animation delays, covers or moves them. prefers-reduced-motion: reduce disables non-essential motion. Low-end Android on mobile data: CSS + small JS, no video, no animation libraries; don't regress Lighthouse performance/accessibility (try Lighthouse with the preinstalled Chromium at /opt/pw-browsers — skip if unworkable). Don't change the meaning of privacy, legal or emergency copy; don't change P3 copy items. Public pages must not load Firebase auth.
Verify with `npx vite preview` + Playwright screenshots at 1920, 1366, 390 px (look at them), incl. reduced-motion emulation and no horizontal scroll at 390.

## Project lead's decisions (DECISIONS.md 1–3) — these change the items above
- 1.2: remove the endorsement ENTIRELY: the hero block AND Privacy → "Reviewed by the Province" (Ref. No. G-373),
  and any other public-site wording that claims or implies provincial endorsement/review/official status. Don't
  invent replacement claims; if a section becomes empty, remove it or replace it with neutral, true wording
  (e.g. what the app does with data). List every removed sentence in your report. If the Flutter app contains
  the same endorsement claim, list where (don't change apps/mobile).
- Features tabs: click only, no auto-advance.
- The Coverage map (MunicipalityMap.tsx: accuracy, 2.7 labels, hover-linking with the list, pins) is now owned by
  the Maps part. Don't edit MunicipalityMap.tsx; skip 2.7 and the Coverage-map extras in 1.1.
