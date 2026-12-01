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
  getDocs,
  Timestamp,
  deleteDoc,
  writeBatch,
} from "firebase/firestore";
import { httpsCallable } from "firebase/functions";
import { db, functions } from "@/lib/firebase";
import type { AdminUser, AuditLog, DeletedAccount } from "@/types";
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

// Role changes go through setAdminRole (Super Admin only), which sets the
// sign-in role claim and the profile together, refuses a Barangay Admin with
// no barangay or removing the last Super Admin, and writes user_role_changed
// to the Audit Log (D8.2). A direct profile write did none of that.
export async function saveUserRole(
  uid: string,
  role: AdminRole | "citizen",
  municipality?: string,
  barangay?: string,
) {
  await httpsCallable(functions, "setAdminRole")({ uid, role, municipality, barangay });
}

// Account actions (D8). Each callable checks that the caller is a Super Admin
// and writes the Audit Log entry; see apps/functions/users/.
export async function deleteUsers(uids: string[], reason?: string) {
  const res = await httpsCallable(functions, "deleteUsers")({ uids, reason });
  return res.data as { deleted: number; reportsArchived: number };
}

export async function setUserDeactivated(uid: string, deactivated: boolean, reason?: string) {
  await httpsCallable(functions, "setUserDeactivated")({ uid, deactivated, reason });
}

export async function markTestAccount(uid: string, test: boolean) {
  await httpsCallable(functions, "markTestAccount")({ uid, test });
}

export async function unblockDeletedNumber(uid: string) {
  await httpsCallable(functions, "unblockDeletedNumber")({ uid });
}

/** Deleted accounts whose number is still blocked (Super Admin only, by rules). */
export function useDeletedAccounts(enabled: boolean) {
  const [accounts, setAccounts] = useState<DeletedAccount[]>([]);
  const [loading, setLoading] = useState(enabled);

  useEffect(() => {
    if (!enabled) return;
    const q = query(collection(db, "deleted_accounts"), orderBy("deletedAt", "desc"), limit(200));
    const unsub = onSnapshot(q, (snap) => {
      setAccounts(snap.docs.map((d) => {
        const x = d.data();
        return {
          id: d.id,
          deletedAt: x.deletedAt instanceof Timestamp ? x.deletedAt.toDate() : undefined,
          blockedUntil: x.blockedUntil instanceof Timestamp ? x.blockedUntil.toDate() : undefined,
          deletedBy: x.deletedBy ?? "",
          reason: x.reason ?? null,
          phoneHint: x.phoneHint ?? null,
        };
      }));
      setLoading(false);
    }, () => setLoading(false));
    return unsub;
  }, [enabled]);

  return { accounts, loading };
}

export function useAuditLog() {
  const [logs, setLogs] = useState<AuditLog[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const q = query(collection(db, "audit_logs"), orderBy("timestamp", "desc"), limit(50));
    const unsub = onSnapshot(q, (snap) => {
      setLogs(
        snap.docs.map((d) => {
          const data = d.data();
          return {
            id: d.id,
            action: data.action ?? "",
            details: data.details ?? {},
            userId: data.userId ?? "",
            timestamp: data.timestamp instanceof Timestamp ? data.timestamp.toDate() : new Date(),
            ipAddress: data.ipAddress,
          } as AuditLog;
        })
      );
      setLoading(false);
    });
    return unsub;
  }, []);

  return { logs, loading };
}

// Super-admin only (enforced by Firestore rules: audit_logs delete requires
// isSuperAdmin). Deletes a single audit entry.
export async function deleteAuditLog(id: string) {
  await deleteDoc(doc(db, "audit_logs", id));
}

// Super-admin only. Clears the currently-loaded audit entries in one batch.
export async function clearAuditLogs(ids: string[]) {
  const batch = writeBatch(db);
  for (const id of ids) batch.delete(doc(db, "audit_logs", id));
  await batch.commit();
}
