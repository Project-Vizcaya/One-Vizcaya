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

### A11. Delete account (Settings) — reports are kept as archived LGU records; the number stays blocked for 24 months

| Key | English (source) | Tagalog | Ilocano | OK | Correction |
|---|---|---|---|:-:|---|
| `deleteAccountSubtitle` | Delete your profile and sign-in | Burahin ang iyong profile at pag-sign in | Ikkaten ti profile ken panag-sign in mo | ☐ | |
| `deleteItem1` | Your profile and contact information | Ang iyong profile at impormasyon sa pakikipag-ugnayan | Ti profile ken impormasyon mo | ☐ | |
| `deleteItem2` | Your sign-in to One Vizcaya | Ang iyong pag-sign in sa One Vizcaya | Ti panag-sign in mo iti One Vizcaya | ☐ | |
| `deleteKeptTitle` | Your reports are kept | Mananatili ang iyong mga ulat | Maidulin dagiti report mo | ☐ | |
| `deleteKeptBody` | Reports you sent, with their photos and your name, stay with your LGU as archived official records. They are deleted 24 months after they were filed. | Ang mga ulat na ipinadala mo, kasama ang mga larawan at iyong pangalan, ay mananatili sa iyong LGU bilang naka-archive na opisyal na rekord. Buburahin ang mga ito 24 na buwan matapos maipadala. | Dagiti report nga impatulodmo, agraman dagiti ladawan ken ti naganmo, ket agtalinaed iti LGU-m kas naka-archive nga opisial a rekord. Maikkatto dagitoy 24 a bulan kalpasan ti pannakaipatulodda. | ☐ | |
| `deletingReports` | Archiving your reports... | Ina-archive ang iyong mga ulat... | Mai-archive dagiti report mo... | ☐ | |
| `accountDeleted` | Your account has been deleted. Your reports are kept as archived LGU records, and this number can't be used for a new account for 24 months. | Nabura na ang iyong account. Ang iyong mga ulat ay naka-archive bilang rekord ng LGU, at hindi magagamit ang numerong ito para sa bagong account sa loob ng 24 na buwan. | Naikkaten ti account mo. Dagiti report mo ket naka-archive kas rekord ti LGU, ken saan a mausar daytoy a numero para iti baro nga account iti uneg ti 24 a bulan. | ☐ | |
| `deleteBlockedTitle` | Your number stays blocked for 24 months | Mananatiling naka-block ang iyong numero nang 24 na buwan | Agtalinaed a naka-block ti numero mo iti 24 a bulan | ☐ | |
| `deleteBlockedBody` | To prevent misuse, this phone number can't be used to make a new One Vizcaya account for 24 months. Your MDRRMO or an administrator can lift the block if needed. | Upang maiwasan ang maling paggamit, hindi magagamit ang numerong ito para gumawa ng bagong One Vizcaya account sa loob ng 24 na buwan. Maaaring alisin ng iyong MDRRMO o ng administrator ang block kung kailangan. | Tapno malapdan ti di umiso a panangusar, saan a mausar daytoy a numero a pangaramid iti baro nga account ti One Vizcaya iti uneg ti 24 a bulan. Mabalin nga ikkaten ti MDRRMO mo wenno ti administrator ti block no kasapulan. | ☐ | |
| `signInDisabledAccount` (login screen, deleted or deactivated account) | This number belonged to a One Vizcaya account that was deleted or deactivated, so it can't be used to sign in or sign up again for now. If this is a mistake, contact your MDRRMO. | Ang numerong ito ay ginamit ng One Vizcaya account na binura o in-deactivate, kaya hindi ito magagamit sa pag-sign in o pag-sign up muli sa ngayon. Kung ito ay pagkakamali, makipag-ugnayan sa iyong MDRRMO. | Daytoy a numero ket kukua ti One Vizcaya account a naikkaten wenno na-deactivate, isu a saan pay a mausar a pang-sign in wenno pang-sign up manen. No biddut daytoy, kontaken ti MDRRMO mo. | ☐ | |

### A12. Report a Problem, saved reports and My Reports (mobile review, Dec 2026)

Written by the developers for the report-flow fixes (mobile review items 1–36).
Shown on Report a Problem, the home banner and saved-reports sheet, the
sent/saved dialog and My Reports. `{town}`, `{n}`, `{min}`, `{priority}`,
`{date}`, `{q}`, `{reason}`, `{label}`, `{total}`, `{summary}` and `{number}` are
filled in by the app; keep them as they are. Category names are shown to
residents only; records keep the English name.

Safety-critical rows (read under stress): `rpSavedBody`, `rpDroppedBody`,
`rpSendFailed`, `rpCooldown`, `rpQueueNotSentHelp`, `rpCallNote`, `rpSmsUnavailable`.

> All Ilocano rows were the least certain. Please check them closely.

#### Sending: online / saved on the phone / SMS (items 1, 2, 6)

