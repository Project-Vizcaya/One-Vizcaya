// Copyright (c) 2026 Project Vizcaya Team. All rights reserved.
// One Vizcaya. Use is governed by the LICENSE file at the repository root.

import { useEffect, useMemo, useState } from "react";
import { createFileRoute, Link } from "@tanstack/react-router";
import { httpsCallable } from "firebase/functions";
import { ClipboardList, ChevronDown, Download, Loader2, Search, X, ExternalLink } from "lucide-react";
import { Card, CardContent } from "@/components/ui/card";
import { Skeleton } from "@/components/ui/skeleton";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Select, SelectContent, SelectGroup, SelectItem, SelectLabel, SelectTrigger, SelectValue } from "@/components/ui/select";
import { functions } from "@/lib/firebase";
import { useAuthStore } from "@/stores/authStore";
import {
  useAuditPage, useAuditSearchWindow, useEarlierFormatEntries, useUserNames, useAdminAccounts,
  fetchAuditForExport, loadUserNames, PAGE_SIZE, type AuditQuery,
} from "@/hooks/useAuditLog";
import {
  AUDIT_ACTIONS, CATEGORY_ORDER, TARGET_TYPES, actionLabel, auditCsv, describe, manilaDay, manilaTime,
  otherRef, reportRef, roleAndScope, searchText, systemActor, type AuditEntry,
} from "@/lib/auditLog";
import { MUNICIPALITIES } from "@/data/municipalities";
import { errorMessage } from "@/lib/callableError";
import { toast } from "@/hooks/useToast";
import { cn, timeAgo } from "@/lib/utils";

export const Route = createFileRoute("/dashboard/audit")({
  component: AuditPage,
});

// Read the whole province's log and follow the Scope selector: provincial
// roles and the read-only Auditor / Oversight role.
const PROVINCIAL = ["admin", "provincial_admin", "super_admin", "auditor"];
const ALL = "all";
const PROVINCE_ONLY = "__province";

type NameOf = (uid: string | null) => string | null;

function actorOf(e: AuditEntry, nameOf: NameOf): { name: string; role: string; unknown: boolean } {
  const role = roleAndScope(e.actorRole, e.actorMunicipality);
  if (e.actorName) return { name: e.actorName, role, unknown: false };
  if (e.actorUid) return { name: nameOf(e.actorUid) ?? `Admin ${e.actorUid.slice(0, 6)}…`, role, unknown: false };
  const sys = systemActor(e);
  if (sys) return { name: sys, role: "", unknown: false };
  return { name: "Unknown admin", role: "", unknown: true };
}

