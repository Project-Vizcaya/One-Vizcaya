// Copyright (c) 2026 Project Vizcaya Team. All rights reserved.
// One Vizcaya. Use is governed by the LICENSE file at the repository root.

import { useEffect, useState } from "react";
import { collection, onSnapshot, query, where, Timestamp } from "firebase/firestore";
import { httpsCallable } from "firebase/functions";
import { Bot, Check, X, Loader2, AlertTriangle, Send } from "lucide-react";
import { auth, db, functions } from "@/lib/firebase";
import { useAuthStore } from "@/stores/authStore";
import { errorMessage } from "@/lib/callableError";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Textarea } from "@/components/ui/textarea";
import { toast } from "@/hooks/useToast";

// Alerts awaiting a human decision (PDRRMO §2): automated weather drafts, and
// urgent or province-wide alerts proposed by an admin (P2), which need a
// SECOND admin. Nothing reaches the public until an in-scope admin approves
// it here. Approval runs server-side in decideAlertDraft, which re-checks
// role, town, expiry and that the approver is not the proposer, creates the
// broadcast and audits it.
//
// A municipal admin's urgent alert needs another admin of the same town. If
// none acts, the requester can ask the provincial admins instead, with a note
// (escalateAlertDraft): once the alert has waited 5 minutes, or at once if it
// can't wait (life-threatening or imminent), with the reason. Only then may a
// provincial admin approve it (decision 8, round 2; the rule itself is in
// apps/functions/alerts/approval.js).

const PROVINCIAL_ROLES = ["admin", "provincial_admin", "super_admin"];
const ESCALATE_AFTER_MS = 5 * 60 * 1000; // ESCALATE_AFTER_MS in alerts/approval.js

interface Draft {
  id: string;
  title: string;
  body: string;
  municipality: string; // "" = province-wide
  urgent: boolean;
  requestedBy: string | null;     // set for admin-proposed alerts
  requestedByName: string | null;
  requestedByRole: string | null;
  escalatedToProvince: boolean;
  escalationNote: string | null;
  cantWait: boolean;
  source: string | null;
  evidence: Record<string, unknown> | null;
  createdAt: Date | null;
  expiresAt: Date | null;
}

const toDate = (v: unknown) => (v instanceof Timestamp ? v.toDate() : null);

function usePendingDrafts() {
  const viewAs = useAuthStore((s) => s.viewAs);
  const viewMunicipality = useAuthStore((s) => s.viewMunicipality);
  // Scoped to a town -> only that town's drafts. This also matches what the
  // rules allow a municipal admin to query.
  const town = viewAs === "municipal" ? viewMunicipality : null;
  const [drafts, setDrafts] = useState<Draft[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const base = collection(db, "alert_drafts");
    const q = town
      ? query(base, where("status", "==", "pending"), where("municipality", "==", town))
      : query(base, where("status", "==", "pending"));
    return onSnapshot(q, (snap) => {
      const rows = snap.docs.map((d) => {
        const x = d.data();
        return {
          id: d.id,
          title: String(x.title ?? ""),
          body: String(x.body ?? ""),
          municipality: String(x.municipality ?? ""),
          urgent: x.urgent === true,
          requestedBy: typeof x.requestedBy === "string" ? x.requestedBy : null,
          requestedByName: typeof x.requestedByName === "string" ? x.requestedByName : null,
          requestedByRole: typeof x.requestedByRole === "string" ? x.requestedByRole : null,
          escalatedToProvince: x.escalatedToProvince === true,
          escalationNote: typeof x.escalationNote === "string" ? x.escalationNote : null,
          cantWait: x.cantWait === true,
          source: typeof x.source === "string" ? x.source : null,
          evidence: x.evidence && typeof x.evidence === "object" ? (x.evidence as Record<string, unknown>) : null,
          createdAt: toDate(x.createdAt),
          expiresAt: toDate(x.expiresAt),
        };
      });
      rows.sort((a, b) => (b.createdAt?.getTime() ?? 0) - (a.createdAt?.getTime() ?? 0));
      setDrafts(rows);
      setLoading(false);
    }, () => setLoading(false));
  }, [town]);

  return { drafts, loading };
}