| Key | English (source) | Tagalog | Ilocano | OK | Correction |
|---|---|---|---|:-:|---|
| `rpSendHow` | How should we send it? | Paano ito ipapadala? | Kasano daytoy a maipatulod? | ☐ | |
| `rpModeOnline` | Send now | Ipadala ngayon | Ipatulod itan | ☐ | |
| `rpModeOnlineSub` | Wi-Fi or mobile data | Wi-Fi o mobile data | Wi-Fi wenno mobile data | ☐ | |
| `rpModeOffline` | Save, send later | I-save, ipadala mamaya | Idulin, ipatulod no madamdama | ☐ | |
| `rpModeOfflineSub` | No signal? It sends itself later | Walang signal? Kusa itong ipapadala mamaya | Awan ti signal? Automatiko a maipatulod no madamdama | ☐ | |
| `rpSmsUnavailable` | Texting (SMS) reports isn't available for {town} yet. Your report is saved on this phone and sent once you have signal. | Wala pang pag-text (SMS) ng ulat para sa {town}. Ise-save ang iyong ulat sa teleponong ito at ipapadala kapag may signal na. | Awan pay ti panag-text (SMS) iti report para iti {town}. Maidulin ti reportmo iti daytoy a telepono ket maipatulod no adda ti signal. | ☐ | |
| `rpSmsAvailable` | After saving, you can also text it to the {town} hotline. | Pagka-save, maaari mo rin itong i-text sa hotline ng {town}. | Kalpasan ti panangidulin, mabalinmo met nga i-text daytoy iti hotline ti {town}. | ☐ | |
| `rpSmsAlsoExplain` | You can also text this report to your town's hotline. The text carries the same reference number, so staff handle it as one report, not two. | Maaari mo ring i-text ang ulat na ito sa hotline ng inyong bayan. May parehong reference number ang text, kaya isang ulat lang ang ituturing ng mga kawani, hindi dalawa. | Mabalinmo met nga i-text daytoy a report iti hotline ti iliyo. Adda iti text ti isu met laeng a reference number, isu a maysa laeng a report ti panangibilang dagiti empleado, saan a dua. | ☐ | |
| `rpSmsAlsoButton` | Also text it | I-text din | I-text met | ☐ | |
| `rpSmsOpenFailed` | Could not open your text messages app. | Hindi mabuksan ang app ng text messages. | Saan a mabuksan ti app ti text messages. | ☐ | |
| `rpCooldown` | You sent a report a few minutes ago. You can send another in {min} min. If this is an emergency, call 911 or the PDRRMO hotline now. | Nagpadala ka ng ulat ilang minuto pa lang ang nakalipas. Makakapagpadala ka ulit pagkalipas ng {min} minuto. Kung emergency ito, tumawag na sa 911 o sa PDRRMO hotline. | Nangipatulodka iti report sumagmamano a minuto pay laeng ti napalabas. Makaipatulodka manen kalpasan ti {min} a minuto. No emergency daytoy, umawagka itan iti 911 wenno iti PDRRMO hotline. | ☐ | |
| `rpSignInToReport` | Please sign in to send a report. | Mag-sign in muna para makapagpadala ng ulat. | Mag-sign in pay tapno makaipatulodka iti report. | ☐ | |
| `rpUploadingPhoto` | Uploading your photo… | Ina-upload ang iyong larawan… | Mai-upload ti ladawanmo… | ☐ | |
| `rpSendFailed` | Your report could not be sent. Check the details and try again. In an emergency, call 911 or the PDRRMO hotline. | Hindi naipadala ang iyong ulat. Suriin ang mga detalye at subukan ulit. Kung emergency, tumawag sa 911 o sa PDRRMO hotline. | Saan a naipatulod ti reportmo. Kitaen dagiti detalye ket padasem manen. No emergency, umawag iti 911 wenno iti PDRRMO hotline. | ☐ | |

#### Outcome dialog (items 6, 31)

| Key | English (source) | Tagalog | Ilocano | OK | Correction |
|---|---|---|---|:-:|---|
| `rpSavedTitle` | Saved — will send when you're back online | Naka-save — ipapadala pagbalik ng internet | Naidulin — maipatulod no adda manen ti internet | ☐ | |
| `rpSavedBody` | Your report is saved on this phone and will be sent automatically when you have signal again. It then appears in My Reports. In an emergency, call 911 or the PDRRMO hotline. | Naka-save sa teleponong ito ang iyong ulat at kusang ipapadala kapag may signal na ulit. Makikita mo ito pagkatapos sa Aking mga Ulat. Kung emergency, tumawag sa 911 o sa PDRRMO hotline. | Naidulin iti daytoy a telepono ti reportmo ket automatiko a maipatulod no adda manen ti signal. Kalpasanna, makitam daytoy iti Dagiti Report Ko. No emergency, umawag iti 911 wenno iti PDRRMO hotline. | ☐ | |
| `rpDroppedBody` | The connection dropped before your report could be sent. It is saved on this phone and will be sent automatically when you have signal again. In an emergency, call 911 or the PDRRMO hotline. | Naputol ang koneksyon bago naipadala ang iyong ulat. Naka-save ito sa teleponong ito at kusang ipapadala kapag may signal na ulit. Kung emergency, tumawag sa 911 o sa PDRRMO hotline. | Naputed ti koneksion sakbay a naipatulod ti reportmo. Naidulin daytoy iti daytoy a telepono ket automatiko a maipatulod no adda manen ti signal. No emergency, umawag iti 911 wenno iti PDRRMO hotline. | ☐ | |
| `rpSentTitle` | Report sent | Naipadala ang ulat | Naipatulod ti report | ☐ | |
| `rpSentBody` | Your report reached the {town} LGU. You can follow its progress in My Reports. | Natanggap na ng LGU ng {town} ang iyong ulat. Masusubaybayan mo ito sa Aking mga Ulat. | Naawaten ti LGU ti {town} ti reportmo. Masurotmo ti panagandarna iti Dagiti Report Ko. | ☐ | |
| `rpReferenceLabel` | Your reference number: | Ang iyong reference number: | Ti reference number-mo: | ☐ | |
| `rpReferencePending` | Your reference number will appear in My Reports in a moment. | Lalabas sa Aking mga Ulat ang iyong reference number sa ilang saglit. | Agparang iti Dagiti Report Ko ti reference number-mo iti apagbiit. | ☐ | |
| `rpPriorityIs` | It is marked {priority} priority. | Nakamarka ito bilang {priority} na prayoridad. | Namarkaan daytoy a {priority} a prioridad. | ☐ | |
| `rpPriorityRaised` | {n} similar reports came in from your town in the last 2 days, so yours was moved up to {priority} priority. | May {n} katulad na ulat mula sa inyong bayan sa nakaraang 2 araw, kaya itinaas sa {priority} na prayoridad ang sa iyo. | Adda {n} a kapada a report manipud iti iliyo iti napalabas a 2 nga aldaw, isu nga intag-ay ti kenka iti {priority} a prioridad. | ☐ | |
| `rpGoMyReports` | See My Reports | Tingnan ang Aking mga Ulat | Kitaen ti Dagiti Report Ko | ☐ | |
| `rpDone` | Done | Tapos na | Nalpasen | ☐ | |

#### Where it is: landmark, barangay or GPS (items 3, 4, 28)

