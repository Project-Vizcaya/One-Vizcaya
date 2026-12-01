// Copyright (c) 2026 Project Vizcaya Team. All rights reserved.
// One Vizcaya. Use is governed by the LICENSE file at the repository root.

"use strict";

// Push delivery accounting for broadcasts and announcements (PDRRMO P2).
//
// FCM's sendEachForMulticast returns one result per token. We count them, and
// collect the tokens FCM says are permanently dead (app uninstalled, token
// rotated) so the caller can remove them from user profiles. Only these two
// error codes mean "this token will never work again"; anything else (quota,
// server unavailable, a bad payload) is a failure of this send, not of the
// token, and must not cause a token to be deleted.
//
// A token identifies one app install (one phone). The same token can sit on
// two profiles when one phone was signed in to two accounts (D4.2), so
// recipients are one entry per TOKEN, listing every profile that holds it:
// each phone gets one message, and the counts are phones, not profiles.

const BATCH = 500; // FCM multicast limit
const DEAD_TOKEN_CODES = new Set([
  "messaging/registration-token-not-registered",
  "messaging/invalid-registration-token",
]);

/**
 * @param {{sendEachForMulticast: Function}} messaging  admin.messaging()
 * @param {{token: string, uids: string[]}[]} recipients  one entry per token
 * @param {object} message  multicast message without `tokens`
 * @returns {Promise<{attempted: number, delivered: number, failed: number,
 *   deadTokens: {token: string, uids: string[]}[]}>}
 */
async function sendWithAccounting(messaging, recipients, message) {
  const out = { attempted: recipients.length, delivered: 0, failed: 0, deadTokens: [] };
  for (let i = 0; i < recipients.length; i += BATCH) {
    const batch = recipients.slice(i, i + BATCH);
    let res;
    try {
      res = await messaging.sendEachForMulticast({ ...message, tokens: batch.map((r) => r.token) });
    } catch (e) {
      // The whole batch was refused; no token is known to be dead.
      console.error("FCM batch failed:", e);
      out.failed += batch.length;
      continue;
    }
    res.responses.forEach((r, j) => {
      if (r.success) { out.delivered++; return; }
      out.failed++;
      if (DEAD_TOKEN_CODES.has(r.error?.code)) out.deadTokens.push(batch[j]);
    });
  }
  return out;
}

/**
 * Users with a token, one entry per distinct token (= per phone), with the
 * profiles that hold it, ready for sendWithAccounting.
 * @param {{id: string, data: () => object}[]} userDocs
 * @returns {{token: string, uids: string[]}[]}
 */
function recipientsFrom(userDocs) {
  const byToken = new Map();
  for (const d of userDocs) {
    const token = d.data().fcmToken;
    if (typeof token !== "string" || token.length === 0) continue;
    if (byToken.has(token)) byToken.get(token).uids.push(d.id);
    else byToken.set(token, { token, uids: [d.id] });
  }
  return [...byToken.values()];
}

module.exports = { sendWithAccounting, recipientsFrom, DEAD_TOKEN_CODES, BATCH };
