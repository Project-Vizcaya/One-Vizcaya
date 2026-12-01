# Translation review — safety copy (P1, PDRRMO §11)

**Status: awaiting a native speaker.** These strings were written by the
development team, not by native Tagalog or Ilocano speakers. Because they tell
residents what to do in an emergency, they must be checked before any pilot.

**How to review:** for each row, read the English source and the current
translation. If it is correct and natural, tick **OK**. If not, write the
corrected text in **Correction**. Plain, everyday wording is better than formal
wording — the reader may be frightened or in a hurry.

Please confirm in particular that each translation keeps all three points of the
English: (1) One Vizcaya does **not replace** 911 / the PDRRMO hotline / radio /
barangay officials, (2) in a real emergency **still call them**, (3) a report
**does not guarantee an immediate response**.

Reviewer name: ____________________  Date: __________

---

## A. Already translated — needs checking

Shown on the **Report a Problem** screen, inside the submission card, above the
Submit button. Source: `apps/mobile/lib/core/l10n/app_strings.dart`.

### A1. `notReplacementTitle` (heading of the notice)

| Language | Current text | OK | Correction |
|---|---|:-:|---|
| English (source) | This is an additional channel | — | — |
| Tagalog | Karagdagang paraan lamang ito | ☐ | |
| Ilocano | Kanayonan a pamay-an laeng daytoy | ☐ | |

### A2. `notReplacementBody` (body of the notice)

| Language | Current text | OK | Correction |
|---|---|:-:|---|
| English (source) | One Vizcaya does not replace 911, the PDRRMO hotline, radio, or your barangay officials. In a real emergency, still call them — a report here does not guarantee an immediate response. | — | — |
| Tagalog | Hindi kapalit ang One Vizcaya ng 911, ng PDRRMO hotline, ng radyo, o ng mga opisyal ng barangay. Sa tunay na emergency, tumawag pa rin sa kanila — hindi garantisado ang agarang tugon sa ulat dito. | ☐ | |
| Ilocano | Saan a kasukat ti One Vizcaya ti 911, ti PDRRMO hotline, ti radio wenno dagiti opisyal ti barangay. Iti pudno nga emergency, awagan latta ida — saan a garantisado ti dagus a sungbat ti report ditoy. | ☐ | |

> The Ilocano was the least certain of all. Please check it closely.

### A3. `navReport` (bottom navigation tab label — keep it to one short word)

Added on the experimental UI branch. Shown under the camera icon in the
home screen's bottom bar; it opens Report a Problem.

| Language | Current text | OK | Correction |
|---|---|:-:|---|
| English (source) | Report | — | — |
| Tagalog | Mag-ulat | ☐ | |
| Ilocano | Ireport | ☐ | |

### A4. `sosNotACall` (SOS screen — shown while an emergency beacon is active)

Safety-critical: read under stress. It must keep both points of the English:
(1) the alert shares location but **is not a phone call**, (2) **also call**
the PDRRMO hotline or 911 if able.

| Language | Current text | OK | Correction |
|---|---|:-:|---|
| English (source) | This alert shares your location but is not a phone call. If you can, also call the PDRRMO hotline or 911. | — | — |
| Tagalog | Ibinabahagi ng alertong ito ang iyong lokasyon pero hindi ito tawag sa telepono. Kung kaya mo, tumawag din sa PDRRMO hotline o sa 911. | ☐ | |
| Ilocano | Ibingay daytoy nga alerto ti lokasionmo ngem saan nga awag iti telepono. No kabaelam, umawag met iti PDRRMO hotline wenno iti 911. | ☐ | |

### A5. `broadcastAlert` / `broadcastAlertUrgent` (inbox — label above a re-opened alert)

Shown when a resident taps an alert in their notifications inbox. Keep it short.

| Language | Current text | OK | Correction |
|---|---|:-:|---|
| English (source) | Alert · Urgent alert | — | — |
| Tagalog | Alerto · Apurahang alerto | ☐ | |
| Ilocano | Alerto · Apuraen nga alerto | ☐ | |

> Both "urgent" translations were written by the developers and are uncertain.

### A6. Proxy reporting (Report screen — filing for someone else)

Shown when a resident or official files a report for a person without a phone.

| Key | English (source) | Tagalog | Ilocano | OK | Correction |
|---|---|---|---|:-:|---|
| `proxyToggle` | I'm filing this for someone else | Iniuulat ko ito para sa ibang tao | Ireportko daytoy para iti sabali a tao | ☐ | |
| `proxyHint` | For a resident without a phone. Ask their permission first. Updates on this report will come to you. | Para sa residenteng walang telepono. Humingi muna ng pahintulot sa kanila. Sa iyo darating ang mga update sa ulat na ito. | Para iti residente nga awan ti teleponona. Dumawat pay ti pammalubos kadakuada. Kenka umay dagiti update daytoy a report. | ☐ | |
| `proxyName` | Their full name | Buong pangalan nila | Naan-anay a naganda | ☐ | |
| `proxyContact` | How to reach them (optional) | Paano sila makakausap (opsyonal) | Kasano a makontak ida (saan a nasken) | ☐ | |
| `proxyRelationship` | Your relationship to them (optional) | Kaugnayan mo sa kanila (opsyonal) | Relasionmo kadakuada (saan a nasken) | ☐ | |
| `proxyNotAllowed` | Only officials and residents with certified residency can file for someone else. | Ang mga opisyal at residenteng may sertipikadong paninirahan lamang ang maaaring mag-ulat para sa iba. | Dagiti opisyal ken residente nga addaan sertipikado a panagnaed laeng ti mabalin nga agreport para iti sabali. | ☐ | |

