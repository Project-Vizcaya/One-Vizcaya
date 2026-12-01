// Copyright (c) 2026 Project Vizcaya Team. All rights reserved.
// One Vizcaya. Use is governed by the LICENSE file at the repository root.

// Post Maker card renderer (docs/4-app-and-website/post-maker.md). Draws a branded post image
// for an LGU announcement on a <canvas>, entirely in the browser: nothing is
// uploaded, and no AI is involved in the picture.

export type PostFormat = "portrait" | "square" | "story" | "landscape";
export type PostTemplate = "announcement" | "advisory" | "emergency" | "event";

export const FORMATS: Record<PostFormat, { label: string; ratio: string; w: number; h: number }> = {
  portrait: { label: "Feed post", ratio: "4:5", w: 1080, h: 1350 },
  square: { label: "Square", ratio: "1:1", w: 1080, h: 1080 },
  story: { label: "Story", ratio: "9:16", w: 1080, h: 1920 },
  landscape: { label: "Landscape", ratio: "16:9", w: 1920, h: 1080 },
};

export const TEMPLATES: Record<PostTemplate, { label: string; kicker: string; band: string; accent: string; text: string }> = {
  announcement: { label: "Announcement", kicker: "ANNOUNCEMENT", band: "", accent: "#FACC15", text: "#FFFFFF" },
  advisory: { label: "Weather advisory", kicker: "WEATHER ADVISORY", band: "#B45309", accent: "#FDE68A", text: "#FFFFFF" },
  emergency: { label: "Emergency", kicker: "EMERGENCY ALERT", band: "#B91C1C", accent: "#FFFFFF", text: "#FFFFFF" },
  event: { label: "Event / schedule", kicker: "EVENT", band: "", accent: "#A7F3D0", text: "#FFFFFF" },
};

export interface PostSpec {
  format: PostFormat;
  template: PostTemplate;
  kicker: string;
  headline: string;
  body: string;
  /** Small line at the bottom, e.g. "Nov 23, 2026 · Source: DOST-PAGASA". */
  footer: string;
  issuerName: string;
  /** LGU colour (#rrggbb); the panel uses a dark shade of it. */
  issuerColor: string;
}

export interface PostAssets {
  seal: CanvasImageSource | null;
  photo: (CanvasImageSource & { width: number; height: number }) | null;
}

/** The minimal canvas surface used here, so layout can be tested with a fake. */
export interface Ctx2D {
  font: string;
  fillStyle: string | CanvasGradient | CanvasPattern;
  textAlign: CanvasTextAlign;
  textBaseline: CanvasTextBaseline;
  measureText(t: string): { width: number };
}

/**
 * Wraps text into at most maxLines lines no wider than maxWidth, shrinking the
 * font from `start` down to `min` until it fits. If it still does not fit at
 * `min`, the last line ends with "…" so nothing overflows the card; `cut` and
 * `shown` (characters kept) say how much was left out.
 */
export function fitText(ctx: Ctx2D, text: string, maxWidth: number, maxLines: number,
  start: number, min: number, weight = "700", lineHeight = 1.15, maxHeight = Infinity,
): { size: number; lines: string[]; cut: boolean; shown: number } {
  const linesFor = (size: number) => Math.max(1, Math.min(maxLines, Math.floor(maxHeight / (size * lineHeight))));
  const words = text.replace(/\s+/g, " ").trim().split(" ").filter(Boolean);
  const wrap = (size: number) => {
    ctx.font = `${weight} ${size}px "Atkinson Hyperlegible Next", system-ui, sans-serif`;
    const lines: string[] = [];
    let cur = "";
    for (const w of words) {
      const next = cur ? `${cur} ${w}` : w;
      if (ctx.measureText(next).width <= maxWidth || !cur) cur = next;
      else { lines.push(cur); cur = w; }
    }
    if (cur) lines.push(cur);
    return lines;
  };
  const total = words.join(" ").length;
  for (let size = start; size >= min; size -= 2) {
    const lines = wrap(size);
    if (lines.length <= linesFor(size) && lines.every((l) => ctx.measureText(l).width <= maxWidth)) {
      return { size, lines, cut: false, shown: total };
    }
  }
  maxLines = linesFor(min);
  const all = wrap(min);
  const lines = all.slice(0, maxLines);
  let cut = false;
  if (lines.length) {
    let last = lines[lines.length - 1];
    while (last.length > 1 && ctx.measureText(`${last}…`).width > maxWidth) last = last.slice(0, -1);
    cut = all.length > maxLines || last !== lines[lines.length - 1];
    lines[lines.length - 1] = cut ? `${last.replace(/\s+$/, "")}…` : last;
  }
  return { size: min, lines, cut, shown: cut ? lines.join(" ").length - 1 : total };
}

