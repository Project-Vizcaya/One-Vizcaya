// Copyright (c) 2026 Project Vizcaya Team. All rights reserved.
// One Vizcaya. Use is governed by the LICENSE file at the repository root.

// Deleted accounts whose number is blocked from signing up again (test
// finding 6.3). The block lasts 24 months, as long as the account's archived
// reports are kept; a Super Admin can lift it early, e.g. when the MDRRMO
// confirms the number now belongs to someone else.
import { useState } from "react";
import { Loader2, PhoneOff, Unlock } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { unblockDeletedNumber, useDeletedAccounts } from "@/hooks/useUsers";
import { toast } from "@/hooks/useToast";
import { errorMessage } from "@/lib/callableError";
import type { AdminUser, DeletedAccount } from "@/types";

const day = (d?: Date) => d?.toLocaleDateString("en-PH", { year: "numeric", month: "short", day: "numeric" }) ?? "—";
const number = (a: DeletedAccount) => (a.phoneHint ? `Number ending ${a.phoneHint.replace("…", "")}` : "Number not recorded");

export function DeletedAccountsCard({ users }: { users: AdminUser[] }) {
  const { accounts, loading } = useDeletedAccounts(true);
  const [lifting, setLifting] = useState<DeletedAccount | null>(null);
  const [busy, setBusy] = useState(false);

  const deletedBy = (a: DeletedAccount) => {
    if (a.deletedBy === "self") return "Deleted by the resident in the app";
    const admin = users.find((u) => u.id === a.deletedBy);
    return `Deleted by ${admin?.name?.trim() || "a Super Admin"}`;
  };

  const lift = async () => {
    if (!lifting) return;
    setBusy(true);
    try {
      await unblockDeletedNumber(lifting.id);
      toast({ title: `${number(lifting)} can sign up again`, variant: "success" as never });
      setLifting(null);
    } catch (e) {
      toast({ title: errorMessage(e, "The block was not lifted."), variant: "destructive" });
    } finally {
      setBusy(false);
    }
  };

  if (loading) return <Skeleton className="h-16 w-full" />;

  return (
    <div className="space-y-2">
      <p className="text-xs text-muted-foreground">
        When an account is deleted, its number can't sign in or make a new account for 24 months (the time its
        archived reports are kept), to stop people making accounts to send false reports, deleting them and starting
        again. Lift a block only after confirming who now uses the number. Test accounts are never blocked.
      </p>
      {accounts.length === 0 ? (
        <div className="text-center py-6 text-muted-foreground">
          <PhoneOff className="h-7 w-7 mx-auto mb-1.5 opacity-40" />
          <p className="text-sm">No blocked numbers</p>
        </div>
      ) : (
        accounts.map((a) => (
          <div key={a.id} className="border rounded-lg p-3 bg-white flex flex-col sm:flex-row sm:items-center gap-2">
            <div className="flex-1 min-w-0 text-xs">
              <p className="text-sm font-medium">{number(a)}</p>
              <p className="text-muted-foreground">
                {deletedBy(a)} on {day(a.deletedAt)} · blocked until {day(a.blockedUntil)}
              </p>
              {a.reason && <p className="text-muted-foreground truncate">Reason: {a.reason}</p>}
            </div>
            <Button size="sm" variant="outline" className="h-7 text-xs shrink-0" onClick={() => setLifting(a)}>
              <Unlock className="h-3 w-3" /> Lift block
            </Button>
          </div>
        ))
      )}

      <Dialog open={!!lifting} onOpenChange={(o) => !o && !busy && setLifting(null)}>
        <DialogContent className="max-w-md">
          <DialogHeader>
            <DialogTitle>Let this number sign up again?</DialogTitle>
            <DialogDescription>
              {lifting ? `${number(lifting)}, deleted ${day(lifting.deletedAt)}. ` : ""}
              The old sign-in is removed for good and the number can make a new account. The archived reports stay
              as they are. This is recorded in the Audit Log.
            </DialogDescription>
          </DialogHeader>
          <DialogFooter>
            <Button variant="outline" onClick={() => setLifting(null)} disabled={busy}>Cancel</Button>
            <Button onClick={lift} disabled={busy}>
              {busy && <Loader2 className="h-4 w-4 animate-spin mr-2" />}
              Lift block
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}
