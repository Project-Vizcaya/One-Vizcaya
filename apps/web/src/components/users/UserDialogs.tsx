// Copyright (c) 2026 Project Vizcaya Team. All rights reserved.
// One Vizcaya. Use is governed by the LICENSE file at the repository root.

// Confirmation dialogs for the Users page (D8): delete (typed confirmation),
// role change and deactivate/reactivate. Each one says what will happen
// before anything is sent; the server checks the same rules again.
import { useEffect, useState } from "react";
import { AlertTriangle, Loader2 } from "lucide-react";
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Checkbox } from "@/components/ui/checkbox";
import { deleteUsers, saveUserRole, setUserDeactivated } from "@/hooks/useUsers";
import { toast } from "@/hooks/useToast";
import { errorMessage } from "@/lib/callableError";
import { confirmPhrase, isSeniorAdmin, isStaff, roleLabel, roleOf } from "@/lib/userAdmin";
import type { AdminUser } from "@/types";
import type { AdminRole } from "@/lib/firebase";

const who = (u: AdminUser) => (u.name ?? "").trim() || u.phoneNumber || "this account";

function Details({ u }: { u: AdminUser }) {
  return (
    <div className="rounded-md border bg-muted/40 px-3 py-2 text-xs space-y-0.5">
      <p className="font-semibold text-sm text-foreground">{(u.name ?? "").trim() || "(no name)"}</p>
      <p className="text-muted-foreground">
        {u.phoneNumber || "No phone"} · {roleLabel(roleOf(u))}
        {u.municipality ? ` · ${u.municipality}` : ""}
        {u.barangay ? `, ${u.barangay}` : ""}
        {u.testAccount ? " · test account" : ""}
      </p>
    </div>
  );
}

function useBusy() {
  const [busy, setBusy] = useState(false);
  const run = async (fn: () => Promise<void>, fallback: string) => {
    setBusy(true);
    try {
      await fn();
    } catch (e) {
      toast({ title: errorMessage(e, fallback), variant: "destructive" });
    } finally {
      setBusy(false);
    }
  };
  return { busy, run };
}

// ── Delete ────────────────────────────────────────────────────────────────────