| Key | English (source) | Tagalog | Ilocano | OK | Correction |
|---|---|---|---|:-:|---|
| `rpLandmarkLabel` | Landmark or address | Palatandaan o address | Pagilasinan wenno address | ☐ | |
| `rpLandmarkHint` | e.g. "In front of {town} Municipal Hall" | hal. "Sa harap ng Munisipyo ng {town}" | kas pagarigan: "Iti sango ti Munisipio ti {town}" | ☐ | |
| `rpWhereMissing` | Tell us where it is: type a landmark, pick a barangay, or attach GPS. | Sabihin kung saan ito: mag-type ng palatandaan, pumili ng barangay, o ilakip ang GPS. | Ibagam no sadino daytoy: mangisurat iti pagilasinan, mangpili iti barangay, wenno ikabil ti GPS. | ☐ | |
| `rpGpsAdded` | GPS location attached. | Nailakip na ang lokasyon mula sa GPS. | Naikabil ti lokasion manipud iti GPS. | ☐ | |
| `rpGpsFailed` | Couldn't get your GPS location. Type a landmark or pick your barangay instead; you can still send the report. | Hindi makuha ang iyong lokasyon sa GPS. Mag-type na lang ng palatandaan o pumili ng barangay; maipapadala mo pa rin ang ulat. | Saan a maala ti lokasionmo iti GPS. Mangisurat laengen iti pagilasinan wenno mangpili iti barangaymo; maipatulodmo latta ti report. | ☐ | |
| `rpGpsAttached` | GPS attached ✓ | Nailakip ang GPS ✓ | Naikabil ti GPS ✓ | ☐ | |

#### Category first, then severity (items 34, 35)

| Key | English (source) | Tagalog | Ilocano | OK | Correction |
|---|---|---|---|:-:|---|
| `rpSeverity` | Severity: {priority} | Kalubhaan: {priority} | Kinadagsen: {priority} | ☐ | |

#### Saved reports on the phone: Not sent, Call / Edit / Delete (items 5, 18)

| Key | English (source) | Tagalog | Ilocano | OK | Correction |
|---|---|---|---|:-:|---|
| `rpBannerSavedOne` | 1 report saved — will be sent automatically when online | 1 ulat ang naka-save — kusang ipapadala kapag may internet na | 1 a report ti naidulin — automatiko a maipatulod no adda ti internet | ☐ | |
| `rpBannerSavedMany` | {n} reports saved — will be sent automatically when online | {n} ulat ang naka-save — kusang ipapadala kapag may internet na | {n} a report ti naidulin — automatiko a maipatulod no adda ti internet | ☐ | |
| `rpBannerNotSentOne` | 1 report was not sent — tap to see your options | 1 ulat ang hindi naipadala — i-tap para makita ang magagawa mo | 1 a report ti saan a naipatulod — i-tap tapno makitam ti mabalinmo nga aramiden | ☐ | |
| `rpBannerNotSentMany` | {n} reports were not sent — tap to see your options | {n} ulat ang hindi naipadala — i-tap para makita ang magagawa mo | {n} a report ti saan a naipatulod — i-tap tapno makitam ti mabalinmo nga aramiden | ☐ | |
| `rpQueueTitle` | Saved reports ({n}) | Mga naka-save na ulat ({n}) | Dagiti naidulin a report ({n}) | ☐ | |
| `rpQueueEmpty` | No saved reports | Walang naka-save na ulat | Awan ti naidulin a report | ☐ | |
| `rpQueueWaiting` | Waiting to send | Naghihintay maipadala | Agur-uray a maipatulod | ☐ | |
| `rpQueueNotSent` | Not sent | Hindi naipadala | Saan a naipatulod | ☐ | |
| `rpQueueNotSentHelp` | The LGU's system did not accept this report, so it will not send by itself. Edit it and send it again, call instead, or delete it. | Hindi tinanggap ng sistema ng LGU ang ulat na ito, kaya hindi ito kusang maipapadala. I-edit ito at ipadala ulit, tumawag na lang, o burahin ito. | Saan nga inawat ti sistema ti LGU daytoy a report, isu a saan a maipatulod nga automatiko. Urnosem daytoy ket ipatulodmo manen, umawag laengen, wenno ikkatem daytoy. | ☐ | |
| `rpCall` | Call | Tumawag | Umawag | ☐ | |
| `rpEdit` | Edit | I-edit | Urnosen | ☐ | |
| `rpDelete` | Delete | Burahin | Ikkaten | ☐ | |
| `rpCallWho` | Who do you want to call? | Sino ang gusto mong tawagan? | Siasino ti kayatmo nga awagan? | ☐ | |
| `rpCallNote` | Your phone's dialer opens with the number. Nothing is dialled until you press Call. | Magbubukas ang dialer ng telepono na may numero na. Walang tatawagan hangga't hindi mo pinipindot ang Call. | Aglukat ti dialer ti teleponom nga addan ti numero. Awan ti maawagan agingga a saanmo a pinindot ti Call. | ☐ | |
| `rpDialerFailed` | Could not open the dialer. Dial {number}. | Hindi mabuksan ang dialer. I-dial ang {number}. | Saan a mabuksan ti dialer. I-dial ti {number}. | ☐ | |
| `rpDeleteOneTitle` | Delete this unsent report? | Burahin ang hindi naipadalang ulat na ito? | Ikkaten daytoy a saan a naipatulod a report? | ☐ | |
| `rpClearTitleOne` | Delete 1 unsent report? | Burahin ang 1 hindi naipadalang ulat? | Ikkaten ti 1 a saan a naipatulod a report? | ☐ | |
| `rpClearTitleMany` | Delete {n} unsent reports? | Burahin ang {n} hindi naipadalang ulat? | Ikkaten ti {n} a saan a naipatulod a report? | ☐ | |
| `rpDeleteBody` | They have not reached the LGU, and once deleted they can't be recovered. | Hindi pa ito nakararating sa LGU, at kapag binura ay hindi na maibabalik. | Saan pay a nakadanon dagitoy iti LGU, ket no maikkat, saandan a maisubli. | ☐ | |
| `rpClearAll` | Delete all saved reports | Burahin ang lahat ng naka-save na ulat | Ikkaten amin a naidulin a report | ☐ | |
| `rpEditingNote` | You are editing a report that was not sent. Sending it again replaces the saved copy. | Ine-edit mo ang ulat na hindi naipadala. Kapag ipinadala ulit, papalitan nito ang naka-save na kopya. | Ur-urnosem ti report a saan a naipatulod. No ipatulodmo manen, sukatanna ti naidulin a kopia. | ☐ | |

