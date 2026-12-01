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
// could approve the alert; canEscalate = a municipal admin may ask the
// provincial admins instead, with a note (decision 8).
interface NoApprover { message: string; canEscalate: boolean }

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
  const [noApprover, setNoApprover] = useState<NoApprover | null>(null);
  const [escalationNote, setEscalationNote] = useState("");

  // Effective target: forced to the scoped municipality when scoped.
  const effScope: "all" | "municipality" = isScoped ? "municipality" : scope;
  const effMunicipality = isScoped ? scopedMunicipality! : municipality;
  const targetLabel = effScope === "all" ? "all users province-wide" : `all users in ${effMunicipality}`;

  const canSend = !!title.trim() && !!body.trim() && (effScope === "all" || !!effMunicipality);
  // Second approver (P2, PDRRMO §2): urgent or province-wide alerts are not
  // sent on one admin's say-so. They become a pending draft that a different
  // in-scope admin approves under "Awaiting approval" above.
  const needsApproval = urgent || effScope === "all";

  // A refusal is about this target; a different one must be asked again.
  useEffect(() => setNoApprover(null), [urgent, effScope, effMunicipality]);

  // `note`: ask the provincial admins instead, with this note (decision 8).
  const handleSend = async (note?: string) => {
    if (!user || !canSend) return;
    setSaving(true);
    try {
      if (needsApproval) {
        await httpsCallable(functions, "proposeAdminAlert")({
          title: title.trim(),
          body: body.trim(),
          urgent,
          municipality: effScope === "municipality" ? effMunicipality : null,
          ...(note ? { escalationNote: note } : {}),
        });
        toast({
          title: "Approval requested — waiting for a second admin.",
          description: note
            ? "Sent to the provincial admins with your note. Nothing goes out until one of them approves it."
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
      setEscalationNote("");
    } catch (e) {
      const message = errorMessage(e);
      toast({
        title: needsApproval ? "Couldn't request approval" : "Failed to send broadcast",
        description: message,
        variant: "destructive",
      });
      const details = (e as { details?: { reason?: string; canEscalate?: boolean } })?.details;
      if (needsApproval && details?.reason === "no_second_admin") {
        setNoApprover({ message, canEscalate: details.canEscalate === true });
      }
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
          <div role="alert" className="space-y-2 p-3 rounded-lg bg-amber-50 border border-amber-200 text-sm text-amber-900 dark:bg-amber-950/40 dark:border-amber-800 dark:text-amber-200">
            <p className="flex items-start gap-2">
              <AlertTriangle aria-hidden="true" className="h-4 w-4 mt-0.5 shrink-0" />
              {noApprover.message}
            </p>
            {noApprover.canEscalate && (
              <>
                <div className="space-y-1">
                  <Label htmlFor="escalation-note" className="text-xs">Note for the provincial admins *</Label>
                  <Textarea
                    id="escalation-note"
                    value={escalationNote}
                    onChange={(e) => setEscalationNote(e.target.value)}
                    rows={2}
                    maxLength={500}
                    placeholder={`e.g. No other ${effMunicipality} admin reachable; typhoon signal 3`}
                    className="resize-none bg-background"
                  />
                  <p className="text-xs">Say why no other {effMunicipality} admin can approve it. Saved with the alert and in the Audit Log.</p>
                </div>
                <Button
                  size="sm"
                  variant="outline"
                  className="w-full sm:w-auto"
                  disabled={saving || escalationNote.trim().length < 5}
                  onClick={() => handleSend(escalationNote.trim())}
                >
                  {saving ? <Loader2 aria-hidden="true" className="h-4 w-4 animate-spin mr-2" /> : null}
                  Ask a provincial admin instead
                </Button>
              </>
            )}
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