// The audit log is read-only for everyone: entries are written by Cloud
// Functions and firestore.rules refuse every client create, update and delete.
function AuditPage() {
  const { user, viewAs, viewMunicipality, setViewAs } = useAuthStore();
  const provincial = PROVINCIAL.includes(user?.role ?? "");
  const canRead = provincial || user?.role === "municipal_admin";
  // A Municipal admin sees only their own town (the rules allow nothing
  // else); provincial roles follow the Scope selector.
  const scopeTown = provincial ? (viewAs === "municipal" ? viewMunicipality : null) : (user?.municipality ?? null);
  const townLocked = !provincial || !!scopeTown;
  const enabled = canRead && (provincial || !!scopeTown);
  // The Auditor has no Live Reports, Emergencies or Broadcast pages to open.
  const canOpen = user?.role !== "auditor";

  const [search, setSearch] = useState("");
  const [from, setFrom] = useState("");
  const [to, setTo] = useState("");
  const [muni, setMuni] = useState(ALL);
  const [action, setAction] = useState(ALL);
  const [actor, setActor] = useState(ALL);
  const [target, setTarget] = useState(ALL);
  const [exporting, setExporting] = useState(false);

  const q: AuditQuery = {
    ...(townLocked ? { municipality: scopeTown } : muni === ALL ? {} : { municipality: muni === PROVINCE_ONLY ? null : muni }),
    ...(action !== ALL ? { action } : {}),
    ...(actor !== ALL ? { actorUid: actor } : {}),
    ...(target !== ALL ? { targetType: target } : {}),
    from: manilaDay(from, false),
    to: manilaDay(to, true),
  };
  const term = search.trim().toLowerCase();
  const searching = term.length > 0;

  const paged = useAuditPage(q, enabled && !searching);
  const win = useAuditSearchWindow(q, enabled && searching);
  const earlier = useEarlierFormatEntries(enabled && provincial && !scopeTown);
  const admins = useAdminAccounts();

  const pool = searching ? win.rows : paged.entries;
  const nameOf = useUserNames([
    ...pool.map((e) => (e.actorName ? null : e.actorUid)),
    ...pool.map((e) => (typeof e.raw.targetUid === "string" ? e.raw.targetUid : null)),
    ...earlier.map((e) => e.actorUid),
  ]);
  // The Auditor can't read admin profiles: offer the actors named in the entries.
  const actors = admins.length ? admins : [...new Map(pool.filter((e) => e.actorUid && e.actorName)
    .map((e) => [e.actorUid as string, { uid: e.actorUid as string, name: e.actorName as string }])).values()]
    .sort((a, b) => a.name.localeCompare(b.name));

  // Search: matches within the window, paged here.
  const matches = useMemo(
    () => (searching ? win.rows.filter((e) => searchText(e, nameOf).includes(term)) : []),
    [searching, win.rows, term, nameOf],
  );
  const [spage, setSpage] = useState(0);
  const qKey = JSON.stringify(q);
  useEffect(() => { setSpage(0); }, [term, qKey]);

  const rows = searching ? matches.slice(spage * PAGE_SIZE, (spage + 1) * PAGE_SIZE) : paged.entries;
  const loading = searching ? win.loading : paged.loading;
  const error = searching ? win.error : paged.error;
  const total = searching ? matches.length : paged.total;
  const page = searching ? spage : paged.page;
  const hasNext = searching ? (spage + 1) * PAGE_SIZE < matches.length : paged.hasNext;
  const goTo = (p: number) => (searching ? setSpage(Math.max(0, p)) : paged.setPage(p));

  const filtered = muni !== ALL || action !== ALL || actor !== ALL || target !== ALL || !!from || !!to || searching;
  const clear = () => { setSearch(""); setFrom(""); setTo(""); setMuni(ALL); setAction(ALL); setActor(ALL); setTarget(ALL); };

  const filterText = () => [
    townLocked ? scopeTown : muni === ALL ? null : muni === PROVINCE_ONLY ? "Province-wide entries" : muni,
    action !== ALL ? actionLabel(action) : null,
    actor !== ALL ? `by ${actors.find((a) => a.uid === actor)?.name ?? actor}` : null,
    target !== ALL ? TARGET_TYPES[target] : null,
    from || to ? `${from || "start"} to ${to || "today"}` : null,
    searching ? `search "${search.trim()}"` : null,
  ].filter(Boolean).join(" · ");

  const exportCsv = async () => {
    setExporting(true);
    try {
      const { rows: all, capped } = await fetchAuditForExport(q);
      await loadUserNames(all.flatMap((e) => [e.actorName ? null : e.actorUid,
        typeof e.raw.targetUid === "string" ? e.raw.targetUid : null]));
      const list = searching ? all.filter((e) => searchText(e, nameOf).includes(term)) : all;
      // Logged first: no export leaves the page without an audit entry.
      await httpsCallable(functions, "logAuditExport")({
        count: list.length, filters: filterText() || "all entries", municipality: q.municipality ?? null,
      });
      const csv = auditCsv(list, (e) => actorOf(e, nameOf), nameOf);
      const url = URL.createObjectURL(new Blob([csv], { type: "text/csv;charset=utf-8" }));
      const a = document.createElement("a");
      a.href = url;
      a.download = `audit-log-${new Date().toLocaleDateString("sv-SE", { timeZone: "Asia/Manila" })}.csv`;
      a.click();
      URL.revokeObjectURL(url);
      toast({
        title: `Exported ${list.length.toLocaleString()} ${list.length === 1 ? "entry" : "entries"}`,
        description: capped ? "Only the newest 10,000 matching entries are exported. Narrow the dates to export older ones." : "The export is recorded in the audit log.",
        variant: "success" as never,
      });
    } catch (e) {
      toast({ title: "Could not export the audit log", description: errorMessage(e), variant: "destructive" });
    } finally {
      setExporting(false);
    }
  };

  const openReportScope = (e: AuditEntry) => {
    // Live Reports lists one town at a time (province-wide shows only
    // escalated reports), so open the report's town.
    if (provincial && !scopeTown && e.municipality) setViewAs("municipal", e.municipality);
  };

  const actionsByCategory = CATEGORY_ORDER.map((c) => ({
    c, items: Object.entries(AUDIT_ACTIONS).filter(([, v]) => v.category === c),
  })).filter((g) => g.items.length);

  return (
    <div className="p-3 sm:p-5 lg:p-6 space-y-4 max-w-[1600px] mx-auto">
      <div className="flex flex-wrap items-start justify-between gap-3 pb-3 border-b">
        <div className="min-w-0">
          <div className="flex items-center gap-2 mb-0.5">
            <div className="h-1 w-4 rounded bg-[hsl(var(--gov-green-800))]" />
            <h1 className="text-lg font-bold tracking-tight">Audit Log</h1>
          </div>
          <p className="text-xs text-muted-foreground">
            {scopeTown ? `Municipality of ${scopeTown}` : "Province of Nueva Vizcaya"} · Every administrative action,
            recorded by the server. Entries can't be edited or deleted.
          </p>
        </div>
        <div className="flex items-center gap-3 shrink-0">
          <p className="text-xs text-muted-foreground tabular-nums" aria-live="polite">
            {total === null ? "" : `${total.toLocaleString()} ${searching ? "matching" : ""} ${total === 1 ? "entry" : "entries"}`}
          </p>
          <Button size="sm" variant="outline" className="h-8 gap-1.5 text-xs" onClick={exportCsv} disabled={!enabled || exporting || total === 0}>
            {exporting ? <Loader2 className="h-3.5 w-3.5 animate-spin" /> : <Download className="h-3.5 w-3.5" />}
            Export CSV
          </Button>
        </div>
      </div>

      {!canRead ? (
        <Card><CardContent className="p-6 text-sm text-muted-foreground">
          The audit log is for municipal and provincial administrators and auditors.
        </CardContent></Card>
      ) : !enabled ? (
        <Card><CardContent className="p-6 text-sm text-muted-foreground">
          Your account has no municipality yet, so there is no audit log to show. Ask a provincial administrator to set it.
        </CardContent></Card>
      ) : (
        <>
          <Card>
            <CardContent className="p-3 space-y-2">
              <div className="relative">
                <Search className="absolute left-2.5 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" aria-hidden />
                <Input value={search} onChange={(e) => setSearch(e.target.value)} className="pl-8 h-8 text-sm"
                  placeholder="Search incident ID, name or text…" aria-label="Search the audit log" />
              </div>
              <div className="grid gap-2 grid-cols-2 lg:grid-cols-6">
                <label className="text-xs text-muted-foreground space-y-0.5">
                  <span>From</span>
                  <Input type="date" value={from} max={to || undefined} onChange={(e) => setFrom(e.target.value)} className="h-8 text-xs" />
                </label>
                <label className="text-xs text-muted-foreground space-y-0.5">
                  <span>To</span>
                  <Input type="date" value={to} min={from || undefined} onChange={(e) => setTo(e.target.value)} className="h-8 text-xs" />
                </label>
                <div className="text-xs text-muted-foreground space-y-0.5">
                  <span id="f-muni">Municipality</span>
                  {townLocked ? (
                    <p className="h-8 flex items-center rounded-md border bg-muted/50 px-2 text-xs text-foreground truncate"
                      title={provincial ? "Set by the Scope selector" : "Your municipality"}>{scopeTown}</p>
                  ) : (
                    <Select value={muni} onValueChange={setMuni}>
                      <SelectTrigger className="h-8 text-xs" aria-labelledby="f-muni"><SelectValue /></SelectTrigger>
                      <SelectContent>
                        <SelectItem value={ALL}>All</SelectItem>
                        <SelectItem value={PROVINCE_ONLY}>Province-wide entries</SelectItem>
                        {MUNICIPALITIES.map((m) => <SelectItem key={m.name} value={m.name}>{m.name}</SelectItem>)}
                      </SelectContent>
                    </Select>
                  )}
                </div>
                <div className="text-xs text-muted-foreground space-y-0.5">
                  <span id="f-action">Action</span>
                  <Select value={action} onValueChange={setAction}>
                    <SelectTrigger className="h-8 text-xs" aria-labelledby="f-action"><SelectValue /></SelectTrigger>
                    <SelectContent>
                      <SelectItem value={ALL}>All actions</SelectItem>
                      {actionsByCategory.map((g) => (
                        <SelectGroup key={g.c}>
                          <SelectLabel className="text-xs">{g.c}</SelectLabel>
                          {g.items.map(([k, v]) => <SelectItem key={k} value={k}>{v.label}</SelectItem>)}
                        </SelectGroup>
                      ))}
                    </SelectContent>
                  </Select>
                </div>
                <div className="text-xs text-muted-foreground space-y-0.5">
                  <span id="f-actor">Actor</span>
                  <Select value={actor} onValueChange={setActor}>
                    <SelectTrigger className="h-8 text-xs" aria-labelledby="f-actor"><SelectValue /></SelectTrigger>
                    <SelectContent>
                      <SelectItem value={ALL}>Anyone</SelectItem>
                      {actors.map((a) => <SelectItem key={a.uid} value={a.uid}>{a.name}</SelectItem>)}
                    </SelectContent>
                  </Select>
                </div>
                <div className="text-xs text-muted-foreground space-y-0.5">
                  <span id="f-target">Target type</span>
                  <Select value={target} onValueChange={setTarget}>
                    <SelectTrigger className="h-8 text-xs" aria-labelledby="f-target"><SelectValue /></SelectTrigger>
                    <SelectContent>
                      <SelectItem value={ALL}>Any</SelectItem>
                      {Object.entries(TARGET_TYPES).map(([k, v]) => <SelectItem key={k} value={k}>{v}</SelectItem>)}
                    </SelectContent>
                  </Select>
                </div>
              </div>
              {filtered && (
                <div className="flex flex-wrap items-center gap-2 text-xs text-muted-foreground">
                  <span className="truncate">Showing: {filterText()}</span>
                  <Button variant="ghost" size="sm" className="h-6 gap-1 px-2 text-xs" onClick={clear}>
                    <X className="h-3 w-3" aria-hidden /> Clear filters
                  </Button>
                </div>
              )}
              {target !== ALL && (
                <p className="text-xs text-muted-foreground">Entries recorded before November 2026 have no target type and are not shown with this filter.</p>
              )}
            </CardContent>
          </Card>

          <Card>
            <CardContent className="pt-4">
              {error ? (
                <p className="py-8 text-center text-sm text-destructive">{error}</p>
              ) : loading ? (
                <div className="space-y-2">{Array.from({ length: 8 }).map((_, i) => <Skeleton key={i} className="h-14" />)}</div>
              ) : rows.length === 0 ? (
                <div className="text-center py-12 text-muted-foreground">
                  <ClipboardList className="h-10 w-10 mx-auto mb-2 opacity-40" aria-hidden />
                  <p className="text-sm">{filtered ? "No entries match these filters" : "No audit entries yet"}</p>
                </div>
              ) : (
                <ul className="space-y-1.5">
                  {rows.map((e) => (
                    <EntryRow key={e.id} e={e} nameOf={nameOf} canOpen={canOpen} onOpenReport={() => openReportScope(e)} />
                  ))}
                </ul>
              )}

              {!error && !loading && rows.length > 0 && (
                <div className="mt-4 flex flex-wrap items-center justify-between gap-2 text-xs text-muted-foreground">
                  <p className="tabular-nums">
                    Showing {(page * PAGE_SIZE + 1).toLocaleString()}–{(page * PAGE_SIZE + rows.length).toLocaleString()}
                    {total !== null ? ` of ${total.toLocaleString()}` : ""}
                    {searching && ` matches in the newest ${win.rows.length.toLocaleString()} entries for these filters`}
                    {searching && win.capped && ". Narrow the dates to search further back"}
                  </p>
                  <div className="flex gap-2">
                    <Button size="sm" variant="outline" className="h-7 text-xs" disabled={page === 0} onClick={() => goTo(page - 1)}>Previous</Button>
                    <Button size="sm" variant="outline" className="h-7 text-xs" disabled={!hasNext} onClick={() => goTo(page + 1)}>Next</Button>
                  </div>
                </div>
              )}
            </CardContent>
          </Card>

          {earlier.length > 0 && (
            <details className="rounded-lg border bg-card">
              <summary className="cursor-pointer px-4 py-3 text-sm font-semibold">
                Earlier entries in the old format ({earlier.length})
              </summary>
              <div className="px-4 pb-4 space-y-2">
                <p className="text-xs text-muted-foreground">
                  Written by the console before entries were recorded by the server. They have no server time or
                  municipality, so the filters, search and export above don't include them.
                </p>
                <ul className="space-y-1.5">
                  {earlier.map((e) => <EntryRow key={e.id} e={e} nameOf={nameOf} canOpen={canOpen} onOpenReport={() => {}} />)}
                </ul>
              </div>
            </details>
          )}
        </>
      )}
    </div>
  );
}

