// Copyright (c) 2026 Project Vizcaya Team. All rights reserved.
// One Vizcaya. Use is governed by the LICENSE file at the repository root.

import { useMemo, useState } from "react";
import {
  Save, Loader2, Users, UserPlus, Search, MoreHorizontal, Trash2, UserMinus, Ban, RotateCcw, FlaskConical,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Skeleton } from "@/components/ui/skeleton";
import { Badge } from "@/components/ui/badge";
import { Checkbox } from "@/components/ui/checkbox";
import {
  DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuSeparator, DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { markTestAccount } from "@/hooks/useUsers";
import { nominateForRole } from "@/hooks/useRoleRequests";
import { useAuthStore } from "@/stores/authStore";
import { toast } from "@/hooks/useToast";
import { errorMessage } from "@/lib/callableError";
import {
  ROLE_FILTERS, canDelete, incompleteReason, isStaff, matchesRoleFilter, missingBarangay, roleLabel, roleOf,
  type RoleFilter,
} from "@/lib/userAdmin";
import { DeactivateDialog, DeleteUsersDialog, RoleChangeDialog, type RoleChange } from "@/components/users/UserDialogs";
import { MUNICIPALITIES } from "@/data/municipalities";
import { barangaysOf } from "@/data/barangays";
import type { AdminUser } from "@/types";
import type { AdminRole } from "@/lib/firebase";

// Assignable roles. The legacy "admin" role is retired (N13) — it is no longer
// offered here; existing "admin" accounts are migrated to provincial_admin.
const ROLE_OPTIONS = [
  { value: "super_admin", label: "Super Admin" },
  { value: "provincial_admin", label: "Provincial Admin" },
  { value: "municipal_admin", label: "Municipal Admin" },
  { value: "barangay_admin", label: "Barangay Admin" },
  // Read-only: Audit Log and Analytics, province-wide (PPDO, PDRRMO, PA's Office).
  { value: "auditor", label: "Auditor / Oversight" },
  { value: "citizen", label: "Citizen" },
] as const;

// Sort order for the user list — admins on top, then citizens (N12). Legacy
// "admin" ranks with provincial so un-migrated accounts still sort sensibly.
const ROLE_RANK: Record<string, number> = {
  super_admin: 0,
  provincial_admin: 1,
  admin: 1,
  municipal_admin: 2,
  barangay_admin: 3,
  auditor: 4,
  citizen: 5,
};

// Roles that are scoped to a single municipality (must pick a town).
const MUNI_SCOPED = new Set(["municipal_admin", "barangay_admin"]);

interface UsersCardProps {
  users: AdminUser[];
  loading: boolean;
}

export function UsersCard({ users, loading }: UsersCardProps) {
  const { user: me } = useAuthStore();
  // Only a super admin assigns roles directly; everyone else nominates (#8).
  const isSuper = me?.role === "super_admin";
  const isProvincial = me?.role === "provincial_admin" || me?.role === "admin" || isSuper;

  const [saving, setSaving] = useState<Record<string, boolean>>({});
  const [pendingRoles, setPendingRoles] = useState<Record<string, string>>({});
  const [pendingMunis, setPendingMunis] = useState<Record<string, string>>({});
  const [pendingBrgys, setPendingBrgys] = useState<Record<string, string>>({});
  const [search, setSearch] = useState("");
  // Municipality filter (province-wide admins only). Municipal/barangay admins
  // are hard-scoped to their own town below.
  const [muniFilter, setMuniFilter] = useState<string>("all");
  // Admins first: residents are listed only when asked for (D8.2).
  const [roleFilter, setRoleFilter] = useState<RoleFilter>("admins");
  // Super Admin account actions (D8.1).
  const [selected, setSelected] = useState<Set<string>>(new Set());
  const [deleting, setDeleting] = useState<AdminUser[]>([]);
  const [roleChange, setRoleChange] = useState<RoleChange | null>(null);
  const [deactivating, setDeactivating] = useState<AdminUser | null>(null);

  const visibleUsers = useMemo(() => {
    const term = search.trim().toLowerCase();
    // A municipal/barangay admin only ever sees their own town (N12: hide other
    // towns' users). Province-wide admins see everyone, filterable by town.
    const forcedMuni = !isProvincial ? (me?.municipality ?? "") : null;
    return users
      .filter((u) => {
        if (forcedMuni !== null) return (u.municipality ?? "") === forcedMuni;
        if (muniFilter !== "all") return (u.municipality ?? "") === muniFilter;
        return true;
      })
      .filter((u) => matchesRoleFilter(u, roleFilter))
      .filter((u) => {
        if (!term) return true;
        return (
          (u.name ?? "").toLowerCase().includes(term) ||
          (u.phoneNumber ?? "").toLowerCase().includes(term)
        );
      })
      .sort((a, b) => {
        const ra = ROLE_RANK[roleOf(a)] ?? 99;
        const rb = ROLE_RANK[roleOf(b)] ?? 99;
        if (ra !== rb) return ra - rb;
        return (a.name ?? "").localeCompare(b.name ?? "");
      });
  }, [users, search, muniFilter, roleFilter, isProvincial, me?.municipality]);

  const clearPending = (id: string) => {
    setPendingRoles((p) => { const n = { ...p }; delete n[id]; return n; });
    setPendingMunis((p) => { const n = { ...p }; delete n[id]; return n; });
    setPendingBrgys((p) => { const n = { ...p }; delete n[id]; return n; });
  };

  // Only rows that may be deleted can be selected; a selection hidden by a
  // filter change is dropped so a bulk delete never includes unseen rows.
  const selectable = visibleUsers.filter((u) => canDelete(u, me?.uid));
  const selectedUsers = selectable.filter((u) => selected.has(u.id));
  const toggle = (id: string, on: boolean) =>
    setSelected((s) => { const n = new Set(s); if (on) n.add(id); else n.delete(id); return n; });

  const toggleTest = async (user: AdminUser) => {
    try {
      await markTestAccount(user.id, user.testAccount !== true);
      toast({ title: user.testAccount ? "Test account mark removed" : "Marked as a test account", variant: "success" as never });
    } catch (e) {
      toast({ title: errorMessage(e, "The mark was not changed."), variant: "destructive" });
    }
  };

  const handleSave = async (user: AdminUser) => {
    const role = (pendingRoles[user.id] ?? roleOf(user)) as AdminRole | "citizen";
    const muni = pendingMunis[user.id] ?? user.municipality ?? "";
    const brgy = pendingBrgys[user.id] ?? user.barangay ?? "";
    // A Barangay admin must be pinned to BOTH a municipality and a barangay,
    // otherwise the security rules scope them to nothing (fails closed).
    if (role === "barangay_admin" && (!muni || !brgy)) {
      toast({ title: "Pick a municipality and barangay for a Barangay admin", variant: "destructive" });
      return;
    }
    if (MUNI_SCOPED.has(role) && !muni) {
      toast({ title: "Pick a municipality for this role", variant: "destructive" });
      return;
    }
    if (isSuper) {
      // Confirm first ("Make Juan Dela Cruz a Provincial Admin?"); the dialog
      // saves through setAdminRole, which logs the change (D8.2).
      setRoleChange({
        user,
        role,
        municipality: MUNI_SCOPED.has(role) ? muni : undefined,
        barangay: role === "barangay_admin" ? brgy : undefined,
      });
      return;
    }
    setSaving((p) => ({ ...p, [user.id]: true }));
    try {
      // Nominate → a super admin approves; the role is applied server-side.
      await nominateForRole({
        targetUid: user.id,
        targetName: user.name || user.phoneNumber || user.id,
        targetPhone: user.phoneNumber,
        requestedRole: role,
        municipality: MUNI_SCOPED.has(role) ? muni : undefined,
        barangay: role === "barangay_admin" ? brgy : undefined,
        nominatedBy: me?.uid ?? "",
        nominatedByName: me?.name ?? "",
      });
      toast({ title: "Nomination submitted for super-admin approval", variant: "success" as never });
      clearPending(user.id);
    } catch {
      toast({ title: "Failed to submit nomination", variant: "destructive" });
    } finally {
      setSaving((p) => ({ ...p, [user.id]: false }));
    }
  };

  if (loading) {
    return (
      <div className="space-y-3">
        {Array.from({ length: 5 }).map((_, i) => <Skeleton key={i} className="h-12 w-full" />)}
      </div>
    );
  }

  const pendingRole = (user: AdminUser) => pendingRoles[user.id] ?? roleOf(user);
  const pendingMuni = (user: AdminUser) => pendingMunis[user.id] ?? user.municipality ?? "";
  const isDirty = (user: AdminUser) =>
    (pendingRoles[user.id] && pendingRoles[user.id] !== roleOf(user)) ||
    (pendingMunis[user.id] && pendingMunis[user.id] !== (user.municipality ?? "")) ||
    (pendingBrgys[user.id] && pendingBrgys[user.id] !== (user.barangay ?? ""));

  return (
    <div className="space-y-3">
      {/* Filter bar (N12) */}
      <div className="flex flex-col sm:flex-row gap-2">
        <div className="relative flex-1">
          <Search className="absolute left-2.5 top-1/2 -translate-y-1/2 h-3.5 w-3.5 text-muted-foreground" />
          <Input
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search name or phone…"
            className="pl-8 h-8 text-xs"
          />
        </div>
        <Select value={roleFilter} onValueChange={(v) => { setRoleFilter(v as RoleFilter); setSelected(new Set()); }}>
          <SelectTrigger className="h-8 text-xs w-full sm:w-44" aria-label="Show"><SelectValue /></SelectTrigger>
          <SelectContent>
            {ROLE_FILTERS.map((f) => (
              <SelectItem key={f.value} value={f.value} className="text-xs">{f.label}</SelectItem>
            ))}
          </SelectContent>
        </Select>
        {isProvincial && (
          <Select value={muniFilter} onValueChange={(v) => { setMuniFilter(v); setSelected(new Set()); }}>
            <SelectTrigger className="h-8 text-xs w-full sm:w-48"><SelectValue /></SelectTrigger>
            <SelectContent>
              <SelectItem value="all" className="text-xs">All municipalities</SelectItem>
              {MUNICIPALITIES.map((m) => (
                <SelectItem key={m.name} value={m.name} className="text-xs">{m.name}</SelectItem>
              ))}
            </SelectContent>
          </Select>
        )}
      </div>

      {!isSuper && (
        <p className="text-xs text-muted-foreground flex items-center gap-1.5">
          <UserPlus className="h-3.5 w-3.5" />
          You can nominate users for a role — a super admin approves each change.
        </p>
      )}

      {isSuper && selectable.length > 0 && (
        <div className="flex flex-wrap items-center gap-2 rounded-md border bg-muted/30 px-3 py-1.5 text-xs">
          <label className="flex items-center gap-2">
            <Checkbox
              checked={selectedUsers.length > 0 && selectedUsers.length === selectable.length}
              onCheckedChange={(v) => setSelected(v === true ? new Set(selectable.map((u) => u.id)) : new Set())}
              aria-label="Select all accounts shown that can be deleted"
            />
            {selectedUsers.length > 0 ? `${selectedUsers.length} selected` : `Select all ${selectable.length} that can be deleted`}
          </label>
          {selectedUsers.length > 0 && (
            <Button size="sm" variant="destructive" className="h-7 text-xs ml-auto" onClick={() => setDeleting(selectedUsers)}>
              <Trash2 className="h-3 w-3" /> Delete selected
            </Button>
          )}
          <span className="basis-full text-muted-foreground">
            Residents' accounts can be deleted here only when marked as test accounts; real residents can be deactivated.
          </span>
        </div>
      )}

      {visibleUsers.length === 0 ? (
        <div className="text-center py-10 text-muted-foreground">
          <Users className="h-8 w-8 mx-auto mb-2 opacity-40" />
          <p className="text-sm">No users found</p>
        </div>
      ) : (
        visibleUsers.map((user) => (
          <div key={user.id} className={`border rounded-lg p-3 bg-white ${user.deactivated ? "opacity-70" : ""}`}>
            <div className="flex flex-col sm:flex-row sm:items-center gap-2">
              <div className="flex items-center gap-2.5 flex-1 min-w-0">
                {isSuper && (
                  canDelete(user, me?.uid) ? (
                    <Checkbox
                      checked={selected.has(user.id)}
                      onCheckedChange={(v) => toggle(user.id, v === true)}
                      aria-label={`Select ${user.name || user.phoneNumber}`}
                    />
                  ) : <span className="w-4 shrink-0" aria-hidden />
                )}
                <div className="h-8 w-8 rounded-full bg-primary/10 flex items-center justify-center shrink-0">
                  <span className="text-xs font-bold text-primary">
                    {(user.name || user.phoneNumber || "?").charAt(0).toUpperCase()}
                  </span>
                </div>
                <div className="min-w-0">
                  <p className="text-sm font-medium truncate">{user.name || "—"}</p>
                  <p className="text-xs text-muted-foreground truncate">
                    {user.phoneNumber}
                    {user.municipality ? ` · ${user.municipality}` : ""}
                  </p>
                </div>
                <Badge variant="outline" className="text-xs shrink-0 hidden md:inline-flex">
                  {roleLabel(roleOf(user))}
                </Badge>
              </div>
              <div className="flex items-center gap-1 flex-wrap">
                {user.deactivated && <Badge variant="outline" className="text-xs border-red-300 text-red-700">Deactivated</Badge>}
                {user.testAccount && <Badge variant="outline" className="text-xs border-amber-300 text-amber-800">Test account</Badge>}
                {missingBarangay(user) && (
                  <Badge variant="outline" className="text-xs border-red-300 text-red-700"
                    title="A Barangay Admin without a barangay can see no reports. Pick one and save.">
                    No barangay
                  </Badge>
                )}
                {incompleteReason(user) && (
                  <Badge variant="outline" className="text-xs text-muted-foreground" title={incompleteReason(user) ?? undefined}>
                    Profile incomplete
                  </Badge>
                )}
              </div>
              <div className="flex items-center gap-2 flex-wrap">
                <Select
                  value={pendingRoles[user.id] ?? roleOf(user)}
                  onValueChange={(v) => setPendingRoles((p) => ({ ...p, [user.id]: v }))}
                >
                  <SelectTrigger className="h-7 text-xs w-36">
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    {ROLE_OPTIONS.map((r) => (
                      <SelectItem key={r.value} value={r.value} className="text-xs">{r.label}</SelectItem>
                    ))}
                    {/* A role this page doesn't assign (e.g. added later) still shows. */}
                    {!ROLE_OPTIONS.some((r) => r.value === roleOf(user)) && (
                      <SelectItem value={roleOf(user)} className="text-xs">{roleLabel(roleOf(user))}</SelectItem>
                    )}
                  </SelectContent>
                </Select>
                {MUNI_SCOPED.has(pendingRole(user)) && (
                  <Select
                    value={pendingMunis[user.id] ?? user.municipality ?? ""}
                    onValueChange={(v) =>
                      setPendingMunis((p) => {
                        // Changing town invalidates any previously chosen barangay.
                        setPendingBrgys((b) => { const n = { ...b }; delete n[user.id]; return n; });
                        return { ...p, [user.id]: v };
                      })
                    }
                  >
                    <SelectTrigger className="h-7 text-xs w-40">
                      <SelectValue placeholder="Municipality…" />
                    </SelectTrigger>
                    <SelectContent>
                      {MUNICIPALITIES.map((m) => (
                        <SelectItem key={m.name} value={m.name} className="text-xs">{m.name}</SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                )}
                {pendingRole(user) === "barangay_admin" && (
                  <Select
                    value={pendingBrgys[user.id] ?? user.barangay ?? ""}
                    onValueChange={(v) => setPendingBrgys((p) => ({ ...p, [user.id]: v }))}
                    disabled={!pendingMuni(user)}
                  >
                    <SelectTrigger className="h-7 text-xs w-40">
                      <SelectValue placeholder={pendingMuni(user) ? "Barangay…" : "Pick town first"} />
                    </SelectTrigger>
                    <SelectContent>
                      {barangaysOf(pendingMuni(user)).map((b) => (
                        <SelectItem key={b} value={b} className="text-xs">{b}</SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                )}
                {isDirty(user) && (
                  <Button
                    size="sm"
                    className="h-7 text-xs"
                    onClick={() => handleSave(user)}
                    disabled={saving[user.id]}
                  >
                    {saving[user.id]
                      ? <Loader2 className="h-3 w-3 animate-spin" />
                      : isSuper ? <Save className="h-3 w-3" /> : <UserPlus className="h-3 w-3" />}
                    <span className="ml-1 hidden sm:inline">{isSuper ? "Save" : "Nominate"}</span>
                  </Button>
                )}
                {isSuper && (
                  <DropdownMenu>
                    <DropdownMenuTrigger asChild>
                      <Button size="sm" variant="ghost" className="h-7 w-7 p-0" aria-label={`More actions for ${user.name || user.phoneNumber}`}>
                        <MoreHorizontal className="h-4 w-4" />
                      </Button>
                    </DropdownMenuTrigger>
                    <DropdownMenuContent align="end" className="w-56">
                      {isStaff(user) && user.id !== me?.uid && (
                        <DropdownMenuItem onSelect={() => setRoleChange({ user, role: "citizen" })}>
                          <UserMinus /> Remove admin role
                        </DropdownMenuItem>
                      )}
                      {user.id !== me?.uid && (
                        <DropdownMenuItem onSelect={() => setDeactivating(user)}>
                          {user.deactivated ? <><RotateCcw /> Reactivate</> : <><Ban /> Deactivate</>}
                        </DropdownMenuItem>
                      )}
                      <DropdownMenuItem onSelect={() => toggleTest(user)}>
                        <FlaskConical /> {user.testAccount ? "Unmark test account" : "Mark as test account"}
                      </DropdownMenuItem>
                      <DropdownMenuSeparator />
                      <DropdownMenuItem
                        disabled={!canDelete(user, me?.uid)}
                        onSelect={() => setDeleting([user])}
                        className="text-red-700 focus:text-red-700"
                      >
                        <Trash2 /> Delete account…
                      </DropdownMenuItem>
                      {!canDelete(user, me?.uid) && (
                        <p className="px-2 pb-1.5 text-[11px] leading-snug text-muted-foreground">
                          {user.id === me?.uid
                            ? "You can't delete your own account here."
                            : "A resident's account can only be deactivated. Mark it as a test account first if it is one."}
                        </p>
                      )}
                    </DropdownMenuContent>
                  </DropdownMenu>
                )}
              </div>
            </div>
          </div>
        ))
      )}
      <p className="text-xs text-muted-foreground text-right">{visibleUsers.length} of {users.length} users</p>

      <DeleteUsersDialog
        targets={deleting}
        onClose={(deleted) => {
          if (deleted) setSelected((s) => { const n = new Set(s); deleting.forEach((u) => n.delete(u.id)); return n; });
          setDeleting([]);
        }}
      />
      <RoleChangeDialog
        change={roleChange}
        onClose={(saved) => { if (saved && roleChange) clearPending(roleChange.user.id); setRoleChange(null); }}
      />
      <DeactivateDialog user={deactivating} onClose={() => setDeactivating(null)} />
    </div>
  );
}
