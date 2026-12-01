// Copyright (c) 2026 Project Vizcaya Team. All rights reserved.
// One Vizcaya. Use is governed by the LICENSE file at the repository root.

const test = require("node:test");
const assert = require("node:assert");
const { HttpsError } = require("firebase-functions/v2/https");
const { wrap } = require("./callable");

test("HttpsErrors pass through unchanged", async () => {
  const fn = wrap("t", async () => { throw new HttpsError("permission-denied", "Admins only."); });
  await assert.rejects(fn({}), (e) => e.code === "permission-denied" && e.message === "Admins only.");
});

test("unexpected errors become a readable internal error with a reference", async () => {
  const orig = console.error;
  console.error = () => {};
  try {
    const fn = wrap("t", async () => { throw new TypeError("x is undefined"); });
    await assert.rejects(fn({}), (e) =>
      e instanceof HttpsError && e.code === "internal" &&
      /unexpected error/.test(e.message) && !/undefined/.test(e.message) &&
      typeof e.details.ref === "string");
  } finally {
    console.error = orig;
  }
});

test("results are returned", async () => {
  assert.deepStrictEqual(await wrap("t", async () => ({ ok: 1 }))({}), { ok: 1 });
});
