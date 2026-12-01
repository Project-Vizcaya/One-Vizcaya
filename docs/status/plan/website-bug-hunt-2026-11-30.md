# One Vizcaya: review fixes

**Site:** https://one-vizcaya-app.web.app (Firebase Hosting); the dashboard is at `/dashboard`
**Reviewed:** 2026-11-30, desktop Chrome at 1920×1080
**Screenshots:** `screenshots/01-hero.png` … `25-admin-users.png` (bundled with this file)

**Order of work:**
1. **P0:** SOS lifecycle (app + dashboard + backend)
2. **D4:** Broadcast Alert: urgent alerts fail, and notifications arrive twice
2b. **D7:** Audit Log: make it complete, undeletable and usable. Do D7.1–D7.2 **early**, because P0, D2, D3 and D4 all rely on actions being logged.
2c. **D8:** Admin Users: safe user deletion plus role and data fixes. **Needed before the PDRRMO demo** to clear test accounts. It depends on D7 (logging deletions).
3. **D2:** Dashboard responder list duplicates (affects dispatch, so it comes before the map work)
4. **D3:** Dashboard Weather (forecast error, PAGASA toggle, UV category)
5. **D5:** Post Maker: Download and Copy image don't work, and body text gets cut off in Feed and Square
6. **D1:** Dashboard Hazard Watch borders and map fixes
7. **P1–P3:** Landing page
8. **2.1 (slashed zero)**

**Several items show the same bare `internal` error** (D3.1 Load forecast, D4.1 urgent broadcast). Check whether they share a cause (a missing secret, a region mismatch, a failed deploy of a group of Cloud Functions) before fixing them one by one. Either way, make every callable function return readable errors. applies to the landing page **and** the dashboard, so do it once, globally.

Keep each item to its own small commit. Skip anything listed under the open questions until it's answered.

---

## P0: SOS screen doesn't end when the LGU closes the emergency

**Screen:** `07-dashboard-emergencies.png` (Dashboard → Operations → Emergencies)
**Parts affected:** the resident's Flutter app (SOS / "Emergency active" screen), the dashboard's Emergencies page, and the Firebase backend (Firestore, rules, any Cloud Functions or FCM).

**Bug:** When staff close an emergency on the dashboard, whether as **resolved** or as a **false positive / abuse**, it disappears from Live Emergencies. But the resident who pressed SOS stays stuck on the "Emergency active / Help is on the way" screen, and presumably keeps sharing their location. Today the only way out is the resident tapping "I'm safe now — end emergency".

**Expected:** Closing an emergency on the dashboard ends it on the resident's phone too:
1. The SOS screen closes, or switches to a closed state, within a few seconds.
2. **Live location sharing stops right away**, including any background or foreground location service and its notification. This is a privacy requirement: the landing page promises location is shared only while the emergency is active.
3. The resident sees a short, neutral message depending on how it was closed:
   - Resolved: e.g. "Your emergency has been marked resolved by PDRRMO. If you still need help, call 911 or press SOS again."
   - False positive / abuse: neutral wording, no accusation in the app (e.g. "This emergency was closed by responders."). **Get the exact wording approved first** (see open questions).
   - Always keep a visible **Call 911 / Call PDRRMO** button on that message, in case the closure was a mistake.
4. The resident can start a new SOS afterwards. Closing an emergency must not lock out future SOS, unless an abuse policy explicitly says it should; ask before adding one.

**Implementation hints (check them against the actual code first):**
- Find how an SOS is stored (likely an `emergencies` / `sos` Firestore doc with a `status` field) and how the dashboard closes it. Make sure closing writes one clear terminal status (e.g. `resolved`, `false_alarm`, `abuse`) plus `closedAt`, `closedBy` and `closureReason`, using the **same field and values** that the app's own "I'm safe now" flow uses.
- In the app, the SOS screen should **listen to its emergency doc in real time** (snapshot stream). When it sees a terminal status, run the same teardown as "I'm safe now": stop location updates, cancel the listener, clear the "SOS active" state, then navigate away.
- **Cover the case where the app isn't in the foreground:**
  - On app start or resume, if local state says an SOS is active, re-check the doc. If it's closed, tear down instead of reopening the SOS screen.
  - Optionally send an FCM data message to the resident when the emergency closes (from a Cloud Function on status change), so a backgrounded app can stop location sharing and show a notification.
  - The location-sharing service should also stop itself if its writes are rejected because the emergency is closed.
- **Firestore rules:**
  - Residents can read their own emergency's status.
  - Residents can't reopen an emergency that staff closed, and can't keep writing location to it.
  - Only authorized staff can set the closure statuses.
- The dashboard's **Audit Log** should record who closed it, when, and the reason.
- Don't break the reverse flow: a resident tapping "I'm safe now" must still close the emergency on the dashboard live.

**How to verify:**
- Start an SOS on a test phone, close it as resolved on the dashboard → the phone leaves the SOS screen within ~5 s, location writes stop, and the message shows.
- Repeat with false positive / abuse → closes with the neutral message.
- Repeat with the app backgrounded, then killed, before closing → on resume or reopen there's no SOS screen and no location sharing.
- Repeat in airplane mode, close on the dashboard, then reconnect → the phone tears down once it's back online.
- "I'm safe now" still clears the emergency from Live Emergencies.
- A resident can start a fresh SOS after a closure.

