# Task: Hazard Watch borders and map fixes (D1)
Read FIXES.md section D1 and open question 5.

Hazard Watch (/dashboard/hazards, apps/web/src/routes/dashboard/hazards.tsx + components) and the Incident Map (/dashboard/map, components/map/MapView.tsx etc.):
- Pull the Incident Map's province outline + 15 municipality polygons into ONE shared module/component (same GeoJSON source, same styling) used by both maps; no copied code. Borders under markers, light fill; municipality names at province zoom fading out at street zoom; respect the Scope selector (single municipality highlighted, rest dimmed, as the Incident Map does); a "Borders" toggle next to the existing "Show on map" controls.
- Hazard Watch marker popups/side panel show municipality (and barangay if known), computed with point-in-polygon when the record lacks it (see apps/web/src/lib/barangayGeo.ts).
- Marker clustering at low zoom with counts for DPWH markers (and facility pills on the Incident Map). Check which map library is used. Prefer no new dependency if a small grid/zoom clustering helper is enough. If you do add one (e.g. @googlemaps/markerclusterer, pinned exact version), record it in your worktree with `npm install <pkg>@<exact> --workspace one-vizcaya-web --package-lock-only` (lockfile + package.json only), and make it available to the symlinked install with `cd /home/user/One-Vizcaya && npm install --no-save <pkg>@<exact> --workspace one-vizcaya-web` (gitignored node_modules only; don't change any tracked file in the main checkout). Mind bundle size (rural connections).
- Hide Google POI/business labels on both maps (styles; if the maps use a mapId, JSON styles are ignored — then explain in the report what to change in Google Cloud Console Map Styles, and still do what code can).
- Fit bounds to Nueva Vizcaya (or the selected municipality) on load; dim outside the province with a mask polygon if cheap.
- Incident Map label collisions ("M PNP O", two "Kayapa", cut-off "Santa Fe"): avoid colliding labels, show some only zoomed in / on hover; facility pills cluster like markers.
- "0 SOURCES" on Hazard Watch: find what it counts and whether feeds are connected (USGS on; PHIVOLCS intentionally off — keep it off; PAGASA); show per-feed status ("USGS: updated 5 min ago", "PHIVOLCS: off", "PAGASA: off/unavailable") instead of a bare 0.
- Skip swapping polygons for PSA/NAMRIA data (open question 5); in your report say where the current polygons come from and how accurate they look.
Verify: web build; view the pages with Playwright if reachable (they need sign-in and a Maps key from env — if not available, render the shared component in a small harness or explain what you couldn't see).

## Project lead's decisions (DECISIONS.md 3 and 5) — now in scope
- Boundaries: the current polygons come from a 2023 GitHub repo. Find PSA/NAMRIA-derived municipal boundaries for
  Nueva Vizcaya with a licence that allows this use (candidates: OCHA HDX "Philippines - Subnational Administrative
  Boundaries" (cod-ab-phl, source PSA/NAMRIA); GitHub repos that publish PSGC-coded GeoJSON derived from the
  PSA/NAMRIA shapefiles — check their licence and provenance). Download through the network if allowed (if a host
  is blocked, say which, and stop that part). Simplify to a small file (mapshaper-style simplification with a
  pure-JS approach or a Python script in scripts/; keep the 15 municipalities + province outline, PSGC codes,
  attribution) and add it to the repo. The lead must TEST before deciding: keep the old polygons and add a
  "Border data" switch in the map controls ("PSA/NAMRIA (new)" / "Previous"), remembered per browser
  (localStorage in try/catch), defaulting to the new data, plus attribution in the map corner. Document source,
  licence, date and how to remove the old data after approval in docs/4-app-and-website/map-boundaries.md.
- Coverage map on the PUBLIC landing page (apps/web/src/components/landing/MunicipalityMap.tsx) is yours too:
  make it geographically accurate (from the same boundary data, simplified) but stylized and easy to read; fix
  FIXES 2.7 (labels overlapping borders: reposition / leader lines / names on hover, keep the 15-name list as the
  text alternative); municipalities highlight on hover/focus linked both ways with the name list; optional pins
  dropping in on view (respect prefers-reduced-motion). Keep it light for low-end phones (inline SVG, small).
  The landing part (another agent) does NOT touch MunicipalityMap.tsx.