function EntryRow({ e, nameOf, canOpen, onOpenReport }: { e: AuditEntry; nameOf: NameOf; canOpen: boolean; onOpenReport: () => void }) {
  const [open, setOpen] = useState(false);
  const a = actorOf(e, nameOf);
  const text = describe(e, nameOf);
  const ref = canOpen ? reportRef(e) : null;
  const other = canOpen ? otherRef(e) : null;
  const linkText = ref ? (ref.incidentId ?? ref.reportId) : null;

  // The report's ID in the sentence becomes the link to it.
  const sentence = linkText && text.includes(linkText) ? (
    <>
      {text.slice(0, text.indexOf(linkText))}
      <Link to="/dashboard/reports" search={{ q: linkText }} onClick={onOpenReport}
        className="font-semibold text-primary hover:underline" title={e.municipality ? `Open in Live Reports (${e.municipality})` : "Open in Live Reports"}>
        {linkText}
      </Link>
      {text.slice(text.indexOf(linkText) + linkText.length)}
    </>
  ) : text;

  return (
    <li className="border rounded-lg bg-card text-sm">
      <div className="flex flex-col sm:flex-row sm:items-start gap-2 p-3">
        <div className="flex items-start gap-3 flex-1 min-w-0">
          <div className="h-2 w-2 rounded-full bg-[hsl(var(--gov-green-700))] mt-1.5 shrink-0" aria-hidden />
          <div className="min-w-0">
            <p className="leading-snug break-words">{sentence}</p>
            <p className="mt-1 text-xs text-muted-foreground flex flex-wrap gap-x-1.5 gap-y-0.5">
              <span>
                <span className={cn("font-semibold", a.unknown ? "italic" : "text-foreground")}
                  title={a.unknown ? "Made without the admin's name: an older app version, or a change outside the console" : undefined}>
                  {a.name}
                </span>
                {a.role && ` (${a.role})`}
              </span>
              <span aria-hidden>·</span>
              <span>{actionLabel(e.action)}</span>
              {e.municipality && <><span aria-hidden>·</span><span>{e.municipality}</span></>}
              <span aria-hidden>·</span>
              <span>
                <time dateTime={e.at?.toISOString()}>{manilaTime(e.at)}</time>
                {e.at && <span> ({timeAgo(e.at)})</span>}
              </span>
            </p>
          </div>
        </div>
        <div className="flex items-center gap-1 shrink-0 pl-5 sm:pl-0">
          {linkText && !text.includes(linkText) && (
            <Link to="/dashboard/reports" search={{ q: linkText }} onClick={onOpenReport}
              className="inline-flex items-center gap-1 rounded px-2 py-1 text-xs font-semibold text-primary hover:bg-accent">
              Open report <ExternalLink className="h-3 w-3" aria-hidden />
            </Link>
          )}
          {other && (
            <Link to={other.kind === "sos" ? "/dashboard/emergencies" : "/dashboard/broadcasts"}
              className="inline-flex items-center gap-1 rounded px-2 py-1 text-xs font-semibold text-primary hover:bg-accent">
              {other.kind === "sos" ? "Emergencies" : "Broadcast Alert"} <ExternalLink className="h-3 w-3" aria-hidden />
            </Link>
          )}
          <Button variant="ghost" size="sm" className="h-7 gap-1 px-2 text-xs" aria-expanded={open} onClick={() => setOpen(!open)}>
            Details <ChevronDown className={cn("h-3.5 w-3.5 transition-transform", open && "rotate-180")} aria-hidden />
          </Button>
        </div>
      </div>
      {open && <EntryDetails e={e} />}
    </li>
  );
}