---

## D4: Dashboard: Broadcast Alert (urgent fails, duplicate notifications)

**Screen:** `16-broadcast-urgent-error.png`
**Where:** `/dashboard/broadcasts`, scoped to the Municipality of Bambang, signed in as Super Administrator

### D4.1 Urgent broadcast fails with `internal` (bug, high priority)
With **Urgent** on, clicking **Request Approval** shows a toast: *"Failed to send broadcast — internal"*. Non-urgent broadcasts send fine. **Urgent alerts are the ones that matter most in an emergency**, so this comes right after P0.
- Check the Cloud Function logs for the urgent / approval path. The non-urgent path works, so compare the two. Likely suspects:
  - the function that creates the approval request (writing a `pendingBroadcasts` / approval doc, or notifying approvers),
  - looking up "a second admin" when none exists in Bambang, or when the only other admin is the requester,
  - Firestore rules rejecting the write,
  - a missing index,
  - sending a high-priority Android or APNs payload with an invalid field (e.g. a channel ID or sound that doesn't exist).
- **Don't "fix" this by skipping the two-admin approval.** Urgent and province-wide alerts must still need a second official's approval, as the landing page promises. The requester must not be able to approve their own alert.
- After the fix:
  - The requester sees "Approval requested — waiting for a second admin," and the request appears somewhere approvers can act on it.
  - Once approved, the alert goes out with high priority and sound.
  - Request, approval or rejection, and send are each recorded in the Audit Log.
- **Wording:** this button requests approval, so on failure the toast should say "Couldn't request approval" with a readable reason, not "Failed to send broadcast — internal." If no eligible second admin exists, say so ("No other admin is available to approve this alert").

### D4.2 Each broadcast arrives twice on the same phone (bug)
When a non-urgent broadcast is received, the phone shows **two** notifications instead of one. This phone has been signed in as **both a Super Admin and a citizen**, which is probably the cause, but check it rather than assume. The delivery record also says "Accepted for 2 of 3 phones · 1 failed · 1 stale registration removed", so there may be more registrations than real devices.

**Check these possible causes:**
1. **The same FCM token is stored under two user accounts** (admin and citizen), so the sender targets it twice.
2. **Topic + token:** the device is subscribed to a municipality topic **and** sent to directly by token.
3. **The Flutter app shows its own local notification** for a message that already has a `notification` payload (the system shows one, `onMessage` / the background handler shows another).

**Fix:**
- **Server side:** before sending, remove duplicate target tokens so each token gets one message per broadcast. Use one delivery method (topic **or** tokens), not both.
- **Token ownership:** a device token belongs to one signed-in user at a time. On login, remove that token from any other user doc; on logout, delete it. A Cloud Function or transaction can enforce this.
- **App side:** if messages carry a `notification` payload, don't also show a local notification for the same message. Or switch to data-only messages and show exactly one local notification.
- **Safety net:** set the Android notification `tag` (and the iOS `apns-collapse-id`) to the broadcast ID, so any duplicate that slips through replaces the first instead of stacking.
- Make the delivery counts in "Recently sent" count **unique devices**.

**How to verify:**
- Urgent: request on account A → approve on account B → the phone gets **one** high-priority notification with sound. A can't approve their own request. The Audit Log shows all the steps.
- When there's no second admin, a clear message explains why it can't proceed.
- On a phone used for both admin and citizen login, one broadcast gives **one** notification. That holds in the foreground, in the background and with the app closed.
- After logging out of one account on the phone, it no longer receives broadcasts meant for that account's role.

---

## D5: Dashboard: Post Maker (export fails, body text cut off)

### D5.1 Download does nothing, and Copy fails

**Screens:** `17-post-maker.png`, `18-post-maker-copy-error.png`
**Where:** `/dashboard/post-maker`, desktop Chrome on Windows, Story 9:16 format, Province of Nueva Vizcaya seal in the header

**Bugs:**
- **Download PNG** does nothing: no file, no toast, no error.
- **Copy image** shows *"This browser cannot copy images. Use Download instead."* But desktop Chrome **does** support copying PNG images to the clipboard, so this message is probably hiding a different error. It's likely not a problem with the PC.

**Most likely shared cause (check first):** both buttons fail, so the canvas export itself is probably failing. The usual reason is a **"tainted" canvas**: the provincial seal or the uploaded photo is loaded from another origin (e.g. Firebase Storage, a CDN) without CORS. Then `canvas.toBlob()` / `toDataURL()` (or html2canvas / html-to-image) throws a `SecurityError`. The download handler swallows the error, and the copy handler shows its generic "browser cannot copy" message.
- Open DevTools → Console, click both buttons, and read the real error.
- Fix it by serving the seal and logos from the same origin (bundle them with the dashboard), or set CORS on the Storage bucket (`gsutil cors set`) and load images with `crossOrigin = "anonymous"` **before** drawing. Uploaded photos read through `FileReader`/blob URLs are fine.
- Wait for fonts and images to finish loading (`document.fonts.ready`, image `decode()`) before rendering, so exports don't come out with missing text or logos.

**Other things to check:**
- **Download:** create the blob, then `URL.createObjectURL`, then an `<a download="…png">` that's **added to the page** before `.click()`. Revoke the URL afterwards. Use a clear filename, e.g. `one-vizcaya_bambang_story_2026-11-30.png`.
- **Copy:** Chrome needs `navigator.clipboard.write([new ClipboardItem({ 'image/png': blobPromise })])` to be called **straight from the click**, passing the **promise** (not an awaited blob). Otherwise the click no longer counts as the user's action and the copy is blocked. Only show "this browser cannot copy images" when `ClipboardItem` really doesn't exist. For other errors, show the real reason.
- **Feedback:** show "Downloaded" / "Image copied" toasts on success, and a readable error on failure. Never fail silently.

### D5.2 Body text gets cut off in Feed post and Square (layout bug)
**Screens:** `19-post-feed-4x5.png`, `20-post-square-1x1.png`, `21-post-story-9x16.png`, `22-post-landscape-16x9.png`. Same post (the long MOA announcement) with a photo, in all four sizes.

| Size | What happens to the Details text |
|---|---|
| Feed post 4:5 (1080×1350) | **Only ~3 lines**, then cut off ("…Auditorium o…") |
| Square 1:1 (1080×1080) | **Only 1 line**, then cut off ("…and the Loca…") |
| Story 9:16 (1080×1920) | ~8 lines, but the text is **tiny** (hard to read on a phone) and still cut off ("bringing…") |
| Landscape 16:9 (1920×1080) | ~7 lines, best of the four, still cut off ("The MOA signing w…") |

**Cause (check this):** each format seems to give the photo a fixed share of the height and cap the body at a fixed number of lines, with fixed font sizes per format. The body only gets whatever space is left, so Square ends up with one line.

**Wanted:** the body text should be usable in **every** size, with font sizes that stay consistent and readable.
- **Fit the text to the space:** measure the headline and body first, then decide the layout. When the text is long, **shrink the photo** (or crop it to a strip) before cutting text. Shrink the font only down to a readable minimum (roughly 28–32 px on a 1080-wide image). Only after that, cut with "…".
- **Consistent sizes across formats:** Story's body text is currently much smaller than Feed's. Use one size scale based on image width, so a post looks like the same design in every format.
- **Clear warning when text will be cut:** e.g. "Square: about 60% of Details won't fit. Shorten it, remove the photo, or use Story/Landscape." Show the warning on each format button (a small ⚠), so the user knows before downloading.
- **Optional, recommended:** add an **"Image summary"** field (1–2 sentences, with a character limit that depends on the format). The image shows the summary, and the full Details goes in the **caption**, which already holds the full text. That's how most LGU pages handle long announcements. **Ask before adding it** (see the open questions).
- Keep the footer line (date · source · hotline) visible in every format. It's fine right now, so don't let the new layout push it out.

**How to verify:** with the long MOA text plus a photo, each of the four sizes shows either the full body or a readable shortened version, plus a visible warning. The body text is about the same size across formats. Without a photo, Square shows noticeably more text than with one.

**Other small issue:**
- The slashed-zero problem (2.1) is **baked into the exported image** ("November 3Ø, 2Ø26") and into the "114/14Ø" counter. Make sure the 2.1 fix also covers the canvas or export font.

**How to verify:**
- In desktop Chrome and Edge, Download PNG saves a correct 1080×1920 PNG for Story and the matching sizes for the other formats.
- Copy image pastes into Facebook or Messenger with the seal visible.
- Both work with and without an uploaded photo.
- Errors show a readable message.

---

## D1: Dashboard: Hazard Watch needs province and municipality borders

**Screens:** `08-hazard-watch-zoomed.png`, `09-hazard-watch-province.png` (Hazard Watch), `10-incident-map-borders.png` (Incident Map, for reference)

### D1.1 Add the borders (requested by the project lead)
Hazard Watch (`/dashboard/hazards`) shows hazards and the 85 DPWH flood-control markers on a plain Google Map. Without borders it's hard to tell which municipality or barangay a marker sits in. The **Incident Map** already draws the province outline and the 15 municipality polygons (screenshot 10).

**Wanted:**
- Draw the **Nueva Vizcaya province outline and the 15 municipality borders** on the Hazard Watch map, matching the Incident Map's style.
- **Reuse the Incident Map's boundary layer.** Pull it into one shared module or component (same GeoJSON source, same styling) so both maps stay in sync. Don't copy the code.
- Keep the borders **underneath** the markers, with a light fill so they don't hide the base map. Show municipality names at province zoom, and fade the labels out when zoomed into street level.
- **Respect the Scope selector:** when scope is a single municipality, highlight that polygon and dim the rest, the same way the Incident Map does.
- Clicking a hazard or DPWH marker should show its **municipality (and barangay, if known)** in the popup or side panel. Work this out from the polygons when the record doesn't already have it.
- Add a **"Borders" toggle** next to the existing "Show on map" controls.

### D1.2 Related problems seen on these maps (fix while you're in here)
- **Markers pile up at province zoom** (`09`): the 85 dark squares overlap along the highway. Add marker clustering at low zoom (with counts), so markers split apart as you zoom in.
- **Google's business pins clutter the map** (`08`): restaurants and shops (Jo San Pizza, 7-Eleven, etc.) compete with hazard markers. Hide POI and business labels with map styling (or the Map ID styling) on both Hazard Watch and Incident Map.
- **The map isn't framed on the province** (`09`): the default view shows Baguio, La Trinidad, etc. On load, fit the bounds to Nueva Vizcaya (or to the selected municipality), and consider dimming everything outside the province.
- **Incident Map labels overlap and get cut off** (`10`): pills like "M PNP O", "PNP O", two "Kayapa" labels, and "Santa" (cut-off "Santa Fe") pile on top of each other. Don't place labels that collide, hide some labels until you zoom in, or show them on hover. Facility pills (PNP, BFP, MDRRMO, DPWH) should cluster like the markers.
- **Border accuracy:** the polygons on the Incident Map look hand-drawn and approximate (e.g. Alfonso Castañeda, Diadi). If they aren't from an official dataset, swap in boundaries derived from PSA/NAMRIA data with a license that allows this use, and note the source in the map attribution. **Ask before swapping** (see the open questions).
- **"0 SOURCES" on Hazard Watch** (`08`/`09`): the subtitle mentions PAGASA, PHIVOLCS and USGS, but the Sources counter reads 0. Check whether the external feeds are actually connected and failing quietly. If a feed is down, show that ("PAGASA: last updated … / unavailable") instead of a bare 0.

**How to verify:**
- Hazard Watch and Incident Map show the same borders from one shared layer.
- Switching Scope to a single municipality highlights it on both maps.
- At province zoom, DPWH markers cluster with no overlapping squares and no Google business pins.
- Clicking a marker shows the right municipality.
- The Sources counter matches the feeds that are actually connected.

---

## D7: Dashboard: Audit Log is incomplete, can be deleted, and is hard to use

**Screen:** `24-audit-log.png`
**Where:** `/dashboard/audit`, Province-wide, Super Administrator

The page looks unfinished. The project lead wants it more useful for oversight (e.g. the **PPDO** and the Provincial Administrator's Office). Looking closer, there are also **real problems**, not only missing features.

### D7.1 Most actions aren't being logged (bug, check first)
The log shows **only 3 entries, all "6 months ago"**. But today's testing included status changes, a responder assignment, privacy request handling, broadcasts and SOS activity. **None of it appears.** Logging was probably wired up for one early feature and never added to the rest.
- Make a list of every admin action and check that each one writes an audit entry. At minimum, cover these:
  - **Reports:** status change, bulk status change, assign responder, refer to office, close without action, file for a resident.
  - **Emergencies:** open, close (resolved / false positive / abuse).
  - **Broadcasts:** request urgent approval, approve, reject, send (with delivery counts).
  - **Other changes:** announcements created, edited or deleted; Responders and Admin Users added, edited, removed or changed role; residency verifications approved or rejected; privacy requests status changed with the note; settings toggles (PAGASA feed, DPWH "Show on map" / "Show to residents"); sign-ins and failed sign-ins for admin accounts.
- **Write the entries on the server** (Cloud Functions using the Admin SDK, or a trusted write path) so a browser can't skip or fake them. Each entry should record: `action`, `actorUid`, the **actor's name and role at the time**, `scope` (province / municipality), `targetType` + `targetId`, a readable `summary`, `before`/`after` values where it makes sense, `createdAt` = `serverTimestamp()`, and the source (dashboard / app / function).

### D7.2 Audit entries can be deleted (security problem)
There's a **"Clear shown"** button and a **trash icon on every entry**. An audit log that admins can clear can't be trusted, and it undoes the accountability that the PA's endorsement and the Data Privacy Act compliance depend on.
- **Remove "Clear shown" and the per-entry delete buttons**, for every role including Super Admin.
- **Firestore rules:** the audit collection is **read-only from the client**: no `update`, no `delete`, and no `create` from clients if entries are written on the server.
- Old entries are removed only by a server-side **retention job** after an agreed period (see the open questions), never by hand.
- If test entries need clearing before launch, do it once from the Firebase console or a script, with the project lead's OK. Don't keep a UI button for it.

### D7.3 Make it readable and useful (requested by the project lead)
**Display:**
- Show plain sentences instead of raw IDs. For example: *"Anthony I. Gano (Super Admin, Province) changed report **NV-BAM-20261130-3423B6** from Reported → Acknowledged · Bambang · Water & Sewage Systems"*.
- Show the actor's name and role on every entry. That's missing today.
- Turn report, emergency and broadcast IDs into **links** that open the item.
- Show the **exact date and time** (Manila time) next to "6 months ago".
- Expand an entry to see full details (before/after, raw IDs for technical staff).

**Finding things:**
- Filters: **date range, municipality, action type, actor, target type**. Plus search by report ID, name or text.
- **Replace the "last 50 entries" limit with pagination** or infinite scroll, with a total count.
- Respect the **Scope selector**: municipal admins see only their municipality's entries, and provincial roles see everything.

**Sharing the data with the PPDO and others:**
- **Export CSV** (and optionally XLSX) of the filtered view, with readable columns (date and time, actor, role, municipality, action, target, summary). Exporting should itself be logged.
- A **read-only "Auditor / Oversight" role** (e.g. for the PPDO) that can view and export the Audit Log and Analytics but can't change anything. **Ask before adding the role** (see the open questions).
- Optionally, a small summary bar for the filtered range: actions per type, per municipality, per admin. Link to Analytics rather than rebuilding charts here.

**How to verify:**
- Do one of each action in the list above → each shows up within seconds with the actor, a readable sentence and a working link.
- No delete or clear controls exist. A direct Firestore delete from the client is rejected by the rules.
- Filters and search combine correctly, and the CSV matches the filtered view.
- A municipal admin can't see other municipalities' entries.

---

## D8: Dashboard: Admin Users needs a safe way to delete users

**Screen:** `25-admin-users.png`
**Where:** `/dashboard/users`, Province-wide, Super Administrator

### D8.1 Add "Delete user" (requested by the project lead)
There's currently no way to remove a user. The project lead needs to **clear out test accounts and numbers before presenting to the PDRRMO**.

**Wanted:**
- A **Delete** action on each user row (in a "⋯" menu, not a bare trash icon next to the role dropdowns), plus **multi-select bulk delete** for cleaning up test accounts.
- **Only Super Admins** can delete. Firestore rules and the function must enforce this, not only the UI.
- **Safeguards:**
  - You can't delete **your own** account.
  - You can't delete the **last remaining Super Admin**.
  - Deleting another Super Admin or a Provincial Admin needs an extra confirmation.
- **Confirmation dialog:** shows the name, phone, role and municipality, plus what will happen (see below). Before deleting, the user must **type the person's name** (or "DELETE" for bulk).
- **Do the deletion on the server** (a callable Cloud Function using the Admin SDK) so it's complete and consistent:
  1. Delete the **Firebase Auth** user, so they can't sign in again with that number.
  2. Delete or anonymize the user profile doc.
  3. Remove their **FCM device tokens** (ties in with D4.2).
  4. Remove any role, scope or nomination records.
  5. **Keep reports they filed as archived records**, with the personal details removed. This is what the Privacy section already promises: *"your personal profile is removed and your reports are kept as archived records."* Reuse the same logic as the in-app "Delete my account" flow, if there is one, rather than writing a second version.
  6. Write an **Audit Log** entry (D7): who deleted whom, their role and municipality at the time, and the reason, if one was entered.
- **Also offer "Remove admin role"** (demote to Citizen) **and "Deactivate"** (block sign-in but keep the account) as gentler options. For real staff who leave, those are usually the right choice, not deletion.

**Cleaning up test data before the PDRRMO demo:** don't guess which accounts are tests. Add a way to **mark an account as "test"** (a flag or tag), filter by it, and bulk-delete only flagged accounts. Or produce a list of candidate test accounts for the project lead to approve. **Don't delete any account without the project lead's explicit OK.**

### D8.2 Problems seen on this page (fix while you're here)
- **User with no role:** *[user A]* has an **empty role badge, an empty role dropdown and no municipality**. Find out why (probably a missing `role` field on sign-up), make sure every user gets a default role (`citizen`), and fix existing records with a one-time migration.
- **Barangay Admin with no barangay:** *[user B]* is a Barangay Admin in Bayombong, but the barangay dropdown still shows "Barangay…". Check what that account can see: it may see all of Bayombong, or nothing. Require a barangay before saving a Barangay Admin role, and flag existing ones that lack one.
- **Role changes take effect instantly from a dropdown:** changing a dropdown silently grants or removes admin power. Add a **confirm step** ("Make Juan Dela Cruz a Provincial Admin?"), log every role change to the Audit Log, and apply the same Super Admin–only rule.
- **The page is called "Admin Users" but also lists Citizens** (e.g. [user C]). Either rename it **"Users"** or add a role filter (All / Admins / Citizens) next to "All municipalities". An admins-only default view would make demos cleaner.
- Names are inconsistent (a first name in lowercase). Optional: show a "profile incomplete" hint instead of changing names automatically.

**How to verify:**
- A Super Admin can delete a test citizen. That person can't sign in again, gets no broadcasts, their reports still exist anonymized, and the Audit Log shows the deletion.
- Deleting yourself or the last Super Admin is blocked.
- A Municipal Admin sees no Delete option, and a direct function call from their account is rejected.
- Bulk delete works only on the selected or flagged accounts and asks for typed confirmation.
- Role changes ask for confirmation and are logged.
- No user is left without a role, and no Barangay Admin is left without a barangay.

---

## D2: Dashboard: "Assign responder" list has duplicates and mixed formats

**Screens:** `11-assign-responder-duplicates.png` (the problem), `12-refer-to-office-reference.png` (the format to copy)
**Where:** Live Reports → open a report → **Assign responder** dropdown (seen while scoped to the Municipality of Bambang)

**Problem:** The same office appears more than once, and entries are labelled inconsistently:
- `BFP Bambang · fire` **and** `BFP Bambang Fire Station · fire`
- `MDRRMO Bambang · disaster` **and** `MDRRMO Bambang · mdrrmo` (same office, different type tags)
- `NDRRMC Hotline · disaster` **and** `NDRRMC Operations Center · disaster`
- Hotlines (`National Emergency Hotline`, `DPWH – Region II Hotline`, `NDRRMC Hotline`) are mixed in with offices that can actually be dispatched.
- The type tags aren't a fixed list (`fire`, `health`, `infrastructure`, `disaster`, `mdrrmo`, `medical`, `general`).

**Wanted:** Make it look and behave like the **Refer to office** dropdown (screenshot 12): one clean entry per office, in the format **`ABBREV — Full office name`**, for example:
- `BFP — Bambang Fire Station`
- `MDRRMO — Bambang Municipal DRRM Office`
- `RHU — Bambang Rural Health Unit`

**Implementation hints:**
1. **Find where the list comes from.** It's probably the Directory → Responders collection, maybe merged with a seeded hotline list. Check whether the duplicates are **real duplicate records** or come from **merging two sources** (e.g. seeded defaults plus manually added entries). Fix the source, not only the dropdown.
2. **Use a fixed office-type list** that matches the Refer to office types (MDRRMO, BDRRMC, PDRRMO, BFP, PNP, MHO/RHU, MSWDO, MEO, DPWH, Other). Map the old free-text tags onto it (`mdrrmo`/`disaster` → MDRRMO, `fire` → BFP, `health`/`medical` → MHO/RHU, and so on).
3. **Show the dropdown grouped and scoped:**
   - Offices from the report's municipality first, then provincial (PDRRMO, NV Provincial Hospital, DPWH DEO), then regional or national.
   - Group by office type, as in screenshot 12.
   - **Leave hotlines out** of "Assign responder" (you can't assign a report to a hotline number). If they're needed, show them read-only somewhere else.
4. **Prevent new duplicates:** in Directory → Responders, block or warn when adding an office with the same municipality + office type + name, ignoring case.
5. **Cleaning up existing duplicates:** write a migration or script that **lists** the duplicate groups and proposes which record to keep. **Don't delete or merge any Firestore records until the project lead approves the list.** When merging, update every report, assignment and audit-log entry that points to the removed record's ID.
6. **Ordering:** check that the "Assign responder" and "Refer to office" fields don't clash. If a report is both assigned and referred, the report record and the Audit Log should say clearly which happened.

**How to verify:**
- In Bambang scope, each office appears once, in `ABBREV — Name` format, grouped like Refer to office.
- No hotlines in the list.
- Adding a duplicate in Directory → Responders gets a warning.
- Old reports assigned to a merged record still show the right responder.
- Assigning still writes to the Audit Log.

---

## D3: Dashboard: Weather page

**Screens:** `13-weather-forecast-error.png`, `14-weather-pagasa-off.png`, `15-dpwh-toggle-reference.png` (the toggle pattern to copy)
**Where:** `/dashboard/weather`, scoped to Province-wide

### D3.1 "Load forecast" fails with the error `internal` (bug)
Clicking **Load forecast** in "Forecast — Province-wide" shows only the word **`internal`** in red.
- That's almost certainly a Firebase callable function returning a generic `HttpsError('internal')`, or an unhandled exception. Check the function's logs (`firebase functions:log` or Cloud Logging) for the real cause. Likely suspects: an upstream API error or changed response format, a missing secret or API key in the deployed environment, a timeout, or a region mismatch between the client and the function.
- The **UV Index card works and uses Open-Meteo**, so compare the two code paths to see whether the forecast uses a different source or function.
- **Fix the cause**, then improve the error handling:
  - The function should throw specific errors (`unavailable`, `deadline-exceeded`, `failed-precondition`) with a safe message, and log the full details on the server.
  - The UI should show a readable message ("Forecast service is unavailable right now. Try again in a few minutes.") with a **Retry** button and a "last successful update" time if one is cached. It should never show a raw error code.
- If the forecast is meant to come from PAGASA while that feed is off (D3.2), say so in the UI, or fall back to Open-Meteo with a clear "Supplementary, not PAGASA" label.

### D3.2 Admin on/off switch for the official PAGASA feed (requested by the project lead)
The PAGASA feed is currently off **on purpose**, and that's correct for now. But the card says *"Official PAGASA data is temporarily unavailable,"* which sounds like an outage.

**Wanted:** a switch like the DPWH one on Hazard Watch (screenshot 15):
- Add a **toggle on the "Official PAGASA Weather — Nueva Vizcaya" card** to turn the official PAGASA data on or off.
- Store it as **one shared setting** (e.g. a Firestore config doc) that the dashboard, the resident app and any Cloud Functions that fetch PAGASA all respect. When it's off, don't call PAGASA at all.
- **Permissions:** only Super Administrators (or whichever role the project lead names) can change it. Everyone else sees its state read-only. Firestore rules must enforce this, not only the UI.
- **Audit Log:** record who turned it on or off, and when.
- **Clear status text:**
  - Off: "Official PAGASA data is turned off by the administrator."
  - On but the fetch failed: "Official PAGASA data is temporarily unavailable." (the current wording, used only for real outages)
  - On and working: show the data with its issue time.
- **If the resident app shows PAGASA data:** consider a second toggle, "Show to residents," like the DPWH "Resident app list" row, with the note "Turn on only with the Governor's office's approval." **Ask before adding it** (see the open questions).

### D3.3 UV Index category is wrong at the boundary (small bug)
**Screen:** `13`. The UV readings **5.8** and **5.9** are labelled **MODERATE**. UV Index categories apply to the **rounded** value: 5.8 rounds to 6, which is **HIGH** (6–7). Round to the nearest whole number before picking the category, or show whole-number values as the WHO scale intends. The card's own legend (Low 0–2, Moderate 3–5, High 6–7…) already assumes whole numbers.

### D3.4 Small things
- Default the Windy map to centre on **Nueva Vizcaya / Bayombong**. In `13` the forecast pin ended up near Santiago, Isabela.
- The UV values show the same slashed-zero problem (handled by 2.1).

**How to verify:**
- Load forecast returns data, or a readable error with Retry. It never shows bare `internal`.
- The PAGASA toggle persists across reloads, is read-only for non–Super Admins, is blocked by Firestore rules for them, and logs to the Audit Log.
- When off, no PAGASA requests are made (check the network tab and function logs), and the card says "turned off by the administrator".
- UV 5.8 shows as HIGH.

---

## Verified working: don't break these

Tested on 2026-11-30 and working. Any fix above that touches shared code (Cloud Functions, FCM, Firestore rules, the dashboard shell) must keep these working, so re-test them before you finish:
- **Privacy Requests** (`23-privacy-requests-working.png`): requests sent from the Android app (Erase / block, Data portability, Access my data, Complaint) show up on the dashboard **immediately**. Status changes and notes save. This works on both web and Android.
- **Non-urgent Broadcast Alert**: sends and gets delivered (apart from the duplicate-notification issue in D4.2).
- **UV Index card** on the Weather page (Open-Meteo): loads correctly (apart from the category rounding in D3.3).

### D6: Small bug: "in less than a minute" on a brand-new privacy request
**Screen:** `23`. The newest request shows **"· in less than a minute"** (future tense) while the others show "less than a minute ago". The timestamp is briefly in the future. That's usually because the time is set from the phone's clock, or a pending `serverTimestamp()` is shown before the server confirms it, and the browser's clock differs slightly. Fix: write `createdAt` with `serverTimestamp()` only, and in the relative-time formatter treat any time up to ~1 minute in the future as "just now". Check the other "time ago" labels (Live Reports, Recently sent, Audit Log) for the same thing.

---

## Landing page: instructions for Claude Code

1. Find the landing page source first (the public site served at `one-vizcaya-app.web.app`, not the Flutter app or the LGU dashboard). Confirm the stack (plain HTML/CSS/JS, a framework, or Flutter web) before you change anything.
2. Work through the items **in priority order**. Keep each item to its own small commit.
3. If the `impeccable` and `frontend-design` skills are available, use them for the motion and layout work in P1 (impeccable's animate, polish and critique flows especially). Keep the existing brand: deep green, emergency red, the yellow accent, and the current typeface.
4. **Hard constraints for every change:**
   - This is an emergency and civic site. **Call 911** and **PDRRMO 0917 122 7150** must stay visible, readable and clickable at all times. No animation may delay, cover or move them.
   - Respect `prefers-reduced-motion: reduce` by turning off non-essential motion completely.
   - Many residents use low-end Android phones on mobile data. Avoid heavy animation libraries or video unless they're clearly needed. Prefer CSS and small JS (IntersectionObserver). Don't regress Lighthouse performance or accessibility.
   - Don't change the meaning of any privacy, legal or emergency copy beyond what's listed here.
5. When you're done, check at 1920, 1366 and 390 px widths, then list what changed and anything you skipped.

---

## P1: Requested by the project lead

### 1.1 Make the page feel alive (motion and fluidity)
**Screens:** all, especially `01-hero.png`, `02–04-features-*.png`
**Problem:** The page reads as static: lots of white space, flat green, red and yellow blocks, and phone mockups that never move.
**Wanted:**
- **Animated hero phone:** loop through the real reporting flow inside the mockup: pick a category → "Live camera capture" → location and GPS fill in → type the description → tap **Submit report** → a status notification ("Received" → "In Progress"). Give it a gentle, readable pace with a pause at the end before looping. Pause it when the hero is offscreen. With reduced motion, show a static final frame instead.
- **Scroll-driven transitions between sections** (How it works → Features → Coverage → Privacy): use subtle reveal and fade, slide-in of headings and cards, and the phone mockup transitioning between states as the user scrolls into Features.
- **Features tabs:** animate the switch between Alerts / Emergency SOS / For LGU staff (crossfade the phone screen and slide the text). Optionally auto-advance while the section is in view, but stop on hover, focus or any click.
- Small extras that fit the theme: alert cards sliding into the Alerts phone one by one, a soft pulse on the SOS button, map pins dropping in on the LGU map and Coverage map, and municipalities lighting up on hover on the Coverage map, linked to the name list.
- **Reduce the empty feeling** without clutter: tighten vertical spacing, and consider a very light tinted or textured background band on alternating sections (Coverage already uses an off-white band; extend that rhythm).

### 1.2 Remove the endorsement line from the hero
**Screen:** `01-hero.png`, bottom of the hero
**Remove this block entirely**, including the yellow left border:
> Endorsed by the Office of the Provincial Administrator, Nueva Vizcaya
> Ref. No. G-373 · June 11, 2026

⚠️ The same endorsement (Ref. No. G-373) also appears in **Privacy → "Reviewed by the Province"** (`06-privacy.png`). **Leave that one unchanged** unless told otherwise (see the open questions).

---

## P2: Bugs found in the screenshots

### 2.1 Zeros render as "Ø" (slashed zero) across the site *and dashboard*
**Screens:** `01`, `03`, `06`, and dashboard `08`/`09`
**Seen:** "PDRRMO **Ø**917 122 715**Ø**", "2**Ø**26", "RA 1**Ø**173", "June 1**Ø**, 2**Ø**26", "2**Ø**12". On the dashboard: the "**Ø** ACTIVE / CRITICAL / SOURCES" counters, the filter chip counts, "snapshot 2**Ø**25-**Ø**8", and "CC**Ø**".
**Why it matters:** Residents may misread the **emergency hotline number** in a crisis.
**Fix:** Find the cause, probably `font-feature-settings: "zero"`, a `font-variant-numeric: slashed-zero`, or a font whose default zero is slashed. Make normal zeros render everywhere, or at least in body text, phone numbers and dates. Also check that the `tel:` links hold the right digits (`09171227150`).

### 2.2 Hero phone mockup: "Submit report" button is clipped
**Screen:** `01-hero.png`
The green **Submit report** button is cut off by the bottom of the phone frame. Make the mockup content fit, or scroll it inside the frame (this ties in with 1.1).

### 2.3 Sections hide under the sticky header after nav clicks
**Screen:** `05-coverage.png`
After clicking **Coverage**, the "Coverage" eyebrow sits right under the header with almost no gap (compare Privacy in `06`). Add `scroll-margin-top` to sections, or `scroll-padding-top` on `html`, equal to the header height plus some breathing room, applied the same way to every section.

### 2.4 URL hash doesn't match the section being viewed
**Screens:** `02`–`06`
The address bar shows `#download` while the nav highlights Features, Coverage or Privacy. Either update the hash as the scroll-spy changes (`history.replaceState`, with no extra history entries) or leave the hash alone. It shouldn't stay stuck on `#download`.

### 2.5 Inconsistent text width in Features tabs
**Screens:** `02` vs `03`
In the **Emergency SOS** tab, the bullet text runs much wider (nearly up to the phone) than in Alerts and LGU staff. Use the same max-width for all three tab panels. Also make sure switching tabs doesn't shift the page height.

### 2.6 Empty space in the Alerts phone mockup
**Screen:** `02-features-alerts.png`
The bottom half of the Alerts phone screen is blank. Add one or two more sample alerts (for example, a typhoon signal or a "Report received" receipt), or let the cards animate in (see 1.1).

### 2.7 Coverage map labels overlap the borders
**Screen:** `05-coverage.png`
"Dupax del Norte", "Dupax del Sur", "Villaverde" and "Solano" are cramped or cross boundary lines. Reposition the labels, use leader lines, or show the names on hover. Keep the map accessible: the 15-name list next to it already serves as the text alternative, so keep it.

---

## P3: Copy to confirm (don't change without approval)

- **Coverage:** "Now in pilot. The first pilot municipality will be announced here." reads as placeholder text on a public page.
- **Privacy → "Archived, not erased":** the title says reports aren't erased, but the body says they're deleted 24 months after filing. Consider a title like "Archived, then deleted after 24 months."

---

## Open questions for the project lead (Claude Code: skip these items until they're answered)

1. Should the endorsement and Ref. No. G-373 also be removed from **Privacy → "Reviewed by the Province"**, or only from the hero?
2. Should the Features tabs auto-advance, or only change on click?
3. Is the Coverage map meant to be geographically accurate, or a stylized illustration?
4. **SOS closure:** what exact message should the resident see when staff close their emergency as a false positive or abuse? Should abuse closures have any further consequence (a warning, a limit on SOS), or is that out of scope for now?
5. **Map borders:** are the current Incident Map polygons from an official source? If not, is it OK to replace them with PSA/NAMRIA-derived boundaries (which changes how the Incident Map looks too)?
6. **Responder duplicates:** for each duplicate pair (BFP Bambang vs BFP Bambang Fire Station, the two MDRRMO Bambang entries, NDRRMC Hotline vs Operations Center), which record should stay? Should hotlines be removed from "Assign responder" entirely?
7. **PAGASA toggle:** who may flip it (Super Admin only?) Does the resident app also show PAGASA data, and if so, should there be a separate "Show to residents" toggle that needs the Governor's office's approval, like the DPWH list?
8. **Urgent alert approvals:** who counts as the "second admin" for a municipal urgent alert: another Bambang admin, or a provincial admin? What should happen when none is available (e.g. late at night during a typhoon)?
9. **Post Maker:** add a separate short "Image summary" field (the image shows the summary, the caption carries the full text), or just auto-fit the Details text?
10. **Audit Log:** how long should entries be kept (e.g. 3 or 5 years)? Should there be a read-only "Auditor / Oversight" role for the PPDO, and who else gets it (Provincial Administrator's Office, PDRRMO)? Can the 3 old test entries be cleared once, by script, before launch?
11. **Deleting users:**
    - Which accounts are test accounts to remove before the PDRRMO demo? From the screenshot, it's unclear which of [users A–E] are tests and which are real staff or residents.
    - Should admins be allowed to fully delete **citizen** accounts, or only deactivate them, leaving full deletion to the resident through the app's Data Privacy request?