#### Photo messages (items 29, 30)

| Key | English (source) | Tagalog | Ilocano | OK | Correction |
|---|---|---|---|:-:|---|
| `rpPhotoStamped` | Photo attached, stamped with the place, time and a map QR code. | Nailakip ang larawan, may tatak ng lugar, oras at QR code ng mapa. | Naikabil ti ladawan, addaan marka ti lugar, oras ken QR code ti mapa. | ☐ | |
| `rpPhotoWithGps` | Photo attached with the time and GPS location. | Nailakip ang larawan kasama ang oras at lokasyon sa GPS. | Naikabil ti ladawan agraman ti oras ken lokasion iti GPS. | ☐ | |
| `rpPhotoNoGps` | Photo attached with the time it was taken. No GPS location was available. | Nailakip ang larawan kasama ang oras ng pagkuha. Walang nakuhang lokasyon sa GPS. | Naikabil ti ladawan agraman ti oras a pannakaala na. Awan ti naala a lokasion iti GPS. | ☐ | |
| `rpPhotoFromGallery` | Photo attached from your gallery (no verified time or place). | Nailakip ang larawan mula sa iyong galeri (walang beripikadong oras o lugar). | Naikabil ti ladawan manipud iti galeriam (awan ti napaneknekan nga oras wenno lugar). | ☐ | |
| `rpPhotoFailed` | Couldn't attach the photo. Please try again. | Hindi nailakip ang larawan. Pakisubukan ulit. | Saan a naikabil ti ladawan. Padasem manen. | ☐ | |
| `rpPhotoProcessFailed` | The photo could not be prepared, so the report will go without it. | Hindi naihanda ang larawan, kaya ipapadala ang ulat nang wala ito. | Saan a naisagana ti ladawan, isu a maipatulod ti report nga awan daytoy. | ☐ | |
| `rpPickCategory` | Please pick a problem category first. | Pumili muna ng kategorya ng problema. | Mangpili pay iti kategoria ti problema. | ☐ | |

#### Description length (item 32)

| Key | English (source) | Tagalog | Ilocano | OK | Correction |
|---|---|---|---|:-:|---|
| `rpDescEmpty` | Please describe the problem. | Pakilarawan ang problema. | Pangngaasim ta iladawam ti problema. | ☐ | |
| `rpDescTooShort` | Please write at least {min} characters so the LGU knows what to do. | Sumulat ng hindi bababa sa {min} karakter para malaman ng LGU ang gagawin. | Mangisurat iti saan a kurang ngem {min} a karakter tapno ammo ti LGU ti aramidenna. | ☐ | |

#### Screen-reader labels (items 26, 27)

| Key | English (source) | Tagalog | Ilocano | OK | Correction |
|---|---|---|---|:-:|---|
| `rpRateStar` | Rate {n} of 5 stars | I-rate ng {n} sa 5 bituin | Ited ti {n} kadagiti 5 a bituen | ☐ | |
| `rpOpenPhoto` | Open the photo | Buksan ang larawan | Luktan ti ladawan | ☐ | |
| `rpSearchLabel` | Search problem categories | Maghanap ng kategorya ng problema | Agbiruk iti kategoria ti problema | ☐ | |

#### Categories: names and examples (item 20)

