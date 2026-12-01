// Copyright (c) 2026 Project Vizcaya Team. All rights reserved.
// One Vizcaya. Use is governed by the LICENSE file at the repository root.

"use strict";

// The official PAGASA feed switch (D3.2), flipped from the console's Weather
// page through the setPagasaFeed callable.
//
// There is ONE switch for every PAGASA request: config/weather
// .pagasaMobileEnabled (the name is older than this switch). Off: no Cloud
// Function calls PAGASA (pagasaRegionalWatch, pagasaMobileWatch and
// getPagasaForecast all check it) and the console and app say the data is
// turned off. It is mirrored as `enabled` on pagasa_products/nueva_vizcaya,
// which every signed-in user can read, so the resident app can tell "turned
// off" from "unavailable" without reading config.

const { HttpsError } = require("firebase-functions/v2/https");
const { writeAudit, actorInfo } = require("../lib/audit");

// Who may flip it: Super Admins, until the project lead says otherwise (open
// question 7). firestore.rules (match /config) enforces the same for direct
// writes, and the console's PAGASA_FEED_ROLES hides the switch from others.
const PAGASA_FEED_ROLES = ["super_admin"];

/**
 * Sets the switch and records it in the Audit Log, in one transaction.
 * @returns {Promise<{enabled: boolean, changed: boolean}>}
 */
async function setPagasaFeed(db, { uid, role, enabled }) {
  if (!PAGASA_FEED_ROLES.includes(role)) {
    throw new HttpsError("permission-denied", "Only a Super Admin can turn official PAGASA data on or off.");
  }
  if (typeof enabled !== "boolean") {
    throw new HttpsError("invalid-argument", "Say whether official PAGASA data should be on or off.");
  }
  const cfgRef = db.doc("config/weather");
  const productRef = db.doc("pagasa_products/nueva_vizcaya");
  const actor = await actorInfo(db, uid);
  return db.runTransaction(async (tx) => {
    const before = (await tx.get(cfgRef)).get("pagasaMobileEnabled") === true;
    if (before === enabled) return { enabled, changed: false };
    tx.set(cfgRef, { pagasaMobileEnabled: enabled }, { merge: true });
    tx.set(productRef, { enabled }, { merge: true });
    await writeAudit(db, {
      actor,
      action: "setting_changed",
      municipality: null,
      targetType: "setting",
      targetId: "pagasa_feed",
      summary: enabled
        ? "Turned official PAGASA data on: the server fetches PAGASA forecasts and alerts again."
        : "Turned official PAGASA data off: the server stops all PAGASA requests.",
      before: { enabled: before },
      after: { enabled },
      source: "dashboard",
    }, { tx });
    return { enabled, changed: true };
  });
}

module.exports = { setPagasaFeed, PAGASA_FEED_ROLES };
