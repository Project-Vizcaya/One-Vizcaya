// Copyright (c) 2026 Project Vizcaya Team. All rights reserved.
// One Vizcaya. Use is governed by the LICENSE file at the repository root.

import { useState } from "react";
import { Search, Phone, MessageSquare, Plus, Edit, Trash2, Loader2, Shield, Siren, BadgeCheck, Flame, Stethoscope, HardHat, Building2, HeartHandshake, TriangleAlert, type LucideIcon } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Badge } from "@/components/ui/badge";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter } from "@/components/ui/dialog";
import { AlertDialog, AlertDialogAction, AlertDialogCancel, AlertDialogContent, AlertDialogDescription, AlertDialogFooter, AlertDialogHeader, AlertDialogTitle } from "@/components/ui/alert-dialog";
import { Skeleton } from "@/components/ui/skeleton";
import { saveResponder, deleteResponder } from "@/hooks/useResponders";
import { toast } from "@/hooks/useToast";
import { cn } from "@/lib/utils";
import { errorMessage } from "@/lib/callableError";
import { LEGACY_TYPE, OFFICE_LABEL, officeTypeOf, sameOffice } from "@/lib/offices";
import { MUNICIPALITIES } from "@/data/municipalities";
import { REFERRAL_OFFICE_TYPES, type ReferralOfficeType, type Responder } from "@/types";

// D2: the same fixed office types as Refer to office. Older records' free-text
// tags are mapped by officeTypeOf().
const TYPE_FILTERS = ["all", ...REFERRAL_OFFICE_TYPES] as const;
const SHORT = (t: ReferralOfficeType) => (t === "MHO" ? "MHO/RHU" : t);

const TYPE_COLORS: Record<ReferralOfficeType, string> = {
  MDRRMO: "bg-orange-100 text-orange-800",
  BDRRMC: "bg-orange-100 text-orange-800",
  PDRRMO: "bg-orange-100 text-orange-800",
  BFP: "bg-red-100 text-red-800",
  PNP: "bg-blue-100 text-blue-800",
  MHO: "bg-green-100 text-green-800",
  MSWDO: "bg-purple-100 text-purple-800",
  MEO: "bg-yellow-100 text-yellow-800",
  DPWH: "bg-yellow-100 text-yellow-800",
  Other: "bg-slate-100 text-slate-700",
};

// Vector icons (not emoji): emoji render differently on every OS and cannot
// follow the theme. Each type also gets a distinct tint so the directory can be
// scanned by type at a glance — the label beside it still carries the meaning.
const TYPE_ICONS: Record<ReferralOfficeType, { icon: LucideIcon; tint: string }> = {
  MDRRMO: { icon: Siren, tint: "bg-red-50 text-red-700" },
  BDRRMC: { icon: Siren, tint: "bg-red-50 text-red-700" },
  PDRRMO: { icon: Siren, tint: "bg-red-50 text-red-700" },
  BFP: { icon: Flame, tint: "bg-orange-50 text-orange-700" },
  PNP: { icon: BadgeCheck, tint: "bg-blue-50 text-blue-700" },
  MHO: { icon: Stethoscope, tint: "bg-emerald-50 text-emerald-700" },
  MSWDO: { icon: HeartHandshake, tint: "bg-purple-50 text-purple-700" },
  MEO: { icon: HardHat, tint: "bg-amber-50 text-amber-800" },
  DPWH: { icon: HardHat, tint: "bg-amber-50 text-amber-800" },
  Other: { icon: Building2, tint: "bg-slate-100 text-slate-700" },
};

interface ResponderDirectoryProps {
  responders: Responder[];
  loading: boolean;
}

const EMPTY_RESPONDER: Omit<Responder, "id"> = {
  name: "", officeType: "MDRRMO", type: "mdrrmo", municipality: "", phone: "", email: "", address: "", verified: false,
};

