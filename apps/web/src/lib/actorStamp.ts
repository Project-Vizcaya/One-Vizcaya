// Copyright (c) 2026 Project Vizcaya Team. All rights reserved.
// One Vizcaya. Use is governed by the LICENSE file at the repository root.

import { serverTimestamp } from "firebase/firestore";
import { auth } from "@/lib/firebase";

/**
 * Who made this change, for the audit log (D7.1). Spread into a write; the
 * audit triggers name `updatedBy` as the actor, and firestore.rules accept it
 * only as the signed-in admin at the server's time.
 */
export function actorStamp() {
  const uid = auth.currentUser?.uid;
  return uid ? { updatedBy: uid, updatedAt: serverTimestamp() } : {};
}
