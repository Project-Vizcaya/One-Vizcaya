// Copyright (c) 2026 Project Vizcaya Team. All rights reserved.
// One Vizcaya. Use is governed by the LICENSE file at the repository root.

import { useEffect, useMemo, useState } from "react";
import { AdvancedMarker, AdvancedMarkerAnchorPoint, ControlPosition, MapControl, Polygon, useMap } from "@vis.gl/react-google-maps";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { BORDER_SOURCE_LABEL, townLabel, type BorderSource, type BoundarySet, type LatLng } from "@/lib/boundaries";
import { useMapZoom, worldPixel } from "@/lib/mapCluster";

// The province outline and the 15 municipal borders, drawn the same way on
// every console map (Incident Map, Hazard Watch). Polygons sit under every
// marker; names show at province zoom, fade out towards street zoom, and a
// name that would collide with another waits until you zoom in or point at
// the town. With a single-municipality scope, that town is outlined and the
// others are dimmed. Outside the province is dimmed too.

const GREEN = "#0B4B2E";

// A box around the province, larger than any view of it, with the province
// cut out: everything outside Nueva Vizcaya is dimmed.
const MASK_BOX: LatLng[] = [
  { lat: 10, lng: 112 }, { lat: 10, lng: 130 }, { lat: 24, lng: 130 }, { lat: 24, lng: 112 },
];
const signedArea = (ring: LatLng[]) =>
  ring.reduce((s, p, i) => { const q = ring[(i + 1) % ring.length]; return s + p.lng * q.lat - q.lng * p.lat; }, 0);
// Holes must wind the opposite way to the outer path.
const asHole = (ring: LatLng[]) =>
  Math.sign(signedArea(ring)) === Math.sign(signedArea(MASK_BOX)) ? [...ring].reverse() : ring;

export interface TownFill { fill: string; stroke: string; opacity: number }