### A7. Recent earthquakes (Emergency Contacts screen)

| Key | English (source) | Tagalog | Ilocano | OK | Correction |
|---|---|---|---|:-:|---|
| `recentQuakes` | Recent earthquakes near Nueva Vizcaya | Mga kamakailang lindol malapit sa Nueva Vizcaya | Dagiti kabarbaro a gingined iti asideg ti Nueva Vizcaya | ☐ | |
| `kmFromProvince` | km from the province | km mula sa probinsya | km manipud iti probinsia | ☐ | |
| `quakeSourceNote` | PHIVOLCS is the official source for Philippine earthquakes. USGS readings are international and shown only when PHIVOLCS has no report. | Ang PHIVOLCS ang opisyal na pinagmumulan ng impormasyon sa lindol sa Pilipinas. Ang USGS ay pandaigdigan at ipinapakita lamang kung walang ulat ang PHIVOLCS. | Ti PHIVOLCS ti opisial a pagtaudan ti impormasion maipapan iti gingined ditoy Filipinas. Ti USGS ket internasional ken maipakita laeng no awan ti report ti PHIVOLCS. | ☐ | |

### A8. Official hazard links, ZIP code, DPWH flood control (Emergency Contacts, town info sheet)

| Key | English (source) | Tagalog | Ilocano | OK | Correction |
|---|---|---|---|:-:|---|
| `officialHazardServices` | Official hazard services | Mga opisyal na serbisyo sa panganib | Dagiti opisial a serbisio maipapan iti peggad | ☐ | |
| `floodControlTitle` | Flood-control projects (DPWH) | Mga proyektong flood control (DPWH) | Dagiti proyekto a flood control (DPWH) | ☐ | |
| `floodControlNote` | From DPWH records as published in August 2025, through BetterGov.ph. Amounts are contract costs. Ask your DPWH district office or barangay for updates. | Mula sa mga rekord ng DPWH na inilathala noong Agosto 2025, sa pamamagitan ng BetterGov.ph. Ang mga halaga ay halaga ng kontrata. Magtanong sa inyong DPWH district office o barangay para sa mga update. | Manipud kadagiti rekord ti DPWH a naipablaak idi Agosto 2025, babaen ti BetterGov.ph. Dagiti bilang ket gatad ti kontrata. Damagenyo iti DPWH district office wenno barangay para kadagiti update. | ☐ | |
| `floodControlNone` | No DPWH flood-control projects recorded for this town in 2021–2024. | Walang naitalang proyektong flood control ng DPWH sa bayang ito noong 2021–2024. | Awan ti nairekord a proyekto a flood control ti DPWH iti daytoy nga ili idi 2021–2024. | ☐ | |
| `contractor` / `started` / `completed` | Contractor / Started / Completed | Kontratista / Sinimulan / Natapos | Kontratista / Nangrugi / Nalpas | ☐ | |

### A9. Call first, PDRRMO response (Report a Problem, report card)

| Key | English (source) | Tagalog | Ilocano | OK | Correction |
|---|---|---|---|:-:|---|
| `callFirstTitle` | Emergency? Call first. | Emergency? Tumawag muna. | Emergency? Umuna ti agtawag. | ☐ | |
| `callFirstBody` | If a life or property is in danger right now, call. You can report here afterwards. | Kung may buhay o ari-ariang nasa panganib ngayon, tumawag. Maaari kang mag-ulat dito pagkatapos. | No adda biag wenno sanikua a peligro ita, agtawag. Mabalinmo ti agreport ditoy kalpasanna. | ☐ | |
| `callPdrrmo / call911` | Call PDRRMO / Call 911 | Tawagan ang PDRRMO / Tumawag sa 911 | Tawagan ti PDRRMO / Tawagan ti 911 | ☐ | |
| `hubTitle` | PDRRMO response | Tugon ng PDRRMO | Sungbat ti PDRRMO | ☐ | |
| `hubStage_*` | Received / Validated / Responder assigned / On the way / On scene / Completed | Natanggap / Napatunayan / May nakatalagang responder / Papunta na / Nasa lugar na / Tapos na | Naawat / Napaneknekan / Adda naitudingan a responder / Agturturong / Adda iti lugar / Nalpasen | ☐ | |
| `hubEta / hubEtaSoon` | About {lo} to {hi} minutes / Less than 5 minutes | Mga {lo} hanggang {hi} minuto / Wala pang 5 minuto | Agarup {lo} agingga {hi} a minuto / Kurang a 5 a minuto | ☐ | |
| `hubAgency` | Responding agency | Tumutugong ahensya | Ahensia a sumungbat | ☐ | |
| `hubPrivacyNote` | For the responders' safety, their exact location is not shown. | Para sa kaligtasan ng mga responder, hindi ipinapakita ang eksaktong lokasyon nila. | Para iti talged dagiti responder, saan a maipakita ti eksakto a lokasionda. | ☐ | |

### A10. Announcement card labels (home screen)

| Key | English (source) | Tagalog | Ilocano | OK | Correction |
|---|---|---|---|:-:|---|
| `annNew` | NEW | BAGO | BARO | ☐ | |
| `annOfficial` | OFFICIAL ANNOUNCEMENT | OPISYAL NA ANUNSYO | OPISIAL NGA ANUNSYO | ☐ | |
| `annProvincial` | PROVINCIAL ANNOUNCEMENT | ANUNSYO NG LALAWIGAN | ANUNSYO TI PROBINSIA | ☐ | |

