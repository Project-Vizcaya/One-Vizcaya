#!/usr/bin/env python3
# Copyright (c) 2026 Project Vizcaya Team. All rights reserved.
# One Vizcaya. Use is governed by the LICENSE file at the repository root.
"""Build the "open zero" fonts used by the website and console (fix 2.1).

Atkinson Hyperlegible draws its zero with a slash, which residents can misread
as "Ø" in the PDRRMO hotline. The font has no OpenType feature to turn it off,
so this script makes one-glyph fonts containing only "0" with the slash removed
(a plain oval counter), for every weight the site loads. index.css declares
them under the same family names with `unicode-range: U+0030`, so only the
zero changes and every other glyph stays Atkinson's.

The fonts are under the SIL Open Font License 1.1 (no Reserved Font Name). The
modified fonts are renamed ("OV Open Zero …") as the licence asks, and the
licence ships next to them in apps/web/src/assets/fonts/OFL.txt.

Run from the repository root after `npm ci`:
    pip install fonttools brotli
    python3 scripts/build-open-zero-fonts.py
"""
import math
from pathlib import Path

from fontTools.pens.cu2quPen import Cu2QuPen
from fontTools.pens.recordingPen import RecordingPen
from fontTools.pens.ttGlyphPen import TTGlyphPen
from fontTools.subset import Options, Subsetter
from fontTools.ttLib import TTFont

ROOT = Path(__file__).resolve().parent.parent
SRC = ROOT / "node_modules/@fontsource"
OUT = ROOT / "apps/web/src/assets/fonts"
FACES = [("atkinson-hyperlegible-next", "Next", w) for w in (400, 500, 600, 700, 800)] + [
    ("atkinson-hyperlegible-mono", "Mono", w) for w in (500, 700)
]
K = 4 * (math.sqrt(2) - 1) / 3  # cubic Bézier circle constant


def contours(glyph_set, name):
    rec = RecordingPen()
    glyph_set[name].draw(rec)
    out, cur = [], []
    for op, args in rec.value:
        cur.append((op, args))
        if op in ("closePath", "endPath"):
            out.append(cur)
            cur = []
    return out


def bbox(contour):
    pts = [p for _, args in contour for p in args]
    xs, ys = [p[0] for p in pts], [p[1] for p in pts]
    return min(xs), min(ys), max(xs), max(ys)


def open_zero(font):
    gs = font.getGlyphSet()
    cs = contours(gs, "zero")
    if len(cs) != 3:
        raise SystemExit(f"Unexpected zero outline ({len(cs)} contours); check the font version.")
    outer = max(cs, key=lambda c: (bbox(c)[2] - bbox(c)[0]) * (bbox(c)[3] - bbox(c)[1]))
    inner = [c for c in cs if c is not outer]
    x0 = min(bbox(c)[0] for c in inner)
    y0 = min(bbox(c)[1] for c in inner)
    x1 = max(bbox(c)[2] for c in inner)
    y1 = max(bbox(c)[3] for c in inner)
    cx, cy, rx, ry = (x0 + x1) / 2, (y0 + y1) / 2, (x1 - x0) / 2, (y1 - y0) / 2

    tt = TTGlyphPen(gs)
    pen = Cu2QuPen(tt, max_err=1.0, reverse_direction=False)
    for op, args in outer:  # the outer ring, unchanged
        getattr(pen, op)(*args)
    # Counter, counter-clockwise (bottom → right → top → left), as TrueType
    # expects for a hole inside a clockwise outer contour.
    pen.moveTo((cx, cy - ry))
    pen.curveTo((cx + K * rx, cy - ry), (cx + rx, cy - K * ry), (cx + rx, cy))
    pen.curveTo((cx + rx, cy + K * ry), (cx + K * rx, cy + ry), (cx, cy + ry))
    pen.curveTo((cx - K * rx, cy + ry), (cx - rx, cy + K * ry), (cx - rx, cy))
    pen.curveTo((cx - rx, cy - K * ry), (cx - K * rx, cy - ry), (cx, cy - ry))
    pen.closePath()
    font["glyf"]["zero"] = tt.glyph()
    font["glyf"]["zero"].recalcBounds(font["glyf"])


def rename(font, style_name):
    family = f"OV Open Zero {style_name}"
    for rec in list(font["name"].names):
        if rec.nameID in (1, 3, 4, 6, 16, 17):
            font["name"].removeNames(nameID=rec.nameID)
    font["name"].setName(family, 1, 3, 1, 0x409)
    font["name"].setName("Regular", 2, 3, 1, 0x409)
    font["name"].setName(f"{family};OneVizcaya", 3, 3, 1, 0x409)
    font["name"].setName(family, 4, 3, 1, 0x409)
    font["name"].setName(family.replace(" ", ""), 6, 3, 1, 0x409)
    font["name"].setName(
        "Modified from Atkinson Hyperlegible: the zero's slash is removed. "
        "Licensed under the SIL Open Font License 1.1.", 10, 3, 1, 0x409)


def main():
    OUT.mkdir(parents=True, exist_ok=True)
    for pkg, style, weight in FACES:
        src = SRC / pkg / "files" / f"{pkg}-latin-{weight}-normal.woff2"
        font = TTFont(src)
        open_zero(font)
        opts = Options()
        opts.flavor = "woff2"
        opts.layout_features = []
        opts.name_IDs = ["*"]
        sub = Subsetter(opts)
        sub.populate(unicodes=[0x30])
        sub.subset(font)
        rename(font, f"{style} {weight}")
        font.flavor = "woff2"
        dest = OUT / f"ov-open-zero-{style.lower()}-{weight}.woff2"
        font.save(dest)
        print(f"wrote {dest.relative_to(ROOT)} ({dest.stat().st_size} bytes)")
    lic = (SRC / "atkinson-hyperlegible-next" / "LICENSE").read_text()
    (OUT / "OFL.txt").write_text(lic)


if __name__ == "__main__":
    main()
