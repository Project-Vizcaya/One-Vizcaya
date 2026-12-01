// Copyright (c) 2026 Project Vizcaya Team. All rights reserved.
// One Vizcaya. Use is governed by the LICENSE file at the repository root.

"use strict";

// Windy Point Forecast API v2 (api.windy.com), used by the console's Weather
// page (getWindyForecast) and the strong-wind watch (windyWindWatch). The key
// lives in the WINDY_API_KEY secret and is only ever sent from the server.
// Windy is supplementary, third-party data: never presented as PAGASA's.
//
// Request (POST /api/point-forecast/v2): lat, lon, model, parameters, levels,
// key. The answer has `ts` (ms since epoch) and one array per
// "<parameter>-<level>" key: wind_u-surface and wind_v-surface (m/s),
// gust-surface (m/s), temp-surface (K) and past3hprecip-surface (metres of
// rain in the 3 hours before each time step).

const WINDY_URL = "https://api.windy.com/api/point-forecast/v2";
const TIMEOUT_MS = 15000;

/** A failed Windy request. kind: "timeout" | "network" | "http" | "empty". */
class WindyError extends Error {
  constructor(kind, detail, status = null) {
    super(detail);
    this.name = "WindyError";
    this.kind = kind;
    this.status = status;
  }
}

/**
 * Turns a Windy answer into a simple series, starting at the time step that
 * covers `now` (a model run also returns the hours before it).
 */
function parseWindyResponse(d, now = Date.now()) {
  const ts = Array.isArray(d?.ts) ? d.ts : [];
  const u = d?.["wind_u-surface"] || [];
  const v = d?.["wind_v-surface"] || [];
  const gust = d?.["gust-surface"] || [];
  const tempK = d?.["temp-surface"] || [];
  const precip = d?.["past3hprecip-surface"] || [];
  const firstFuture = ts.findIndex((t) => t > now);
  const start = firstFuture === -1 ? Math.max(0, ts.length - 1) : Math.max(0, firstFuture - 1);
  const series = [];
  for (let i = start; i < ts.length; i++) {
    const windMs = Math.hypot(u[i] ?? 0, v[i] ?? 0);
    series.push({
      ts: ts[i],
      windKmh: Math.round(windMs * 3.6),
      gustKmh: Math.round((gust[i] ?? windMs) * 3.6),
      tempC: tempK[i] != null ? Math.round(tempK[i] - 273.15) : null,
      precipMm: precip[i] != null ? +(precip[i] * 1000).toFixed(1) : 0,
    });
  }
  return series;
}

/**
 * Fetches the forecast for one point. Resolves to a non-empty series or
 * throws a WindyError saying what went wrong.
 */
async function fetchWindyPointForecast(lat, lon, apiKey,
  { fetchImpl = fetch, now = Date.now, timeoutMs = TIMEOUT_MS } = {}) {
  let resp;
  try {
    resp = await fetchImpl(WINDY_URL, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        lat, lon,
        model: "gfs",
        parameters: ["wind", "windGust", "temp", "precip"],
        levels: ["surface"],
        key: apiKey,
      }),
      signal: AbortSignal.timeout(timeoutMs),
    });
  } catch (e) {
    const timedOut = e?.name === "TimeoutError" || e?.name === "AbortError";
    throw new WindyError(timedOut ? "timeout" : "network", String(e?.message ?? e));
  }
  if (!resp.ok) {
    const text = await resp.text().catch(() => "");
    throw new WindyError("http", text.slice(0, 300), resp.status);
  }
  // 204: "the model does not feature any of the requested parameters".
  let data = null;
  if (resp.status !== 204) {
    try { data = await resp.json(); } catch (e) {
      throw new WindyError("empty", `unreadable answer: ${e.message}`, resp.status);
    }
  }
  const series = parseWindyResponse(data, now());
  if (series.length === 0) throw new WindyError("empty", "no time steps in the answer", resp.status);
  return series;
}

/** The readable error code and message for a failed request (safe to show admins). */
function windyErrorToHttps(e) {
  if (e?.kind === "timeout") {
    return { code: "deadline-exceeded",
      message: "The Windy forecast service took too long to answer. Try again in a few minutes." };
  }
  if (e?.kind === "http") {
    if (e.status === 400 || e.status === 401 || e.status === 403) {
      return { code: "unavailable",
        message: `The Windy forecast service refused the request (HTTP ${e.status}). ` +
          "Check that the WINDY_API_KEY secret holds a valid Point Forecast key." };
    }
    if (e.status === 429) {
      return { code: "unavailable",
        message: "Windy's request limit has been reached (HTTP 429). Try again later." };
    }
    return { code: "unavailable",
      message: `The Windy forecast service is unavailable right now (HTTP ${e.status}). Try again in a few minutes.` };
  }
  if (e?.kind === "empty") {
    return { code: "unavailable", message: "Windy returned no forecast for this place right now. Try again later." };
  }
  return { code: "unavailable",
    message: "Couldn't reach the Windy forecast service. Try again in a few minutes." };
}

module.exports = { fetchWindyPointForecast, parseWindyResponse, windyErrorToHttps, WindyError, WINDY_URL, TIMEOUT_MS };