function shade(hex: string, f: number): string {
  const m = /^#([0-9a-f]{6})$/i.exec(hex);
  if (!m) return `rgba(15,40,25,${1 - f})`;
  const n = parseInt(m[1], 16);
  const c = (v: number) => Math.max(0, Math.min(255, Math.round(v * f)));
  return `rgb(${c(n >> 16)}, ${c((n >> 8) & 255)}, ${c(n & 255)})`;
}

function cover(ctx: CanvasRenderingContext2D, img: CanvasImageSource & { width: number; height: number },
  x: number, y: number, w: number, h: number) {
  const s = Math.max(w / img.width, h / img.height);
  const sw = w / s, sh = h / s;
  ctx.drawImage(img, (img.width - sw) / 2, (img.height - sh) / 2, sw, sh, x, y, w, h);
}

// ── Layout (D5.2) ───────────────────────────────────────────────────────────
// Sizes are for a 1080 px wide image and scale with the image width, so a post
// reads the same in every format once a feed shows it full width. Landscape
// (1920 wide) uses 4/3 rather than the full 16/9: at 16/9 its short height
// would hold little more than the headline.
// The text is measured first. If the headline or body does not fit, the
// photo (or the seal masthead) shrinks to a strip, then the body font shrinks
// to a readable minimum (30 px at 1080), and only then is the text cut with
// "…". The footer line always keeps its place.
const SIZE = { pad: 64, kicker: 32, footer: 26, headBar: 118, headMax: 76, headMin: 52, bodyMax: 40, bodyMin: 30 };
const FONT = '"Atkinson Hyperlegible Next", system-ui, sans-serif';
const TOP_STEPS = 8;
// Typical announcement text, to estimate how many characters fit.
const SAMPLE = "The Provincial Government of Nueva Vizcaya announces the schedule for residents of all towns. ";

interface Box { x: number; y: number; w: number; h: number }
interface Placed { size: number; lines: string[]; y: number }

/** How the image text (Details or the image summary) fits one format. */
export interface TextFit {
  /** Characters of the text, spaces collapsed. */
  total: number;
  /** Characters on the card. */
  shown: number;
  cut: boolean;
  /** Body font size used, px. */
  size: number;
  /** About how many characters fit with this headline and photo, before any are cut. */
  capacity: number;
}

export interface PostLayout {
  wide: boolean;
  /** Scale: image width / 1080. */
  s: number;
  pad: number;
  /** Photo area, or the seal masthead when there is no photo. */
  top: Box;
  panel: Box;
  kicker: { text: string; size: number; y: number };
  head: Placed;
  ruleY: number;
  body: Placed | null;
  footerSize: number;
  fit: TextFit;
}

