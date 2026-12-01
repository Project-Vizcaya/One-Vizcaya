// Copyright (c) 2026 Project Vizcaya Team. All rights reserved.
// One Vizcaya. Use is governed by the LICENSE file at the repository root.

// Reads the audit log (D7.3). Entries are sorted by `at` (server time, set by
// writeAudit in Cloud Functions). Filters run in Firestore; the composite
// indexes they need are in firestore.indexes.json. Free-text search cannot
// run in Firestore, so it looks through the newest SEARCH_WINDOW entries that
// match the other filters, and says so on the page.

import { useCallback, useEffect, useRef, useState } from "react";
import {
  collection, query, where, orderBy, limit, startAfter, onSnapshot, getDocs, getDoc, doc,
  getCountFromServer, Timestamp,
  type DocumentData, type Query, type QueryConstraint, type QueryDocumentSnapshot,
} from "firebase/firestore";
import { db } from "@/lib/firebase";
import { errorMessage } from "@/lib/callableError";
import { toAuditEntry, type AuditEntry } from "@/lib/auditLog";

export const PAGE_SIZE = 50;
export const SEARCH_WINDOW = 1000;
export const EXPORT_CAP = 10000;

export interface AuditQuery {
  /** Absent: every municipality. null: province-wide entries only. */
  municipality?: string | null;
  action?: string;
  actorUid?: string;
  targetType?: string;
  from?: Date | null;
  to?: Date | null;
}

export function auditQuery(f: AuditQuery): Query<DocumentData> {
  const c: QueryConstraint[] = [];
  // firestore.rules let a Municipal admin read only their town's entries, so
  // their queries always carry this filter.
  if (f.municipality !== undefined) c.push(where("municipality", "==", f.municipality));
  if (f.action) c.push(where("action", "==", f.action));
  if (f.actorUid) c.push(where("actorUid", "==", f.actorUid));
  if (f.targetType) c.push(where("targetType", "==", f.targetType));
  if (f.from) c.push(where("at", ">=", Timestamp.fromDate(f.from)));
  if (f.to) c.push(where("at", "<=", Timestamp.fromDate(f.to)));
  return query(collection(db, "audit_logs"), ...c, orderBy("at", "desc"));
}

