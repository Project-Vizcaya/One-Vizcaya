// Copyright (c) 2026 Project Vizcaya Team. All rights reserved.
// One Vizcaya. Use is governed by the LICENSE file at the repository root.

import type { ReactNode } from "react";
import { Camera, MapPin, ChevronRight, Bell, Phone as PhoneIcon, CloudRain, Check, Wind, Inbox } from "lucide-react";
import { MunicipalityMap } from "./MunicipalityMap";

// Phone mockups drawn in HTML/CSS (no stock photos). Content mirrors the real
// app: report categories from apps/mobile/lib/domain/enums/report_category.dart,
// statuses from report_status_card.dart.

export function Phone({ label, children }: { label: string; children: ReactNode }) {
  return (
    <figure
      role="img"
      aria-label={label}
      className="mx-auto w-[260px] max-w-full shrink-0 rounded-[2rem] border-[8px] border-slate-900 bg-slate-900"
    >
      <div className="relative h-[480px] overflow-hidden rounded-[1.5rem] bg-white" aria-hidden="true">
        <div className="absolute left-1/2 top-2 z-10 h-5 w-20 -translate-x-1/2 rounded-full bg-slate-900" />
        <div className="flex h-9 items-end justify-between px-5 pb-1 text-[10px] font-semibold text-slate-700">
          <span>9:41</span>
          <span>LTE</span>
        </div>
        {children}
      </div>
    </figure>
  );
}

function AppBar({ title }: { title: string }) {
  return (
    <div className="bg-[var(--site-green)] px-4 py-3 text-white">
      <p className="text-[11px] opacity-80">One Vizcaya</p>
      <p className="text-sm font-bold">{title}</p>
    </div>
  );
}

// Sized to fit the 480px screen with "Submit report" in view (fix 2.2): the
// two-line fields keep a two-line height, so nothing below them moves.
export function ReportScreen() {
  return (
    <>
      <AppBar title="Report a problem" />
      <div className="space-y-2 p-3 text-[12px] leading-4 text-slate-800">
        <div>
          <p className="mb-0.5 text-[11px] font-semibold">Category</p>
          <div className="flex min-h-[46px] items-center justify-between gap-2 rounded-xl border px-3 py-1.5">
            <span>Flooding / Severe Drainage Issue</span>
            <ChevronRight className="h-3.5 w-3.5 shrink-0 text-slate-400" />
          </div>
        </div>
        <div>
          <p className="mb-0.5 text-[11px] font-semibold">Photo</p>
          <div className="flex h-14 items-center justify-center gap-2 rounded-xl border border-dashed border-slate-300 bg-slate-50 text-slate-500">
            <Camera className="h-4 w-4" /> Live camera capture
          </div>
        </div>
        <div>
          <p className="mb-0.5 text-[11px] font-semibold">Location</p>
          <div className="flex min-h-[46px] items-center gap-2 rounded-xl border px-3 py-1.5">
            <MapPin className="h-3.5 w-3.5 shrink-0 text-[var(--site-green)]" />
            <span>Brgy. Don Domingo Maddela, Bayombong</span>
          </div>
          <p className="mt-0.5 text-[10px] text-slate-500">GPS 16.4823, 121.1489 · ±8 m</p>
        </div>
        <div>
          <p className="mb-0.5 text-[11px] font-semibold">Description</p>
          <div className="min-h-[46px] rounded-xl border px-3 py-1.5 text-slate-500">Canal overflowing onto the road…</div>
        </div>
        <div className="rounded-xl bg-[var(--site-green)] py-2 text-center font-semibold text-white">Submit report</div>
      </div>
    </>
  );
}

export function MapScreen() {
  return (
    <>
      <AppBar title="Reports map · LGU staff" />
      <div className="p-3">
        <div className="flex gap-1.5 text-[10px] font-semibold">
          {/* Pin colours follow the console map: priority, not status (MapView.tsx PRIORITY_COLORS). */}
          <span className="rounded-full bg-red-100 px-2 py-0.5 text-red-900">Critical</span>
          <span className="rounded-full bg-orange-100 px-2 py-0.5 text-orange-900">High</span>
          <span className="rounded-full bg-amber-100 px-2 py-0.5 text-amber-900">Medium</span>
        </div>
        <div className="relative mt-2 rounded-xl bg-[var(--site-paper)] p-2">
          <MunicipalityMap className="h-[240px] w-full" />
          {[
            ["38%", "45%", "bg-[#F59E0B]"],
            ["52%", "30%", "bg-[#F97316]"],
            ["30%", "62%", "bg-[#DC2626]"],
            ["60%", "55%", "bg-[#F59E0B]"],
            ["45%", "75%", "bg-[#F97316]"],
          ].map(([l, t, c], i) => (
            <span key={i} className={`absolute h-3 w-3 rounded-full border-2 border-white ${c}`} style={{ left: l, top: t }} />
          ))}
        </div>
        <div className="mt-2 rounded-xl border p-2 text-[11px]">
          <p className="font-semibold">Nueva Vizcaya · open reports</p>
          <p className="text-slate-500">1 critical · 2 high · 2 medium</p>
        </div>
      </div>
    </>
  );
}

export function AlertsScreen() {
  const items = [
    { icon: Wind, t: "Typhoon Signal No. 1 raised", s: "Provincial advisory · Just now", tone: "bg-amber-50 border-amber-200" },
    { icon: CloudRain, t: "Heavy rainfall advisory", s: "Provincial advisory · Kasibu", tone: "bg-amber-50 border-amber-200" },
    { icon: Bell, t: "Road closure advisory", s: "Provincial advisory · 2 h ago", tone: "bg-slate-50" },
    { icon: Check, t: "Your report is In Progress", s: "Municipal Engineering · Bayombong", tone: "bg-green-50 border-green-200" },
    { icon: Inbox, t: "Report received", s: "Bayombong LGU · Yesterday", tone: "bg-white" },
  ];
  return (
    <>
      <AppBar title="Alerts" />
      <div className="space-y-2 p-3 text-[11px]">
        {items.map((it) => (
          <div key={it.t} className={`flex gap-2.5 rounded-xl border px-3 py-2.5 ${it.tone}`}>
            <it.icon className="mt-0.5 h-4 w-4 shrink-0 text-[var(--site-green)]" />
            <div>
              <p className="font-semibold text-slate-900">{it.t}</p>
              <p className="text-slate-600">{it.s}</p>
            </div>
          </div>
        ))}
      </div>
    </>
  );
}

export function SosScreen() {
  return (
    <>
      <AppBar title="Emergency active" />
      <div className="flex flex-col items-center p-5 text-center text-[12px]">
        <div className="mt-6 flex h-36 w-36 items-center justify-center rounded-full bg-red-700 text-white ring-8 ring-red-100">
          <div>
            <PhoneIcon className="mx-auto h-8 w-8" />
            <p className="mt-1 text-base font-extrabold">SOS</p>
          </div>
        </div>
        <p className="mt-5 font-semibold text-slate-900">Help is on the way</p>
        <p className="mt-1 text-slate-600">Your location is shared with responders while this screen is open</p>
        <div className="mt-5 w-full space-y-2 text-left">
          <div className="rounded-xl bg-red-700 px-3 py-2 text-center font-semibold text-white">Call PDRRMO Nueva Vizcaya</div>
          <div className="rounded-xl border px-3 py-2 text-center">I'm safe now — end emergency</div>
        </div>
      </div>
    </>
  );
}
