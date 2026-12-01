// Copyright (c) 2026 Project Vizcaya Team. All rights reserved.
// One Vizcaya. Use is governed by the LICENSE file at the repository root.

import { BARANGAY_BOUNDARIES } from "@/data/barangayBoundaries";
import { inPolygon } from "@/lib/boundaries";

export type LatLng = { lat: number; lng: number };

// One barangay's renderable geometry: a list of polygons (a MultiPolygon
// barangay has several), each polygon a list of rings (outer + any holes),
// each ring a list of LatLng — the shape the @vis.gl Polygon `paths` wants.
export interface BarangayShape {
  barangay: string;
  polygons: LatLng[][][];
  center: LatLng;
}

const ringToLatLng = (ring: number[][]): LatLng[] =>
  ring.map(([lng, lat]) => ({ lat, lng }));

function centroidOf(polygons: LatLng[][][]): LatLng {
  // Simple average of the first polygon's outer-ring vertices — good enough to
  // recentre the camera on the barangay (not a true area centroid).
  const outer = polygons[0]?.[0] ?? [];
  if (outer.length === 0) return { lat: 0, lng: 0 };
  const sum = outer.reduce(
    (a, p) => ({ lat: a.lat + p.lat, lng: a.lng + p.lng }),
    { lat: 0, lng: 0 },
  );
  return { lat: sum.lat / outer.length, lng: sum.lng / outer.length };
}

// Memoise per municipality — MapView re-renders often and the conversion is
// pure, so cache the derived shapes the first time a town is opened.
const cache = new Map<string, BarangayShape[]>();

export function barangayShapesOf(municipality: string): BarangayShape[] {
  if (!municipality || municipality === "all") return [];
  const hit = cache.get(municipality);
  if (hit) return hit;

  const shapes: BarangayShape[] = BARANGAY_BOUNDARIES.features
    .filter((f) => f.properties.municipality === municipality)
    .map((f) => {
      const polygons: LatLng[][][] =
        f.geometry.type === "Polygon"
          ? [f.geometry.coordinates.map(ringToLatLng)]
          : f.geometry.coordinates.map((poly) => poly.map(ringToLatLng));
      return { barangay: f.properties.barangay, polygons, center: centroidOf(polygons) };
    });

  cache.set(municipality, shapes);
  return shapes;
}

export function barangayNamesOf(municipality: string): string[] {
  return barangayShapesOf(municipality)
    .map((s) => s.barangay)
    .filter(Boolean)
    .sort((a, b) => a.localeCompare(b));
}

const ascii = (s: string) => s.normalize("NFD").replace(/[\u0300-\u036f]/g, "");

/** The barangay of `municipality` a point falls in, from the boundary polygons; null if none. */
export function barangayAt(municipality: string, lat: number, lng: number): string | null {
  const town = ascii(municipality);
  const hit = BARANGAY_BOUNDARIES.features.find((f) =>
    ascii(f.properties.municipality) === town &&
    (f.geometry.type === "Polygon"
      ? inPolygon(lat, lng, f.geometry.coordinates)
      : f.geometry.coordinates.some((poly) => inPolygon(lat, lng, poly))));
  return hit?.properties.barangay || null;
}
