#!/usr/bin/env node
// Copyright (c) 2026 Project Vizcaya Team. All rights reserved.
// One Vizcaya. Use is governed by the LICENSE file at the repository root.

// One-time fix for D8.2: user profiles with no `role` (e.g. Lemor Adzuara
// Allauigan on the console Users page). Rules already treat a missing role as
// "citizen"; this writes it so the console shows it. New profiles get it from
// the defaultUserRole function.
//
// LISTS ONLY unless --apply is given:
//   node scripts/fix-missing-roles.mjs --project one-vizcaya-app           # dry run
//   node scripts/fix-missing-roles.mjs --project one-vizcaya-app --apply   # writes
//
// Credentials: `gcloud auth application-default login` (or
// GOOGLE_APPLICATION_CREDENTIALS) for an account that may read Firestore and
// Firebase Auth. Uses firebase-admin from apps/functions (npm ci there first).
//
// Not changed, listed for a person to decide:
//   - a profile with no role whose sign-in carries a role claim (an admin
//     whose profile lost its role; re-apply it on the Users page);
//   - Barangay Admins with no barangay (they can see no reports; pick one);
//   - a profile role that differs from the sign-in role claim, which the
//     security rules check first. A role written straight to the profile (the
//     mobile admin app did this until round 2) left the claim as it was, so a
//     demoted admin kept their powers. Save the right role on the Users page
//     (setAdminRole sets both; if the page already shows it, change it and
//     change it back).

import { createRequire } from "node:module";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";

const require = createRequire(join(dirname(fileURLToPath(import.meta.url)), "../apps/functions/package.json"));
const admin = require("firebase-admin");

const args = process.argv.slice(2);
const apply = args.includes("--apply");
const projectId = args[args.indexOf("--project") + 1];
if (!args.includes("--project") || !projectId || projectId.startsWith("--")) {
  console.error("Usage: node scripts/fix-missing-roles.mjs --project <firebase-project-id> [--apply]");
  process.exit(1);
}

admin.initializeApp({ projectId });
const db = admin.firestore();

const users = await db.collection("users").get();
const label = (d) => `${d.id}  ${JSON.stringify(d.data().name || "")}  ${d.data().phoneNumber || ""}  ${d.data().municipality || "(no town)"}`;
const noRole = users.docs.filter((d) => !d.data().role);
const noBarangay = users.docs.filter((d) => d.data().role === "barangay_admin" && !d.data().barangay);

// Role claims of the accounts with no profile role (100 per getUsers call).
const claims = new Map();
for (let i = 0; i < noRole.length; i += 100) {
  const res = await admin.auth().getUsers(noRole.slice(i, i + 100).map((d) => ({ uid: d.id })));
  for (const u of res.users) claims.set(u.uid, u.customClaims?.role || null);
}
const toFix = noRole.filter((d) => !claims.get(d.id));
const toReview = noRole.filter((d) => claims.get(d.id));

console.log(`${users.size} profiles. ${noRole.length} with no role.`);
console.log(`\nSet to "citizen" (${toFix.length}):`);
for (const d of toFix) console.log(`  ${label(d)}`);
console.log(`\nNo profile role but the sign-in has a role claim; NOT changed, re-apply the role on the Users page (${toReview.length}):`);
for (const d of toReview) console.log(`  ${label(d)}  claim: ${claims.get(d.id)}`);
console.log(`\nBarangay Admins with no barangay; NOT changed, pick a barangay on the Users page (${noBarangay.length}):`);
for (const d of noBarangay) console.log(`  ${label(d)}`);

const withRole = users.docs.filter((d) => d.data().role);
for (let i = 0; i < withRole.length; i += 100) {
  const res = await admin.auth().getUsers(withRole.slice(i, i + 100).map((d) => ({ uid: d.id })));
  for (const u of res.users) claims.set(u.uid, u.customClaims?.role || null);
}
const mismatched = withRole.filter((d) => claims.has(d.id) && (claims.get(d.id) || "citizen") !== d.data().role);
console.log(`\nProfile role differs from the sign-in role claim (the rules check the claim); NOT changed. Save the right role on the Users page; if it already shows it, change it and back (${mismatched.length}):`);
for (const d of mismatched) console.log(`  ${label(d)}  profile: ${d.data().role}  claim: ${claims.get(d.id) || "none"}`);

if (!apply) {
  console.log("\nDry run: nothing was changed. Run again with --apply to set the roles listed above.");
  process.exit(0);
}
for (let i = 0; i < toFix.length; i += 400) {
  const batch = db.batch();
  for (const d of toFix.slice(i, i + 400)) batch.update(d.ref, { role: "citizen" });
  await batch.commit();
}
console.log(`\nSet role "citizen" on ${toFix.length} profile(s).`);