function readable(e: unknown): string {
  const code = String((e as { code?: string })?.code ?? "").replace(/^firestore\//, "");
  if (code === "failed-precondition") {
    return "This combination of filters needs a database index that is not set up yet. Remove a filter, " +
      "or ask the One Vizcaya team to deploy the Firestore indexes.";
  }
  return errorMessage(e, "Could not load the audit log. Check the connection and try again.");
}

const keyOf = (f: AuditQuery) => JSON.stringify(f);

/** One page of entries, kept live, plus the total count for the filters. */
export function useAuditPage(f: AuditQuery, enabled: boolean) {
  const key = keyOf(f);
  const [pg, setPg] = useState({ key, page: 0 });
  const page = pg.key === key ? pg.page : 0;
  const cursors = useRef<{ key: string; docs: QueryDocumentSnapshot[] }>({ key, docs: [] });
  if (cursors.current.key !== key) cursors.current = { key, docs: [] };

  const [entries, setEntries] = useState<AuditEntry[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [total, setTotal] = useState<number | null>(null);
  const [newest, setNewest] = useState<string | null>(null);

  useEffect(() => {
    if (!enabled) return;
    const base = auditQuery(f);
    const after = page > 0 ? cursors.current.docs[page - 1] : undefined;
    setLoading(true);
    setError(null);
    const q = after ? query(base, startAfter(after), limit(PAGE_SIZE)) : query(base, limit(PAGE_SIZE));
    return onSnapshot(q, (snap) => {
      if (snap.docs.length) cursors.current.docs[page] = snap.docs[snap.docs.length - 1];
      setEntries(snap.docs.map((d) => toAuditEntry(d.id, d.data())));
      if (page === 0) setNewest(snap.docs[0]?.id ?? null);
      setLoading(false);
    }, (e) => {
      console.error("audit log:", e);
      setError(readable(e));
      setLoading(false);
    });
  }, [key, page, enabled]); // eslint-disable-line react-hooks/exhaustive-deps

  // Recounted when the filters change or a new entry arrives.
  useEffect(() => {
    if (!enabled) return;
    let live = true;
    getCountFromServer(auditQuery(f))
      .then((s) => { if (live) setTotal(s.data().count); })
      .catch((e) => { console.error("audit log count:", e); if (live) setTotal(null); });
    return () => { live = false; };
  }, [key, newest, enabled]); // eslint-disable-line react-hooks/exhaustive-deps

  const setPage = useCallback((p: number) => setPg({ key, page: Math.max(0, p) }), [key]);
  const hasNext = entries.length === PAGE_SIZE && (total === null || (page + 1) * PAGE_SIZE < total);
  return { entries, loading, error, total, page, setPage, hasNext };
}

/** The newest SEARCH_WINDOW entries for the filters, for free-text search. */
export function useAuditSearchWindow(f: AuditQuery, enabled: boolean) {
  const key = keyOf(f);
  const [rows, setRows] = useState<AuditEntry[]>([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [capped, setCapped] = useState(false);

  useEffect(() => {
    if (!enabled) return;
    let live = true;
    setLoading(true);
    setError(null);
    getDocs(query(auditQuery(f), limit(SEARCH_WINDOW)))
      .then((snap) => {
        if (!live) return;
        setRows(snap.docs.map((d) => toAuditEntry(d.id, d.data())));
        setCapped(snap.size === SEARCH_WINDOW);
        setLoading(false);
      })
      .catch((e) => {
        console.error("audit log search:", e);
        if (live) { setError(readable(e)); setLoading(false); }
      });
    return () => { live = false; };
  }, [key, enabled]); // eslint-disable-line react-hooks/exhaustive-deps

  return { rows, loading, error, capped };
}

/** Every entry for the filters (up to EXPORT_CAP), for the CSV. */
export async function fetchAuditForExport(f: AuditQuery): Promise<{ rows: AuditEntry[]; capped: boolean }> {
  const base = auditQuery(f);
  const rows: AuditEntry[] = [];
  let last: QueryDocumentSnapshot | undefined;
  while (rows.length < EXPORT_CAP) {
    const snap = await getDocs(last ? query(base, startAfter(last), limit(500)) : query(base, limit(500)));
    rows.push(...snap.docs.map((d) => toAuditEntry(d.id, d.data())));
    if (snap.size < 500) return { rows, capped: false };
    last = snap.docs[snap.docs.length - 1];
  }
  return { rows: rows.slice(0, EXPORT_CAP), capped: true };
}

/**
 * The earliest entries (written by the console itself, with `timestamp` and
 * `details` but no `at`), which the main list cannot sort in. Provincial
 * roles only: they carry no municipality.
 */
export function useEarlierFormatEntries(enabled: boolean) {
  const [rows, setRows] = useState<AuditEntry[]>([]);
  useEffect(() => {
    if (!enabled) return;
    let live = true;
    getDocs(query(collection(db, "audit_logs"), orderBy("timestamp", "desc"), limit(50)))
      .then((snap) => {
        if (live) setRows(snap.docs.map((d) => toAuditEntry(d.id, d.data())).filter((e) => e.legacy));
      })
      .catch((e) => console.error("audit log (earlier format):", e));
    return () => { live = false; };
  }, [enabled]);
  return rows;
}

const nameCache = new Map<string, string | null>();

const missing = (uids: (string | null | undefined)[]) =>
  [...new Set(uids.filter((u): u is string => !!u))].filter((u) => !nameCache.has(u)).sort();

/** Looks up names for uids not yet known (an unreadable or deleted profile has none). */
export async function loadUserNames(uids: (string | null | undefined)[]) {
  await Promise.all(missing(uids).map(async (uid) => {
    try {
      const n = (await getDoc(doc(db, "users", uid))).data()?.name;
      nameCache.set(uid, typeof n === "string" && n.trim() ? n.trim() : null);
    } catch {
      nameCache.set(uid, null);
    }
  }));
}

/** Names for uids that older entries carry without one. */
export function useUserNames(uids: (string | null | undefined)[]) {
  const [version, setVersion] = useState(0);
  const wanted = missing(uids).join(",");
  useEffect(() => {
    if (!wanted) return;
    let live = true;
    loadUserNames(wanted.split(",")).then(() => { if (live) setVersion((v) => v + 1); });
    return () => { live = false; };
  }, [wanted]);
  const nameOf = useCallback((uid: string | null) => (uid ? nameCache.get(uid) ?? null : null),
    [version]); // eslint-disable-line react-hooks/exhaustive-deps
  return nameOf;
}

export interface AdminAccount { uid: string; name: string; role: string; municipality: string | null }

const ADMIN_ROLES = ["barangay_admin", "municipal_admin", "provincial_admin", "super_admin", "admin", "auditor"];

/** Admin accounts, for the "Actor" filter. */
export function useAdminAccounts() {
  const [admins, setAdmins] = useState<AdminAccount[]>([]);
  useEffect(() => {
    let live = true;
    getDocs(query(collection(db, "users"), where("role", "in", ADMIN_ROLES)))
      .then((snap) => {
        if (!live) return;
        setAdmins(snap.docs.map((d) => {
          const x = d.data();
          return {
            uid: d.id,
            name: typeof x.name === "string" && x.name.trim() ? x.name.trim() : "(no name)",
            role: String(x.role ?? ""),
            municipality: typeof x.municipality === "string" ? x.municipality : null,
          };
        }).sort((a, b) => a.name.localeCompare(b.name)));
      })
      .catch((e) => console.error("admin accounts:", e));
    return () => { live = false; };
  }, []);
  return admins;
}