### A11. Delete account (Settings) — reports are kept as archived LGU records

| Key | English (source) | Tagalog | Ilocano | OK | Correction |
|---|---|---|---|:-:|---|
| `deleteAccountSubtitle` | Delete your profile and sign-in | Burahin ang iyong profile at pag-sign in | Ikkaten ti profile ken panag-sign in mo | ☐ | |
| `deleteItem1` | Your profile and contact information | Ang iyong profile at impormasyon sa pakikipag-ugnayan | Ti profile ken impormasyon mo | ☐ | |
| `deleteItem2` | Your sign-in to One Vizcaya | Ang iyong pag-sign in sa One Vizcaya | Ti panag-sign in mo iti One Vizcaya | ☐ | |
| `deleteKeptTitle` | Your reports are kept | Mananatili ang iyong mga ulat | Maidulin dagiti report mo | ☐ | |
| `deleteKeptBody` | Reports you sent, with their photos and your name, stay with your LGU as archived official records. They are deleted 24 months after they were filed. | Ang mga ulat na ipinadala mo, kasama ang mga larawan at iyong pangalan, ay mananatili sa iyong LGU bilang naka-archive na opisyal na rekord. Buburahin ang mga ito 24 na buwan matapos maipadala. | Dagiti report nga impatulodmo, agraman dagiti ladawan ken ti naganmo, ket agtalinaed iti LGU-m kas naka-archive nga opisial a rekord. Maikkatto dagitoy 24 a bulan kalpasan ti pannakaipatulodda. | ☐ | |
| `deletingReports` | Archiving your reports... | Ina-archive ang iyong mga ulat... | Mai-archive dagiti report mo... | ☐ | |
| `accountDeleted` | Your account has been deleted. Your reports are kept as archived LGU records. | Nabura na ang iyong account. Ang iyong mga ulat ay naka-archive bilang rekord ng LGU. | Naikkaten ti account mo. Dagiti report mo ket naka-archive kas rekord ti LGU. | ☐ | |

---

## B. English only — needs translating

These citizen-facing messages were added in the PDRRMO work and currently
appear **in English regardless of the app's language setting**. Please provide
Tagalog and Ilocano. (Once supplied, the developers will move them into
`app_strings.dart`.)

| # | Where it appears | English (source) | Tagalog | Ilocano |
|---|---|---|---|---|
| B1 | My Reports — a report the LGU closed without action (heading) | Closed without action: *[reason category]* | | |
| B2 | My Reports — same (body) | The LGU reviewed this report and closed it without action. If you believe this is a mistake, contact your LGU or file a new report with more detail. | | |
| B3 | Reason categories shown in B1 | False report · Duplicate · Incomplete · Could not be verified | | |
| B4 | Report screen — the connection dropped while sending (title) | Saved — will send automatically | | |
| B5 | Same (body) | The connection dropped before your report could be sent. It is saved on this phone and will be sent automatically when you are back online. In an emergency, call 911 or the PDRRMO hotline. | | |
| B6 | Report screen — saved while offline (short message) | Report saved. It will be sent automatically when you're back online. | | |
| B7 | Notification when a saved report is delivered | Your saved report was sent. · *N* saved reports were sent. | | |
| B8 | Home screen banner | *N* report(s) saved — will be sent automatically when online | | |
| B9 | Push notification when a report is closed without action | *[Category]* was closed without action (*[reason category]*). If you believe this is a mistake, contact your LGU. | | |

The PAGASA weather section is also English-only. Its wording mirrors PAGASA's
own English publications, so translating it is lower priority, but the
coverage line should be translated:

| # | Where it appears | English (source) | Tagalog | Ilocano |
|---|---|---|---|---|
| B10 | Weather screen, PAGASA section | Provincial forecast covering Nueva Vizcaya. It is not a reading from a weather station in *[town]*. | | |
| B11 | Weather screen, when PAGASA data cannot be loaded | Official PAGASA data is temporarily unavailable. | | |

## C. Post Maker caption phrases (web console)

Fixed phrases the console adds to social media captions. Source:
`apps/web/src/lib/postCaption.ts`.

| Key | English (source) | Tagalog | Ilocano | OK | Correction |
|---|---|---|---|:-:|---|
| C1 `details` | For details, contact | Para sa detalye, makipag-ugnayan sa | Para kadagiti detalye, kontaken ti | ☐ | |
| C2 `hotline` | In an emergency, call | Sa emergency, tumawag sa | No adda emergency, tawagan ti | ☐ | |
| C3 `share` | Please share with your family and neighbours. | Pakibahagi sa inyong pamilya at mga kapitbahay. | Pangngaasiyo ta ibingayyo iti pamiliayo ken kaarrubayo. | ☐ | |
| C4 `source` | Source | Pinagmulan | Naggapuan | ☐ | |

---

## D. Sign-in, setup and Privacy Policy summary (mobile app)

Added with the mobile sign-in fixes (app review items 7–37): the sign-in
screen, the code screen, the help sheet, setup and the Privacy Policy screen
can now be switched to Tagalog or Ilocano before reaching Home. Source: the
block marked "Sign-in and setup" in `apps/mobile/lib/core/l10n/app_strings.dart`
(one block per language; the developers will copy corrections there).

