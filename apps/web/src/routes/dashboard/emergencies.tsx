// Copyright (c) 2026 Project Vizcaya Team. All rights reserved.
// One Vizcaya. Use is governed by the LICENSE file at the repository root.

import { createFileRoute } from "@tanstack/react-router";
import { useState } from "react";
import { APIProvider, Map, AdvancedMarker } from "@vis.gl/react-google-maps";
import { Siren, Navigation, Phone, Truck, Check, Loader2, ShieldCheck, BadgeCheck, Flag, History } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Card, CardContent } from "@/components/ui/card";
import { AlertDialog, AlertDialogAction, AlertDialogCancel, AlertDialogContent, AlertDialogDescription, AlertDialogFooter, AlertDialogHeader, AlertDialogTitle } from "@/components/ui/alert-dialog";
import { useSosAlerts, verifySos, dispatchSos, closeSos, type SosClosureReason } from "@/hooks/useSosAlerts";
import { toast } from "@/hooks/useToast";
import { errorMessage } from "@/lib/callableError";
import { cn, timeAgo, formatShortDate } from "@/lib/utils";
import { MAPS_API_KEY, NV_CENTER, NV_ZOOM } from "@/lib/firebase";
import type { SosAlert, SosPriorClosures } from "@/types";

export const Route = createFileRoute("/dashboard/emergencies")({
  component: EmergenciesPage,
});

