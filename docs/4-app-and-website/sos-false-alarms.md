# SOS false alarms and misuse

How One Vizcaya handles an SOS that staff close as a **false alarm** or as
**misuse**. The project lead decided (30 Nov 2026, decision 4) that the
resident gets a **warning**, and that SOS is **never limited or blocked**: a
real emergency must always get through. This page sums up how other emergency
services handle false and nuisance calls, says what was built, and holds the
**draft messages** for the lead to review.

## What others do

### Most false alarms are accidents, so services call back

- Most abandoned emergency calls are not deliberate. Many are pocket dials
  from mobile phones, but some come from people who really need help, so the
  call is not ignored
  ([Intrado: abandoned calls](https://intrado.com/blog/abandoned_calls_what_is_psap_to_do)).
- The usual answer is a **call-back**. The Massachusetts State 911 protocol
  tells the call-taker to redial an abandoned 9-1-1 call and to take the report
  if it connects
  ([Massachusetts abandoned wireless 9-1-1 protocol](https://www.mass.gov/doc/abandoned-wireless-9-1-1-call-handling-protocol/download)).
  Some centres call back automatically
  ([Portland 911](https://www.portland.gov/911/tech)).
- NENA's call-processing standard sets a minimum procedure and expects each
  centre to write its own local policy. Its contents list a "location /
  callback verification" step; we could only read the cover and contents
  ([NENA-STA-020.2-2026](https://cdn.ymaws.com/www.nena.org/resource/resmgr/standards/standards1/NENA-STA-020.2-2026_911CallP.pdf),
  [NENA glossary: abandoned call](https://kb.nena.org/wiki/Call)).

### Phones make SOS hard to trigger by accident and easy to cancel

- Android's Emergency SOS starts after five or more presses of the power
  button. It counts down first, and the user can say "Cancel" or tap "I'm OK"
  so no call is made
  ([Google Pixel help](https://support.google.com/pixelphone/answer/7055029)).
  After UK police reported many accidental 999 calls in 2023, Google added a
  touch-and-hold step
  ([Android Central](https://androidcentral.com/apps-software/android-accidental-911-calls-fixed),
  [9to5Google](https://9to5google.com/2023/10/23/android-emergency-sos-accidental-calls-fix/)).
  An EENA analysis found that spike was mostly accidental calls where the
  caller hung up without speaking
  ([EENA: The False Call Mystery](https://eena.org/blog/the-false-call-mystery/)).
- Apple's Crash Detection sent many false calls from ski areas (71 in one
  weekend to one centre). Dispatchers call back to verify. Apple's advice to
  users is not to hang up, and to tell the operator that no help is needed
  ([MacRumors](https://www.macrumors.com/2023/04/05/crash-detection-support-document-update/),
  [9to5Mac](https://9to5mac.com/2023/01/09/emergency-sos-crash-detection-false-positives/),
  [Apple support](https://support.apple.com/en-mk/104959)).
- Noonlight, a personal-safety app, texts or calls the user as soon as an
  alarm starts. The user cancels with a PIN. There is "no penalty for false
  alarms", and if the user can't answer, help is sent anyway
  ([Noonlight help](https://help.noonlight.com/en/articles/2062103-do-you-charge-for-false-alarms),
  [Noonlight public safety](https://noonlight.com/public-safety)).

### Deliberate misuse: look at the person first, then escalate slowly

- EENA's operations document on false emergency calls separates accidental
  calls from hoax or malicious ones. It records methods ranging from public
  education to blocking calls from phones without a SIM, and says practice
  differs from country to country
  ([EENA: False emergency calls](https://eena.org/knowledge-hub/documents/false-emergency-calls),
  [2020 update](https://eena.org/wp-content/uploads/2020_09_25_FalseCalls_Update-1.pdf)).
- UK police forces first check whether a repeat caller is vulnerable (Kent
  uses THRIVE). Help comes first: problem-solving, referral to support, then a
  warning letter, then formal warnings. Calls are blocked only for the most
  persistent callers, and an inspector or equivalent must authorise it
  ([College of Policing: Operation Engage](https://www.college.police.uk/support-forces/practices/operation-engage-identifying-and-addressing-sources-repeat-demand),
  [vulnerable repeat callers](https://whatworks.college.police.uk/support-forces/practices/identifying-supporting-vulnerable-repeat-callers),
  [person-centred problem solving](https://production.copweb.aws.college.police.uk/support-forces/practices/repeat-demand-callers-reducing-emergency-service-demand-through-person-centred-problem-solving)).
- In the US, the FCC has looked at blocking fraudulent 911 calls from phones
  with no service. It weighed this against keeping those phones able to call
  911 in a real emergency
  ([Federal Register, 2015](https://www.govinfo.gov/content/pkg/FR-2015-05-06/html/2015-10472.htm)).

### Philippines: 911 prank calls

- Prank calls have troubled the national 911 hotline since at least 2016
  ([ABS-CBN, 2016](https://www.abs-cbn.com/news/08/01/16/pnp-chief-warns-911-prank-callers-see-you-in-jail),
  [Inquirer](https://newsinfo.inquirer.net/1973619/911-hotline-in-the-philippines-hounded-by-prank-calls/amp)).
- In July 2025 the DILG asked LGUs to pass ordinances that penalise prank
  callers
  ([Manila Bulletin](https://mb.com.ph/2025/07/17/dilg-urges-lgus-impose-stiff-sanctions-on-911-prank-callers),
  [GMA](https://www.gmanetwork.com/news/topstories/nation/952912/dilg-remulla-lgu-ordinances-vs-911-prank-callers/story)).
- In September 2025 the Interior Secretary announced "one strike": a number
  that makes a prank call is flagged and put last in the queue
  ([Inquirer](https://newsinfo.inquirer.net/?p=2108555)). The DILG later
  credited a drop in prank calls to the upgraded system, which includes an
  "active caller directory" that puts repeat prank callers lower in the queue
  ([Manila Bulletin, Oct 2025](https://mb.com.ph/2025/10/23/dilg-unified-prank-calls-nearly-wiped-out-down-to-17-this-year)).
  A June 2026 PNP report said three prank calls may cost a caller access to
  the hotline
  ([Daily Tribune](https://tribune.net.ph/2026/06/05/pnp-warns-against-prank-calls-as-unified-911-expands-nationwide)).
  We found no written national policy, and a proposed Anti-Prank Calls Act
  has not been confirmed as law
  ([Senate bill text](https://legacy.senate.gov.ph/lisdata/3270629569!.pdf)).

**What this means for One Vizcaya.** The national 911 policy deprioritises and
can cut off prank callers. **One Vizcaya deliberately does not.** An SOS here
comes from a signed-in resident and carries their live location, and a
closure can be wrong: a child may have pressed it, or a real emergency may
have ended before help arrived. So we follow the call-back and
"person first" practice. Staff see the history, call back first, and treat
the SOS as real if they can't reach the resident. Deterrence comes from a
clear warning and, if misuse repeats, a human follow-up. It never comes from
the app holding an SOS back.

## What was built

| Part | What it does |
|---|---|
| Close dialog (Live Emergencies) | Staff pick **Resolved**, **False alarm** or **Misuse**. The SOS gets status `resolved` plus `closureReason`, `closedBy` and `closedAt`. |
| Resident's record, `sos_history/{uid}` | Written **only by the server** (`onSosAlertUpdated`). Holds `falseAlarmCount`, `abuseCount`, `lastFalseAlarmAt`, `lastAbuseAt` and `lastSosId`. If staff change a closure reason, the count moves with it, and a retried trigger is counted once. No client can write it, not even a super admin (it is a server-only collection in `firestore.rules`). Kept 24 months after the resident's last SOS event, then deleted (see Retention below). |
| The resident's next SOS | `onSosAlertCreated` copies the record onto the new SOS as `priorClosures`. The card on Live Emergencies shows "Earlier SOS from this resident: 2 closed as false alarms (last Nov 3, 2026)". **The SOS is still sent to responders at once, as usual.** |
| Flag | From the **second misuse closure** (`REPEAT_MISUSE = 2` in `apps/functions/lib/sos.js`), the next SOS is flagged "2 earlier SOS closed as misuse. Call back first to check; if you can't reach them, treat it as real." False alarms alone never flag. Misuse counted on the profile before this change still flags. |
| List order | A flagged SOS keeps its place (newest first) and its normal red or orange card. It used to be greyed and moved to the bottom, which could delay help. |
| Push to the resident | Says how the SOS ended (texts below), plus a data part (`type: sos_closed`, `sosId`, `closureReason`) for the app. |
| Audit Log | `sos_opened` when an SOS starts (with the flag, if any). `sos_closed` records who closed it, when, the reason and the resident's counts after the closure. |
| Not built, on purpose | No limit, cooldown, block, delay or lower priority for any SOS, and no automatic penalty or report to anyone. A follow-up with a resident who repeatedly misuses SOS (for example the MDRRMO talking to the household) is a staff decision made from the flag. |

## Messages (draft for the lead's review)

These are the notification texts the resident's phone shows when staff close
their SOS. They are defined in `NOTICES` in `apps/functions/lib/sos.js`; edit
them there.

| Closed as | Title | Text |
|---|---|---|
| Resolved | Emergency resolved | Your emergency has been marked resolved. If you still need help, call 911 or press SOS again. |
| False alarm | SOS closed: false alarm | Responders closed this SOS as a false alarm. That's okay, accidental presses happen. To cancel an SOS yourself, tap "I'm safe now". If you need help, call 911 or press SOS again. |
| Misuse (first time) | SOS closed: for emergencies only | Responders found no emergency and closed this SOS as misuse. An SOS without an emergency delays help for others and may be reported to your LGU. SOS is never blocked: in a real emergency, call 911 or press SOS. |
| Misuse (second time or more) | SOS closed: for emergencies only | Responders closed another SOS from you as misuse. An SOS without an emergency delays help for others, and your LGU may contact you about it. SOS is never blocked: in a real emergency, call 911 or press SOS. |

How the texts were written:

- **False alarm.** Calm, with no blame. It says that accidental presses
  happen, names the app's own cancel button ("I'm safe now"), and keeps the
  way back to help.
- **Misuse.** Clear but respectful. It says what misuse costs other people,
  says what may happen (the LGU may be told, or may get in touch), and says
  plainly that SOS stays available. The warning only gets firmer on a repeat;
  the app never escalates to a penalty by itself.
- **Every text** ends with how to get help now (call 911 or press SOS),
  because a closure can be a mistake.

**Languages.** The push goes out in **English only**. The app keeps the
chosen language on the phone (SharedPreferences) and never sends it to the
server, so the server can't choose Tagalog or Ilocano. When the app shows
these messages itself (mobile round, below), they belong in
`lib/core/l10n/app_strings.dart` in EN, TL and IL, listed in
`docs/2-fill-in/translation-review.md` for native-speaker review. Another
option: the app saves the chosen language on the profile and the server sends
the push in that language.

## App-side changes still needed (mobile round)

The resident's app was not changed in this round.

1. **Listen to the SOS document.** The active SOS screen should watch its
   `sos_alerts` document (`SosService.watch`). When the status becomes
   `resolved` or `cancelled`, run the same teardown as "I'm safe now":
   stop location updates, cancel the listener, clear the active-SOS state and
   leave the screen.
2. **Show the closure message in the app**, with the reason from
   `closureReason` (the texts above, in EN, TL and IL), and keep a visible
   **Call 911 / Call PDRRMO** button on it.
3. **Handle the `sos_closed` data message** (`type`, `sosId`,
   `closureReason`) in `notification_service.dart`, in the foreground and in
   the background, so location sharing stops even when the app isn't open.
4. **Check again on start or resume.** If local state says an SOS is active,
   re-read the document. If it is closed, tear down instead of reopening the
   SOS screen.
5. **Stop the location service when a write is rejected.** Once an SOS is
   closed, `firestore.rules` reject the resident's location writes
   (`permission-denied`). Today `_pushLocation` only logs the error; it should
   stop tracking.
6. **Mobile admin app.** `sos_alerts_screen.dart` should show `priorClosures`
   the same way as the website. It still sorts flagged SOS to the bottom; it
   should keep them in order, and its flag text should say "call back first;
   if you can't reach them, treat it as real". Its close (`resolveWith`) should also write
   `closureReason`, `closedBy` and `closedAt`. Its older close is still
   accepted and read correctly.
7. **Make accidental presses rarer.** The app already asks "Send Emergency
   SOS?" before sending. Consider making "I'm safe now" easier to find on the
   active screen, and stating on that screen that ending an SOS sent by
   mistake is fine.

## Points for the lead

- **Threshold.** Should the flag and the firmer message start at the second
  misuse closure (`REPEAT_MISUSE = 2`), or later?
- **Wording.** Do you want "may be reported to your LGU" and "your LGU may
  contact you", or other words?
- **Retention (period to confirm).** `sos_history` is kept **24 months after
  the resident's last SOS event** (sending an SOS or a false-alarm/misuse
  closure; project lead, round 2), also after the account is deleted, and then
  the daily job `deleteExpiredSosHistory` deletes it. Each write sets
  `expireAt`; the period is `HISTORY_KEEP_MONTHS` in `apps/functions/lib/sos.js`.
  The SOS alerts themselves follow the report retention policy. A new account
  starts with an empty record. **Please confirm the 24 months.**
- **Seeing one's own record.** Today only the server (and a super admin
  reading the database) can see `sos_history`. A resident can ask for it
  through a Data Privacy access request.
