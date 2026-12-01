// Copyright (c) 2026 Project Vizcaya Team. All rights reserved.
// One Vizcaya. Use is governed by the LICENSE file at the repository root.

import { useState } from "react";
import { httpsCallable } from "firebase/functions";
import { functions } from "@/lib/firebase";
import { errorMessage } from "@/lib/callableError";
import { PAGASA_FEED_ROLES } from "@/lib/pagasa";
import { useAuthStore } from "@/stores/authStore";
import { Switch } from "@/components/ui/switch";
import { toast } from "@/hooks/useToast";
import { cn } from "@/lib/utils";

// The official PAGASA on/off switch (D3.2), modelled on the DPWH "Resident
// app list" row on Hazard Watch. One switch for every PAGASA request the
// server makes. Super Admins change it through setPagasaFeed (audited);
// everyone else sees its state.
export function PagasaFeedSwitch({ enabled }: { enabled: boolean | null }) {
  const role = useAuthStore((s) => s.user?.role ?? "");
  const canChange = PAGASA_FEED_ROLES.includes(role);
  const [saving, setSaving] = useState(false);

  const set = async (on: boolean) => {
    setSaving(true);
    try {
      await httpsCallable<{ enabled: boolean }, { enabled: boolean; changed: boolean }>(functions, "setPagasaFeed")({ enabled: on });
      toast({
        title: on ? "Official PAGASA data turned on" : "Official PAGASA data turned off",
        description: on
          ? "PAGASA's forecast appears here within the hour."
          : "The server makes no more requests to PAGASA.",
      });
    } catch (e) {
      toast({ title: "Couldn't change the PAGASA setting", description: errorMessage(e), variant: "destructive" });
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="flex flex-wrap items-center gap-x-3 gap-y-1.5 rounded-md border px-3 py-2 text-sm">
      <span className="font-semibold">Official PAGASA data</span>
      <span className={cn("rounded-full px-2 py-0.5 text-xs font-bold",
        enabled ? "bg-emerald-100 text-emerald-900 dark:bg-emerald-900/40 dark:text-emerald-100" : "bg-muted text-muted-foreground")}>
        {enabled === null ? "…" : enabled ? "On" : "Off"}
      </span>
      {canChange ? (
        <label className="ml-auto flex items-center gap-2 text-xs font-semibold cursor-pointer">
          {saving ? "Saving…" : enabled ? "Turn off" : "Turn on"}
          <Switch checked={enabled === true} disabled={saving || enabled === null} onCheckedChange={set}
            aria-label="Official PAGASA data" />
        </label>
      ) : (
        <span className="ml-auto text-xs text-muted-foreground">Only a Super Admin can change this.</span>
      )}
      <span className="w-full text-xs text-muted-foreground">
        Off: the server makes no request to PAGASA, for this console or the resident app.
      </span>
    </div>
  );
}