export function BoundaryLayer({
  set, scope, borders = true, fillFor, labelOffset,
}: {
  set: BoundarySet;
  /** The municipality in scope, or null for the whole province. */
  scope: string | null;
  /** Outline, borders, names and the outside mask. */
  borders?: boolean;
  /** Fill each town (the Incident Map's intensity colours). */
  fillFor?: (name: string) => TownFill;
  /** Push a town's name this many pixels below its point (under the Incident Map's zone bubbles). */
  labelOffset?: (name: string) => number;
}) {
  const zoom = useMapZoom();
  const [hover, setHover] = useState<string | null>(null);
  const mask = useMemo(() => [MASK_BOX, ...set.outline.map(asHole)], [set]);

  // Greedy placement at the current zoom: the town in scope first, then the
  // larger towns; a name that would overlap one already placed is skipped.
  const placed = useMemo(() => {
    const out = new Set<string>();
    if (zoom === null) return out;
    const boxes: { x0: number; x1: number; y0: number; y1: number }[] = [];
    const size = (t: BoundarySet["towns"][number]) => (t.bounds.north - t.bounds.south) * (t.bounds.east - t.bounds.west);
    const order = [...set.towns].sort((a, b) =>
      Number(b.name === scope) - Number(a.name === scope) || size(b) - size(a));
    for (const t of order) {
      const { x, y } = worldPixel(t.label, zoom);
      const w = townLabel(t.name).length * 7 + 12, h = 18, cy = y + (labelOffset?.(t.name) ?? 0);
      const box = { x0: x - w / 2, x1: x + w / 2, y0: cy - h / 2, y1: cy + h / 2 };
      if (boxes.some((b) => b.x0 < box.x1 && box.x0 < b.x1 && b.y0 < box.y1 && box.y0 < b.y1)) continue;
      boxes.push(box);
      out.add(t.name);
    }
    return out;
  }, [set, zoom, scope, labelOffset]);

  // Names fade out between town and street zoom.
  const labelOpacity = zoom === null || zoom <= 11 ? 1 : zoom === 12 ? 0.75 : zoom === 13 ? 0.45 : 0;

  if (!borders && !fillFor) return null;

  return (
    <>
      {borders && (
        <Polygon paths={mask} strokeOpacity={0} fillColor="#0F172A" fillOpacity={0.22} clickable={false} zIndex={0} />
      )}

      {set.towns.map((t) => {
        const inScope = scope === t.name;
        const dimmed = !!scope && !inScope;
        const hovered = hover === t.name;
        const c = fillFor?.(t.name);
        return (
          <Polygon
            key={`town-${set.source}-${t.name}`}
            paths={t.paths}
            strokeColor={inScope ? GREEN : borders ? "#1F2937" : (c?.stroke ?? "#1F2937")}
            strokeOpacity={inScope ? 0.95 : dimmed ? 0.35 : hovered ? 0.9 : borders ? 0.55 : 0.8}
            strokeWeight={inScope ? 3 : hovered ? 2 : borders ? 1 : 1.5}
            fillColor={c ? c.fill : dimmed ? "#64748B" : GREEN}
            fillOpacity={c ? (dimmed ? c.opacity * 0.35 : c.opacity) : dimmed ? 0.16 : inScope ? 0.08 : hovered ? 0.1 : 0.04}
            clickable={borders}
            onMouseOver={() => setHover(t.name)}
            onMouseOut={() => setHover((h) => (h === t.name ? null : h))}
            zIndex={1}
          />
        );
      })}

      {borders && set.outline.length > 0 && (
        <Polygon paths={set.outline} strokeColor={GREEN} strokeOpacity={0.9} strokeWeight={2.5}
          fillOpacity={0} clickable={false} zIndex={2} />
      )}

      {borders && set.towns.map((t) => {
        const shown = hover === t.name || (labelOpacity > 0 && placed.has(t.name));
        if (!shown) return null;
        return (
          <AdvancedMarker key={`name-${t.name}`} position={t.label} clickable={false} zIndex={-1}
            anchorPoint={AdvancedMarkerAnchorPoint.CENTER}>
            <span
              aria-hidden="true"
              className="pointer-events-none select-none whitespace-nowrap text-[12px] font-semibold tracking-wide transition-opacity"
              style={{
                color: scope === t.name ? GREEN : "#1F2937",
                opacity: hover === t.name ? 1 : labelOpacity,
                textShadow: "0 0 2px #fff, 0 0 2px #fff, 0 0 4px #fff",
                display: "inline-block",
                transform: labelOffset ? `translateY(${labelOffset(t.name)}px)` : undefined,
              }}
            >
              {townLabel(t.name)}
            </span>
          </AdvancedMarker>
        );
      })}

      <MapControl position={ControlPosition.LEFT_BOTTOM}>
        <p className="m-1 rounded bg-white/85 px-1.5 py-0.5 text-[10px] text-slate-700 shadow-sm" title={set.attribution}>
          {set.attribution}
        </p>
      </MapControl>
    </>
  );
}

/** Frames the map on the province, or on the town in scope, on load and when the scope changes. */
export function FitToBorders({ set, scope }: { set: BoundarySet; scope: string | null }) {
  const map = useMap();
  useEffect(() => {
    if (!map) return;
    map.fitBounds((scope && set.towns.find((t) => t.name === scope)?.bounds) || set.bounds, 16);
    // Only the scope moves the camera: switching border data keeps the view, to compare.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [map, scope]);
  return null;
}

/** "Border data" switch: lets the project lead compare the two border sets. */
export function BorderDataSelect({ value, onChange }: { value: BorderSource; onChange: (s: BorderSource) => void }) {
  return (
    <Select value={value} onValueChange={(v) => onChange(v as BorderSource)}>
      <SelectTrigger className="h-8 w-auto gap-1.5 text-xs" aria-label="Border data">
        <span className="text-muted-foreground">Border data</span>
        <SelectValue />
      </SelectTrigger>
      <SelectContent>
        {(Object.keys(BORDER_SOURCE_LABEL) as BorderSource[]).map((s) => (
          <SelectItem key={s} value={s}>{BORDER_SOURCE_LABEL[s]}</SelectItem>
        ))}
      </SelectContent>
    </Select>
  );
}
