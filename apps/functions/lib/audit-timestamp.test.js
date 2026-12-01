// Copyright (c) 2026 Project Vizcaya Team. All rights reserved.
// One Vizcaya. Use is governed by the LICENSE file at the repository root.

"use strict";

const { test } = require("node:test");
const assert = require("node:assert/strict");
const admin = require("firebase-admin");
const { buildEntry } = require("./audit");

test("buildEntry keeps the serverTimestamp sentinel for `at` (not an empty map)", () => {
  const e = buildEntry({ actorUid: "u1" }, {
    action: "setting_changed", before: { enabled: false }, after: { enabled: true },
    extra: { decidedAt: admin.firestore.FieldValue.serverTimestamp(), skipped: undefined },
  });
  assert.ok(e.at instanceof admin.firestore.FieldValue);
  assert.ok(e.at.isEqual(admin.firestore.FieldValue.serverTimestamp()));
  assert.ok(e.decidedAt instanceof admin.firestore.FieldValue);
  assert.deepEqual(e.after, { enabled: true });
  assert.ok(!("skipped" in e), "undefined fields are dropped");
  const ts = admin.firestore.Timestamp.fromMillis(1000);
  assert.equal(buildEntry({}, { action: "x", after: { when: ts } }).after.when, ts);
});
