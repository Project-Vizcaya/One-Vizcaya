// Copyright (c) 2026 Project Vizcaya Team. All rights reserved.
// One Vizcaya. Use is governed by the LICENSE file at the repository root.

import { MUNICIPALITIES } from "@/data/municipalities";
import { COVERAGE_ATTRIBUTION, COVERAGE_TOWNS } from "@/data/coverageMap";

// Simple SVGs of Nueva Vizcaya (equirectangular, scaled by cos(latitude)).
// The coverage map is drawn from the PSA/NAMRIA borders, simplified
// (src/data/coverageMap.ts, docs/4-app-and-website/map-boundaries.md). The
// small One Vizcaya mark keeps the outline it was drawn with
// (src/data/municipalities.ts).
const W = 400;
function projection(points: number[][]) {
  const minLng = Math.min(...points.map((p) => p[0]));
  const maxLng = Math.max(...points.map((p) => p[0]));
  const minLat = Math.min(...points.map((p) => p[1]));
  const maxLat = Math.max(...points.map((p) => p[1]));
  const k = Math.cos((((minLat + maxLat) / 2) * Math.PI) / 180);
  const scale = W / ((maxLng - minLng) * k);
  return {
    height: Math.round((maxLat - minLat) * scale),
    x: (lng: number) => (lng - minLng) * k * scale,
    y: (lat: number) => (maxLat - lat) * scale,
  };
}
const pathOf = (rings: number[][][], p: ReturnType<typeof projection>) =>
  rings.map((ring) => "M" + ring.map(([lng, lat]) => `${p.x(lng).toFixed(1)},${p.y(lat).toFixed(1)}`).join("L") + "Z").join("");

/** The data keeps ASCII keys; people read the proper spelling. */
export const townLabel = (name: string) => (name === "Alfonso Castaneda" ? "Alfonso Castañeda" : name);

// ── The One Vizcaya mark (previous outline) ──
const mark = projection(MUNICIPALITIES.flatMap((m) => m.coordinates.flat()));
export const PATHS = MUNICIPALITIES.map((m) => ({
  name: m.name,
  center: m.center ? { x: mark.x(m.center.lng), y: mark.y(m.center.lat) } : null,
  d: pathOf(m.coordinates, mark),
}));
export const MAP_VIEWBOX = `0 0 ${W} ${mark.height}`;
const CAPITOL = PATHS.find((p) => p.name === "Bayombong")?.center ?? null;

// ── The coverage map (PSA/NAMRIA borders) ──
const cov = projection(COVERAGE_TOWNS.flatMap((t) => t.rings.flat()));
const TOWNS = COVERAGE_TOWNS.map((t) => ({
  name: t.name,
  label: townLabel(t.name),
  d: pathOf(t.rings, cov),
  point: { x: cov.x(t.label[0]), y: cov.y(t.label[1]) },
}));
const PROVINCE_D = TOWNS.map((t) => t.d).join("");
const COV_CAPITOL = TOWNS.find((t) => t.name === "Bayombong")!.point;

// Neighbouring towns get different tints, so each town reads as its own
// shape. Neighbours share border vertices exactly in this data.
const TINTS = ["#E3F1E8", "#CFE7D7", "#D9ECDF", "#C3E0CC"];
const TINT: Record<string, string> = {};
{
  const vertexSets = COVERAGE_TOWNS.map((t) => new Set(t.rings.flat().map((p) => p.join())));
  const neighbours = (i: number) => COVERAGE_TOWNS.map((_, j) => j).filter((j) =>
    j !== i && [...vertexSets[i]].filter((v) => vertexSets[j].has(v)).length >= 2);
  const order = COVERAGE_TOWNS.map((_, i) => i).sort((a, b) => neighbours(b).length - neighbours(a).length);
  const tint: number[] = [];
  for (const i of order) {
    const used = new Set(neighbours(i).map((j) => tint[j]));
    tint[i] = TINTS.findIndex((_, c) => !used.has(c));
    TINT[COVERAGE_TOWNS[i].name] = TINTS[Math.max(tint[i], 0)];
  }
}

