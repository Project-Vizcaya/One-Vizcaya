// Copyright (c) 2026 Project Vizcaya Team. All rights reserved.
// One Vizcaya. Use is governed by the LICENSE file at the repository root.

import { useEffect, useRef, useState, type CSSProperties, type ReactNode } from "react";
import {
  Camera, MapPin, ChevronRight, Bell, Phone as PhoneIcon, CloudRain, Check, Wind, Inbox, Image as ImageIcon, Pause, Play,
} from "lucide-react";
import { MunicipalityMap } from "./MunicipalityMap";
import { useOnScreen, useReducedMotion } from "./motion";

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

const DESCRIPTION = "Canal overflowing onto the road…";

// The hero's report flow (fix 1.1), one beat per entry: [what is on screen, ms].
// "type" repeats once per character of the description.
const FLOW: [string, number][] = [
  ["empty", 1400],
  ["category", 1700],
  ["camera", 1500],
  ["photo", 1400],
  ["locating", 1100],
  ["located", 1500],
  ...Array.from(DESCRIPTION, (): [string, number] => ["type", 65]),
  ["typed", 900],
  ["submit", 800],
  ["received", 2600],
  ["progress", 4000],
  ["reset", 450],
];
const beatAt = (beat: string) => FLOW.findIndex(([b]) => b === beat);
/** The still shown with reduced motion: the report sent and In Progress. */
const FINAL = beatAt("progress");

/** The Report a problem screen in the hero, looping through the real flow
 *  (category, live camera, GPS, description, submit, status notification).
 *  Paused offscreen, in a hidden tab, or by the visitor; a still under
 *  prefers-reduced-motion. */
export function ReportDemo() {
  const reduce = useReducedMotion();
  const ref = useRef<HTMLDivElement>(null);
  const onScreen = useOnScreen(ref);
  const [paused, setPaused] = useState(false);
  const [frame, setFrame] = useState(() => (reduce ? FINAL : 0));
  const running = !reduce && !paused && onScreen;
  useEffect(() => {
    if (!running) return;
    const t = window.setTimeout(() => setFrame((f) => (f + 1) % FLOW.length), FLOW[frame][1]);
    return () => window.clearTimeout(t);
  }, [running, frame]);
  useEffect(() => { if (reduce) setFrame(FINAL); }, [reduce]);

  return (
    <div ref={ref} className="flex flex-col items-center">
      <Phone label="One Vizcaya app, reporting a problem: choose a category, take a photo with the live camera, the GPS location fills in, describe the problem and submit. A notification then shows the report as Received, then In Progress.">
        <ReportScreen frame={frame} />
      </Phone>
      {/* WCAG 2.2.2: a loop that runs longer than five seconds can be paused. */}
      {!reduce && (
        <button type="button" onClick={() => setPaused((p) => !p)}
          className="mt-2 inline-flex min-h-[44px] items-center gap-1.5 rounded-md px-3 text-[14px] font-semibold text-[var(--site-muted)] transition-colors duration-150 hover:text-[var(--site-green)]">
          {paused ? <Play className="h-4 w-4" aria-hidden="true" /> : <Pause className="h-4 w-4" aria-hidden="true" />}
          {paused ? "Play animation" : "Pause animation"}
        </button>
      )}
    </div>
  );
}

