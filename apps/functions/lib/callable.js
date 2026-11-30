// Copyright (c) 2026 Project Vizcaya Team. All rights reserved.
// One Vizcaya. Use is governed by the LICENSE file at the repository root.

// Every callable function is declared through callable() so that an
// unexpected exception never reaches the client as a bare "internal". It is
// logged in full on the server, and the client gets a readable message with a
// short reference to find the log entry.
//
// A bare "internal" that still reaches the browser (no reference) means the
// request never ran this code: the Cloud Run service refused it (most often
// a missing allUsers "Cloud Run Invoker" binding after a deploy that could not
// set it) or the function is not deployed. See
// docs/1-build-and-test/Test-Build-Guide.md → "If a console button says internal".
const { onCall, HttpsError } = require("firebase-functions/v2/https");
const { randomBytes } = require("node:crypto");

const UNEXPECTED =
  "The server hit an unexpected error. Try again in a minute. If it keeps happening, " +
  "send this reference to the One Vizcaya team";

function wrap(name, handler) {
  return async (request) => {
    try {
      return await handler(request);
    } catch (e) {
      if (e instanceof HttpsError) throw e;
      const ref = randomBytes(4).toString("hex");
      console.error(`[${name}] unexpected error (ref ${ref}):`, e);
      throw new HttpsError("internal", `${UNEXPECTED}: ${ref}.`, { ref });
    }
  };
}

/** callable(name, handler) or callable(name, options, handler). */
function callable(name, opts, handler) {
  if (typeof opts === "function") [opts, handler] = [{}, opts];
  return onCall(opts, wrap(name, handler));
}

module.exports = { callable, wrap };