export function DeleteUsersDialog({ targets, onClose }: { targets: AdminUser[]; onClose: (deleted: boolean) => void }) {
  const [typed, setTyped] = useState("");
  const [reason, setReason] = useState("");
  const [seniorOk, setSeniorOk] = useState(false);
  const { busy, run } = useBusy();
  const open = targets.length > 0;
  useEffect(() => { setTyped(""); setReason(""); setSeniorOk(false); }, [targets]);

  const bulk = targets.length > 1;
  const phrase = bulk ? "DELETE" : targets[0] ? confirmPhrase(targets[0]) : "";
  const seniors = targets.filter(isSeniorAdmin);
  const blocked = targets.filter((u) => u.testAccount !== true);
  const ready = typed.trim() === phrase && (seniors.length === 0 || seniorOk);

  const submit = () => run(async () => {
    const r = await deleteUsers(targets.map((u) => u.id), reason.trim() || undefined);
    toast({
      title: r.deleted === 1 ? `Deleted ${who(targets[0])}` : `Deleted ${r.deleted} accounts`,
      description: `${r.reportsArchived} report(s) kept as archived records. Logged in the Audit Log.`,
      variant: "success" as never,
    });
    onClose(true);
  }, "The account was not deleted.");

  return (
    <Dialog open={open} onOpenChange={(o) => !o && !busy && onClose(false)}>
      <DialogContent className="max-w-lg">
        <DialogHeader>
          <DialogTitle>{bulk ? `Delete ${targets.length} accounts?` : `Delete ${who(targets[0] ?? ({} as AdminUser))}?`}</DialogTitle>
          <DialogDescription>This can't be undone.</DialogDescription>
        </DialogHeader>
        <div className="space-y-3 text-sm">
          <div className="max-h-48 overflow-y-auto space-y-1.5">
            {targets.map((u) => <Details key={u.id} u={u} />)}
          </div>
          <ul className="list-disc pl-5 text-xs text-muted-foreground space-y-1">
            <li>The profile, contact details and notification tokens are deleted; no more alerts reach the phone.</li>
            <li>Reports they filed are kept as archived records with the reporter's name (deleted 24 months after filing).</li>
            {blocked.length > 0 ? (
              <li>
                {bulk ? `${blocked.length} of these numbers` : "The number"} can't sign in or make a new account for 24 months
                (to prevent misuse). A Super Admin can lift this under "Deleted accounts".
              </li>
            ) : null}
            {targets.length > blocked.length ? (
              <li>Test accounts are removed completely, so their numbers can sign up again straight away.</li>
            ) : null}
          </ul>
          {seniors.length > 0 && (
            <label className="flex items-start gap-2 rounded-md border border-red-300 bg-red-50 p-2.5 text-xs text-red-900">
              <Checkbox checked={seniorOk} onCheckedChange={(v) => setSeniorOk(v === true)} className="mt-0.5" />
              <span>
                <AlertTriangle className="inline h-3.5 w-3.5 mr-1 -mt-0.5" />
                {seniors.map(who).join(", ")} {seniors.length === 1 ? "is a" : "are"}{" "}
                {seniors.length === 1 ? roleLabel(roleOf(seniors[0])) : "Super or Provincial Admins"}. I understand this removes
                province-wide administrator access. (Usually "Remove admin role" or "Deactivate" is the better choice.)
              </span>
            </label>
          )}
          <div className="space-y-1">
            <label className="text-xs font-medium" htmlFor="delete-reason">Reason (optional, kept in the Audit Log)</label>
            <Textarea id="delete-reason" value={reason} onChange={(e) => setReason(e.target.value)} rows={2}
              placeholder="e.g. Test account used during training" className="text-sm" />
          </div>
          <div className="space-y-1">
            <label className="text-xs font-medium" htmlFor="delete-confirm">
              Type <span className="font-mono font-bold">{phrase}</span> to confirm
            </label>
            <Input id="delete-confirm" value={typed} onChange={(e) => setTyped(e.target.value)} autoComplete="off" />
          </div>
        </div>
        <DialogFooter>
          <Button variant="outline" onClick={() => onClose(false)} disabled={busy}>Cancel</Button>
          <Button variant="destructive" onClick={submit} disabled={!ready || busy}>
            {busy && <Loader2 className="h-4 w-4 animate-spin mr-2" />}
            {bulk ? `Delete ${targets.length} accounts` : "Delete account"}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}

// ── Role change ───────────────────────────────────────────────────────────────

export interface RoleChange {
  user: AdminUser;
  role: AdminRole | "citizen";
  municipality?: string;
  barangay?: string;
}

export function RoleChangeDialog({ change, onClose }: { change: RoleChange | null; onClose: (saved: boolean) => void }) {
  const { busy, run } = useBusy();
  if (!change) return null;
  const { user, role, municipality, barangay } = change;
  const demote = role === "citizen" && isStaff(user);
  const where = [barangay, municipality].filter(Boolean).join(", ");
  const title = demote
    ? `Remove the admin role of ${who(user)}?`
    : `Make ${who(user)} a ${roleLabel(role)}${where ? ` (${where})` : ""}?`;

  const submit = () => run(async () => {
    await saveUserRole(user.id, role, municipality, barangay);
    toast({ title: demote ? `${who(user)} is now a Citizen` : `${who(user)} is now a ${roleLabel(role)}`, variant: "success" as never });
    onClose(true);
  }, "The role was not changed.");

  return (
    <Dialog open onOpenChange={(o) => !o && !busy && onClose(false)}>
      <DialogContent className="max-w-md">
        <DialogHeader>
          <DialogTitle>{title}</DialogTitle>
          <DialogDescription>
            {demote
              ? "They keep their account and reports but lose all console and admin access."
              : `Now: ${roleLabel(roleOf(user))}${user.municipality ? `, ${user.municipality}` : ""}. The change takes effect at once and is recorded in the Audit Log.`}
          </DialogDescription>
        </DialogHeader>
        <Details u={user} />
        <DialogFooter>
          <Button variant="outline" onClick={() => onClose(false)} disabled={busy}>Cancel</Button>
          <Button onClick={submit} disabled={busy} variant={demote ? "destructive" : "default"}>
            {busy && <Loader2 className="h-4 w-4 animate-spin mr-2" />}
            {demote ? "Remove admin role" : "Change role"}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}

// ── Deactivate / reactivate ───────────────────────────────────────────────────

export function DeactivateDialog({ user, onClose }: { user: AdminUser | null; onClose: () => void }) {
  const [reason, setReason] = useState("");
  const { busy, run } = useBusy();
  useEffect(() => setReason(""), [user]);
  if (!user) return null;
  const reactivate = user.deactivated === true;

  const submit = () => run(async () => {
    await setUserDeactivated(user.id, !reactivate, reason.trim() || undefined);
    toast({ title: reactivate ? `${who(user)} can sign in again` : `${who(user)} is deactivated`, variant: "success" as never });
    onClose();
  }, reactivate ? "The account was not reactivated." : "The account was not deactivated.");

  return (
    <Dialog open onOpenChange={(o) => !o && !busy && onClose()}>
      <DialogContent className="max-w-md">
        <DialogHeader>
          <DialogTitle>{reactivate ? `Reactivate ${who(user)}?` : `Deactivate ${who(user)}?`}</DialogTitle>
          <DialogDescription>
            {reactivate
              ? "They can sign in again with their number. Their role is unchanged."
              : "They can't sign in and get no more notifications. The account, role and reports are kept, and you can reactivate it at any time."}
          </DialogDescription>
        </DialogHeader>
        <Details u={user} />
        {!reactivate && (
          <div className="space-y-1">
            <label className="text-xs font-medium" htmlFor="deactivate-reason">Reason (optional, kept in the Audit Log)</label>
            <Textarea id="deactivate-reason" value={reason} onChange={(e) => setReason(e.target.value)} rows={2} className="text-sm" />
          </div>
        )}
        <DialogFooter>
          <Button variant="outline" onClick={onClose} disabled={busy}>Cancel</Button>
          <Button onClick={submit} disabled={busy} variant={reactivate ? "default" : "destructive"}>
            {busy && <Loader2 className="h-4 w-4 animate-spin mr-2" />}
            {reactivate ? "Reactivate" : "Deactivate"}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
