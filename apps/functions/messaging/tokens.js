// Copyright (c) 2026 Project Vizcaya Team. All rights reserved.
// One Vizcaya. Use is governed by the LICENSE file at the repository root.

"use strict";

// FCM token ownership (D4.2). A token identifies one app install, so it
// belongs to the account signed in on that phone right now. When a profile
// gets a token, the onFcmTokenClaimed trigger removes that token from every
// other profile, so a phone used for an admin and a citizen login receives
// only the signed-in account's pushes.

/**
 * The FCM token this write gave the profile, or null when the write did not
 * set a new one (no token, the same token as before, or the doc was deleted).
 * @param {object|undefined} before  profile data before the write
 * @param {object|undefined} after   profile data after the write
 * @returns {string|null}
 */
function claimedToken(before, after) {
  const token = after && typeof after.fcmToken === "string" ? after.fcmToken : "";
  if (!token) return null;
  const previous = before && typeof before.fcmToken === "string" ? before.fcmToken : "";
  return token === previous ? null : token;
}

module.exports = { claimedToken };
