// Copyright (c) 2026 Project Vizcaya Team. All rights reserved.
// One Vizcaya. Use is governed by the LICENSE file at the repository root.

import { useEffect, useState } from "react";
import { Radio, Loader2, AlertTriangle, Building2, Lock } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Label } from "@/components/ui/label";
import { Switch } from "@/components/ui/switch";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { AlertDialog, AlertDialogAction, AlertDialogCancel, AlertDialogContent, AlertDialogDescription, AlertDialogFooter, AlertDialogHeader, AlertDialogTitle } from "@/components/ui/alert-dialog";
import { sendBroadcast } from "@/hooks/useAnnouncements";
import { httpsCallable } from "firebase/functions";
import { functions } from "@/lib/firebase";
import { useAuthStore } from "@/stores/authStore";
import { toast } from "@/hooks/useToast";
import { errorMessage } from "@/lib/callableError";
import { MUNICIPALITIES } from "@/data/municipalities";

// proposeAdminAlert refuses with details.reason "no_second_admin" when nobody
// could approve the alert. A municipal admin's urgent alert goes to the other
// admins of their town; if it can't wait (life-threatening or imminent), it
// goes to the provincial admins at once, with the reason (decision 8, round 2).

export function BroadcastCard() {
  const { user } = useAuthStore();
  // Follow the dashboard scope: when viewing a single municipality (a municipal
  // admin always, or a provincial/super admin who switched the SCOPE to a town),
  // the broadcast is locked to THAT municipality — no redundant picker, and a
  // town admin can't target another town. Only province-wide view offers the
  // All Users / By Municipality choice.
  const viewAs = useAuthStore((s) => s.viewAs);
  const viewMunicipality = useAuthStore((s) => s.viewMunicipality);
  const scopedMunicipality = viewAs === "municipal" ? viewMunicipality : null;
  const isScoped = !!scopedMunicipality;

  const [title, setTitle] = useState("");
  const [body, setBody] = useState("");
  const [urgent, setUrgent] = useState(false);
  const [scope, setScope] = useState<"all" | "municipality">("all");
  const [municipality, setMunicipality] = useState("");
  const [saving, setSaving] = useState(false);
  const [confirmOpen, setConfirmOpen] = useState(false);
  const [noApprover, setNoApprover] = useState<string | null>(null);
  const [cantWait, setCantWait] = useState(false);
  const [escalationNote, setEscalationNote] = useState("");

  // Effective target: forced to the scoped municipality when scoped.
  const effScope: "all" | "municipality" = isScoped ? "municipality" : scope;
  const effMunicipality = isScoped ? scopedMunicipality! : municipality;
  const targetLabel = effScope === "all" ? "all users province-wide" : `all users in ${effMunicipality}`;

  // Second approver (P2, PDRRMO §2): urgent or province-wide alerts are not
  // sent on one admin's say-so. They become a pending draft that a different
  // in-scope admin approves under "Awaiting approval" above.
  const needsApproval = urgent || effScope === "all";
  // Only a municipal admin's urgent town alert waits for a town admin first.
  const canAskProvince = user?.role === "municipal_admin" && urgent && effScope === "municipality";
  const askProvince = canAskProvince && cantWait;
  const canSend = !!title.trim() && !!body.trim() && (effScope === "all" || !!effMunicipality) &&
    (!askProvince || escalationNote.trim().length >= 5);

  // A refusal is about this target; a different one must be asked again.
  useEffect(() => setNoApprover(null), [urgent, effScope, effMunicipality]);

  const handleSend = async () => {
    if (!user || !canSend) return;
    setSaving(true);
    try {
      if (needsApproval) {
        const { data } = await httpsCallable<object, { approvers: number }>(functions, "proposeAdminAlert")({
          title: title.trim(),
          body: body.trim(),
          urgent,
          municipality: effScope === "municipality" ? effMunicipality : null,
          ...(askProvince ? { cantWait: true, escalationNote: escalationNote.trim() } : {}),
        });
        toast({
          title: "Approval requested — waiting for a second admin.",
          description: askProvince
            ? "Sent to the provincial admins and the other town admins with your reason. Nothing goes out until one of them approves it."
            : data.approvers === 0
              ? `No other ${effMunicipality} admin can approve it. Under "Alerts awaiting approval" you can ask the provincial admins after 5 minutes, or now if it can't wait.`
              : "Nothing has gone out yet. The admins who can approve it have been notified.",
        });
      } else {
        await sendBroadcast({
          title: title.trim(),
          body: body.trim(),
          urgent,
          scope: effScope,
          // Only include municipality when scoped — Firestore rejects an
          // `undefined` field, which was causing "All Users" to fail.
          ...(effScope === "municipality" ? { municipality: effMunicipality } : {}),
          sentBy: user.uid,
        });
        toast({ title: "Broadcast sent!", description: `Sent to ${effMunicipality}`, variant: "success" as never });
      }
      setTitle("");
      setBody("");
      setUrgent(false);
      setScope("all");
      setMunicipality("");
      setConfirmOpen(false);
      setNoApprover(null);
      setCantWait(false);
      setEscalationNote("");
    } catch (e) {
      const message = errorMessage(e);
      toast({
        title: needsApproval ? "Couldn't request approval" : "Failed to send broadcast",
        description: message,
        variant: "destructive",
      });
      const details = (e as { details?: { reason?: string } })?.details;
      if (needsApproval && details?.reason === "no_second_admin") setNoApprover(message);
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="space-y-4">
      <p className="text-sm text-muted-foreground">
        {isScoped
          ? `Send a push notification to all app users in ${scopedMunicipality}.`
          : "Send push notifications to all app users or a specific municipality."}
      </p>

      <div className="space-y-3">
        <div className="space-y-1">
          <Label className="text-xs">Title *</Label>
          <Input value={title} onChange={(e) => setTitle(e.target.value)} placeholder="Alert title…" />
        </div>
        <div className="space-y-1">
          <Label className="text-xs">Message *</Label>
          <Textarea value={body} onChange={(e) => setBody(e.target.value)} rows={4} placeholder="Alert message…" className="resize-none" />
        </div>

        {isScoped ? (
          // Locked to the current municipality scope — no redundant picker.
          <div className="space-y-1">
            <Label className="text-xs">Recipients</Label>
            <div className="flex items-center gap-2 rounded-md border bg-muted/40 px-3 py-2 text-sm">
              <Building2 className="h-4 w-4 text-muted-foreground shrink-0" />
              <span className="flex-1 font-medium">All users of {scopedMunicipality}</span>
              <Lock className="h-3.5 w-3.5 text-muted-foreground shrink-0" />
            </div>
          </div>
        ) : (
          <div className="grid grid-cols-2 gap-3">
            <div className="space-y-1">
              <Label className="text-xs">Recipients</Label>
              <Select value={scope} onValueChange={(v) => setScope(v as "all" | "municipality")}>
                <SelectTrigger className="text-xs"><SelectValue /></SelectTrigger>
                <SelectContent>
                  <SelectItem value="all">All Users</SelectItem>
                  <SelectItem value="municipality">By Municipality</SelectItem>
                </SelectContent>
              </Select>
            </div>
            {scope === "municipality" && (
              <div className="space-y-1">
                <Label className="text-xs">Municipality</Label>
                <Select value={municipality} onValueChange={setMunicipality}>
                  <SelectTrigger className="text-xs"><SelectValue placeholder="Select…" /></SelectTrigger>
                  <SelectContent>
                    {MUNICIPALITIES.map((m) => <SelectItem key={m.name} value={m.name}>{m.name}</SelectItem>)}
                  </SelectContent>
                </Select>
              </div>
            )}
          </div>
        )}

        <div className="flex items-center gap-3">
          <Switch checked={urgent} onCheckedChange={setUrgent} />
          <div>
            <p className="text-sm font-medium">Urgent</p>
            <p className="text-xs text-muted-foreground">Will trigger sound & high-priority notification</p>
          </div>
        </div>

        {urgent && (
          <div className="flex items-center gap-2 p-3 rounded-lg bg-red-50 border border-red-200 text-sm text-red-800">
            <AlertTriangle className="h-4 w-4 shrink-0" />
            <p>This will interrupt users with a high-priority alert sound.</p>
          </div>
        )}

        {canAskProvince && (
          <div className="space-y-2 rounded-lg border p-3">
            <div className="flex items-start gap-3">
              <Switch id="cant-wait" className="mt-0.5" checked={cantWait} onCheckedChange={setCantWait} />
              <div>
                <Label htmlFor="cant-wait" className="text-sm font-medium">It can't wait</Label>
                <p className="text-xs text-muted-foreground">
                  Life-threatening or imminent: the provincial admins can approve it at once, as well as the other {effMunicipality} admins.
                  Otherwise, if no {effMunicipality} admin decides within 5 minutes, you can ask the province then.
                </p>
              </div>
            </div>
            {cantWait && (
              <div className="space-y-1">
                <Label htmlFor="escalation-note" className="text-xs">Why it can't wait *</Label>
                <Textarea
                  id="escalation-note"
                  value={escalationNote}
                  onChange={(e) => setEscalationNote(e.target.value)}
                  rows={2}
                  maxLength={500}
                  placeholder="e.g. River overflowing at Purok 3; families must evacuate now"
                  className="resize-none"
                />
                <p className="text-xs text-muted-foreground">Sent to the provincial admins, saved with the alert and in the Audit Log.</p>
              </div>
            )}
          </div>
        )}

        <Button
          className="w-full"
          disabled={!canSend || saving}
          onClick={() => setConfirmOpen(true)}
        >
          <Radio className="h-4 w-4 mr-2" aria-hidden="true" />
          {needsApproval ? "Request Approval" : "Send Broadcast"}
        </Button>
        {needsApproval && canSend && (
          <p className="text-xs text-muted-foreground">
            {urgent ? "Urgent" : "Province-wide"} alerts need a second admin's approval before anything is sent.
          </p>
        )}

        {needsApproval && noApprover && (
          <div role="alert" className="p-3 rounded-lg bg-amber-50 border border-amber-200 text-sm text-amber-900 dark:bg-amber-950/40 dark:border-amber-800 dark:text-amber-200">
            <p className="flex items-start gap-2">
              <AlertTriangle aria-hidden="true" className="h-4 w-4 mt-0.5 shrink-0" />
              {noApprover}
            </p>
          </div>
        )}
      </div>

      <AlertDialog open={confirmOpen} onOpenChange={setConfirmOpen}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>{needsApproval ? "Request approval?" : "Send Broadcast?"}</AlertDialogTitle>
            <AlertDialogDescription>
              {needsApproval
                ? `"${title}" for ${targetLabel} will wait until another admin approves it. Nothing is sent until then.`
                : `This will send "${title}" to ${targetLabel}.`}
              {askProvince && " Marked as can't wait: the provincial admins are asked at once."}
              {urgent && " This is marked URGENT."}
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>Cancel</AlertDialogCancel>
            <AlertDialogAction onClick={() => handleSend()} disabled={saving}>
              {saving ? <Loader2 className="h-4 w-4 animate-spin mr-2" /> : null}
              {needsApproval ? "Request approval" : "Send"}
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </div>
  );
}
