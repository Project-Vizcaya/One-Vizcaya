// Copyright (c) 2026 Project Vizcaya Team. All rights reserved.
// One Vizcaya. Use is governed by the LICENSE file at the repository root.

"use strict";

const { test } = require("node:test");
const assert = require("node:assert/strict");
const { claimedToken } = require("./tokens");

test("a new or changed token is claimed", () => {
  assert.equal(claimedToken(undefined, { fcmToken: "t1" }), "t1", "profile created with a token");
  assert.equal(claimedToken({}, { fcmToken: "t1" }), "t1", "first token");
  assert.equal(claimedToken({ fcmToken: "t0" }, { fcmToken: "t1" }), "t1", "token rotated");
});

test("nothing is claimed when the token did not change or was removed", () => {
  assert.equal(claimedToken({ fcmToken: "t1" }, { fcmToken: "t1", name: "x" }), null, "other field edited");
  assert.equal(claimedToken({ fcmToken: "t1" }, {}), null, "token removed");
  assert.equal(claimedToken({ fcmToken: "t1" }, undefined), null, "profile deleted");
  assert.equal(claimedToken({}, { fcmToken: "" }), null);
  assert.equal(claimedToken({}, { fcmToken: null }), null);
  assert.equal(claimedToken({}, { fcmToken: 42 }), null);
});
