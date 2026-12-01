// Copyright (c) 2026 Project Vizcaya Team. All rights reserved.
// One Vizcaya. Use is governed by the LICENSE file at the repository root.

"use strict";

const { test } = require("node:test");
const assert = require("node:assert/strict");
const admin = require("firebase-admin");
const { buildEntry } = require("./audit");

test("the entry keeps the serverTimestamp sentinel and Timestamps as they are", () => {
  const when = admin.firestore.Timestamp.fromMillis(1000);
  const e = buildEntry({ actorUid: "u" }, { action: "x", after: { when, nested: { gone: undefined } } });
  assert.ok(e.at instanceof admin.firestore.FieldValue, "at stays a serverTimestamp()");
  assert.ok(e.after.when instanceof admin.firestore.Timestamp);
  assert.deepEqual(e.after.nested, {}, "undefined fields are dropped from plain objects");
  assert.equal(e.summary, null, "missing fields become null");
});