// Sized to fit the 480px screen with "Submit report" in view (fix 2.2): the
// two-line fields keep a two-line height, so nothing below them moves.
export function ReportScreen({ frame = FINAL }: { frame?: number }) {
  const beat = FLOW[frame][0];
  const reached = (b: string) => frame >= beatAt(b);
  const typed = reached("typed") ? DESCRIPTION.length : reached("type") ? frame - beatAt("type") + 1 : 0;
  const sent = reached("received");
  const progress = reached("progress");
  return (
    <div className={`transition-opacity duration-300 ${beat === "reset" ? "opacity-0" : ""}`}>
      <AppBar title="Report a problem" />
      <div className="space-y-2 p-3 text-[12px] leading-4 text-slate-800">
        <div>
          <p className="mb-0.5 text-[11px] font-semibold">Category</p>
          <div className={`flex min-h-[46px] items-center justify-between gap-2 rounded-xl border px-3 py-1.5 transition-colors duration-300 ${
            beat === "category" ? "border-[var(--site-green-600)] bg-[var(--site-green-50)]" : ""}`}>
            {reached("category") ? <span>Flooding / Severe Drainage Issue</span> : <span className="text-slate-500">Choose a category</span>}
            <ChevronRight className="h-3.5 w-3.5 shrink-0 text-slate-400" />
          </div>
        </div>
        <div>
          <p className="mb-0.5 text-[11px] font-semibold">Photo</p>
          {beat === "camera" ? (
            <div className="relative flex h-14 items-center justify-center gap-1.5 rounded-xl bg-slate-800 text-[11px] text-white/85">
              <span className="absolute left-2 top-2 h-2.5 w-2.5 border-l-2 border-t-2 border-white/70" />
              <span className="absolute right-2 top-2 h-2.5 w-2.5 border-r-2 border-t-2 border-white/70" />
              <span className="absolute bottom-2 left-2 h-2.5 w-2.5 border-b-2 border-l-2 border-white/70" />
              <span className="absolute bottom-2 right-2 h-2.5 w-2.5 border-b-2 border-r-2 border-white/70" />
              <Camera className="h-4 w-4" /> Live camera
              <span className="absolute right-6 top-1/2 h-6 w-6 -translate-y-1/2 rounded-full border-2 border-white bg-white/25" />
            </div>
          ) : reached("photo") ? (
            <div className="relative flex h-14 items-center gap-2.5 overflow-hidden rounded-xl border px-2">
              <span className="flex h-10 w-12 shrink-0 items-center justify-center rounded-md bg-slate-700 text-white/80"><ImageIcon className="h-4 w-4" /></span>
              <span>
                <span className="block font-semibold">Photo added</span>
                <span className="block text-[10px] text-slate-500">Place and time stamped</span>
              </span>
              <Check className="ml-auto h-4 w-4 shrink-0 text-[var(--site-green-600)]" />
              {beat === "photo" && <span className="ov-flash pointer-events-none absolute inset-0 bg-white" />}
            </div>
          ) : (
            <div className="flex h-14 items-center justify-center gap-2 rounded-xl border border-dashed border-slate-300 bg-slate-50 text-slate-500">
              <Camera className="h-4 w-4" /> Live camera capture
            </div>
          )}
        </div>
        <div>
          <p className="mb-0.5 text-[11px] font-semibold">Location</p>
          <div className="flex min-h-[46px] items-center gap-2 rounded-xl border px-3 py-1.5">
            <MapPin className={`h-3.5 w-3.5 shrink-0 ${reached("located") ? "text-[var(--site-green)]" : "text-slate-400"} ${beat === "locating" ? "animate-pulse" : ""}`} />
            {reached("located")
              ? <span className="ov-fade-in">Brgy. Don Domingo Maddela, Bayombong</span>
              : <span className="text-slate-500">{beat === "locating" ? "Getting your location…" : "Location"}</span>}
          </div>
          <p className={`mt-0.5 text-[10px] text-slate-500 transition-opacity duration-500 ${reached("located") ? "" : "opacity-0"}`}>GPS 16.4823, 121.1489 · ±8 m</p>
        </div>
        <div>
          <p className="mb-0.5 text-[11px] font-semibold">Description</p>
          <div className="min-h-[46px] rounded-xl border px-3 py-1.5">
            {typed ? DESCRIPTION.slice(0, typed) : <span className="text-slate-500">Describe the problem</span>}
            {(beat === "type" || beat === "typed") && <span className="ov-caret ml-px inline-block h-3.5 w-px translate-y-0.5 bg-[var(--site-green)]" />}
          </div>
        </div>
        <div className={`rounded-xl py-2 text-center font-semibold text-white transition duration-150 ${
          beat === "submit" ? "scale-[0.97] bg-[var(--site-green-600)]" : "bg-[var(--site-green)]"}`}>
          {beat === "submit" ? "Submitting…" : sent ? "Report sent" : "Submit report"}
        </div>
      </div>
      {/* The status notification drops in over the app, like a phone's heads-up notification. */}
      <div className={`absolute inset-x-2 top-8 z-20 rounded-2xl border bg-white p-2.5 shadow-lg transition duration-500 ease-out ${
        sent && beat !== "reset" ? "translate-y-0 opacity-100" : "-translate-y-[140%] opacity-0"}`}>
        <div className="flex items-start gap-2 text-[11px] leading-4">
          <span className="flex h-6 w-6 shrink-0 items-center justify-center rounded-md bg-[var(--site-green)] text-white"><Bell className="h-3.5 w-3.5" /></span>
          <div key={progress ? "progress" : "received"} className="ov-fade-in min-w-0 flex-1">
            <p className="flex items-center justify-between gap-2">
              <span className="font-semibold text-slate-900">{progress ? "Report In Progress" : "Report received"}</span>
              <span className={`rounded-full px-1.5 py-px text-[10px] font-bold text-white ${progress ? "bg-orange-700" : "bg-teal-700"}`}>
                {progress ? "In Progress" : "Received"}
              </span>
            </p>
            <p className="mt-0.5 text-slate-600">{progress ? "Your report is now being acted upon by the LGU." : "Bayombong LGU received your report."}</p>
          </div>
        </div>
      </div>
    </div>
  );
}

