# Municipal borders on the maps

The console maps (Incident Map, Hazard Watch) and the public website's
coverage map draw the Nueva Vizcaya province outline and its 15 municipal
borders. Since December 2026 they use borders derived from **NAMRIA and PSA**
data. The previous borders stay in the code, **for comparison only**, until
the project lead decides (open question 5 in the 2026-11-30 review).

## Sources

| Border set | Source | Licence | Detail |
|---|---|---|---|
| **PSA/NAMRIA (new)**, the default | [faeldon/philippines-json-maps](https://github.com/faeldon/philippines-json-maps) release [v1.1.1](https://github.com/faeldon/philippines-json-maps/releases/tag/v1.1.1) (PSGC 3Q 2026), file `geojson/provdists/hires/municities-provdist-205000000.0.1.json` in `geojson-hires.zip`. Its boundaries are OCHA's [Philippines administrative boundaries (COD-AB)](https://data.humdata.org/dataset/cod-ab-phl), by NAMRIA and PSA, with PSA's PSGC codes. | Boundaries: **CC BY-IGO 3.0** (credit NAMRIA and PSA, through OCHA's COD-AB). The repository's own scripts and files: MIT. | 29 to 73 points per town (the source's "high resolution": 10% of the shapefile's points), about 1 m rounding |
| **Previous** | The same GitHub repository's 2023 files (PSGC 2023, medium resolution: 1% of the points), per the header of `apps/web/src/data/municipalities.ts`. Their lineage in 2023 was not checked. | Not recorded | 6 to 14 points per town |

Retrieved 2026-12-01. The download is checked against the release's
`SHA256SUMS`. OCHA's HDX site itself (`data.humdata.org`) could not be reached
from the environment that built this (its network proxy refused the host), so
the COD-AB version is the one the GitHub release was built from; its README
states the source and licence above.

**Credit** is shown wherever the new borders are drawn: in the corner of the
console maps ("Boundaries: NAMRIA, PSA (OCHA COD-AB, CC BY-IGO)") and in the
corner of the public coverage map.

### How accurate they are

- The new borders match the source's own areas to within 1 km² for every town
  (e.g. Bayombong 142 km², Kasibu 616 km²). They are drawn in straight steps
  of about 0.5 to 3.5 km (1.2 km typical), so near a border (within roughly a
  kilometre) "which town is this point in" can still be wrong.
- The previous borders are coarse (Bayombong is drawn with 6 points), which is
  why they looked hand-drawn. They differ from the new ones by up to 1.3 to
  5.3 km per town (most in Diadi and Dupax del Norte) and miss town areas by
  up to 25 km².
- 5 of the 85 DPWH flood-control structures fall in a different town than DPWH
  recorded, with either border set (points near a border, or DPWH's own
  location). The console shows DPWH's town and only works out the town from
  the borders when the record has none.
- Barangay borders (the Incident Map's barangay layer and the barangay shown
  in Hazard Watch popups) are a different, older file (2023, low resolution,
  `apps/web/src/data/barangayBoundaries.ts`) and are only approximate.
- Like any administrative boundary data, these are for display. They are not a
  legal determination of a boundary, and some municipal boundaries in the
  province may be disputed.

## Files

| File | What it is |
|---|---|
| `apps/web/scripts/fetch-municipal-boundaries.py` | Downloads the release, checks it, writes the two data files below. Python standard library only. |
| `apps/web/src/data/boundariesPsa.ts` | The 15 towns at full detail, PSGC code, area, and a label point inside each town (console maps, point-in-polygon). About 18 KB. |
| `apps/web/src/data/coverageMap.ts` | A simplified copy for the public coverage map (about 220 m tolerance; neighbours keep sharing the same border line). About 10 KB. |
| `apps/web/src/lib/boundaries.ts` | One place that turns either set into map shapes, the province outline and the "which town is this point in" lookup; remembers the chosen set. |
| `apps/web/src/components/map/BoundaryLayer.tsx` | The border layer both console maps draw, the framing on load, and the **Border data** switch. |
| `apps/web/src/components/landing/MunicipalityMap.tsx` | The public coverage map (and the small One Vizcaya mark). |

To regenerate (for a newer PSGC quarter, change `RELEASE` in the script first):

    python3 apps/web/scripts/fetch-municipal-boundaries.py

Then check the coverage map's name positions (`PLACES` in
`MunicipalityMap.tsx`): they are placed by hand for this data.

## Testing before deciding (project lead)

1. Open **Incident Map** or **Hazard Watch** in the console. Above the map,
   **Border data** reads **PSA/NAMRIA (new)**.
2. Switch it to **Previous** and back. The map keeps its view, so the same
   place can be compared. The choice is remembered in this browser only
   (other staff keep their own); it changes nothing in Firestore.
3. Things to look at: town edges along rivers and ridges, Diadi and Dupax del
   Norte (largest differences), the Scope selector (one town outlined, the
   others dimmed), the town named in a Hazard Watch popup.
4. The public coverage map (website, Coverage section) always uses the new
   borders; the previous coverage map is in git history.

## After the decision

**Keep the new borders** (remove the previous ones):

1. `apps/web/src/lib/boundaries.ts`: drop the `previous` branch of
   `boundarySet`, the `BorderSource` type, `BORDER_SOURCE_LABEL` and
   `useBorderSource` (and its `localStorage` key `ov.mapBorderData`).
2. `BoundaryLayer.tsx`: drop `BorderDataSelect`; remove it from
   `components/map/MapView.tsx` and `routes/dashboard/hazards.tsx`.
3. `apps/web/src/data/municipalities.ts`: the `coordinates` are then used only
   by the small One Vizcaya mark (`ProvinceMark`). Keep them until the mark is
   redrawn (or point the mark at `coverageMap.ts`, which changes the logo's
   outline slightly), then delete them. Keep each town's `name`, `color` and
   `center`, which the rest of the console uses. `public/favicon.svg` is a
   separate drawing of the old outline.
4. `npm run build` in `apps/web`, then look at both console maps and the
   website's coverage map.

**Keep the previous borders**: make `readSource` in `lib/boundaries.ts` return
`"previous"` by default (or remove the PSA set the same way as above), and
revert the coverage map commit if the website should go back too.

## Hiding Google's business pins

The console maps use a Map ID (`one-vizcaya-map`, `one-vizcaya-hazards`,
`one-vizcaya-sos` in the code), which Advanced Markers need. With a Map ID,
Google ignores style settings in the code, so the code can only stop the pins
from being clicked (`clickableIcons={false}`, done). To hide them:

1. Google Cloud Console, project of the Maps API key: **Google Maps Platform →
   Map Styles → Create style**. Under **Points of interest**, turn off
   **Business** (or all points of interest), keep parks and schools if wanted.
   Save.
2. **Map Management → Create Map ID** (type JavaScript, Vector), and associate
   the style with it. One Map ID can serve all three maps.
3. Put the Map ID (it is not a secret) in place of the `mapId="…"` strings in
   `components/map/MapView.tsx`, `components/map/SatelliteView.tsx`,
   `routes/dashboard/hazards.tsx` and `routes/dashboard/emergencies.tsx`.

If those strings are already real Map IDs in the console, only step 1 and the
association in step 2 are needed.
