// Copyright (c) 2026 Project Vizcaya Team. All rights reserved.
// One Vizcaya. Use is governed by the LICENSE file at the repository root.

import { useEffect, useState } from "react";
import {
  collection,
  query,
  orderBy,
  limit,
  onSnapshot,
  doc,
  updateDoc,
  getDocs,
} from "firebase/firestore";
import { db } from "@/lib/firebase";
import type { AdminUser } from "@/types";
import type { AdminRole } from "@/lib/firebase";

export function useUsers() {
  const [users, setUsers] = useState<AdminUser[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const q = query(collection(db, "users"), orderBy("name"), limit(200));
    const unsub = onSnapshot(q, (snap) => {
      setUsers(
        snap.docs.map((d) => ({
          id: d.id,
          ...(d.data() as Omit<AdminUser, "id">),
        }))
      );
      setLoading(false);
    });
    return unsub;
  }, []);

  return { users, loading };
}

export async function saveUserRole(
  uid: string,
  role: AdminRole | "citizen",
  municipality?: string,
  barangay?: string,
) {
  const update: Record<string, unknown> = { role };
  if (municipality !== undefined) update.municipality = municipality;
  // A Barangay admin is scoped to one barangay; clear it for any other role so
  // a demoted/re-scoped account never keeps a stale barangay grant.
  update.barangay = role === "barangay_admin" ? (barangay ?? "") : null;
  await updateDoc(doc(db, "users", uid), update);
}