/** A Features screen's entrance (alerts sliding in, pins dropping, the SOS
 *  pulse) plays the first time it is on screen, and again each time its tab
 *  is opened. The CSS in index.css runs only when motion is allowed. */
function usePlay(active: boolean) {
  const ref = useRef<HTMLDivElement>(null);
  const onScreen = useOnScreen(ref);
  const [seen, setSeen] = useState(false);
  useEffect(() => { if (onScreen) setSeen(true); }, [onScreen]);
  return [ref, active && seen] as const;
}
const order = (i: number) => ({ "--i": i }) as CSSProperties;

export function MapScreen({ active = true }: { active?: boolean }) {
  const [ref, play] = usePlay(active);
  return (
    <div ref={ref} data-play={play}>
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
            <span key={i} className={`ov-pin absolute h-3 w-3 rounded-full border-2 border-white ${c}`} style={{ left: l, top: t, ...order(i) }} />
          ))}
        </div>
        <div className="mt-2 rounded-xl border p-2 text-[11px]">
          <p className="font-semibold">Nueva Vizcaya · open reports</p>
          <p className="text-slate-500">1 critical · 2 high · 2 medium</p>
        </div>
      </div>
    </div>
  );
}

export function AlertsScreen({ active = true }: { active?: boolean }) {
  const [ref, play] = usePlay(active);
  const items = [
    { icon: Wind, t: "Typhoon Signal No. 1 raised", s: "Provincial advisory · Just now", tone: "bg-amber-50 border-amber-200" },
    { icon: CloudRain, t: "Heavy rainfall advisory", s: "Provincial advisory · Kasibu", tone: "bg-amber-50 border-amber-200" },
    { icon: Bell, t: "Road closure advisory", s: "Provincial advisory · 2 h ago", tone: "bg-slate-50" },
    { icon: Check, t: "Your report is In Progress", s: "Municipal Engineering · Bayombong", tone: "bg-green-50 border-green-200" },
    { icon: Inbox, t: "Report received", s: "Bayombong LGU · Yesterday", tone: "bg-white" },
  ];
  return (
    <div ref={ref} data-play={play}>
      <AppBar title="Alerts" />
      <div className="space-y-2 p-3 text-[11px]">
        {items.map((it, i) => (
          <div key={it.t} className={`ov-card flex gap-2.5 rounded-xl border px-3 py-2.5 ${it.tone}`} style={order(i)}>
            <it.icon className="mt-0.5 h-4 w-4 shrink-0 text-[var(--site-green)]" />
            <div>
              <p className="font-semibold text-slate-900">{it.t}</p>
              <p className="text-slate-600">{it.s}</p>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}

export function SosScreen({ active = true }: { active?: boolean }) {
  const [ref, play] = usePlay(active);
  return (
    <div ref={ref} data-play={play}>
      <AppBar title="Emergency active" />
      <div className="flex flex-col items-center p-5 text-center text-[12px]">
        <div className="relative mt-6">
          <span className="ov-pulse absolute inset-0 rounded-full bg-red-500" />
          <div className="relative flex h-36 w-36 items-center justify-center rounded-full bg-red-700 text-white ring-8 ring-red-100">
            <div>
              <PhoneIcon className="mx-auto h-8 w-8" />
              <p className="mt-1 text-base font-extrabold">SOS</p>
            </div>
          </div>
        </div>
        <p className="mt-5 font-semibold text-slate-900">Help is on the way</p>
        <p className="mt-1 text-slate-600">Your location is shared with responders while this screen is open</p>
        <div className="mt-5 w-full space-y-2 text-left">
          <div className="rounded-xl bg-red-700 px-3 py-2 text-center font-semibold text-white">Call PDRRMO Nueva Vizcaya</div>
          <div className="rounded-xl border px-3 py-2 text-center">I'm safe now — end emergency</div>
        </div>
      </div>
    </div>
  );
}