| Key | English (source) | Tagalog | Ilocano | OK | Correction |
|---|---|---|---|:-:|---|
| `cat_disasterAndRiskManagement` | Disaster & Risk Management | Sakuna at Panganib | Didigra ken Peggad | ☐ | |
| `catEx_disasterAndRiskManagement` | e.g. Typhoon aftermath, fallen trees blocking roads, river overflow threatening homes, disaster damage to public structures. | hal. Pinsala pagkatapos ng bagyo, natumbang puno na humaharang sa daan, umaapaw na ilog na nagbabanta sa mga bahay, pinsala ng sakuna sa mga pampublikong gusali. | kas pagarigan: Dadael kalpasan ti bagyo, natumba a kayo a manglapped iti dalan, aglayus a karayan a mangbanta kadagiti balay, dadael ti didigra kadagiti publiko a pasdek. | ☐ | |
| `cat_healthAndPublicSafety` | Health & Public Safety | Kalusugan at Kaligtasang Pampubliko | Salun-at ken Talged ti Publiko | ☐ | |
| `catEx_healthAndPublicSafety` | e.g. Dengue breeding sites, rabid stray animals, illegal food vendors, fire outbreak, unsanitary public spaces. | hal. Pinamumugaran ng lamok na may dengue, asong gala na may rabies, ilegal na nagtitinda ng pagkain, sunog, maruruming pampublikong lugar. | kas pagarigan: Pagitlogan dagiti lamok a mangyeg iti dengue, agal-allaalla nga ayup nga addaan rabies, ilegal nga aglaklako iti taraon, uram, narugit a publiko a lugar. | ☐ | |
| `cat_vehicularAccidentOrRoadCrash` | Vehicular Accident / Road Crash | Aksidente sa Sasakyan / Banggaan | Aksidente ti Lugan / Bangga | ☐ | |
| `catEx_vehicularAccidentOrRoadCrash` | e.g. Collision with injuries, overturned vehicle on the highway, motorcycle crash needing rescue, hit-and-run incident. | hal. Banggaan na may nasugatan, tumaob na sasakyan sa highway, aksidente sa motorsiklo na kailangan ng rescue, hit-and-run. | kas pagarigan: Bangga nga adda nasugatan, natuang a lugan iti highway, aksidente ti motorsiklo a masapul ti rescue, hit-and-run. | ☐ | |
| `cat_hazardousOrChemicalSpill` | Hazardous / Chemical Spill | Tagas ng Mapanganib na Kemikal | Naibukbok a Makadangran a Kemikal | ☐ | |
| `catEx_hazardousOrChemicalSpill` | e.g. Fuel or oil spill on the road, leaking LPG or chemical container, mine tailings or toxic spill threatening water sources. | hal. Natapong gasolina o langis sa daan, tumatagas na LPG o lalagyan ng kemikal, tailings ng minahan o nakalalasong tagas na nagbabanta sa pinagkukunan ng tubig. | kas pagarigan: Naibukbok a gasolina wenno lana iti dalan, agtedted nga LPG wenno pagikabilan ti kemikal, tailings ti minas wenno makasabidong a naibukbok a mangbanta kadagiti pagalaan ti danum. | ☐ | |
| `cat_landslideOrSoilErosion` | Landslide / Soil Erosion | Pagguho ng Lupa | Panagreggaay ti Daga | ☐ | |
| `catEx_landslideOrSoilErosion` | e.g. Active slope collapse near communities, eroded road shoulders on mountain routes, debris flows threatening barangays. | hal. Gumuguhong dalisdis malapit sa mga komunidad, gumuhong gilid ng daan sa bundok, agos ng putik at bato na nagbabanta sa mga barangay. | kas pagarigan: Agreggaay a turod iti asideg dagiti komunidad, narebba nga igid ti dalan iti bantay, ayus ti pitak ken bato a mangbanta kadagiti barangay. | ☐ | |
| `cat_floodingOrSevereDrainageIssue` | Flooding / Severe Drainage Issue | Baha / Malubhang Problema sa Kanal | Layus / Nadagsen a Problema ti Kanal | ☐ | |
| `catEx_floodingOrSevereDrainageIssue` | e.g. Flash flood blocking highway, drainage overflow into residential areas, clogged canals causing street flooding. | hal. Biglaang baha na humaharang sa highway, umaapaw na kanal sa mga kabahayan, baradong kanal na nagpapabaha sa kalye. | kas pagarigan: Kellaat a layus a manglapped iti highway, aglayus a kanal kadagiti pagtaengan, nabalunetan a kanal a mangpalayus iti kalsada. | ☐ | |
| `cat_bridgeDamageOrBlockage` | Bridge Damage / Blockage | Sira o Harang sa Tulay | Dadael wenno Lapped iti Rangtay | ☐ | |
| `catEx_bridgeDamageOrBlockage` | e.g. Cracked bridge deck, missing guardrails, debris blocking bridge span, structurally unsafe crossing. | hal. Bitak sa tulay, nawawalang barandilya, mga kalat na humaharang sa tulay, tulay na delikadong tawirin. | kas pagarigan: Nabettak a rangtay, awan a barandilia, basura a manglapped iti rangtay, rangtay a peligroso a ballasiwen. | ☐ | |
| `cat_provincialRoadDamage` | Provincial Road Damage | Sira sa Daang Panlalawigan | Dadael ti Dalan ti Probinsia | ☐ | |
| `catEx_provincialRoadDamage` | e.g. Cave-in on national highway, large potholes on provincial road, damaged concrete pavement on major routes. | hal. Pagguho sa national highway, malalaking lubak sa daang panlalawigan, sirang semento sa mga pangunahing ruta. | kas pagarigan: Narebba a paset ti national highway, dadakkel nga abut iti dalan ti probinsia, nadadael a semento kadagiti kangrunaan a ruta. | ☐ | |
| `cat_peaceAndOrderDisturbance` | Peace & Order Disturbance | Gulo sa Kapayapaan at Kaayusan | Riribuk iti Talna ken Urnos | ☐ | |
| `catEx_peaceAndOrderDisturbance` | e.g. Illegal gambling operations, road rage incidents, suspicious activity, noise disturbance, public intoxication. | hal. Ilegal na sugal, away sa kalsada, kahina-hinalang gawain, istorbong ingay, lasing sa pampublikong lugar. | kas pagarigan: Ilegal a sugal, apa iti kalsada, nakaskasdaaw nga aktibidad, makariribuk nga uni, nabartek iti publiko a lugar. | ☐ | |
| `cat_waterAndSewageSystems` | Water & Sewage Systems | Tubig at Imburnal | Danum ken Imburnal | ☐ | |
| `catEx_waterAndSewageSystems` | e.g. Burst water main, no water supply for 24+ hours, sewage overflowing into street, contaminated water source. | hal. Pumutok na pangunahing tubo ng tubig, walang tubig nang higit 24 oras, umaapaw na imburnal sa kalye, kontaminadong pinagkukunan ng tubig. | kas pagarigan: Naputok a kangrunaan a tubo ti danum, awan danum iti nasurok a 24 oras, aglayus nga imburnal iti kalsada, narugitan a pagalaan ti danum. | ☐ | |
| `cat_onlineScamOrCyberFraud` | Online Scam / Cyber Fraud | Online Scam / Panloloko sa Internet | Online Scam / Panangallilaw iti Internet | ☐ | |
| `catEx_onlineScamOrCyberFraud` | e.g. Text or online scam targeting residents, phishing links, fraudulent online sellers, hacked or hijacked accounts, identity theft. | hal. Text o online scam sa mga residente, phishing link, mapanlinlang na online seller, na-hack na account, pagnanakaw ng pagkakakilanlan. | kas pagarigan: Text wenno online scam kadagiti residente, phishing link, manangallilaw nga online seller, na-hack nga account, panagtakaw ti identidad. | ☐ | |
| `cat_strayOrLooseAnimalsOnRoad` | Stray / Loose Animals on Road | Mga Hayop na Gala sa Daan | Agal-allaalla nga Ayup iti Dalan | ☐ | |
| `catEx_strayOrLooseAnimalsOnRoad` | e.g. Loose livestock or stray dogs causing a traffic hazard, an aggressive stray pack in the neighborhood, animals on the highway. | hal. Nakawalang alagang hayop o asong gala na delikado sa trapiko, grupo ng mababangis na asong gala sa lugar, mga hayop sa highway. | kas pagarigan: Nakalappuat a taraken wenno agal-allaalla nga aso a peligro iti trapiko, grupo dagiti naulpit nga aso iti lugar, ayup iti highway. | ☐ | |
| `cat_infrastructureAndRoads` | Infrastructure & Roads | Imprastraktura at Daan | Imprastruktura ken Dalan | ☐ | |
| `catEx_infrastructureAndRoads` | e.g. Pothole on barangay road, broken sidewalk, damaged drainage cover, road maintenance needed. | hal. Lubak sa daan ng barangay, sirang bangketa, sirang takip ng kanal, daan na kailangang ayusin. | kas pagarigan: Abut iti dalan ti barangay, nadadael a bangketa, nadadael a kalub ti kanal, dalan a masapul a mapasayaat. | ☐ | |
| `cat_publicLightingAndUtilities` | Public Lighting & Utilities | Ilaw sa Kalye at mga Utility | Silaw ti Kalsada ken Utilities | ☐ | |
| `catEx_publicLightingAndUtilities` | e.g. Streetlight out for multiple nights, leaning electrical pole, power outage in residential area, fallen wires. | hal. Patay na ilaw sa kalye nang ilang gabi, nakahilig na poste ng kuryente, brownout sa kabahayan, nahulog na kable. | kas pagarigan: Natay a silaw ti kalsada iti adu a rabii, nakasandig a poste ti kuryente, brownout iti pagtaengan, natnag a kawad. | ☐ | |
| `cat_environmentalAndSanitation` | Environmental & Sanitation | Kapaligiran at Kalinisan | Aglawlaw ken Kinadalus | ☐ | |
| `catEx_environmentalAndSanitation` | e.g. Illegal dumping site, clogged estero or canal, open burning of waste, unsanitary public market area. | hal. Ilegal na tambakan ng basura, baradong estero o kanal, pagsusunog ng basura, maruming palengke. | kas pagarigan: Ilegal a pagibellengan ti basura, nabalunetan nga estero wenno kanal, panangpuor iti basura, narugit a tiendaan. | ☐ | |
| `cat_trafficObstructionOrIllegalParking` | Traffic Obstruction / Illegal Parking | Sagabal sa Trapiko / Ilegal na Paradahan | Lapped iti Trapiko / Ilegal a Panagparada | ☐ | |
| `catEx_trafficObstructionOrIllegalParking` | e.g. Vehicles blocking the road or intersection, illegal terminal or sidewalk vending, obstruction of a public way. | hal. Mga sasakyang humaharang sa daan o interseksyon, ilegal na terminal o tindahan sa bangketa, sagabal sa pampublikong daanan. | kas pagarigan: Lugan a manglapped iti dalan wenno interseksion, ilegal a terminal wenno aglaklako iti bangketa, lapped iti publiko a dalan. | ☐ | |
| `cat_internetOrTelecomConnectivity` | Internet / Telecom Connectivity | Internet / Signal ng Telepono | Internet / Signal ti Telepono | ☐ | |
| `catEx_internetOrTelecomConnectivity` | e.g. Prolonged network or signal outage, damaged telecom line or tower, no cellular service after a storm. | hal. Matagal na walang network o signal, sirang linya o tore ng telecom, walang signal pagkatapos ng bagyo. | kas pagarigan: Atiddog nga awan ti network wenno signal, nadadael a linia wenno tore ti telecom, awan signal kalpasan ti bagyo. | ☐ | |
| `cat_socialAndCommunityServices` | Social & Community Services | Serbisyong Panlipunan at Pangkomunidad | Serbisio a Sosial ken iti Komunidad | ☐ | |
| `catEx_socialAndCommunityServices` | e.g. PWD ramp needed, senior citizen assistance request, child welfare concern, community livelihood issue. | hal. Kailangan ng rampa para sa PWD, tulong para sa senior citizen, kapakanan ng bata, kabuhayan sa komunidad. | kas pagarigan: Masapul ti rampa para iti PWD, tulong para iti senior citizen, pagimbagan ti ubing, pagbiagan ti komunidad. | ☐ | |
| `cat_lostAndFoundOrDocuments` | Lost & Found / Document Request | Nawala at Natagpuan / Dokumento | Napukaw ken Nasarakan / Dokumento | ☐ | |
| `catEx_lostAndFoundOrDocuments` | e.g. Lost or found ID and belongings, request for barangay or civil documents, certificate or clearance inquiry. | hal. Nawala o napulot na ID at gamit, paghingi ng dokumento sa barangay o civil registry, tanong tungkol sa sertipiko o clearance. | kas pagarigan: Napukaw wenno nasarakan nga ID ken gamit, panagkiddaw iti dokumento iti barangay wenno civil registry, saludsod maipapan iti sertipiko wenno clearance. | ☐ | |
| `cat_digitalServicesOrAppFeedback` | Digital Services / App Feedback | Digital na Serbisyo / Puna sa App | Digital a Serbisio / Komento iti App | ☐ | |
| `catEx_digitalServicesOrAppFeedback` | e.g. One Vizcaya app issue or suggestion, online LGU service problem, feedback on digital government services. | hal. Problema o mungkahi sa One Vizcaya app, problema sa online na serbisyo ng LGU, puna sa digital na serbisyo ng gobyerno. | kas pagarigan: Problema wenno singasing iti One Vizcaya app, problema iti online a serbisio ti LGU, komento iti digital a serbisio ti gobierno. | ☐ | |
| `cat_generalInquiriesAndOthers` | General Inquiries & Others | Pangkalahatang Tanong at Iba Pa | Sapasap a Saludsod ken Dadduma Pay | ☐ | |
| `catEx_generalInquiriesAndOthers` | e.g. Community feedback, general LGU inquiry, request for information, miscellaneous concern not listed above. | hal. Puna ng komunidad, tanong sa LGU, paghingi ng impormasyon, iba pang alalahanin na wala sa listahan. | kas pagarigan: Komento ti komunidad, saludsod iti LGU, panagkiddaw iti impormasion, sabali pay a pakaseknan nga awan iti listaan. | ☐ | |
| `cat_others` | Others (Not Listed) | Iba Pa (Wala sa Listahan) | Dadduma Pay (Awan iti Listaan) | ☐ | |
| `catEx_others` | Your concern is not in the list above. Please describe it in detail so the LGU can identify and route it correctly. | Wala sa listahan ang iyong alalahanin. Ilarawan ito nang detalyado para matukoy at maipasa ito ng LGU sa tamang tanggapan. | Awan iti listaan ti pakaseknam. Iladawam a naimbag tapno maammuan ken maipatulod ti LGU iti umiso nga opisina. | ☐ | |