// Where each name goes, in map units (14-unit type, about 13 px on a
// desktop screen; the province is 400 units wide).
// Names sit inside the larger towns, clear of their borders. The small
// towns of the centre and the two narrow Dupax towns are named outside the
// province, with a leader line to the town (FIXES 2.7: names crossed borders).
// Checked by eye against the borders at 1366 px; recheck if the data changes.
const FONT = 14, LINE = 15, CHAR = 7.4;
type Place = { at: [number, number]; lines?: string[]; anchor?: "start" | "middle" | "end"; callout?: boolean };
const PLACES: Record<string, Place> = {
  Diadi: { at: [305, 50] },
  Quezon: { at: [278, 152] },
  Kasibu: { at: [318, 240] },
  Bambang: { at: [165, 205] },
  Kayapa: { at: [88, 215] },
  Aritao: { at: [135, 286] },
  "Santa Fe": { at: [82, 328] },
  "Alfonso Castaneda": { at: [300, 471], lines: ["Alfonso", "Castañeda"] },
  Villaverde: { at: [170, 22], callout: true },
  Bagabag: { at: [256, 22], callout: true },
  Ambaguio: { at: [86, 52], callout: true },
  Solano: { at: [230, 48], callout: true },
  Bayombong: { at: [58, 132], anchor: "end", callout: true },
  "Dupax del Norte": { at: [340, 352], anchor: "start", lines: ["Dupax", "del Norte"], callout: true },
  "Dupax del Sur": { at: [196, 420], anchor: "end", callout: true },
};

interface Label { name: string; lines: string[]; x: number; y: number; anchor: "start" | "middle" | "end"; leader: [number, number, number, number] | null }
const LABELS: Label[] = TOWNS.map((t) => {
  const p = PLACES[t.name] ?? { at: [t.point.x, t.point.y] };
  const lines = p.lines ?? [t.label];
  const anchor = p.anchor ?? "middle";
  const [x, y] = p.at;
  let leader: Label["leader"] = null;
  if (p.callout) {
    // From the town's inner point to the nearest edge of the name's box.
    const w = Math.max(...lines.map((l) => l.length)) * CHAR, h = lines.length * LINE;
    const x0 = (anchor === "start" ? x : anchor === "end" ? x - w : x - w / 2) - 4, x1 = x0 + w + 8;
    const y0 = y - h / 2 - 3, y1 = y + h / 2 + 3;
    leader = [t.point.x, t.point.y, Math.min(Math.max(t.point.x, x0), x1), Math.min(Math.max(t.point.y, y0), y1)];
  }
  return { name: t.name, lines, x, y, anchor, leader };
});

const INK = "var(--site-ink, #13202B)";
const GREEN = "var(--site-green, #0B4B2E)";