function EmergenciesPage() {
  const { alerts, loading } = useSosAlerts();
  const withGps = alerts.filter((a) => a.lat != null && a.lng != null);
  const center = withGps.length > 0 ? { lat: withGps[0].lat!, lng: withGps[0].lng! } : NV_CENTER;

  return (
    <div className="p-3 sm:p-5 lg:p-6 space-y-5 max-w-[1600px] mx-auto">
      <div className="flex items-start justify-between gap-4 pb-3 border-b">
        <div>
          <div className="flex items-center gap-2 mb-0.5">
            <Siren className="h-5 w-5 text-red-600" />
            <h1 className="text-lg font-bold tracking-tight">Live Emergencies</h1>
            {alerts.length > 0 && (
              <Badge variant="destructive" className="text-xs">{alerts.length} active</Badge>
            )}
          </div>
          <p className="text-xs text-muted-foreground">
            SOS beacons with live location — dispatch responders to the exact spot.
          </p>
        </div>
      </div>

      {loading ? (
        <div className="flex items-center gap-2 text-sm text-muted-foreground py-10 justify-center">
          <Loader2 className="h-4 w-4 animate-spin" /> Loading emergencies…
        </div>
      ) : alerts.length === 0 ? (
        <div className="text-center py-16 text-muted-foreground">
          <ShieldCheck className="h-10 w-10 mx-auto mb-3 text-green-500/70" />
          <p className="text-sm font-medium">No active emergencies</p>
          <p className="text-xs mt-1">New SOS alerts appear here instantly.</p>
        </div>
      ) : (
        <div className="grid grid-cols-1 lg:grid-cols-[1fr_minmax(320px,420px)] gap-4">
          <div className="space-y-3 order-2 lg:order-1">
            {/* Newest first, flagged or not: a flag means call back first, never
                later (project lead: an SOS is never delayed or blocked). */}
            {alerts.map((a) => (
              <AlertCard key={a.id} alert={a} />
            ))}
          </div>
          <div className="order-1 lg:order-2">
            <div className="rounded-lg overflow-hidden border shadow-sm sticky top-3" style={{ height: "clamp(240px, 40vh, 460px)" }}>
              <APIProvider apiKey={MAPS_API_KEY}>
                <Map mapId="one-vizcaya-sos" defaultCenter={center} defaultZoom={withGps.length ? 13 : NV_ZOOM} gestureHandling="greedy">
                  {withGps.map((a) => (
                    <AdvancedMarker key={a.id} position={{ lat: a.lat!, lng: a.lng! }} title={`${a.name} — ${a.status}`}>
                      <div className="relative">
                        <span className="absolute inline-flex h-6 w-6 rounded-full bg-red-500 opacity-60 animate-ping" />
                        <span className="relative inline-flex h-6 w-6 rounded-full bg-red-600 border-2 border-white items-center justify-center">
                          <Siren className="h-3 w-3 text-white" />
                        </span>
                      </div>
                    </AdvancedMarker>
                  ))}
                </Map>
              </APIProvider>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

// How staff close an SOS (P0). The resident's phone gets a notice for each
// reason (apps/functions/lib/sos.js); a false alarm or misuse also goes on the
// resident's record, which staff see on their next SOS.
const CLOSE_REASONS: { value: SosClosureReason; label: string; hint: string }[] = [
  { value: "resolved", label: "Resolved", hint: "A real emergency that has been handled." },
  { value: "false_alarm", label: "False alarm", hint: "Sent by mistake, or there was no emergency. The resident gets a calm note on how to cancel an SOS sent by mistake." },
  { value: "abuse", label: "Misuse", hint: "Sent on purpose without an emergency. The resident gets a respectful warning. Their future SOS still reach you at once; from the second misuse they are flagged for a call-back first." },
];

/** "Earlier SOS from this resident: 2 closed as false alarms (last Nov 3, 2026) · …" */
function PriorClosuresNote({ prior, advise }: { prior: SosPriorClosures; advise: boolean }) {
  const parts = [
    prior.falseAlarmCount > 0 &&
      `${prior.falseAlarmCount} closed as false alarm${prior.falseAlarmCount === 1 ? "" : "s"}`
      + (prior.lastFalseAlarmAt ? ` (last ${formatShortDate(prior.lastFalseAlarmAt)})` : ""),
    prior.abuseCount > 0 &&
      `${prior.abuseCount} closed as misuse`
      + (prior.lastAbuseAt ? ` (last ${formatShortDate(prior.lastAbuseAt)})` : ""),
  ].filter(Boolean);
  return (
    <div className="flex items-start gap-1.5 text-xs text-muted-foreground bg-muted rounded px-2 py-1 mb-1.5">
      <History aria-hidden="true" className="h-3 w-3 shrink-0 mt-0.5" />
      <span>
        Earlier SOS from this resident: {parts.join(" · ")}.
        {advise && <> Call back first to check; if you can&rsquo;t reach them, treat it as real.</>}
      </span>
    </div>
  );
}

function AlertCard({ alert }: { alert: SosAlert }) {
  const [busy, setBusy] = useState(false);
  const [closeOpen, setCloseOpen] = useState(false);
  const [reason, setReason] = useState<SosClosureReason | "">("");
  const dispatched = alert.status === "dispatched";
  const hasFix = alert.lat != null && alert.lng != null;
  const mapsUrl = hasFix ? `https://www.google.com/maps/search/?api=1&query=${alert.lat},${alert.lng}` : null;

  const run = async (fn: () => Promise<void>, okMsg: string) => {
    setBusy(true);
    try {
      await fn();
      toast({ title: okMsg, variant: "success" as never });
      return true;
    } catch (e) {
      toast({ title: "Failed to update", description: errorMessage(e), variant: "destructive" });
      return false;
    } finally {
      setBusy(false);
    }
  };

  const confirmClose = async () => {
    if (!reason) return;
    const label = CLOSE_REASONS.find((r) => r.value === reason)!.label;
    if (await run(() => closeSos(alert.id, reason), `Emergency closed: ${label.toLowerCase()}`)) {
      setCloseOpen(false);
    }
  };

  return (
    <Card className={dispatched ? "border-orange-300" : "border-red-300"}>
      <CardContent className="p-4">
        <div className="flex items-center gap-2 flex-wrap mb-1.5">
          <Badge className={dispatched ? "bg-orange-600" : "bg-red-600"}>
            {dispatched ? "DISPATCHED" : "ACTIVE SOS"}
          </Badge>
          {alert.verified ? (
            <Badge className="bg-green-600 gap-1"><BadgeCheck className="h-3 w-3" /> Verified</Badge>
          ) : (
            <Badge variant="outline" className="text-xs border-amber-400 text-amber-700">Unverified</Badge>
          )}
          {alert.barangay && <Badge variant="outline" className="text-xs">Brgy. {alert.barangay}</Badge>}
          {alert.municipality && <Badge variant="outline" className="text-xs">{alert.municipality}</Badge>}
          {alert.updatedAt && (
            <span className="ml-auto text-xs text-muted-foreground">updated {timeAgo(alert.updatedAt)}</span>
          )}
        </div>
        {alert.flagged && (
          <div className="flex items-start gap-1.5 text-xs text-amber-900 bg-amber-50 border border-amber-200 dark:bg-amber-900/40 dark:text-amber-100 dark:border-amber-800 rounded px-2 py-1 mb-1.5">
            <Flag aria-hidden="true" className="h-3 w-3 shrink-0 mt-0.5" />
            <span>
              Flagged: {alert.flagReason ?? "possible misuse"}. Call back first to check; if you
              can&rsquo;t reach them, treat it as real.
            </span>
          </div>
        )}
        {alert.priorClosures && <PriorClosuresNote prior={alert.priorClosures} advise={!alert.flagged} />}
        <p className="font-bold text-base">{alert.name}</p>
        <p className="text-xs text-muted-foreground">{alert.phone || "no phone"}</p>
        <p className="text-xs mt-1.5 font-mono">
          {hasFix
            ? `${alert.lat!.toFixed(6)}, ${alert.lng!.toFixed(6)}${alert.accuracy != null ? `  ·  ±${Math.round(alert.accuracy)} m` : ""}`
            : "Waiting for a location fix…"}
        </p>
        {alert.note && <p className="text-xs italic text-muted-foreground mt-1">“{alert.note}”</p>}

        <div className="flex flex-wrap gap-2 mt-3">
          {mapsUrl && (
            <Button asChild size="sm" className={dispatched ? "bg-orange-600 hover:bg-orange-700" : "bg-red-600 hover:bg-red-700"}>
              <a href={mapsUrl} target="_blank" rel="noopener noreferrer">
                <Navigation className="h-3.5 w-3.5 mr-1" /> Navigate
              </a>
            </Button>
          )}
          {alert.phone && (
            <Button asChild size="sm" variant="outline">
              <a href={`tel:${alert.phone}`}><Phone className="h-3.5 w-3.5 mr-1" /> Call</a>
            </Button>
          )}
          {!alert.verified && (
            <Button size="sm" variant="outline" className="text-green-800 border-green-300" disabled={busy} onClick={() => run(() => verifySos(alert.id), "Verified — real emergency")}>
              <BadgeCheck className="h-3.5 w-3.5 mr-1" /> Verify (called)
            </Button>
          )}
          {!dispatched && (
            <Button size="sm" variant="outline" disabled={busy} onClick={() => run(() => dispatchSos(alert.id), "Marked dispatched")}>
              {busy ? <Loader2 className="h-3.5 w-3.5 animate-spin mr-1" /> : <Truck className="h-3.5 w-3.5 mr-1" />} Dispatch
            </Button>
          )}
          <Button size="sm" variant="outline" className="text-green-700" disabled={busy}
            onClick={() => { setReason(""); setCloseOpen(true); }}>
            <Check className="h-3.5 w-3.5 mr-1" /> Close…
          </Button>
        </div>
      </CardContent>

      <AlertDialog open={closeOpen} onOpenChange={(o) => !busy && setCloseOpen(o)}>
        <AlertDialogContent className="w-[min(30rem,92vw)] max-w-none">
          <AlertDialogHeader>
            <AlertDialogTitle>Close this emergency?</AlertDialogTitle>
            <AlertDialogDescription>
              It leaves Live Emergencies, and {alert.name}&rsquo;s phone gets a notice for the reason
              you pick, always with a reminder to call 911 or press SOS again if they still need
              help. SOS is never limited or blocked. Your name, the reason and the time go in the
              Audit Log.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <fieldset className="space-y-2">
            <legend className="text-sm font-medium mb-2">How did it end?</legend>
            {CLOSE_REASONS.map((r) => (
              <label
                key={r.value}
                className={cn(
                  "flex items-start gap-3 rounded-lg border p-3 cursor-pointer transition-colors",
                  reason === r.value ? "border-primary bg-primary/5" : "hover:bg-accent",
                )}
              >
                <input
                  type="radio" name={`sos-close-${alert.id}`} value={r.value}
                  checked={reason === r.value} onChange={() => setReason(r.value)}
                  className="mt-0.5 h-4 w-4 shrink-0 accent-[hsl(var(--primary))]"
                />
                <span className="min-w-0">
                  <span className="flex items-center gap-1.5 text-sm font-medium">
                    {r.value === "abuse" && <Flag aria-hidden="true" className="h-3.5 w-3.5 text-red-600" />}
                    {r.label}
                  </span>
                  <span className="block text-xs text-muted-foreground">{r.hint}</span>
                </span>
              </label>
            ))}
          </fieldset>
          <AlertDialogFooter>
            <AlertDialogCancel disabled={busy}>Keep open</AlertDialogCancel>
            <AlertDialogAction
              onClick={(e) => { e.preventDefault(); confirmClose(); }}
              disabled={busy || !reason}
            >
              {busy ? <Loader2 className="h-4 w-4 animate-spin mr-2" /> : null}Close emergency
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </Card>
  );
}