function EntryDetails({ e }: { e: AuditEntry }) {
  const ref = reportRef(e);
  const rows: [string, string | null | undefined][] = [
    ["Action", e.action],
    ["Entry ID", e.id],
    ["Actor UID", e.actorUid],
    ["Target type", e.targetType],
    ["Target ID", e.targetId ?? (ref ? `${ref.ownerUid ?? "?"}/${ref.reportId}` : null)],
    ["Incident ID", ref?.incidentId],
    ["Recorded by", e.source],
  ];
  const json = (v: unknown) => JSON.stringify(v, null, 2);
  return (
    <div className="border-t bg-muted/30 px-3 py-3 space-y-3 text-xs">
      <dl className="grid grid-cols-[7rem_1fr] gap-x-3 gap-y-1">
        {rows.filter(([, v]) => v).map(([k, v]) => (
          <div key={k} className="contents">
            <dt className="text-muted-foreground">{k}</dt>
            <dd className="font-mono break-all">{v}</dd>
          </div>
        ))}
      </dl>
      {(e.before != null || e.after != null) && (
        <div className="grid gap-2 sm:grid-cols-2">
          {([["Before", e.before], ["After", e.after]] as const).map(([label, v]) => (
            <div key={label}>
              <p className="font-semibold mb-1">{label}</p>
              <pre className="whitespace-pre-wrap break-all rounded bg-background border p-2 font-mono">{v == null ? "—" : json(v)}</pre>
            </div>
          ))}
        </div>
      )}
      <details>
        <summary className="cursor-pointer text-muted-foreground">All recorded fields</summary>
        <pre className="mt-1 whitespace-pre-wrap break-all rounded bg-background border p-2 font-mono">{json(e.raw)}</pre>
      </details>
    </div>
  );
}
