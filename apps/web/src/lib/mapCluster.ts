// Copyright (c) 2026 Project Vizcaya Team. All rights reserved.
// One Vizcaya. Use is governed by the LICENSE file at the repository root.

import { useEffect, useState } from "react";
import { useMap } from "@vis.gl/react-google-maps";
import type { Bounds, LatLng } from "@/lib/boundaries";

// Small grid clustering for the console maps (DPWH structures on Hazard Watch,
// facility pills on the Incident Map): markers that fall in the same screen
// cell at the current zoom are drawn as one bubble with a count, and split
// apart as the map zooms in. A few dozen markers do not need a library.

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
 * Groups items whose markers share a `cellPx` square at `zoom`. Zoomed in,
 * only markers that would sit on top of each other stay grouped.
 */
export function clusterByGrid<T>(items: T[], positionOf: (t: T) => LatLng, zoom: number, cellPx = 56): Cluster<T>[] {
  const cells = new Map<string, T[]>();
  for (const t of items) {
    const { x, y } = worldPixel(positionOf(t), zoom);
    const key = `${Math.floor(x / cellPx)}:${Math.floor(y / cellPx)}`;
    cells.set(key, [...(cells.get(key) ?? []), t]);
  }
  return [...cells].map(([key, group]) => {
    const ps = group.map(positionOf);
    return {
      key,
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