/** Lays the card out without drawing it. `ctx` is only used to measure text. */
export function layoutPostCard(ctx: Ctx2D, spec: PostSpec, hasPhoto: boolean): PostLayout {
  const { w, h } = FORMATS[spec.format];
  const wide = spec.format === "landscape";
  const story = spec.format === "story";
  const s = wide ? 4 / 3 : w / 1080;
  const pad = SIZE.pad * s;
  const text = spec.body.replace(/\s+/g, " ").trim();
  // Largest and smallest photo / masthead: height, or width when landscape.
  // A photo keeps at least a recognisable strip; the seal masthead can get
  // smaller, so a card without a photo holds more text.
  const [pref, min] = wide
    ? (hasPhoto ? [0.5 * w, 0.36 * w] : [0.36 * w, 0.26 * w])
    : hasPhoto
      ? [h * (story ? 0.46 : 0.48), Math.max(SIZE.headBar * s + pad * 1.2, h * 0.24)]
      : [h * (story ? 0.32 : 0.3), 150 * s];

  const build = (topSize: number, bodySize: number) => {
    const top = wide ? { x: 0, y: 0, w: topSize, h } : { x: 0, y: 0, w, h: topSize };
    const panel = wide ? { x: topSize, y: 0, w: w - topSize, h } : { x: 0, y: topSize, w, h: h - topSize };
    const maxW = panel.w - pad * 2;
    let y = panel.y + pad * (wide ? 1.4 : 0.9);
    const kSize = SIZE.kicker * s;
    const kicker = { text: (spec.kicker || TEMPLATES[spec.template].kicker).toUpperCase(), size: kSize, y };
    y += kSize * 1.8 + pad * 0.5;
    const footerSize = SIZE.footer * s;
    const bottom = panel.y + panel.h - pad * 0.8 - footerSize * 1.6;
    // The headline gets up to 60% of the space when there is a body.
    const hf = fitText(ctx, spec.headline || "Headline", maxW, wide ? 5 : 4,
      SIZE.headMax * s, SIZE.headMin * s, "800", 1.12, (bottom - y) * (text ? 0.6 : 1));
    const head = { size: hf.size, lines: hf.lines, y };
    y += hf.lines.length * hf.size * 1.12 + pad * 0.35;
    const ruleY = y;
    y += pad * 0.5;
    const space = bottom - y;
    let body: Placed | null = null;
    let fit: TextFit = { total: text.length, shown: 0, cut: text.length > 0, size: bodySize, capacity: 0 };
    if (text && space >= bodySize * 1.3) {
      const bf = fitText(ctx, text, maxW, Infinity, bodySize, bodySize, "400", 1.3, space);
      body = { size: bf.size, lines: bf.lines, y };
      fit = { ...fit, shown: bf.shown, cut: bf.cut };
    }
    const layout: PostLayout = { wide, s, pad, top, panel, kicker, head, ruleY, body, footerSize, fit };
    // Fits only if neither the headline nor the body had to be cut.
    return { layout, space, maxW, ok: !hf.cut && !fit.cut };
  };

  // Most text that fits: smallest photo, smallest readable font.
  const roomiest = build(min, SIZE.bodyMin * s);
  ctx.font = `400 ${SIZE.bodyMin * s}px ${FONT}`;
  const perLine = roomiest.maxW / (ctx.measureText(SAMPLE).width / SAMPLE.length);
  const lines = Math.max(0, Math.floor(roomiest.space / (SIZE.bodyMin * s * 1.3)));
  const capacity = Math.floor(lines * perLine * 0.9); // 10% for word wrapping
  const done = (r: ReturnType<typeof build>) => ({ ...r.layout, fit: { ...r.layout.fit, capacity } });

  // 1. Full-size body text; shrink the photo step by step.
  for (let i = 0; i <= TOP_STEPS; i++) {
    const r = build(pref + ((min - pref) * i) / TOP_STEPS, SIZE.bodyMax * s);
    if (r.ok) return done(r);
  }
  // 2. Smallest photo; shrink the body font to the readable minimum.
  for (let b = SIZE.bodyMax - 2; b > SIZE.bodyMin; b -= 2) {
    const r = build(min, b * s);
    if (r.ok) return done(r);
  }
  // 3. Still too long: cut with "…" at the minimum size.
  return done(roomiest);
}