Written by the development team, not by native speakers. Keep the wording
plain and short: many readers will be on a small phone with a weak signal.
Words in quotes, such as "Ipadala ang code" or "Tapusin ang Setup", are button
names and must match the button they point to. `{phone}`, `{code}` and `{s}`
are filled in by the app: keep them as they are.

### D1. Sign-in screen

Shown on the first screen (mobile number) and its language switch.

| Key | English (source) | Tagalog | Ilocano | OK | Correction |
|---|---|---|---|:-:|---|
| `loginPhoneRequired` | Enter your mobile number. | Ilagay ang iyong mobile number. | Isuratmo ti mobile number-mo. | ☐ | |
| `loginPhoneInvalid` | Enter a Philippine mobile number, like 0917 123 4567 or +63 917 123 4567. | Maglagay ng mobile number sa Pilipinas, tulad ng 0917 123 4567 o +63 917 123 4567. | Isurat ti mobile number ditoy Filipinas, kas iti 0917 123 4567 wenno +63 917 123 4567. | ☐ | |
| `signInTryAgain` | Try again | Subukang muli | Padasen manen | ☐ | |
| `loginSendingCode` | Sending code… | Ipinapadala ang code… | Ipatpatulod ti code… | ☐ | |
| `loginSlow` | This is taking longer than usual. Check your signal, then try again. | Mas matagal ito kaysa karaniwan. Suriin ang iyong signal, saka subukang muli. | Nabaybayag daytoy ngem iti kadawyan. Kitaem ti signal-mo, sa padasem manen. | ☐ | |
| `loginHelp` | Help | Tulong | Tulong | ☐ | |
| `loginNeedHelp` | Need help signing in? | Kailangan ng tulong sa pag-sign in? | Kasapulam ti tulong iti panag-sign in? | ☐ | |
| `loginSendCode` | Send code | Ipadala ang code | Ipatulod ti code | ☐ | |
| `loginPhoneHelper` | We'll text a 6-digit code to this number. | Padadalhan namin ng 6 na numerong code ang numerong ito sa pamamagitan ng SMS. | Ipatulodmi ti 6 a numero a code iti daytoy a numero babaen ti SMS. | ☐ | |
| `languageChoose` | Language | Wika | Pagsasao | ☐ | |
| `loginSubtitle` | Connecting you to your municipality | Ikinokonekta ka sa iyong munisipalidad | Ikonektaka iti munisipalidadmo | ☐ | |
| `loginPhoneLabel` | Mobile number | Numero ng mobile | Numero ti mobile | ☐ | |

### D2. Sign-in error messages

Shown in a box under the field when sign-in fails. Each must keep its next step (wait, check the number, call 911 / PDRRMO, contact the MDRRMO).

| Key | English (source) | Tagalog | Ilocano | OK | Correction |
|---|---|---|---|:-:|---|
| `authErrInvalidPhone` | That number doesn't look right. Check it and enter your mobile number, like 0917 123 4567. | Mukhang mali ang numerong ito. Suriin ito at ilagay ang iyong mobile number, tulad ng 0917 123 4567. | Kasla saan a husto daytoy a numero. Kitaem ken isuratmo ti mobile number-mo, kas iti 0917 123 4567. | ☐ | |
| `authErrTooManyRequests` | Too many tries from this phone, so sign-in is paused for your security. Wait a few hours (up to 24), then try again. In an emergency, call 911 or the PDRRMO hotline. | Masyadong maraming subok mula sa teleponong ito, kaya pansamantalang itinigil ang pag-sign in para sa iyong seguridad. Maghintay ng ilang oras (hanggang 24), saka subukang muli. Kung emergency, tumawag sa 911 o sa PDRRMO hotline. | Adu unay ti panagpadas manipud iti daytoy a telepono, isu a naisardeng pay ti panag-sign in para iti seguridadmo. Aguraymo iti sumagmamano nga oras (agingga iti 24), sa padasem manen. No adda emergency, tawagam ti 911 wenno ti PDRRMO hotline. | ☐ | |
| `authErrQuota` | We can't send sign-in codes right now because today's limit was reached. Please try again later. In an emergency, call 911 or the PDRRMO hotline. | Hindi kami makapagpadala ng sign-in code ngayon dahil naabot na ang limitasyon para sa araw na ito. Subukang muli mamaya. Kung emergency, tumawag sa 911 o sa PDRRMO hotline. | Saankami a makaipatulod iti sign-in code ita gapu ta naabot ti limitasion para iti daytoy nga aldaw. Padasem manen no madamdama. No adda emergency, tawagam ti 911 wenno ti PDRRMO hotline. | ☐ | |
| `authErrWrongCode` | That code isn't right. Check the 6 digits in the SMS and enter them again. | Mali ang code na iyan. Tingnan ang 6 na numero sa SMS at ilagay itong muli. | Saan a husto dayta a code. Kitaem ti 6 a numero iti SMS ken isuratmo manen. | ☐ | |
| `authErrMissingCode` | Enter the 6-digit code from the SMS. | Ilagay ang 6 na numerong code mula sa SMS. | Isuratmo ti 6 a numero a code manipud iti SMS. | ☐ | |
| `authErrCodeExpired` | This code has expired. Tap "Resend code" to get a new one. | Expired na ang code na ito. I-tap ang "Ipadala muli ang code" para makakuha ng bago. | Nag-expire daytoy a code. I-tap ti "Ipatulod manen ti code" tapno makaalaka iti baro. | ☐ | |
| `authErrNetwork` | No internet connection, or the signal is too weak. Move to a place with better signal and try again. | Walang internet, o masyadong mahina ang signal. Lumipat sa lugar na may mas malakas na signal at subukang muli. | Awan ti internet, wenno nakapuy unay ti signal. Umakarka iti lugar a napigpigsa ti signal sa padasem manen. | ☐ | |
| `authErrUserDisabled` | This number belonged to a deleted One Vizcaya account and can't be used to sign up again for now. If this is a mistake, contact your MDRRMO. | Ang numerong ito ay ginamit sa isang One Vizcaya account na binura na, kaya hindi pa ito magagamit para mag-sign up muli sa ngayon. Kung pagkakamali ito, makipag-ugnayan sa inyong MDRRMO. | Daytoy a numero ket naaramat iti One Vizcaya account a naikkaten, isu a saan pay a mausar a pagsign-up manen ita. No biddut daytoy, kontakem ti MDRRMO-yo. | ☐ | |
| `authErrAppCheck` | This phone didn't pass the sign-in security check. Check your internet connection and try again. If it keeps happening, update Google Play services or contact your MDRRMO. | Hindi pumasa ang teleponong ito sa security check ng pag-sign in. Suriin ang iyong internet at subukang muli. Kung paulit-ulit itong nangyayari, i-update ang Google Play services o makipag-ugnayan sa inyong MDRRMO. | Saan a nakapasar daytoy a telepono iti security check ti panag-sign in. Kitaem ti internet-mo sa padasem manen. No agtultuloy daytoy, i-update ti Google Play services wenno kontakem ti MDRRMO-yo. | ☐ | |
| `authErrUnknown` | Something went wrong while signing in. Please try again. If it keeps happening, contact your MDRRMO. | Nagkaproblema sa pag-sign in. Pakisubukang muli. Kung paulit-ulit itong nangyayari, makipag-ugnayan sa inyong MDRRMO. | Adda problema iti panag-sign in. Pangngaasim ta padasem manen. No agtultuloy daytoy, kontakem ti MDRRMO-yo. | ☐ | |
| `authErrorSupportCode` | Code for support: {code} | Code para sa suporta: {code} | Code para iti suporta: {code} | ☐ | |

