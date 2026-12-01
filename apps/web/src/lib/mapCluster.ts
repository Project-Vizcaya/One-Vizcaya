// Copyright (c) 2026 Project Vizcaya Team. All rights reserved.
// One Vizcaya. Use is governed by the LICENSE file at the repository root.

import { useEffect, useState } from "react";
import { useMap } from "@vis.gl/react-google-maps";
import type { Bounds, LatLng } from "@/lib/boundaries";

// Small marker clustering for the console maps (DPWH structures on Hazard
// Watch, facility pills on the Incident Map): markers that would be drawn
// within a few pixels of each other at the current zoom are drawn as one
// bubble with a count, and split apart as the map zooms in. A hundred markers
// do not need a library.

/** Web Mercator pixel position at a zoom (256-px tiles), as Google Maps uses. */
export function worldPixel(p: LatLng, zoom: number): { x: number; y: number } {
  const size = 256 * 2 ** zoom;
  const sin = Math.min(Math.max(Math.sin((p.lat * Math.PI) / 180), -0.9999), 0.9999);
  return {
    x: ((p.lng + 180) / 360) * size,
    y: (0.5 - Math.log((1 + sin) / (1 - sin)) / (4 * Math.PI)) * size,
  };
}

export interface Cluster<T> {
  key: string;
  items: T[];
  position: LatLng;
  bounds: Bounds;
}

/**
 * Groups items so that no two markers are drawn closer than `minPx` on either
 * axis at `zoom`: the closest pair is merged (at their average position) until
 * none is too close. Zoomed in, only markers that would overlap stay grouped.
 */
export function clusterMarkers<T>(items: T[], positionOf: (t: T) => LatLng, zoom: number, minPx = 56): Cluster<T>[] {
  const groups = items.map((t) => ({ items: [t], ...worldPixel(positionOf(t), zoom) }));
  for (;;) {
    let pair: [number, number] | null = null, best = minPx;
    for (let i = 0; i < groups.length; i++) for (let j = i + 1; j < groups.length; j++) {
      const d = Math.max(Math.abs(groups[i].x - groups[j].x), Math.abs(groups[i].y - groups[j].y));
      if (d < best) { best = d; pair = [i, j]; }
    }
    if (!pair) break;
    const [a, b] = [groups[pair[0]], groups[pair[1]]];
    const n = a.items.length + b.items.length;
    groups[pair[0]] = {
      items: [...a.items, ...b.items],
      x: (a.x * a.items.length + b.x * b.items.length) / n,
      y: (a.y * a.items.length + b.y * b.items.length) / n,
    };
    groups.splice(pair[1], 1);
  }
  return groups.map(({ items: group }) => {
    const ps = group.map(positionOf);
    return {
      // Unique: an item is in one group, and items on one spot always share it.
      key: `${ps[0].lat},${ps[0].lng}:${group.length}`,
      items: group,
      position: {
        lat: ps.reduce((s, p) => s + p.lat, 0) / ps.length,
        lng: ps.reduce((s, p) => s + p.lng, 0) / ps.length,
      },
      bounds: {
        north: Math.max(...ps.map((p) => p.lat)), south: Math.min(...ps.map((p) => p.lat)),
        east: Math.max(...ps.map((p) => p.lng)), west: Math.min(...ps.map((p) => p.lng)),
      },
    };
  });
}

/** The map's current zoom, rounded; null until the map is ready. */
export function useMapZoom(): number | null {
  const map = useMap();
  const [zoom, setZoom] = useState<number | null>(null);
  useEffect(() => {
    if (!map) return;
    const update = () => {
      const z = map.getZoom();
      if (typeof z === "number") setZoom(Math.round(z));
    };
    update();
    const l = map.addListener("zoom_changed", update);
    return () => l.remove();
  }, [map]);
  return zoom;
}

/**
 * Zooms the map onto a cluster's markers. Returns false, without moving, when
 * they share one spot (within ~10 m) and zooming cannot split them: list them instead.
 */
export function zoomToCluster(map: google.maps.Map | null, c: Cluster<unknown>): boolean {
  const { north, south, east, west } = c.bounds;
  if (north - south < 1e-4 && east - west < 1e-4) return false;
  map?.fitBounds(c.bounds, 60);
  return true;
}