const decideAlertDraft = httpsCallable<
  { draftId: string; decision: "approve" | "reject"; note?: string },
  { status: string; broadcastId: string | null }
>(functions, "decideAlertDraft");

const escalateAlertDraft = httpsCallable<
  { draftId: string; note: string; cantWait: boolean },
  { escalatedToProvince: boolean; approvers: number }
>(functions, "escalateAlertDraft");

// A municipal admin's town alert not (yet) passed to the province: only
// another admin of that town may approve it.
const awaitsTownAdmin = (d: Draft) =>
  !!d.municipality && d.requestedByRole === "municipal_admin" && !d.escalatedToProvince;

// Time left before the requester may ask the province without "can't wait".
const waitLeft = (d: Draft, now: number) =>
  d.createdAt ? Math.max(0, d.createdAt.getTime() + ESCALATE_AFTER_MS - now) : ESCALATE_AFTER_MS;
const minSec = (ms: number) => {
  const s = Math.ceil(ms / 1000);
  return `${Math.floor(s / 60)}:${String(s % 60).padStart(2, "0")}`;
};

export function PendingAlertsCard() {
  const { drafts, loading } = usePendingDrafts();
  const role = useAuthStore((s) => s.user?.role);
  const isProvincial = !!role && PROVINCIAL_ROLES.includes(role);
  const [busy, setBusy] = useState<string | null>(null);
  const [confirming, setConfirming] = useState<string | null>(null);
  const [rejecting, setRejecting] = useState<string | null>(null);
  const [escalating, setEscalating] = useState<string | null>(null);
  // Asking the province before the 5-minute wait is over: "can't wait".
  const [cantWait, setCantWait] = useState(false);
  const [note, setNote] = useState("");
  const now = Date.now();
  const me = auth.currentUser?.uid ?? null;

  // Re-render every second while one of my alerts counts down its wait.
  const [, setTick] = useState(0);
  const counting = drafts.some((d) => d.requestedBy === me && awaitsTownAdmin(d) && waitLeft(d, now) > 0);
  useEffect(() => {
    if (!counting) return;
    const t = setInterval(() => setTick((n) => n + 1), 1000);
    return () => clearInterval(t);
  }, [counting]);

  const open = (mode: "confirm" | "reject" | "escalate" | null, id: string) => {
    setConfirming(mode === "confirm" ? id : null);
    setRejecting(mode === "reject" ? id : null);
    setEscalating(mode === "escalate" ? id : null);
    setNote("");
  };

  const decide = async (d: Draft, decision: "approve" | "reject") => {
    setBusy(d.id);
    try {
      await decideAlertDraft({ draftId: d.id, decision, note: note.trim() || undefined });
      toast({
        title: decision === "approve" ? "Alert approved and sent" : "Alert rejected",
        description: decision === "approve" ? `Delivered to users in ${d.municipality || "the whole province"}.` : "Nothing was sent to the public.",
      });
      open(null, d.id);
    } catch (e) {
      toast({ title: "Could not complete", description: errorMessage(e), variant: "destructive" });
    } finally {
      setBusy(null);
    }
  };

  const escalate = async (d: Draft) => {
    setBusy(d.id);
    try {
      await escalateAlertDraft({ draftId: d.id, note: note.trim(), cantWait });
      toast({
        title: "Sent to the provincial admins",
        description: "They have been notified with your note. Nothing goes out until one of them approves it.",
      });
      open(null, d.id);
    } catch (e) {
      toast({ title: "Couldn't ask a provincial admin", description: errorMessage(e), variant: "destructive" });
    } finally {
      setBusy(null);
    }
  };

  return (
    <Card>
      <CardHeader className="pb-2">
        <CardTitle className="text-sm flex items-center gap-1.5">
          <Bot aria-hidden="true" className="h-4 w-4" /> Alerts awaiting approval
        </CardTitle>
        <p className="text-xs text-muted-foreground">
          Automated weather drafts, and urgent or province-wide alerts from admins, which need a second admin. None is sent to the public until approved.
        </p>
      </CardHeader>
      <CardContent className="space-y-3">
        {loading && <p className="text-xs text-muted-foreground flex items-center gap-1.5"><Loader2 aria-hidden="true" className="h-3.5 w-3.5 animate-spin" /> Loading…</p>}
        {!loading && drafts.length === 0 && <p className="text-xs text-muted-foreground">No alerts awaiting approval.</p>}
        {drafts.map((d) => {
          const expired = !!d.expiresAt && d.expiresAt.getTime() < now;
          const provider = d.evidence && typeof d.evidence.provider === "string" ? d.evidence.provider : null;
          const mine = !!me && d.requestedBy === me;
          const where = d.municipality || "Province-wide";
          const townOnly = awaitsTownAdmin(d);
          // A provincial admin waits until the requester asks the province.
          const canApprove = !expired && !mine && !(isProvincial && townOnly);
          const requester = mine ? "you" : d.requestedByName || "the requesting admin";
          const left = waitLeft(d, now);
          return (
            <div key={d.id} className={`rounded-lg border p-3 space-y-2 ${d.urgent ? "border-red-300" : ""} ${expired ? "opacity-60" : ""}`}>
              <div className="flex flex-wrap items-center gap-1.5">
                {d.urgent && <Badge variant="destructive" className="text-xs">URGENT</Badge>}
                <Badge variant="outline" className="text-xs">{where}</Badge>
                {d.source && <Badge variant="secondary" className="text-xs">{d.source}</Badge>}
                {d.escalatedToProvince && <Badge variant="secondary" className="text-xs">Sent to provincial admins</Badge>}
                {d.escalatedToProvince && d.cantWait && <Badge variant="destructive" className="text-xs">Can't wait</Badge>}
                {expired && <Badge variant="outline" className="text-xs">Expired — can no longer be sent</Badge>}
              </div>
              <p className="text-sm font-semibold">{d.title}</p>
              <p className="text-xs">{d.body}</p>
              {d.escalatedToProvince && d.escalationNote && (
                <p className="text-xs rounded-md bg-muted/50 p-2">
                  <span className="font-medium">{d.cantWait ? `Why it can't wait, from ${requester}` : `Note from ${requester}`}:</span> “{d.escalationNote}”
                </p>
              )}
              <p className="text-xs text-muted-foreground">
                {d.requestedBy ? `Proposed by ${mine ? "you" : d.requestedByName || `admin ${d.requestedBy.slice(0, 8)}`}. ` : ""}
                {provider ? `Based on ${provider} forecast data (third-party, not PAGASA). ` : ""}
                {d.createdAt ? `Drafted ${d.createdAt.toLocaleString("en-PH", { timeZone: "Asia/Manila" })}` : ""}
                {d.expiresAt && !expired ? ` · expires ${d.expiresAt.toLocaleString("en-PH", { timeZone: "Asia/Manila" })}` : ""}
              </p>

              {confirming === d.id ? (
                <div className="rounded-md bg-muted/50 p-2 space-y-2">
                  <p className="text-xs flex items-start gap-1.5">
                    <AlertTriangle aria-hidden="true" className="h-3.5 w-3.5 mt-0.5 shrink-0 text-amber-600" />
                    This sends a push notification to every user in {d.municipality || "the province"}
                    {d.urgent ? " as an URGENT alert (sound and pop-up)" : ""}. Check PAGASA advisories before approving.
                  </p>
                  <div className="flex gap-2">
                    <Button size="sm" className="h-7 text-xs" disabled={busy === d.id} onClick={() => decide(d, "approve")}>
                      {busy === d.id ? <Loader2 aria-hidden="true" className="h-3.5 w-3.5 animate-spin mr-1" /> : <Check aria-hidden="true" className="h-3.5 w-3.5 mr-1" />}Confirm and send
                    </Button>
                    <Button size="sm" variant="ghost" className="h-7 text-xs" disabled={busy === d.id} onClick={() => open(null, d.id)}>Cancel</Button>
                  </div>
                </div>
              ) : rejecting === d.id ? (
                <div className="space-y-2">
                  <Textarea value={note} onChange={(e) => setNote(e.target.value)} aria-label="Reason for rejecting (optional)" placeholder="Why it is not being sent (optional, recorded in the audit log)…" className="text-xs min-h-[60px]" />
                  <div className="flex gap-2">
                    <Button size="sm" variant="destructive" className="h-7 text-xs" disabled={busy === d.id} onClick={() => decide(d, "reject")}>
                      {busy === d.id ? <Loader2 aria-hidden="true" className="h-3.5 w-3.5 animate-spin mr-1" /> : <X aria-hidden="true" className="h-3.5 w-3.5 mr-1" />}Reject
                    </Button>
                    <Button size="sm" variant="ghost" className="h-7 text-xs" disabled={busy === d.id} onClick={() => open(null, d.id)}>Cancel</Button>
                  </div>
                </div>
              ) : escalating === d.id ? (
                <div className="space-y-2">
                  <p id={`esc-${d.id}`} className="text-xs text-muted-foreground">
                    {cantWait
                      ? "Only if it can't wait: a threat to life, or about to happen. Say why (required); the provincial admins are asked at once. Recorded in the Audit Log."
                      : `Note for the provincial admins (required): why no other ${d.municipality} admin can approve it. Recorded in the Audit Log.`}
                  </p>
                  <Textarea
                    value={note}
                    onChange={(e) => setNote(e.target.value)}
                    maxLength={500}
                    aria-labelledby={`esc-${d.id}`}
                    placeholder={cantWait
                      ? "e.g. River overflowing at Purok 3; families must evacuate now"
                      : `e.g. No other ${d.municipality} admin reachable; typhoon signal 3`}
                    className="text-xs min-h-[60px]"
                  />
                  <div className="flex flex-wrap gap-2">
                    <Button size="sm" className="h-7 text-xs" disabled={busy === d.id || note.trim().length < 5} onClick={() => escalate(d)}>
                      {busy === d.id ? <Loader2 aria-hidden="true" className="h-3.5 w-3.5 animate-spin mr-1" /> : <Send aria-hidden="true" className="h-3.5 w-3.5 mr-1" />}{cantWait ? "Send to provincial admins now" : "Send to provincial admins"}
                    </Button>
                    <Button size="sm" variant="ghost" className="h-7 text-xs" disabled={busy === d.id} onClick={() => open(null, d.id)}>Cancel</Button>
                  </div>
                </div>
              ) : (
                <div className="flex flex-wrap gap-2">
                  {mine && !expired && (
                    <span className="text-xs text-muted-foreground self-center">
                      {!townOnly
                        ? "Waiting for another admin to approve."
                        : left > 0
                          ? `Waiting for another ${d.municipality} admin to approve. You can ask the provincial admins in ${minSec(left)}, or now if it can't wait.`
                          : `Waiting for another ${d.municipality} admin to approve. You can now ask the provincial admins.`}
                    </span>
                  )}
                  {!mine && !expired && isProvincial && townOnly && (
                    <span className="text-xs text-muted-foreground self-center">
                      Waiting for another {d.municipality} admin. You can approve it only if the requesting admin asks the province
                      (after 5 minutes, or at once if it can't wait).
                    </span>
                  )}
                  {canApprove && (
                    <Button size="sm" className="h-7 text-xs" onClick={() => open("confirm", d.id)}>
                      <Check aria-hidden="true" className="h-3.5 w-3.5 mr-1" /> Approve…
                    </Button>
                  )}
                  {mine && !expired && townOnly && (
                    <Button size="sm" variant="outline" className="h-7 text-xs" onClick={() => { open("escalate", d.id); setCantWait(left > 0); }}>
                      <Send aria-hidden="true" className="h-3.5 w-3.5 mr-1" /> {left > 0 ? "It can't wait: ask the province now…" : "Ask a provincial admin instead…"}
                    </Button>
                  )}
                  <Button size="sm" variant="outline" className="h-7 text-xs" onClick={() => open("reject", d.id)}>
                    <X aria-hidden="true" className="h-3.5 w-3.5 mr-1" /> {expired ? "Dismiss" : mine ? "Withdraw" : "Reject"}
                  </Button>
                </div>
              )}
            </div>
          );
        })}
      </CardContent>
    </Card>
  );
}