### D3. Code screen

The screen where the resident types the 6-digit SMS code.

| Key | English (source) | Tagalog | Ilocano | OK | Correction |
|---|---|---|---|:-:|---|
| `otpLabel` | 6-digit code | 6 na numerong code | 6 a numero a code | ☐ | |
| `otpResend` | Resend code | Ipadala muli ang code | Ipatulod manen ti code | ☐ | |
| `otpResendIn` | Resend code in {s} s | Ipadala muli sa loob ng {s} s | Ipatulod manen kalpasan ti {s} s | ☐ | |
| `otpResent` | A new code was sent. | Naipadala na ang bagong code. | Naipatuloden ti baro a code. | ☐ | |
| `otpChecking` | Checking the code… | Sinusuri ang code… | Kitkitaen ti code… | ☐ | |
| `otpSlow` | Still checking. Your signal may be weak. | Sinusuri pa rin. Maaaring mahina ang iyong signal. | Kitkitaen pay laeng. Mabalin a nakapuy ti signal-mo. | ☐ | |
| `otpAppBar` | Verification | Beripikasyon | Beripikasion | ☐ | |
| `otpHeading` | Enter the verification code | Ilagay ang verification code | Isuratmo ti verification code | ☐ | |
| `otpSentTo` | We sent a 6-digit code by SMS to {phone}. | Nagpadala kami ng 6 na numerong code sa SMS sa {phone}. | Nangipatulodkami iti 6 a numero a code babaen ti SMS iti {phone}. | ☐ | |
| `otpVerify` | Verify & Sign In | I-verify at Mag-sign in | I-verify ken Ag-sign in | ☐ | |

### D4. Help sheet

Opened by "Help" on the sign-in screen.

| Key | English (source) | Tagalog | Ilocano | OK | Correction |
|---|---|---|---|:-:|---|
| `helpTitle` | Help with signing in | Tulong sa pag-sign in | Tulong iti panag-sign in | ☐ | |
| `helpHowTitle` | How sign-in works | Paano mag-sign in | Kasano ti agsign in | ☐ | |
| `helpHowBody` | Enter your mobile number and tap "Send code". We'll text you a 6-digit code. Type it in, or let your phone fill it in, to sign in. There's no password. | Ilagay ang iyong mobile number at i-tap ang "Ipadala ang code". Padadalhan ka namin ng 6 na numerong code sa SMS. I-type ito, o hayaang kusang ilagay ng iyong telepono, para makapag-sign in. Walang password. | Isuratmo ti mobile number-mo sa i-tap ti "Ipatulod ti code". Ipatulodmi kenka ti 6 a numero a code babaen ti SMS. I-type-mo, wenno bay-am a ti teleponom ti mangikabil, tapno makasign in-ka. Awan ti password. | ☐ | |
| `helpNoSmsTitle` | No SMS yet? | Wala pang SMS? | Awan pay ti SMS? | ☐ | |
| `helpNoSmsBody` | • Wait a minute. Texts can be slow when the signal is weak.<br>• Check that the number is right and that its SIM is in this phone.<br>• Turn off airplane mode and make sure you have signal.<br>• After 60 seconds you can tap "Resend code". Many tries in a row can pause sign-in for up to 24 hours. | • Maghintay nang isang minuto. Maaaring matagal dumating ang text kapag mahina ang signal.<br>• Tiyaking tama ang numero at nasa teleponong ito ang SIM nito.<br>• I-off ang airplane mode at tiyaking may signal ka.<br>• Pagkalipas ng 60 segundo, maaari mong i-tap ang "Ipadala muli ang code". Kapag maraming sunod-sunod na subok, maaaring maitigil ang pag-sign in nang hanggang 24 na oras. | • Aguray iti maysa a minuto. Mabalin a nabayag a dumteng ti text no nakapuy ti signal.<br>• Siguraduem a husto ti numero ken adda ti SIM-na iti daytoy a telepono.<br>• I-off ti airplane mode ken siguraduem nga adda signal-mo.<br>• Kalpasan ti 60 a segundo, mabalinmo nga i-tap ti "Ipatulod manen ti code". No adu ti agsasaruno a panagpadas, mabalin a maisardeng ti panag-sign in agingga iti 24 nga oras. | ☐ | |
| `helpEmergencyTitle` | In an emergency | Kung may emergency | No adda emergency | ☐ | |
| `helpEmergencyBody` | Don't wait to sign in. Call 911 or the PDRRMO hotline. | Huwag nang hintaying makapag-sign in. Tumawag sa 911 o sa PDRRMO hotline. | Dika urayen ti panag-sign in. Tawagam ti 911 wenno ti PDRRMO hotline. | ☐ | |