#### Severity groups and the category picker

| Key | English (source) | Tagalog | Ilocano | OK | Correction |
|---|---|---|---|:-:|---|
| `rpTier_critical` | Life, safety & major disasters | Buhay, kaligtasan at malalaking sakuna | Biag, talged ken dadakkel a didigra | ☐ | |
| `rpTier_high` | Urgent infrastructure & order | Apurahang imprastraktura at kaayusan | Apuraen nga imprastruktura ken urnos | ☐ | |
| `rpTier_medium` | Roads, utilities & environment | Daan, utility at kapaligiran | Dalan, utilities ken aglawlaw | ☐ | |
| `rpTier_low` | Community & general concerns | Komunidad at pangkalahatang alalahanin | Komunidad ken sapasap a pakaseknan | ☐ | |
| `rpCategoryTitle` | Select Problem Category | Pumili ng Kategorya ng Problema | Pilien ti Kategoria ti Problema | ☐ | |
| `rpRequired` | * Required | * Kailangan | * Masapul | ☐ | |
| `rpPickCategoryInline` | Please pick a category (search or browse) to continue. | Pumili ng kategorya (hanapin o tingnan ang listahan) para magpatuloy. | Mangpili iti kategoria (biruken wenno kitaen ti listaan) tapno maituloy. | ☐ | |
| `rpSearchHint` | Search e.g. "traffic", "flood", "streetlight"… | Maghanap hal. "trapiko", "baha", "ilaw"… | Agbiruk, kas pagarigan: "trapiko", "layus", "silaw"… | ☐ | |
| `rpClearSearch` | Clear search | Burahin ang hinahanap | Ikkaten ti birukem | ☐ | |
| `rpNoMatch` | No categories match "{q}". | Walang kategoryang tugma sa "{q}". | Awan ti kategoria a maiyannatup iti "{q}". | ☐ | |
| `rpNoMatchHelp` | Report it under “Others” and describe it — the LGU will route it. | Iulat ito sa “Iba Pa” at ilarawan — ipapasa ito ng LGU sa tamang tanggapan. | Ireport daytoy iti “Dadduma Pay” ket iladawam — ipatulod ti LGU iti umiso nga opisina. | ☐ | |
| `rpReportUnderOthers` | Report under "Others" | Iulat sa "Iba Pa" | Ireport iti "Dadduma Pay" | ☐ | |
| `rpMatchOne` | 1 match | 1 tugma | 1 a maiyannatup | ☐ | |
| `rpMatchMany` | {n} matches | {n} tugma | {n} a maiyannatup | ☐ | |
| `rpChangeCategory` | Change category | Palitan ang kategorya | Sukatan ti kategoria | ☐ | |
| `rpChange` | Change | Palitan | Sukatan | ☐ | |

