// Copyright (c) 2026 Project Vizcaya Team. All rights reserved.
// One Vizcaya. Use is governed by the LICENSE file at the repository root.

"use strict";

const { test } = require("node:test");
const assert = require("node:assert/strict");
const { fetchWindyPointForecast, parseWindyResponse, windyErrorToHttps, WindyError, WINDY_URL } = require("./windy");

const H = 3600e3;
const T0 = Date.UTC(2026, 10, 30, 0, 0); // 8 AM Manila
// A Windy-shaped answer: 3-hourly steps from 6 h before T0.
const answer = () => ({
  ts: [T0 - 6 * H, T0 - 3 * H, T0, T0 + 3 * H, T0 + 6 * H],
  units: { "temp-surface": "K", "wind_u-surface": "m*s-1", "past3hprecip-surface": "m" },
  "wind_u-surface": [1, 2, 3, 4, 10],
  "wind_v-surface": [0, 0, 4, 0, 0],
  "gust-surface": [2, 3, 8, null, 20],
  "temp-surface": [295.15, 296.15, 298.15, null, 300.15],
  "past3hprecip-surface": [0, 0, 0.0025, null, 0.012],
});
const res = (status, body) => ({
  ok: status >= 200 && status < 300, status,
  json: async () => (typeof body === "string" ? JSON.parse(body) : body),
  text: async () => (typeof body === "string" ? body : JSON.stringify(body)),
});

test("parse: starts at the step covering now and converts units", () => {
  const s = parseWindyResponse(answer(), T0 + H);
  assert.deepEqual(s.map((x) => x.ts), [T0, T0 + 3 * H, T0 + 6 * H]);
  assert.deepEqual(s[0], { ts: T0, windKmh: 18, gustKmh: 29, tempC: 25, precipMm: 2.5 });
  // Missing values: gust falls back to the wind, temperature stays unknown, rain 0.
  assert.deepEqual(s[1], { ts: T0 + 3 * H, windKmh: 14, gustKmh: 14, tempC: null, precipMm: 0 });
  assert.equal(s[2].precipMm, 12);
  assert.equal(s[2].gustKmh, 72);
});

test("parse: exactly on a step, and answers that are all past or empty", () => {
  assert.equal(parseWindyResponse(answer(), T0)[0].ts, T0);
  assert.deepEqual(parseWindyResponse(answer(), T0 + 99 * H).map((x) => x.ts), [T0 + 6 * H]);
  assert.deepEqual(parseWindyResponse(null, T0), []);
  assert.deepEqual(parseWindyResponse({ ts: "x" }, T0), []);
});

test("fetch: sends the documented v2 request with the key in the body", async () => {
  let seen;
  const s = await fetchWindyPointForecast(16.4833, 121.15, "k123", {
    now: () => T0 + H,
    fetchImpl: async (url, init) => { seen = { url, init }; return res(200, answer()); },
  });
  assert.equal(s.length, 3);
  assert.equal(seen.url, WINDY_URL);
  assert.equal(seen.init.method, "POST");
  assert.ok(seen.init.signal, "a timeout signal is attached");
  assert.deepEqual(JSON.parse(seen.init.body), {
    lat: 16.4833, lon: 121.15, model: "gfs",
    parameters: ["wind", "windGust", "temp", "precip"], levels: ["surface"], key: "k123",
  });
});

test("fetch: each failure becomes a WindyError of the right kind", async () => {
  const kind = (fetchImpl) => fetchWindyPointForecast(1, 2, "k", { fetchImpl, now: () => T0 })
    .then(() => assert.fail("should throw"), (e) => { assert.ok(e instanceof WindyError); return e; });

  const http = await kind(async () => res(403, "Invalid API key"));
  assert.equal(http.kind, "http");
  assert.equal(http.status, 403);
  assert.equal(http.message, "Invalid API key");

  const timeout = await kind(async () => { const e = new Error("aborted"); e.name = "TimeoutError"; throw e; });
  assert.equal(timeout.kind, "timeout");

  assert.equal((await kind(async () => { throw new TypeError("fetch failed"); })).kind, "network");
  assert.equal((await kind(async () => res(204, ""))).kind, "empty");
  assert.equal((await kind(async () => res(200, "<html>"))).kind, "empty");
  assert.equal((await kind(async () => res(200, { ts: [] }))).kind, "empty");
});

test("fetch: a real timeout aborts a hung request", async () => {
  const hung = (url, init) => new Promise((_, reject) =>
    init.signal.addEventListener("abort", () => reject(init.signal.reason)));
  // AbortSignal.timeout's timer does not hold the process open; this one does.
  const keepAlive = setTimeout(() => {}, 5000);
  const e = await fetchWindyPointForecast(1, 2, "k", { fetchImpl: hung, timeoutMs: 20 }).catch((x) => x);
  clearTimeout(keepAlive);
  assert.equal(e.kind, "timeout");
});

test("errors map to readable callable errors, never a bare code", () => {
  const m = (e) => windyErrorToHttps(e);
  assert.equal(m(new WindyError("timeout", "x")).code, "deadline-exceeded");
  const refused = m(new WindyError("http", "x", 401));
  assert.equal(refused.code, "unavailable");
  assert.match(refused.message, /HTTP 401/);
  assert.match(refused.message, /WINDY_API_KEY/);
  assert.match(m(new WindyError("http", "x", 503)).message, /unavailable right now \(HTTP 503\)/);
  assert.match(m(new WindyError("http", "x", 429)).message, /limit/);
  assert.equal(m(new WindyError("empty", "x")).code, "unavailable");
  assert.equal(m(new WindyError("network", "x")).code, "unavailable");
  for (const e of [new WindyError("timeout", ""), new WindyError("http", "", 500), new Error("?")]) {
    assert.ok(m(e).message.length > 20);
  }
});