### D5. Account check

Shown while the app checks the account, and when the profile can't be loaded on a weak signal.

| Key | English (source) | Tagalog | Ilocano | OK | Correction |
|---|---|---|---|:-:|---|
| `gateOfflineTitle` | We couldn't load your profile | Hindi ma-load ang iyong profile | Saan a maluganan ti profile-mo | ☐ | |
| `gateOfflineBody` | The signal is weak or you're offline. You're still signed in, so you won't need a new code. Try again when you have signal. | Mahina ang signal o offline ka. Naka-sign in ka pa rin, kaya hindi mo na kailangan ng bagong code. Subukang muli kapag may signal na. | Nakapuy ti signal wenno offline-ka. Naka-sign in-ka latta, isu a saanmo a kasapulan ti baro a code. Padasem manen no adda signal. | ☐ | |
| `gateEmergency` | In an emergency, call 911 or the PDRRMO hotline. | Kung emergency, tumawag sa 911 o sa PDRRMO hotline. | No adda emergency, tawagan ti 911 wenno ti PDRRMO hotline. | ☐ | |
| `gateChecking` | Checking your account… | Sinusuri ang iyong account… | Kitkitaen ti account-mo… | ☐ | |

### D6. Setup screen

The first-time profile screen (name, municipality, location, consent). The location and consent texts are also privacy wording: please have them checked for meaning, not only language.