#### The rest of the form

| Key | English (source) | Tagalog | Ilocano | OK | Correction |
|---|---|---|---|:-:|---|
| `rpResidencyTitle` | Verify your residency first | I-verify muna ang iyong paninirahan | I-verify pay ti panagnaedmo | ☐ | |
| `rpResidencyBody` | Only verified Nueva Vizcaya residents can submit reports. Verify your residency once and you can report from anywhere. | Ang mga beripikadong residente lang ng Nueva Vizcaya ang makapagpapadala ng ulat. I-verify nang isang beses ang iyong paninirahan at makapag-uulat ka kahit saan. | Dagiti laeng napaneknekan a residente ti Nueva Vizcaya ti makaipatulod iti report. I-verify ti panagnaedmo iti maminsan ket makareportkanto iti sadinoman. | ☐ | |
| `rpResidencyBanner` | Verify your Nueva Vizcaya residency to submit reports. Tap to verify — then you can report from anywhere. | I-verify ang iyong paninirahan sa Nueva Vizcaya para makapagpadala ng ulat. I-tap para i-verify — pagkatapos ay makapag-uulat ka kahit saan. | I-verify ti panagnaedmo iti Nueva Vizcaya tapno makaipatulodka iti report. I-tap tapno i-verify — kalpasanna, makareportkanto iti sadinoman. | ☐ | |
| `rpLater` | Later | Mamaya | Madamdama | ☐ | |
| `rpVerifyNow` | Verify now | I-verify ngayon | I-verify itan | ☐ | |
| `rpVerify` | Verify | I-verify | I-verify | ☐ | |
| `rpIdentityNote` | Submitted under your verified account so the LGU can follow up and keep records accountable. | Ipinapadala gamit ang iyong beripikadong account para masundan ito ng LGU at manatiling may pananagutan ang mga rekord. | Maipatulod babaen ti napaneknekan nga accountmo tapno masurot ti LGU ken agtalinaed a responsable dagiti rekord. | ☐ | |
| `rpPhotoSheetTitle` | Attach Photo Evidence | Maglakip ng Larawang Ebidensya | Ikabil ti Ladawan a Pammaneknek | ☐ | |
| `rpPhotoCameraNote` | Camera photos record the time, and the GPS location when available. | Itinatala ng kamera ang oras, at ang lokasyon sa GPS kung mayroon. | Irekord ti kamera ti oras, ken ti lokasion iti GPS no adda. | ☐ | |
| `rpPhotoGalleryNote` | Gallery photos do not include a timestamp or GPS. | Walang oras o GPS ang mga larawan mula sa galeri. | Awan ti oras wenno GPS dagiti ladawan manipud iti galeria. | ☐ | |
| `rpEvidenceTime` | Photo taken: {date} | Kinunan noong: {date} | Naala idi: {date} | ☐ | |
| `rpQueuedSentOne` | Your saved report was sent. | Naipadala na ang iyong naka-save na ulat. | Naipatulod ti naidulin a reportmo. | ☐ | |
| `rpQueuedSentMany` | {n} saved reports were sent. | Naipadala na ang {n} naka-save na ulat. | Naipatulod ti {n} a naidulin a report. | ☐ | |

#### My Reports: status, progress, closed notice, rating, QR

