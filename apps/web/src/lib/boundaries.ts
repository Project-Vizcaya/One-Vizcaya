// Copyright (c) 2026 Project Vizcaya Team. All rights reserved.
// One Vizcaya. Use is governed by the LICENSE file at the repository root.

import { useCallback, useState } from "react";
import { MUNICIPALITIES } from "@/data/municipalities";
import { PSA_BOUNDARY_META, PSA_MUNICIPALITIES } from "@/data/boundariesPsa";

// Municipal borders shared by the console maps (Incident Map, Hazard Watch):
// one data source, one shape for drawing, point-in-polygon and framing.
// Two border sets can be compared until the project lead decides
// (docs/4-app-and-website/map-boundaries.md): the PSA/NAMRIA set (default) and
// the previous one. The choice is remembered per browser.

export type LatLng = { lat: number; lng: number };
export type Bounds = { north: number; south: number; east: number; west: number };
export type BorderSource = "psa" | "previous";

/** The data keeps ASCII names; people read the proper spelling. */
export const townLabel = (name: string) => (name === "Alfonso Castaneda" ? "Alfonso Castañeda" : name);

export const BORDER_SOURCE_LABEL: Record<BorderSource, string> = {
  psa: "PSA/NAMRIA (new)",
  previous: "Previous",
};

export interface TownShape {
  name: string;
  /** One or more rings, [lat, lng] objects, as the Polygon `paths` prop wants. */
  paths: LatLng[][];
  /** Where the town's name goes (inside the town). */
  label: LatLng;
  bounds: Bounds;
  /** Rings in GeoJSON order, for point-in-polygon. */
  rings: number[][][];
}

export interface BoundarySet {
  source: BorderSource;
  towns: TownShape[];
  /** The province outline: the towns' outer edges. */
  outline: LatLng[][];
  bounds: Bounds;
  attribution: string;
}

const toPath = (ring: number[][]): LatLng[] => ring.map(([lng, lat]) => ({ lat, lng }));

function boundsOf(rings: number[][][]): Bounds {
  const b = { north: -90, south: 90, east: -180, west: 180 };
  for (const ring of rings) for (const [lng, lat] of ring) {
    b.north = Math.max(b.north, lat); b.south = Math.min(b.south, lat);
    b.east = Math.max(b.east, lng); b.west = Math.min(b.west, lng);
  }
  return b;
}

/** The outer edges of rings that share their borders vertex for vertex. */
export function outlineOf(rings: number[][][]): number[][][] {
  const key = (p: number[]) => `${p[0]},${p[1]}`;
  const count = new Map<string, number>();
  const edges: [number[], number[]][] = [];
  for (const ring of rings) for (let i = 0; i < ring.length - 1; i++) {
    const a = key(ring[i]), b = key(ring[i + 1]);
    const k = a < b ? `${a}|${b}` : `${b}|${a}`;
    count.set(k, (count.get(k) ?? 0) + 1);
    edges.push([ring[i], ring[i + 1]]);
  }
  const next = new Map<string, number[][]>();
  for (const [p, q] of edges) {
    const a = key(p), b = key(q);
    if (count.get(a < b ? `${a}|${b}` : `${b}|${a}`) !== 1) continue;
    next.set(a, [...(next.get(a) ?? []), q]);
  }
  const out: number[][][] = [];
  for (const [start, firsts] of next) {
    if (firsts.length === 0) continue;
    const ring: number[][] = [start.split(",").map(Number)];
    let at = start;
    for (let guard = 0; guard < 100_000; guard++) {
      const nexts = next.get(at);
      const q = nexts?.shift();
      if (!q) break;
      ring.push(q);
      at = key(q);
      if (at === start) break;
    }
    if (ring.length >= 4) out.push(ring);
  }
  return out;
}

const cache = new Map<BorderSource, BoundarySet>();

export function boundarySet(source: BorderSource): BoundarySet {
  const hit = cache.get(source);
  if (hit) return hit;
  const raw = source === "psa"
    ? PSA_MUNICIPALITIES.map((m) => ({ name: m.name, rings: m.rings, label: { lat: m.label[1], lng: m.label[0] } }))
    : MUNICIPALITIES.map((m) => ({
      name: m.name, rings: m.coordinates,
      label: m.center ?? { lat: m.coordinates[0][0][1], lng: m.coordinates[0][0][0] },
    }));
  const towns: TownShape[] = raw.map((t) => ({
    name: t.name, rings: t.rings, label: t.label, paths: t.rings.map(toPath), bounds: boundsOf(t.rings),
  }));
  const allRings = raw.flatMap((t) => t.rings);
  const set: BoundarySet = {
    source,
    towns,
    outline: outlineOf(allRings).map(toPath),
    bounds: boundsOf(allRings),
    attribution: source === "psa"
      ? PSA_BOUNDARY_META.attribution
      : "Previous borders (2023, approximate)",
  };
  cache.set(source, set);
  return set;
}

function inRing(lng: number, lat: number, ring: number[][]): boolean {
  let inside = false;
  for (let i = 0, j = ring.length - 1; i < ring.length; j = i++) {
    const [xi, yi] = ring[i], [xj, yj] = ring[j];
    if ((yi > lat) !== (yj > lat) && lng < ((xj - xi) * (lat - yi)) / (yj - yi) + xi) inside = !inside;
  }
  return inside;
}

/** Point-in-polygon for GeoJSON polygon rings (outer ring, then holes). */
export function inPolygon(lat: number, lng: number, rings: number[][][]): boolean {
  return rings.length > 0 && inRing(lng, lat, rings[0]) && !rings.slice(1).some((h) => inRing(lng, lat, h));
}

/** The municipality a point falls in, or null outside the province. */
export function townAt(set: BoundarySet, lat: number, lng: number): string | null {
  return set.towns.find((t) => inPolygon(lat, lng, t.rings))?.name ?? null;
}

const STORAGE_KEY = "ov.mapBorderData";

function readSource(): BorderSource {
  try {
    return localStorage.getItem(STORAGE_KEY) === "previous" ? "previous" : "psa";
  } catch {
    return "psa";
  }
}

/** The border set this browser uses ("PSA/NAMRIA (new)" unless switched). */
export function useBorderSource(): [BorderSource, (s: BorderSource) => void] {
  const [source, setSource] = useState<BorderSource>(readSource);
  const set = useCallback((s: BorderSource) => {
    setSource(s);
    try { localStorage.setItem(STORAGE_KEY, s); } catch { /* private window: this session only */ }
  }, []);
  return [source, set];
}