export function ResponderDirectory({ responders, loading }: ResponderDirectoryProps) {
  const [typeFilter, setTypeFilter] = useState<string>("all");
  const [muniFilter, setMuniFilter] = useState("all");
  const [search, setSearch] = useState("");
  const [editOpen, setEditOpen] = useState(false);
  const [editData, setEditData] = useState<Partial<Responder>>(EMPTY_RESPONDER);
  const [editId, setEditId] = useState<string | undefined>();
  const [saving, setSaving] = useState(false);
  const [deleteId, setDeleteId] = useState<string | null>(null);
  const [deleteName, setDeleteName] = useState("");

  const filtered = responders.filter((r) => {
    if (typeFilter !== "all" && officeTypeOf(r) !== typeFilter) return false;
    if (muniFilter !== "all" && r.municipality !== muniFilter) return false;
    if (search) {
      const q = search.toLowerCase();
      return r.name.toLowerCase().includes(q) || r.municipality.toLowerCase().includes(q) || r.phone.includes(q)
        || !!r.altPhone?.includes(q);
    }
    return true;
  });

  const openCreate = () => {
    setEditId(undefined);
    setEditData(EMPTY_RESPONDER);
    setEditOpen(true);
  };

  const openEdit = (r: Responder) => {
    setEditId(r.id);
    setEditData(r);
    setEditOpen(true);
  };

  // D2: the same town + office type + name (any case) is blocked; another
  // office of the same type in the town is only pointed out.
  const editOffice = { ...editData, name: editData.name ?? "", officeType: officeTypeOf({ ...editData, name: editData.name ?? "" }) };
  const others = responders.filter((r) => r.id !== editId);
  const exactDuplicate = editOffice.name.trim() ? others.find((r) => sameOffice(r, editOffice)) : undefined;
  const sameTypeInTown = editData.municipality
    ? others.filter((r) => r.municipality === editData.municipality && officeTypeOf(r) === editOffice.officeType && r !== exactDuplicate)
    : [];

  const handleSave = async () => {
    if (!editData.name?.trim() || !editData.municipality || !editData.phone?.trim()) {
      toast({ title: "Fill in required fields", variant: "destructive" });
      return;
    }
    if (exactDuplicate) return; // explained in the dialog; Save is disabled
    setSaving(true);
    try {
      const officeType = editOffice.officeType;
      await saveResponder({ ...editData, officeType, type: editData.type ?? LEGACY_TYPE[officeType] } as Omit<Responder, "id">, editId);
      toast({ title: editId ? "Responder updated" : "Responder added", variant: "success" as never });
      setEditOpen(false);
    } catch (e) {
      toast({ title: "Failed to save", description: errorMessage(e), variant: "destructive" });
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = async () => {
    if (!deleteId) return;
    try {
      await deleteResponder(deleteId);
      toast({ title: "Responder removed", variant: "success" as never });
    } catch {
      toast({ title: "Failed to delete", variant: "destructive" });
    } finally {
      setDeleteId(null);
    }
  };

  return (
    <div className="space-y-4">
      {/* Header */}
      <div className="flex flex-col sm:flex-row gap-3">
        <div className="relative flex-1">
          <Search className="absolute left-2.5 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
          <Input
            placeholder="Search responders…"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            className="pl-8 h-8 text-sm"
          />
        </div>
        <Select value={muniFilter} onValueChange={setMuniFilter}>
          <SelectTrigger className="h-8 text-xs w-44">
            <SelectValue placeholder="All Municipalities" />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="all">All Municipalities</SelectItem>
            {MUNICIPALITIES.map((m) => <SelectItem key={m.name} value={m.name}>{m.name}</SelectItem>)}
          </SelectContent>
        </Select>
        <Button size="sm" className="h-8 text-xs shrink-0" onClick={openCreate}>
          <Plus className="h-3.5 w-3.5 mr-1" /> Add
        </Button>
      </div>

      {/* Type filters */}
      <div className="flex flex-wrap gap-1.5">
        {TYPE_FILTERS.map((t) => (
          <button
            key={t}
            onClick={() => setTypeFilter(t)}
            className={cn(
              "px-3 py-1 rounded-full text-xs font-medium transition-colors border",
              typeFilter === t
                ? "bg-primary text-primary-foreground border-primary"
                : "bg-background border-border hover:bg-accent"
            )}
          >
            {t === "all" ? "All" : SHORT(t)}
          </button>
        ))}
      </div>

      {/* Grid */}
      {loading ? (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
          {Array.from({ length: 6 }).map((_, i) => (
            <Skeleton key={i} className="h-24 w-full" />
          ))}
        </div>
      ) : filtered.length === 0 ? (
        <div className="text-center py-12 text-muted-foreground">
          <Shield className="h-10 w-10 mx-auto mb-2 opacity-40" />
          <p>No responders found</p>
        </div>
      ) : (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
          {filtered.map((r) => (
            <div key={r.id} className="border rounded-xl p-4 bg-white hover:shadow-sm transition-shadow">
              <div className="flex items-start justify-between gap-2">
                <div className="flex items-center gap-2.5 min-w-0">
                  {(() => {
                    const t = TYPE_ICONS[officeTypeOf(r)];
                    const Icon = t.icon;
                    return (
                      <span className={`h-9 w-9 rounded-lg flex items-center justify-center shrink-0 ${t.tint}`} aria-hidden>
                        <Icon className="h-5 w-5" />
                      </span>
                    );
                  })()}
                  <div className="min-w-0">
                    <p className="font-medium text-sm truncate">{r.name}</p>
                    <p className="text-xs text-muted-foreground truncate">{r.municipality}</p>
                  </div>
                </div>
                <div className="flex gap-1 shrink-0">
                  <Button variant="ghost" size="icon" className="h-7 w-7" onClick={() => openEdit(r)} aria-label={`Edit ${r.name}`} title="Edit">
                    <Edit className="h-3 w-3" aria-hidden />
                  </Button>
                  <Button
                    variant="ghost"
                    size="icon"
                    className="h-7 w-7 text-destructive hover:text-destructive"
                    onClick={() => { setDeleteId(r.id); setDeleteName(r.name); }}
                    aria-label={`Delete ${r.name}`}
                    title="Delete"
                  >
                    <Trash2 className="h-3 w-3" aria-hidden />
                  </Button>
                </div>
              </div>
              <div className="flex items-center justify-between mt-3">
                <span className={cn("text-xs px-2 py-0.5 rounded-full font-medium", TYPE_COLORS[officeTypeOf(r)])}>
                  {SHORT(officeTypeOf(r))}
                </span>
                <div className="flex gap-1">
                  {r.phone && (
                    <>
                      <a href={`tel:${r.phone}`} className="inline-flex items-center justify-center h-7 w-7 rounded-md hover:bg-accent transition-colors">
                        <Phone className="h-3.5 w-3.5 text-green-700" />
                      </a>
                      <a href={`sms:${r.phone}`} className="inline-flex items-center justify-center h-7 w-7 rounded-md hover:bg-accent transition-colors">
                        <MessageSquare className="h-3.5 w-3.5 text-blue-700" />
                      </a>
                    </>
                  )}
                </div>
              </div>
              {r.phone && <p className="text-xs text-muted-foreground mt-1.5">{r.phone}</p>}
              {r.altPhone && (
                <p className="text-xs text-muted-foreground">
                  Also <a href={`tel:${r.altPhone}`} className="hover:underline">{r.altPhone}</a>
                </p>
              )}
            </div>
          ))}
        </div>
      )}

      <p className="text-xs text-muted-foreground text-right">{filtered.length} of {responders.length} responders</p>

      {/* Edit modal */}
      <Dialog open={editOpen} onOpenChange={setEditOpen}>
        <DialogContent className="max-w-md">
          <DialogHeader>
            <DialogTitle>{editId ? "Edit Responder" : "Add Responder"}</DialogTitle>
          </DialogHeader>
          <div className="space-y-3">
            <Field label="Name *">
              <Input value={editData.name ?? ""} onChange={(e) => setEditData((p) => ({ ...p, name: e.target.value }))} placeholder="Organization name" />
            </Field>
            <div className="grid grid-cols-2 gap-3">
              <Field label="Office type *">
                <Select value={editOffice.officeType}
                  onValueChange={(v) => setEditData((p) => ({ ...p, officeType: v as ReferralOfficeType, type: LEGACY_TYPE[v as ReferralOfficeType] as Responder["type"] }))}>
                  <SelectTrigger aria-label="Office type"><SelectValue /></SelectTrigger>
                  <SelectContent>
                    {REFERRAL_OFFICE_TYPES.map((t) => (
                      <SelectItem key={t} value={t}>{OFFICE_LABEL[t]}</SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </Field>
              <Field label="Municipality *">
                <Select value={editData.municipality ?? ""} onValueChange={(v) => setEditData((p) => ({ ...p, municipality: v }))}>
                  <SelectTrigger><SelectValue placeholder="Select…" /></SelectTrigger>
                  <SelectContent>
                    {MUNICIPALITIES.map((m) => <SelectItem key={m.name} value={m.name}>{m.name}</SelectItem>)}
                  </SelectContent>
                </Select>
              </Field>
            </div>
            <Field label="Phone *">
              <Input value={editData.phone ?? ""} onChange={(e) => setEditData((p) => ({ ...p, phone: e.target.value }))} placeholder="+63..." />
            </Field>
            <Field label="Second number">
              <Input value={editData.altPhone ?? ""} onChange={(e) => setEditData((p) => ({ ...p, altPhone: e.target.value }))} placeholder="Optional" />
            </Field>
            <Field label="Email">
              <Input type="email" value={editData.email ?? ""} onChange={(e) => setEditData((p) => ({ ...p, email: e.target.value }))} />
            </Field>
            <Field label="Address">
              <Input value={editData.address ?? ""} onChange={(e) => setEditData((p) => ({ ...p, address: e.target.value }))} />
            </Field>
            {(exactDuplicate || sameTypeInTown.length > 0) && (
              <div role="status" className={cn("flex gap-2 rounded-md border p-2.5 text-xs",
                exactDuplicate ? "border-red-300 bg-red-50 text-red-800" : "border-amber-300 bg-amber-50 text-amber-900")}>
                <TriangleAlert aria-hidden className="h-4 w-4 shrink-0 mt-px" />
                <p>
                  {exactDuplicate
                    ? <>This office is already in the directory: <strong>{exactDuplicate.name}</strong>. Edit that entry instead of adding it again.</>
                    : <>{editData.municipality} already has {sameTypeInTown.length === 1 ? "a" : sameTypeInTown.length} {SHORT(editOffice.officeType)} {sameTypeInTown.length === 1 ? "entry" : "entries"}: <strong>{sameTypeInTown.map((r) => r.name).join(", ")}</strong>. Add this only if it is a different office.</>}
                </p>
              </div>
            )}
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => setEditOpen(false)}>Cancel</Button>
            <Button onClick={handleSave} disabled={saving || !!exactDuplicate}>
              {saving ? <Loader2 className="h-4 w-4 animate-spin mr-2" /> : null}
              {editId ? "Update" : "Add"}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* Delete confirm */}
      <AlertDialog open={!!deleteId} onOpenChange={(o) => !o && setDeleteId(null)}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Delete Responder?</AlertDialogTitle>
            <AlertDialogDescription>Remove "{deleteName}" from the directory?</AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>Cancel</AlertDialogCancel>
            <AlertDialogAction onClick={handleDelete} className="bg-destructive hover:bg-destructive/90">Delete</AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </div>
  );
}

function Field({ label, children }: { label: string; children: React.ReactNode }) {
  return (
    <div className="space-y-1">
      <Label className="text-xs">{label}</Label>
      {children}
    </div>
  );
}