export function MunicipalityMap({
  className = "",
  highlight = [],
  titled = false,
  labels = false,
  capitol = false,
  active = null,
  onActive,
}: {
  className?: string;
  highlight?: string[];
  titled?: boolean;
  /** Town names on the map (hidden below the sm breakpoint, where they would crowd). */
  labels?: boolean;
  /** Gold dot on Bayombong, the provincial capital. */
  capitol?: boolean;
  /** The town to emphasise (its display name, as townLabel gives it), e.g. while its name is pointed at in a list. */
  active?: string | null;
  /** Called with a town's display name when the pointer enters it, and null when it leaves. */
  onActive?: (name: string | null) => void;
}) {
  const H = cov.height;
  // Room for the names placed outside the province.
  const viewBox = labels ? `-16 -4 ${W + 32} ${H + 8}` : `0 0 ${W} ${H}`;
  return (
    <svg viewBox={viewBox} className={className} aria-hidden={!titled} role={titled ? "img" : undefined}>
      {titled && <title>Map of the 15 municipalities of Nueva Vizcaya</title>}
      {/* A soft shadow and a green rim (the province edge), under the towns. */}
      <path d={PROVINCE_D} fill={GREEN} fillOpacity={0.1} transform="translate(3 5)" />
      <path d={PROVINCE_D} fill="none" stroke="var(--site-green-600, #15803D)" strokeWidth={3.5} strokeLinejoin="round" />
      {TOWNS.map((t) => {
        const on = active === t.label;
        return (
          <path
            key={t.name}
            d={t.d}
            fill={highlight.includes(t.name) ? GREEN : on ? "#86C49C" : TINT[t.name]}
            stroke="#fff"
            strokeWidth={on ? 2.2 : 1.6}
            strokeLinejoin="round"
            onPointerEnter={onActive ? () => onActive(t.label) : undefined}
            onPointerLeave={onActive ? () => onActive(null) : undefined}
            style={{ transition: "fill 150ms" }}
          >
            {titled && <title>{t.label}</title>}
          </path>
        );
      })}
      {labels && (
        <g className="hidden sm:inline" aria-hidden="true" pointerEvents="none" style={{ fontFamily: "inherit" }}>
          {LABELS.map((l) => {
            const on = active === townLabel(l.name);
            const onDark = highlight.includes(l.name) && !l.leader;
            const y0 = l.y - ((l.lines.length - 1) * LINE) / 2;
            return (
              <g key={l.name}>
                {l.leader && (
                  <>
                    <line x1={l.leader[0]} y1={l.leader[1]} x2={l.leader[2]} y2={l.leader[3]}
                      stroke={on ? GREEN : INK} strokeOpacity={on ? 1 : 0.55} strokeWidth={on ? 1.6 : 1} />
                    {!(capitol && l.name === "Bayombong") && (
                      <circle cx={l.leader[0]} cy={l.leader[1]} r={2.4} fill={on ? GREEN : INK} />
                    )}
                  </>
                )}
                <text x={l.x} y={y0} textAnchor={l.anchor} dominantBaseline="central" fontSize={FONT} fontWeight={700}
                  fill={onDark ? "#fff" : on ? GREEN : INK} stroke={onDark ? GREEN : "#fff"} strokeWidth={3} paintOrder="stroke"
                  textDecoration={on ? "underline" : undefined}>
                  {l.lines.map((line, i) => <tspan key={line} x={l.x} dy={i === 0 ? 0 : LINE}>{line}</tspan>)}
                </text>
              </g>
            );
          })}
        </g>
      )}
      {capitol && (
        <circle cx={COV_CAPITOL.x} cy={COV_CAPITOL.y} r={5} fill="var(--site-gold, #E2A713)" stroke={GREEN} strokeWidth={2} />
      )}
      {titled && (
        <text x={0} y={H} fontSize={10.5} fill="#4B5B67" aria-hidden="true">
          {COVERAGE_ATTRIBUTION.split(" (").map((part, i) => (
            <tspan key={part} x={0} dy={i === 0 ? -13 : 13}>{i === 0 ? part : `(${part}`}</tspan>
          ))}
        </text>
      )}
    </svg>
  );
}

/** The province's outline (all towns, no inner borders): the One Vizcaya mark. */
export function ProvinceMark({ className = "", dot = true }: { className?: string; dot?: boolean }) {
  return (
    <svg viewBox={MAP_VIEWBOX} className={className} aria-hidden="true">
      {PATHS.map((p) => <path key={p.name} d={p.d} fill="currentColor" stroke="currentColor" strokeWidth={2} strokeLinejoin="round" />)}
      {dot && CAPITOL && <circle cx={CAPITOL.x} cy={CAPITOL.y} r={26} fill="var(--site-gold, #E2A713)" />}
    </svg>
  );
}
