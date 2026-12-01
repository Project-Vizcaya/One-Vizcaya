// Copyright (c) 2026 Project Vizcaya Team. All rights reserved.
// One Vizcaya. Use is governed by the LICENSE file at the repository root.

// One readable message for any failed Firebase call (callable functions,
// Firestore, Storage). Never show a bare code such as "internal" to staff.
// Server functions throw readable HttpsError messages (apps/functions/lib/
// callable.js); this maps the remaining bare codes to a sentence and a next step.

type FirebaseLikeError = { code?: string; message?: string; details?: unknown };

const BY_CODE: Record<string, string> = {
  "permission-denied": "Your account isn't allowed to do this.",
  unauthenticated: "Your session has ended. Sign in again.",
  unavailable: "The service is unavailable right now. Check the connection and try again in a few minutes.",
  "deadline-exceeded": "The service took too long to answer. Try again in a few minutes.",
  "resource-exhausted": "Too many requests right now. Wait a minute and try again.",
  "not-found": "That item no longer exists.",
  "already-exists": "That item already exists.",
  "failed-precondition": "This can't be done right now.",
  "invalid-argument": "Some of the details aren't valid. Check them and try again.",
  cancelled: "The request was cancelled.",
};

// What the browser SDK reports when the request never reached our code
// (function not deployed, or Cloud Run refused it before CORS headers).
const UNREACHABLE =
  "Couldn't reach the server function. It may not be deployed, or its access setting needs fixing " +
  "(see the Test Build Guide: \"If a console button says internal\").";

export function errorMessage(e: unknown, fallback = "Something went wrong. Try again."): string {
  const err = (e ?? {}) as FirebaseLikeError;
  const code = (err.code ?? "").replace(/^(functions|firestore|storage|auth)\//, "");
  const raw = (err.message ?? "").trim();
  // A server-written message is readable as is; a bare code ("internal",
  // "INTERNAL", "permission-denied") is not.
  const bare = !raw || raw.toLowerCase() === code.toLowerCase() || /^[a-z-]+$/i.test(raw);
  if (code === "internal" && bare) return UNREACHABLE;
  if (!bare && !raw.startsWith("Missing or insufficient permissions")) return raw;
  return BY_CODE[code] ?? fallback;
}