| Key | English (source) | Tagalog | Ilocano | OK | Correction |
|---|---|---|---|:-:|---|
| `rpStatus_reported` | Reported | Naiulat | Naireport | ☐ | |
| `rpStatus_acknowledged` | Acknowledged | Natanggap | Naawat | ☐ | |
| `rpStatus_underReview` | Under Review | Sinusuri | Us-usigen | ☐ | |
| `rpStatus_ongoing` | In progress | Ginagawa na | Ar-aramiden | ☐ | |
| `rpStatus_solved` | Problem Solved | Nalutas na | Nasolbaren | ☐ | |
| `rpStatus_archived` | Archived | Naka-archive | Naka-archive | ☐ | |
| `rpStatus_closed` | Closed — no action taken | Isinara — walang ginawang aksyon | Naserraan — awan ti naaramid nga aksion | ☐ | |
| `rpStep_reported` | Reported | Naiulat | Naireport | ☐ | |
| `rpStep_acknowledged` | Acknowledged | Natanggap | Naawat | ☐ | |
| `rpStep_underReview` | Under Review | Sinusuri | Us-usigen | ☐ | |
| `rpStep_ongoing` | In Progress | Ginagawa | Ar-aramiden | ☐ | |
| `rpStep_solved` | Resolved | Nalutas | Nasolbar | ☐ | |
| `rpProgressStep` | Step {n} of {total} · {label} | Hakbang {n} sa {total} · {label} | Addang {n} iti {total} · {label} | ☐ | |
| `rpProgressA11y` | Report progress: {summary} | Pag-usad ng ulat: {summary} | Panagandar ti report: {summary} | ☐ | |
| `rpClosedHeading` | Closed without action: {reason} | Isinara nang walang aksyon: {reason} | Naserraan nga awan ti aksion: {reason} | ☐ | |
| `rpClosedBody` | The LGU reviewed this report and closed it without action. If you believe this is a mistake, contact your LGU or file a new report with more detail. | Sinuri ng LGU ang ulat na ito at isinara nang walang aksyon. Kung sa tingin mo ay mali ito, makipag-ugnayan sa iyong LGU o magpadala ng bagong ulat na may mas maraming detalye. | Inusig ti LGU daytoy a report ket inserrana nga awan ti aksion. No kunam a biddut daytoy, kontakem ti LGU-m wenno mangipatulodka iti baro a report nga ad-adu ti detalyena. | ☐ | |
| `rpDisposition_false_report` | False report | Hindi totoong ulat | Saan a pudno a report | ☐ | |
| `rpDisposition_duplicate` | Duplicate | Doble | Doble | ☐ | |
| `rpDisposition_incomplete` | Incomplete | Kulang | Kurang | ☐ | |
| `rpDisposition_unverifiable` | Could not be verified | Hindi mapatunayan | Saan a mapaneknekan | ☐ | |
| `rpPriorityBanner` | {priority} priority | {priority} na prayoridad | {priority} a prioridad | ☐ | |
| `rpReportedOn` | Reported on: {date} | Iniulat noong: {date} | Naireport idi: {date} | ☐ | |
| `rpPhotoTagCamera` | Live camera · GPS-stamped | Kuha sa kamera · may tatak ng GPS | Naala iti kamera · addaan marka ti GPS | ☐ | |
| `rpPhotoTagGallery` | From gallery · unverified | Mula sa galeri · hindi beripikado | Manipud iti galeria · saan a napaneknekan | ☐ | |
| `rpRateResolution` | Rate Resolution | I-rate ang Solusyon | Ited ti Rating | ☐ | |
| `rpFeedbackDone` | Feedback submitted | Naipadala ang puna | Naipatulod ti komento | ☐ | |
| `rpShowQr` | Show QR | Ipakita ang QR | Ipakita ti QR | ☐ | |
| `rpRateTitle` | How was this resolved? | Paano ito nalutas? | Kasano a nasolbar daytoy? | ☐ | |
| `rpRating1` | Poor — Not resolved | Mahina — Hindi nalutas | Nakapsut — Saan a nasolbar | ☐ | |
| `rpRating2` | Fair — Partially resolved | Katamtaman — Bahagyang nalutas | Kalkalainganna — Dadduma laeng ti nasolbar | ☐ | |
| `rpRating3` | Good — Mostly resolved | Mabuti — Halos nalutas | Nasayaat — Dandani nasolbar | ☐ | |
| `rpRating4` | Very Good — Well handled | Napakabuti — Maayos na naasikaso | Nasayaat unay — Naimbag ti panangtaming | ☐ | |
| `rpRating5` | Excellent! — Fully resolved | Napakahusay! — Lubos na nalutas | Nakaskasdaaw! — Naan-anay a nasolbar | ☐ | |
| `rpRateComment` | Additional comments (optional) | Iba pang komento (opsyonal) | Dadduma pay a komento (saan a nasken) | ☐ | |
| `rpRateSubmit` | Submit | Ipasa | Isumite | ☐ | |
| `rpThanks` | Thank you! | Salamat! | Agyamanak! | ☐ | |
| `rpFeedbackSent` | Your feedback has been submitted. | Naipadala na ang iyong puna. | Naipatulodmon ti komentom. | ☐ | |
| `rpFeedbackFailed` | Failed to submit feedback. Try again. | Hindi naipadala ang puna. Subukan ulit. | Saan a naipatulod ti komento. Padasem manen. | ☐ | |
| `rpQrTitle` | Report QR Code | QR Code ng Ulat | QR Code ti Report | ☐ | |
| `rpQrHelp` | Show to LGU staff, or share/print to track this report | Ipakita sa kawani ng LGU, o ibahagi/i-print para masubaybayan ang ulat na ito | Ipakita iti empleado ti LGU, wenno ibingay/i-print tapno masurot daytoy a report | ☐ | |
| `rpShare` | Share | Ibahagi | Ibingay | ☐ | |
| `rpSaveImage` | Save Image | I-save ang Larawan | Idulin ti Ladawan | ☐ | |

Also changed: `descriptionHint` (Report screen, description box) is now
“What happened, where, and since when? (at least 10 characters)” / “Ano ang
nangyari, saan, at mula kailan? (hindi bababa sa 10 karakter)” / “Ania ti
napasamak, sadino, ken manipud kaano? (saan a kurang ngem 10 a karakter)”. ☐

---

## B. English only — needs translating

These citizen-facing messages were added in the PDRRMO work and currently
appear **in English regardless of the app's language setting**. Please provide
Tagalog and Ilocano. (Once supplied, the developers will move them into
`app_strings.dart`.)

> **Dec 2026:** B1–B8 now have developer-drafted Tagalog and Ilocano in the
> app (section A12: `rpClosedHeading`, `rpClosedBody`, `rpDisposition_*`,
> `rpDroppedBody`, `rpSavedTitle`/`rpSavedBody`, `rpQueuedSentOne`/`Many`,
> `rpBannerSavedOne`/`Many`). Review them there; B9 (a push notification sent
> by the server) is still English only.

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