| Key | English (source) | Tagalog | Ilocano | OK | Correction |
|---|---|---|---|:-:|---|
| `setupGettingLocation` | Getting your location… | Kinukuha ang iyong lokasyon… | Al-alaen ti lokasionmo… | ☐ | |
| `setupSkipLocation` | Skip location | Laktawan ang lokasyon | Lusoten ti lokasion | ☐ | |
| `setupNoLocation` | We didn't get your location, so your residency isn't verified yet. You can verify it later in Settings with a barangay certificate. | Hindi nakuha ang iyong lokasyon, kaya hindi pa beripikado ang iyong paninirahan. Maaari mo itong i-verify mamaya sa Settings gamit ang barangay certificate. | Saan a naala ti lokasionmo, isu a saan pay a naberipika ti panagnaedmo. Mabalinmo nga i-verify no madamdama iti Settings babaen ti barangay certificate. | ☐ | |
| `setupSaving` | Saving your profile… | Sine-save ang iyong profile… | Iduldulin ti profile-mo… | ☐ | |
| `setupSavedOffline` | Your profile is saved on this phone and will be sent when the signal improves. | Naka-save ang iyong profile sa teleponong ito at maipapadala kapag lumakas ang signal. | Naidulin ti profile-mo iti daytoy a telepono ket maipatulodto no pumigsa ti signal. | ☐ | |
| `setupSaveFailed` | We couldn't save your profile. Check your signal and try again. | Hindi ma-save ang iyong profile. Suriin ang iyong signal at subukang muli. | Saan a maidulin ti profile-mo. Kitaem ti signal-mo sa padasem manen. | ☐ | |
| `setupSignedInAs` | Signed in as {phone} | Naka-sign in bilang {phone} | Naka-sign in a kas {phone} | ☐ | |
| `setupNotYourNumber` | Not your number? Sign out | Hindi mo ito numero? Mag-sign out | Saan a numeromo? Ag-sign out | ☐ | |
| `setupConsent` | I agree to the Privacy Policy (RA 10173). It explains how my name, number, municipality, reports and location are saved and used. | Sumasang-ayon ako sa Patakaran sa Privacy (RA 10173). Ipinapaliwanag nito kung paano sine-save at ginagamit ang aking pangalan, numero, munisipalidad, mga ulat at lokasyon. | Umanamongak iti Patakaran ti Pribadidad (RA 10173). Ilawlawagna no kasano a maidulin ken mausar ti naganko, numerok, munisipalidadko, dagiti reportko ken lokasionko. | ☐ | |
| `setupReadPolicy` | Read the Privacy Policy | Basahin ang Patakaran sa Privacy | Basaen ti Patakaran ti Pribadidad | ☐ | |
| `setupToContinue` | To continue: | Para makapagpatuloy: | Tapno makaituloyka: | ☐ | |
| `setupNeedName` | Enter your full name | Ilagay ang iyong buong pangalan | Isuratmo ti naan-anay a naganmo | ☐ | |
| `setupNeedTown` | Choose your municipality | Piliin ang iyong munisipalidad | Pilienmo ti munisipalidadmo | ☐ | |
| `setupNeedConsent` | Tick the box to agree to the Privacy Policy | Lagyan ng tsek ang kahon para pumayag sa Patakaran sa Privacy | I-tsek ti kahon tapno umanamongka iti Patakaran ti Pribadidad | ☐ | |
| `setupLocationTitle` | Check my location to verify residency | Suriin ang aking lokasyon para ma-verify ang paninirahan | Kitaen ti lokasionko tapno maberipika ti panagnaedko | ☐ | |
| `setupLocationOn` | When you tap "Complete Setup", the app checks your location once to confirm that you are in Nueva Vizcaya. The location is saved with your profile as proof of residency. Only you and authorised LGU staff can see it. | Kapag pinindot mo ang "Tapusin ang Setup", titingnan ng app ang iyong lokasyon nang isang beses para matiyak na nasa Nueva Vizcaya ka. Ise-save ang lokasyong ito sa iyong profile bilang patunay ng paninirahan. Ikaw at ang mga awtorisadong kawani ng LGU lamang ang makakakita nito. | No i-tap-mo ti "Ileppas ti Setup", kitaen ti app ti lokasionmo iti maminsan tapno masigurado nga addaka iti Nueva Vizcaya. Maidulin daytoy a lokasion iti profile-mo kas pammaneknek ti panagnaedmo. Sika ken dagiti autorisado a kakaduaan ti LGU laeng ti makakita iti daytoy. | ☐ | |
| `setupLocationOff` | Your location won't be checked or saved. Your residency stays unverified until you verify it with a barangay certificate in Settings. | Hindi titingnan o ise-save ang iyong lokasyon. Mananatiling hindi beripikado ang iyong paninirahan hanggang i-verify mo ito gamit ang barangay certificate sa Settings. | Saan a kitaen wenno idulin ti lokasionmo. Agtalinaed a saan a naberipika ti panagnaedmo agingga nga i-verify-mo daytoy babaen ti barangay certificate iti Settings. | ☐ | |
| `setupWelcome` | Welcome to One Vizcaya | Maligayang pagdating sa One Vizcaya | Naimbag a panagsangpetmo iti One Vizcaya | ☐ | |
| `setupTitle` | Set Up Your Profile | I-set up ang Iyong Profile | I-set up ti Profile-mo | ☐ | |
| `setupSubtitle` | Your name and municipality help us route your reports to the right LGU. | Sa tulong ng iyong pangalan at munisipalidad, naipapadala namin ang iyong mga ulat sa tamang LGU. | Babaen ti nagan ken munisipalidadmo, maipatulodmi dagiti reportmo iti husto nga LGU. | ☐ | |
| `setupNameLabel` | Full name * | Buong pangalan * | Naan-anay a nagan * | ☐ | |
| `setupNameHint` | e.g. Juan Dela Cruz | hal. Juan Dela Cruz | kas iti Juan Dela Cruz | ☐ | |
| `setupNameRequired` | Please enter your full name. | Pakilagay ang iyong buong pangalan. | Pangngaasim ta isuratmo ti naan-anay a naganmo. | ☐ | |
| `setupNameShort` | Your name must have at least 3 letters. | Dapat may hindi bababa sa 3 titik ang iyong pangalan. | Masapul nga addaan ti naganmo iti saan a nakurkurang ngem 3 a letra. | ☐ | |
| `setupTownLabel` | Municipality * | Munisipalidad * | Munisipalidad * | ☐ | |
| `setupTownRequired` | Please choose your municipality. | Pakipili ang iyong munisipalidad. | Pangngaasim ta pilienmo ti munisipalidadmo. | ☐ | |
| `setupComplete` | Complete Setup | Tapusin ang Setup | Ileppas ti Setup | ☐ | |
| `setupLater` | You can change your name and municipality later in your Profile. | Maaari mong baguhin ang iyong pangalan at munisipalidad sa ibang pagkakataon sa iyong Profile. | Mabalinmo a baliwan ti naganmo ken munisipalidadmo no madamdama iti Profile-mo. | ☐ | |

### D7. Privacy Policy screen

The title, banner, "In short" summary and section headings are translated; the full legal text stays in English under "Full text (in English)". The summary must say the same as the English: please check it closely.

