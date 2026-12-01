# Data Privacy Notice — One Vizcaya

**Effective Date:** May 27, 2026 · **Last updated:** December 1, 2026
**App Version:** 1.8.0

---

## 1. Introduction

One Vizcaya ("the App") is a civic reporting platform developed for the citizens and Local Government Units (LGUs) of Nueva Vizcaya, Philippines. This Data Privacy Notice explains how we collect, use, store, and protect your personal data in accordance with the **Data Privacy Act of 2012 (Republic Act No. 10173)** and its Implementing Rules and Regulations.

By using One Vizcaya and completing the setup screen, you explicitly consent to this notice.

---

## 2. Data Controller

**Provincial Government of Nueva Vizcaya**
Capitol Compound, Bayombong, Nueva Vizcaya, Philippines
Contact: send a Data Privacy Request in the app (Settings → Location & Privacy → Data Privacy Request).

---

## 3. Data We Collect

| Data Type | Purpose | Basis |
|---|---|---|
| Full Name | Personalise your account and route reports | Consent |
| Mobile Number (via Firebase Auth) | Authentication | Legitimate interest |
| Municipality & Barangay | Route reports to the correct LGU | Consent |
| Problem Reports (text, photos, GPS) | Civic reporting | Consent |
| Device FCM Token | Push notifications | Consent |
| Privacy Consent Timestamp | Legal compliance | Legal obligation |
| Your location when you register (checked against the province boundary and saved with your profile; you can skip this on the setup screen) | Confirm that you are in Nueva Vizcaya | Consent |
| Live location, name and mobile number while Emergency SOS is on | Let responders find and call you | Consent |
| Proof of residency (photo of a Barangay Certificate of Residency or a government ID), only if you choose this way to verify | Confirm that you live in Nueva Vizcaya | Consent |

We do **not** record national ID numbers as data, and we do not collect financial information or biometric data. A residency photo you choose to upload is seen only by the LGU staff who review residency.

---

## 4. Verified, Identified Reporting

Every report is tied to your verified account (name, phone number, and user ID). Anonymous reporting is not available. This keeps civic data accountable and lets the LGU follow up with you on your report. Your name and phone number are seen only by authorised LGU staff: barangay and municipal officials for reports in their area, and provincial administrators (Provincial Administrator's Office, PDRRMO) for reports anywhere in the province.

---

## 5. How We Use Your Data

- Routing civic reports to the appropriate Municipal or Provincial LGU
- Sending status update notifications when your report changes status
- Displaying emergency contact information relevant to your municipality
- Delivering weather information and announcements for your area
- Aggregate, anonymised analytics for LGU planning

---

## 6. Data Sharing

Your data is shared only with:
- **Firebase (Google Cloud)** — authentication and database hosting (under Google's Data Processing Addendum)
- **OpenWeatherMap** — weather data retrieval (no personal data is shared)
- **Authorised LGU staff** — barangay and municipal officials for reports in their area, and provincial administrators for the whole province

We do **not** sell your data to third parties.

---

## 7. Data Retention

| Data | Retention Period |
|---|---|
| Active reports | Until resolved or archived (12 months after submission) |
| Archived reports | Deleted or anonymised after 24 months |
| User profiles | Until account deletion request |
| Reports of a deleted account | Archived; deleted 24 months after filing |
| Phone number of a deleted account | Kept only in the disabled sign-in record, so it can't make a new account, for 24 months; then deleted |
| Notification history | Kept; a retention period is still to be set |
| Emergency SOS location records | Kept; a retention period is still to be set |
| Record of your SOS closed by staff as a false alarm or misuse (counts and dates, so responders can call back first) | Deleted 24 months after your last SOS, also if you delete your account *(period to be confirmed)* |

Reports older than **12 months** are automatically archived by the system and no longer appear in active views. Reports older than **24 months** are automatically and permanently deleted — including their photo evidence — by a scheduled retention job.

---

## 8. Your Rights (RA 10173)

Under the Data Privacy Act of 2012, you have the right to:

1. **Access** — request a copy of your personal data we hold
2. **Correction** — update inaccurate or incomplete data
3. **Erasure / Blocking** — request deletion of your data where processing is no longer necessary
4. **Object** — object to processing based on legitimate interest
5. **Data Portability** — receive your data in a structured format
6. **Complaint** — lodge a complaint with the National Privacy Commission (NPC)

You can exercise these rights directly in the app: **Settings → Location & Privacy → Data Privacy Request** lets you file an access, correction, erasure, objection, portability, or complaint request, which is recorded for the Provincial Government's Data Protection Officer. You can also write to the Data Protection Officer at the Capitol address above. You may also download a structured copy of your data at any time via **Settings → Location & Privacy → Download My Data** (JSON or PDF). You can also delete your account yourself under **Settings**.

---

## 9. Security

- All data is transmitted over HTTPS/TLS
- Firebase Security Rules restrict read/write access to authenticated users and authorised admins
- Firebase App Check is enabled to block unauthorised API calls
- Passwords are not stored (the App uses phone-number OTP via Firebase Auth)
- Phone numbers and notification tokens can be read only by you and by authorised LGU administrators
- **Photos are stripped of EXIF metadata** (hidden GPS, camera serial, original timestamp) before upload. Camera photos carry a visible stamp with the place, coordinates and time so the LGU can confirm where they were taken
- **Deleting your account removes your profile and sign-in.** Your reports, with their photos, are kept as archived LGU records and deleted 24 months after filing (Section 7). To prevent misuse (making accounts to send false reports, deleting them, and starting again), your phone number stays blocked from making a new One Vizcaya account for 24 months; your MDRRMO or an administrator can lift the block if needed. A residency photo you uploaded is also kept

---

## 10. Children

One Vizcaya is not directed to children under 18. We do not knowingly collect data from minors. If you believe a minor has provided data, contact us for immediate deletion.

---

## 11. Changes to This Policy

We may update this policy when the app is updated. A summary is shown in the app; this page is the full notice. Continued use of the app after changes constitutes acceptance of the updated policy.

---

## 12. Contact

For privacy concerns or data subject requests:

**Data Protection Officer**
Provincial Government of Nueva Vizcaya
Capitol Compound, Bayombong, 3700 Nueva Vizcaya
Send a Data Privacy Request in the app (Settings → Location & Privacy → Data Privacy Request).

**National Privacy Commission (NPC)**
5th Floor Delegation Building, PICC Complex, Pasay City
privacy.gov.ph | 1-866-NPC-9993
