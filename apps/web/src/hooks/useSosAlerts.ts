// Copyright (c) 2026 Project Vizcaya Team. All rights reserved.
// One Vizcaya. Use is governed by the LICENSE file at the repository root.

import { useEffect, useState } from "react";
import {
  collection, query, where, orderBy, limit, onSnapshot,
  doc, updateDoc, Timestamp, serverTimestamp,
} from "firebase/firestore";
import { db, auth } from "@/lib/firebase";
import { useAuthStore } from "@/stores/authStore";
import type { SosAlert, SosPriorClosures, SosStatus } from "@/types";

const OPEN: SosStatus[] = ["active", "dispatched"];

const ts = (v: unknown) => (v instanceof Timestamp ? v.toDate() : undefined);
const num = (v: unknown) => (typeof v === "number" ? v : undefined);

function priorOf(v: unknown): SosPriorClosures | undefined {
  if (!v || typeof v !== "object") return undefined;
  const p = v as Record<string, unknown>;
  const falseAlarmCount = num(p.falseAlarmCount) ?? 0;
  const abuseCount = num(p.abuseCount) ?? 0;
  if (falseAlarmCount <= 0 && abuseCount <= 0) return undefined;
  return { falseAlarmCount, abuseCount, lastFalseAlarmAt: ts(p.lastFalseAlarmAt), lastAbuseAt: ts(p.lastAbuseAt) };
}

function toAlert(id: string, d: Record<string, unknown>): SosAlert {
  return {
    id,
    uid: (d.uid as string) ?? "",
    name: (d.name as string) ?? "Unknown",
    phone: (d.phone as string) ?? "",
    municipality: (d.municipality as string) ?? "",
    barangay: (d.barangay as string) || undefined,
    lat: num(d.lat),
    lng: num(d.lng),
    accuracy: num(d.accuracy),
    status: (d.status as SosStatus) ?? "active",
    note: d.note as string | undefined,
    tracking: (d.tracking as boolean) ?? false,
    verified: (d.verified as boolean) ?? false,
    flagged: (d.flagged as boolean) ?? false,
    flagReason: d.flagReason as string | undefined,
    disposition: d.disposition as string | undefined,
    priorClosures: priorOf(d.priorClosures),
    createdAt: ts(d.createdAt),
    updatedAt: ts(d.updatedAt),
  };
}

// Live OPEN emergencies, scoped to the acting admin's tier exactly like reports:
// province-wide for provincial+, their town for a municipal admin, their
// barangay for a barangay admin (the rules require the matching query filters).
export function useSosAlerts() {
  const [alerts, setAlerts] = useState<SosAlert[]>([]);
  const [loading, setLoading] = useState(true);
  const user = useAuthStore((s) => s.user);
  const municipality = useAuthStore((s) => s.getEffectiveMunicipality());
  const barangay = user?.role === "barangay_admin" ? (user.barangay ?? "") : null;

  useEffect(() => {
    const base = collection(db, "sos_alerts");
    const q =
      barangay !== null && municipality
        ? query(base,
            where("municipality", "==", municipality),
            where("barangay", "==", barangay),
            where("status", "in", OPEN),
            orderBy("createdAt", "desc"), limit(100))
        : municipality
          ? query(base,
              where("municipality", "==", municipality),
              where("status", "in", OPEN),
              orderBy("createdAt", "desc"), limit(100))
          : query(base,
              where("status", "in", OPEN),
              orderBy("createdAt", "desc"), limit(100));

    const unsub = onSnapshot(
      q,
      (snap) => { setAlerts(snap.docs.map((s) => toAlert(s.id, s.data()))); setLoading(false); },
      (err)  => { console.error("SOS listener:", err); setLoading(false); },
    );
    return unsub;
  }, [municipality, barangay]);

  return { alerts, loading };
}

// Operator confirms the SOS is real after calling/messaging the person.
export async function verifySos(id: string) {
  const uid = auth.currentUser?.uid ?? null;
  await updateDoc(doc(db, "sos_alerts", id), {
    verified: true, verifiedBy: uid, verifiedAt: Timestamp.now(), updatedAt: Timestamp.now(),
  });
}

export async function dispatchSos(id: string) {
  const uid = auth.currentUser?.uid ?? null;
  await updateDoc(doc(db, "sos_alerts", id), {
    status: "dispatched", dispatchedBy: uid, dispatchedAt: Timestamp.now(), updatedAt: Timestamp.now(),
  });
}

export type SosClosureReason = "resolved" | "false_alarm" | "abuse";

// Staff close (P0). The status is 'resolved', the terminal value the
// resident's app already knows ("I'm safe now" writes 'cancelled'); the reason
// goes in closureReason. disposition / resolvedBy / resolvedAt are kept for
// the mobile admin app. onSosAlertUpdated then tells the resident's phone,
// audits the closure and adds a false alarm or misuse to the resident's record
// (sos_history), which staff see on that resident's next SOS.
// firestore.rules require closedBy == you and closedAt == server time.
export async function closeSos(id: string, reason: SosClosureReason) {
  const uid = auth.currentUser?.uid;
  if (!uid) throw new Error("Your session has ended. Sign in again.");
  await updateDoc(doc(db, "sos_alerts", id), {
    status: "resolved", closureReason: reason, closedBy: uid, closedAt: serverTimestamp(),
    disposition: reason, resolvedBy: uid, resolvedAt: serverTimestamp(),
    tracking: false, updatedAt: serverTimestamp(),
  });
}