/** How the image text fits each format, for the warnings on the format buttons. */
export function fitAllFormats(ctx: Ctx2D, spec: Omit<PostSpec, "format">, hasPhoto: boolean): Record<PostFormat, TextFit> {
  const out = {} as Record<PostFormat, TextFit>;
  for (const f of Object.keys(FORMATS) as PostFormat[]) out[f] = layoutPostCard(ctx, { ...spec, format: f }, hasPhoto).fit;
  return out;
}

/** Draws the card onto a canvas already sized FORMATS[spec.format].w x h. */
export function drawPostCard(ctx: CanvasRenderingContext2D, spec: PostSpec, assets: PostAssets): PostLayout {
  const { w, h } = FORMATS[spec.format];
  const t = TEMPLATES[spec.template];
  const L = layoutPostCard(ctx, spec, !!assets.photo);
  const { wide, s, pad, top, panel } = L;
  const dark = shade(spec.issuerColor, 0.35);
  const mid = shade(spec.issuerColor, 0.6);

  ctx.save();
  ctx.clearRect(0, 0, w, h);

  // Background: a solid LGU gradient behind everything.
  const g = ctx.createLinearGradient(0, 0, 0, h);
  g.addColorStop(0, mid); g.addColorStop(1, dark);
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, w, h);

  // Photo area: top part (left part when landscape); a strip when the text is long.
  if (assets.photo) cover(ctx, assets.photo, top.x, top.y, top.w, top.h);

  // Text panel: lower part (right part when landscape), with the template's band.
  ctx.fillStyle = dark;
  ctx.fillRect(panel.x, panel.y, panel.w, panel.h);
  if (t.band) {
    ctx.fillStyle = t.band;
    ctx.fillRect(panel.x, panel.y, panel.w, Math.round(h * (wide ? 0.012 : 0.014)));
  }

  ctx.textAlign = "left";
  if (assets.photo) {
    // Issuer header bar over the photo: seal + LGU name.
    const headH = SIZE.headBar * s;
    const barW = Math.min(top.w - pad * 1.2, w * 0.8);
    ctx.fillStyle = "rgba(0,0,0,0.55)";
    ctx.fillRect(pad * 0.6, pad * 0.6, barW, headH);
    const sealSize = headH * 0.78;
    if (assets.seal) ctx.drawImage(assets.seal, pad * 0.6 + headH * 0.11, pad * 0.6 + headH * 0.11, sealSize, sealSize);
    ctx.fillStyle = "#FFFFFF";
    ctx.textBaseline = "middle";
    // One line if it fits, else two (long town names on a narrow photo strip).
    const nameW = barW - headH * 1.1;
    let nameFit = fitText(ctx, spec.issuerName, nameW, 1, headH * 0.34, headH * 0.26);
    if (nameFit.cut) nameFit = fitText(ctx, spec.issuerName, nameW, 2, headH * 0.3, headH * 0.2, "700", 1.1);
    ctx.font = `700 ${nameFit.size}px ${FONT}`;
    nameFit.lines.forEach((l, i) => ctx.fillText(l, pad * 0.6 + headH * 1.0,
      pad * 0.6 + headH / 2 + (i - (nameFit.lines.length - 1) / 2) * nameFit.size * 1.1));
  } else {
    // No photo: a masthead with the seal on a white disc and the LGU name.
    const r = wide ? Math.min(top.w * 0.28, h * 0.17) : Math.min(top.h * 0.32, w * 0.13);
    const cx = wide ? top.w / 2 : pad + r;
    const cy = wide ? h * 0.4 : top.h / 2;
    ctx.save();
    ctx.beginPath(); ctx.arc(cx, cy, r, 0, Math.PI * 2); ctx.closePath();
    ctx.fillStyle = "#FFFFFF"; ctx.fill();
    if (assets.seal) { ctx.clip(); ctx.drawImage(assets.seal, cx - r * 0.9, cy - r * 0.9, r * 1.8, r * 1.8); }
    ctx.restore();
    ctx.fillStyle = "#FFFFFF";
    if (wide) {
      const name = fitText(ctx, spec.issuerName, top.w - pad * 2, 3, 54 * s, 32 * s, "800", 1.15);
      ctx.textAlign = "center"; ctx.textBaseline = "top";
      ctx.font = `800 ${name.size}px ${FONT}`;
      name.lines.forEach((l, i) => ctx.fillText(l, cx, cy + r + pad * 0.6 + i * name.size * 1.15));
      ctx.textAlign = "left";
    } else {
      const nx = cx + r + pad * 0.6;
      const name = fitText(ctx, spec.issuerName, w - nx - pad, 2, Math.min(59 * s, top.h * 0.3), 37 * s, "800", 1.15);
      ctx.textBaseline = "top";
      ctx.font = `800 ${name.size}px ${FONT}`;
      const nameTop = cy - (name.lines.length * name.size * 1.15) / 2;
      name.lines.forEach((l, i) => ctx.fillText(l, nx, nameTop + i * name.size * 1.15));
    }
  }

  // Kicker pill, headline, accent rule, body, footer.
  const x = panel.x + pad;
  const maxW = panel.w - pad * 2;
  const k = L.kicker;
  ctx.font = `800 ${k.size}px ${FONT}`;
  const kW = ctx.measureText(k.text).width + k.size * 1.4;
  ctx.fillStyle = t.accent;
  roundRect(ctx, x, k.y, kW, k.size * 1.8, k.size * 0.9);
  ctx.fillStyle = "#111827";
  ctx.textBaseline = "middle";
  ctx.fillText(k.text, x + k.size * 0.7, k.y + k.size * 0.92);

  ctx.fillStyle = t.text;
  ctx.textBaseline = "top";
  ctx.font = `800 ${L.head.size}px ${FONT}`;
  L.head.lines.forEach((l, i) => ctx.fillText(l, x, L.head.y + i * L.head.size * 1.12));

  ctx.fillStyle = t.accent;
  ctx.fillRect(x, L.ruleY, Math.min(maxW, pad * 2.2), Math.max(4, Math.round(h * 0.004)));

  if (L.body) {
    ctx.fillStyle = "rgba(255,255,255,0.92)";
    ctx.font = `400 ${L.body.size}px ${FONT}`;
    L.body.lines.forEach((l, i) => ctx.fillText(l, x, L.body!.y + i * L.body!.size * 1.3));
  }

  ctx.fillStyle = "rgba(255,255,255,0.75)";
  ctx.textBaseline = "alphabetic";
  const foot = fitText(ctx, spec.footer, maxW, 1, L.footerSize, L.footerSize * 0.75, "600");
  ctx.font = `600 ${foot.size}px ${FONT}`;
  ctx.fillText(foot.lines[0] ?? "", x, panel.y + panel.h - pad * 0.8);
  ctx.restore();
  return L;
}

function roundRect(ctx: CanvasRenderingContext2D, x: number, y: number, w: number, h: number, r: number) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + w, y, x + w, y + h, r);
  ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r);
  ctx.arcTo(x, y, x + w, y, r);
  ctx.closePath();
  ctx.fill();
}

/**
 * File name for the exported PNG, e.g. one-vizcaya_bambang_story_2026-11-30.png
 * (Philippine date; "Province of Nueva Vizcaya" gives "nueva-vizcaya").
 */
export function postFileName(issuer: string, format: PostFormat, date = new Date()): string {
  const slug = (s: string) => s.toLowerCase().normalize("NFD").replace(/[̀-ͯ]/g, "")
    .replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "");
  const who = slug(issuer.replace(/^(Municipality|Province) of /, ""));
  const day = date.toLocaleDateString("sv-SE", { timeZone: "Asia/Manila" }); // yyyy-mm-dd
  return `one-vizcaya_${who}_${slug(FORMATS[format].label)}_${day}.png`;
}