| Key | English (source) | Tagalog | Ilocano | OK | Correction |
|---|---|---|---|:-:|---|
| `privacyBannerTitle` | Data Privacy Act of 2012 Compliant | Sumusunod sa Data Privacy Act of 2012 | Mayannurot iti Data Privacy Act of 2012 | ☐ | |
| `privacyBannerBody` | One Vizcaya processes your personal data in accordance with Republic Act No. 10173 (Data Privacy Act of 2012) and its Implementing Rules and Regulations. | Pinoproseso ng One Vizcaya ang iyong personal na datos alinsunod sa Republic Act No. 10173 (Data Privacy Act of 2012) at sa Implementing Rules and Regulations nito. | Iproseso ti One Vizcaya ti personal a datosmo segun iti Republic Act No. 10173 (Data Privacy Act of 2012) ken dagiti Implementing Rules and Regulations-na. | ☐ | |
| `privacySummaryTitle` | In short | Sa madaling salita | Iti ababa a sao | ☐ | |
| `privacySummary` | • We collect your name, mobile number and municipality, your reports (text, photos and location), your location when you register (you can skip this), and a code for sending you notifications.<br>• We use them to send your reports to the right LGU, to keep you updated on them, and to confirm that you live in Nueva Vizcaya.<br>• Your name and number are seen only by authorised LGU staff. Your data is never sold.<br>• If you delete your account, your profile and sign-in are removed. Your reports stay with your LGU as records and are deleted 24 months after they were filed.<br>• You can get a copy of your data, correct it, ask for it to be erased, or complain to the National Privacy Commission. Go to Settings → Location & Privacy. | • Kinokolekta namin ang iyong pangalan, mobile number at munisipalidad, ang iyong mga ulat (teksto, larawan at lokasyon), ang iyong lokasyon kapag nagrehistro ka (maaari mo itong laktawan), at isang code para mapadalhan ka ng mga notification.<br>• Ginagamit namin ang mga ito para maipadala ang iyong mga ulat sa tamang LGU, para ma-update ka tungkol sa mga ito, at para matiyak na nakatira ka sa Nueva Vizcaya.<br>• Ang mga awtorisadong kawani lamang ng LGU ang nakakakita ng iyong pangalan at numero. Hindi kailanman ibinebenta ang iyong datos.<br>• Kapag binura mo ang iyong account, mabubura ang iyong profile at pag-sign in. Mananatili sa iyong LGU ang iyong mga ulat bilang rekord, at buburahin ang mga ito 24 na buwan matapos maipadala.<br>• Maaari kang humingi ng kopya ng iyong datos, itama ito, ipabura ito, o magreklamo sa National Privacy Commission. Pumunta sa Settings → Location & Privacy. | • Urnongenmi ti naganmo, mobile number ken munisipalidadmo, dagiti reportmo (teksto, ladawan ken lokasion), ti lokasionmo no agrehistroka (mabalinmo a lusoten daytoy), ken maysa a code tapno maipatulodmi kenka dagiti notification.<br>• Usarenmi dagitoy tapno maipatulod dagiti reportmo iti husto nga LGU, tapno ipakaammomi kenka ti kasasaadda, ken tapno masigurado nga agnanaedka iti Nueva Vizcaya.<br>• Dagiti autorisado a kakaduaan ti LGU laeng ti makakita iti nagan ken numeromo. Saan a pulos nga ilako ti datosmo.<br>• No ikkatem ti accountmo, maikkat ti profile ken panag-sign in-mo. Agtalinaed dagiti reportmo iti LGU-m kas rekord, ken maikkatto dagitoy 24 a bulan kalpasan ti pannakaipatulodda.<br>• Mabalinmo ti dumawat iti kopia ti datosmo, ipasimpa daytoy, ipaikkat daytoy, wenno agreklamo iti National Privacy Commission. Mapanka iti Settings → Location & Privacy. | ☐ | |
| `privacyFullText` | Full text | Buong teksto (sa Ingles) | Naan-anay a teksto (iti Ingles) | ☐ | |
| `privacyH1` | 1. Introduction | 1. Panimula | 1. Pangrugian | ☐ | |
| `privacyH2` | 2. Data Controller | 2. Tagakontrol ng Datos | 2. Agkontrol iti Datos | ☐ | |
| `privacyH3` | 3. Data We Collect | 3. Mga Datos na Kinokolekta Namin | 3. Dagiti Datos nga Ur-urnongenmi | ☐ | |
| `privacyH4` | 4. Verified, Identified Reporting | 4. Beripikado at Kilalang Pag-uulat | 4. Naberipika ken Ammo ti Nangireport | ☐ | |
| `privacyH5` | 5. How We Use Your Data | 5. Paano Namin Ginagamit ang Iyong Datos | 5. Kasano nga Usarenmi ti Datosmo | ☐ | |
| `privacyH6` | 6. Data Sharing | 6. Pagbabahagi ng Datos | 6. Panangibingay iti Datos | ☐ | |
| `privacyH7` | 7. Data Retention & Account Deletion | 7. Pagtatago ng Datos at Pagbura ng Account | 7. Panangidulin iti Datos ken Panangikkat iti Account | ☐ | |
| `privacyH8` | 8. Your Rights under RA 10173 | 8. Ang Iyong mga Karapatan sa ilalim ng RA 10173 | 8. Dagiti Kalinteganmo babaen ti RA 10173 | ☐ | |
| `privacyH9` | 9. Security | 9. Seguridad | 9. Seguridad | ☐ | |
| `privacyH10` | 10. Children | 10. Mga Bata | 10. Ubbing | ☐ | |
| `privacyH11` | 11. Legal Basis for Processing | 11. Legal na Batayan ng Pagproseso | 11. Legal a Pagibasaran ti Panangproseso | ☐ | |
| `privacyH12` | 12. International Data Transfers | 12. Paglilipat ng Datos sa Ibang Bansa | 12. Panangiyalis iti Datos iti Sabali a Pagilian | ☐ | |
| `privacyH13` | 13. Changes to This Policy | 13. Mga Pagbabago sa Patakarang Ito | 13. Dagiti Panagbalbaliw iti Daytoy a Patakaran | ☐ | |
| `privacyContact` | Contact | Makipag-ugnayan | Kontak | ☐ | |

---

*Return the completed sheet to the development team. Tracked in issue #134.*
