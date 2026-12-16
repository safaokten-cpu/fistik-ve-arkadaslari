// Fıstık ve Arkadaşları — creature drawings on the 600×1000 design canvas (Pen from the bridge template).
// Style target: the supplied reference art — soft watercolour storybook creatures: warm brown ink instead of hard
// plum, painted gradient fills, fluffy quill/wool textures, glossy big eyes with blush, and each friend's signature
// accessory (Fıstık's yellow scarf, Pofuduk's blue polka-dot pyjamas, Pıtırcık's spotted shell + wings, Bilge Dede's
// knit beanie + round glasses + cane). Part 1 poses are RECLINING on the grass: the figure lies diagonally in the
// canvas, visual ground line near y=975, face visible to the lens (faces read right, backs/quills/shell sit left).
// Every numeric input comes from the hand-posed X-sheet (no animation math here).
type P2 = [number, number];
export const INK = "#3d2c22"; // soft warm brown — storybook outline, not comic black
const WHITE = "#ffffff";
const MOUTH = "#7a3038";
const TONGUE = "#ef8f92";
const IRIS = "#5f3d24";
const PUPIL = "#1d1410";
const BLUSH = "#ec9a92";
const rad = (d: number) => (d * Math.PI) / 180;
const clamp = (x: number, a: number, b: number) => Math.max(a, Math.min(b, x));
const rnd = (seed: number, k: number) => {
  const x = Math.sin(seed * 127.1 + k * 311.7) * 43758.5453;
  return x - Math.floor(x);
};
const mix = (a: string, b: string, t: number) => {
  const pa = [1, 3, 5].map((i) => parseInt(a.slice(i, i + 2), 16));
  const pb = [1, 3, 5].map((i) => parseInt(b.slice(i, i + 2), 16));
  return "#" + pa.map((v, i) => Math.round(v + (pb[i] - v) * t).toString(16).padStart(2, "0")).join("");
};
const shade = (c: string, k: number) => {
  const p = [1, 3, 5].map((i) => parseInt(c.slice(i, i + 2), 16));
  return "#" + p.map((v) => Math.round(clamp(v * k, 0, 255)).toString(16).padStart(2, "0")).join("");
};

const ellPts = (cx: number, cy: number, rx: number, ry: number, a0 = 0, a1 = 360, rot = 0, n = 48): P2[] => {
  const r = rad(rot), pts: P2[] = [];
  for (let i = 0; i <= n; i++) {
    const a = rad(a0 + ((a1 - a0) * i) / n), x = rx * Math.cos(a), y = ry * Math.sin(a);
    pts.push([cx + x * Math.cos(r) - y * Math.sin(r), cy + x * Math.sin(r) + y * Math.cos(r)]);
  }
  return pts;
};

export class Pen {
  g: CanvasRenderingContext2D;
  ol = 7;
  inkCol: string = INK;
  rot: number[] | null = null;
  constructor(g: CanvasRenderingContext2D) { this.g = g; }
  P(x: number, y: number): P2 {
    if (!this.rot) return [x, y];
    const r = this.rot, a = r[0], cx = r[1], cy = r[2], dx = r.length > 3 ? r[3] : 0, dy = r.length > 4 ? r[4] : 0;
    const c = Math.cos(a), s = Math.sin(a);
    return [cx + (x - cx) * c - (y - cy) * s + dx, cy + (x - cx) * s + (y - cy) * c + dy];
  }
  path(pts: P2[], close: boolean) {
    const g = this.g;
    g.beginPath();
    pts.forEach((p, i) => { const [x, y] = this.P(p[0], p[1]); if (i) g.lineTo(x, y); else g.moveTo(x, y); });
    if (close) g.closePath();
  }
  poly(pts: P2[], fill: string | null, ol?: number) {
    const g = this.g, w = ol ?? this.ol;
    this.path(pts, true);
    if (fill) { g.fillStyle = fill; g.fill(); }
    if (w) { g.lineWidth = w; g.strokeStyle = this.inkCol; g.lineJoin = "round"; g.stroke(); }
  }
  ell(cx: number, cy: number, rx: number, ry: number, fill: string | null, ol?: number, a0 = 0, a1 = 360, rot = 0) {
    this.poly(ellPts(cx, cy, rx, ry, a0, a1, rot), fill, ol);
  }
  line(pts: P2[], fill: string, w: number, ink = true) {
    const g = this.g;
    g.lineCap = "round"; g.lineJoin = "round";
    if (ink) { this.path(pts, false); g.strokeStyle = this.inkCol; g.lineWidth = w + 2 * this.ol * 0.9; g.stroke(); }
    this.path(pts, false); g.strokeStyle = fill; g.lineWidth = w; g.stroke();
  }
  stroke(pts: P2[], w: number, fill?: string) {
    const g = this.g;
    g.lineCap = "round"; g.lineJoin = "round";
    this.path(pts, false); g.strokeStyle = fill ?? this.inkCol; g.lineWidth = w; g.stroke();
  }
  arc(cx: number, cy: number, rx: number, ry: number, a0: number, a1: number, w: number, fill?: string) {
    const pts: P2[] = [];
    for (let i = 0; i <= 24; i++)
      pts.push([cx + rx * Math.cos(rad(a0 + ((a1 - a0) * i) / 24)), cy + ry * Math.sin(rad(a0 + ((a1 - a0) * i) / 24))]);
    this.stroke(pts, w, fill);
  }
  dot(cx: number, cy: number, r: number, fill?: string) {
    const [x, y] = this.P(cx, cy);
    this.g.beginPath(); this.g.arc(x, y, r, 0, Math.PI * 2); this.g.fillStyle = fill ?? this.inkCol; this.g.fill();
  }
  clip(pts: P2[], fn: () => void) {
    const g = this.g; g.save(); this.path(pts, true); g.clip(); fn(); g.restore();
  }
  shadedFill(pts: P2[], base: string, shadow: string, light: number, R: number, shift = 0.45, r0 = 1.05, r1 = 1.25) {
    const g = this.g, n = pts.length;
    let cx = 0, cy = 0;
    for (const [x, y] of pts) { cx += x / n; cy += y / n; }
    const [gx, gy] = this.P(cx + Math.cos(light) * shift * R, cy + Math.sin(light) * shift * R);
    const gr = g.createRadialGradient(gx, gy, 0, gx, gy, r1 * R);
    gr.addColorStop(0, base); gr.addColorStop(r0 / r1, base); gr.addColorStop(1, shadow);
    this.path(pts, true); g.fillStyle = gr; g.fill();
  }
  gradFill(pts: P2[], base: string, shadow: string, light: number, flat = 0.22) {
    const g = this.g, dx = Math.cos(light), dy = Math.sin(light), n = pts.length;
    let cx = 0, cy = 0, lo = Infinity, hi = -Infinity;
    for (const [x, y] of pts) { cx += x / n; cy += y / n; const d = x * dx + y * dy; lo = Math.min(lo, d); hi = Math.max(hi, d); }
    const dc = cx * dx + cy * dy;
    const [ax, ay] = this.P(cx + dx * (hi - dc), cy + dy * (hi - dc));
    const [bx, by] = this.P(cx + dx * (lo - dc), cy + dy * (lo - dc));
    const gr = g.createLinearGradient(ax, ay, bx, by);
    gr.addColorStop(0, base); gr.addColorStop(flat, base); gr.addColorStop(1, shadow);
    this.path(pts, true); g.fillStyle = gr; g.fill();
  }
}

// ---------------- expressions ----------------
export type Expr = "neutral" | "grin" | "laugh" | "excited" | "smile" | "sleepy" | "yawn" | "shock" | "wide" | "lookUp";
export type CreatureId = "F" | "P" | "T" | "D";
export type CreatureOpts = {
  light: number; seed: number; expr: Expr; lid: number; mouth: number;
  lookX: number; lookY: number; lean: number; armL: number; armR: number; recline: boolean;
};

/** eye kinds driven by expr + lid */
type EyeK = "open" | "happy" | "lid" | "shut" | "shock" | "sleep";
const EYE: Record<Expr, EyeK> = {
  neutral: "open", grin: "happy", laugh: "happy", excited: "shock", smile: "open",
  sleepy: "sleep", yawn: "shut", shock: "shock", wide: "shock", lookUp: "open",
};
const BROW: Record<Expr, number> = {
  neutral: 0, grin: -3, laugh: -5, excited: -7, smile: -2,
  sleepy: 2, yawn: -4, shock: -9, wide: -8, lookUp: -5,
};

/** per-friend outline colour (warm storybook inks, one per creature) */
const CINK: Record<CreatureId, string> = {
  F: "#4a3226", P: "#6f5f52", T: "#2b231d", D: "#3a3a26",
};

/** soft radial blush that fades into the local skin (opaque: cards run with alphaTest) */
const blush = (p: Pen, x: number, y: number, r: number, skin: string) => {
  const g = p.g, [cx, cy] = p.P(x, y);
  const gr = g.createRadialGradient(cx, cy, 0, cx, cy, r);
  gr.addColorStop(0, mix(skin, BLUSH, 0.8));
  gr.addColorStop(0.5, mix(skin, BLUSH, 0.45));
  gr.addColorStop(1, skin);
  g.fillStyle = gr;
  g.beginPath(); g.ellipse(cx, cy, r, r * 0.7, 0, 0, Math.PI * 2); g.fill();
};

/** bumpy cloud ring (wool puffs) around an ellipse — later lobes overlap earlier ones to read as curls */
const cloudRing = (
  p: Pen, cx: number, cy: number, rx: number, ry: number, n: number, lobe: number,
  col: string, seed: number, ol = 5, a0 = 0, a1 = Math.PI * 2,
) => {
  for (let i = 0; i < n; i++) {
    const a = a0 + (a1 - a0) * (i / n);
    const j = 0.86 + rnd(seed, i) * 0.3;
    p.ell(cx + Math.cos(a) * rx, cy + Math.sin(a) * ry, lobe * j, lobe * j * 0.94, col, ol);
  }
};

/** pointed quill: tapered spike from base along canvas angle deg (0 = +x) */
const spike = (p: Pen, ox: number, oy: number, ang: number, len: number, w: number, col: string, ol = 3) => {
  const a = rad(ang), dx = Math.cos(a), dy = Math.sin(a), nx = -dy, ny = dx;
  const bx = ox + dx * len * 0.5, by = oy + dy * len * 0.5;
  const pts: P2[] = [
    [ox + nx * w, oy + ny * w],
    [bx + nx * w * 0.62, by + ny * w * 0.62],
    [ox + dx * len, oy + dy * len],
    [bx - nx * w * 0.62, by - ny * w * 0.62],
    [ox - nx * w, oy - ny * w],
  ];
  p.poly(pts, col, ol);
};

const drawEye = (
  p: Pen, kind: EyeK, x: number, y: number, u: number, side: number,
  lookX: number, lookY: number, lid: number, skin: string,
) => {
  const shut = kind === "shut" || lid >= 0.92;
  const lx = x + lookX * 4 * u, ly = y + lookY * 3 * u;
  if (shut) {
    p.stroke([[x - 11 * u, y], [x - 4 * u, y + 3 * u], [x + 5 * u, y + 3 * u], [x + 11 * u, y - 1 * u]], 3.4 * u);
    return;
  }
  if (kind === "happy") {
    p.arc(x, y + 4 * u, 9.5 * u, 7.5 * u, 200, 340, 3.6 * u);
    return;
  }
  if (kind === "sleep" && lid < 0.3) {
    p.stroke([[x - 9 * u, y], [x - 2 * u, y + 2.5 * u], [x + 5 * u, y + 2 * u], [x + 9 * u, y - 1 * u]], 3.2 * u);
    return;
  }
  const shock = kind === "shock";
  const rx = (shock ? 12.5 : 11) * u, ry = (shock ? 14 : 12.5) * u;
  p.ell(x, y, rx, ry, WHITE, 2.6 * u);
  const ir = shock ? rx * 0.46 : rx * 0.62;
  p.ell(lx, ly, ir, ir * 1.05, IRIS, 0);
  p.dot(lx, ly, ir * 0.5, PUPIL);
  p.dot(lx - side * 2.6 * u, ly - 3.2 * u, 2.7 * u, WHITE);
  // eyelid: skin-coloured cover over the top of the eye + a lash line at the boundary
  const cover = kind === "sleep" || kind === "lid" ? Math.max(lid, 0.42) : lid;
  if (cover > 0.12) {
    const lidY = y - ry + cover * 2 * ry;
    p.clip(ellPts(x, y, rx, ry), () => {
      const g = p.g, [ax, ay] = p.P(x - rx - 3, y - ry - 3);
      g.fillStyle = mix(skin, shade(skin, 0.86), 0.55);
      g.fillRect(ax, ay, (rx + 3) * 2, (lidY - (y - ry)) + 3);
    });
    p.stroke([[x - rx * 0.98, lidY], [x + rx * 0.98, lidY]], 2.8 * u);
  } else {
    p.arc(x, y, rx, ry, 203, 337, 3 * u);
  }
};

const drawMouth = (p: Pen, kind: Expr, mx: number, my: number, u: number, open: number) => {
  const o = clamp(open, 0, 1);
  if (kind === "yawn" || (kind === "shock" && o > 0.3) || (kind === "wide" && o > 0.3) || (kind === "laugh" && o > 0.4) || (kind === "excited" && o > 0.4)) {
    const rx = (10 + 14 * o) * u, ry = (6 + 20 * o) * u;
    p.ell(mx, my, rx, ry, MOUTH, 3 * u, 0, 180);
    if (o > 0.35) p.ell(mx, my + ry * 0.55, rx * 0.45, ry * 0.3, TONGUE, 0, 0, 180);
    if (kind === "yawn" || o > 0.7) {
      p.clip(ellPts(mx, my, rx, ry, 0, 180), () =>
        p.ell(mx, my - ry * 0.7, rx * 0.9, ry * 0.45, WHITE, 0, 0, 180));
    }
    p.ell(mx, my, rx, ry, null, 3 * u, 0, 180);
    return;
  }
  if (o > 0.12) {
    p.ell(mx, my, (5 + 8 * o) * u, (3 + 9 * o) * u, MOUTH, 2.6 * u, 0, 180);
    return;
  }
  if (kind === "grin" || kind === "excited") {
    p.arc(mx, my - 2 * u, 11 * u, 6.5 * u, 20, 160, 3.4 * u);
    return;
  }
  if (kind === "laugh" || kind === "smile") {
    p.arc(mx, my - 3 * u, 10 * u, 6 * u, 20, 160, 3.4 * u);
    return;
  }
  if (kind === "sleepy") {
    p.stroke([[mx - 6 * u, my], [mx + 5 * u, my + 1 * u]], 3 * u);
    return;
  }
  p.stroke([[mx - 7 * u, my - 1 * u], [mx + 7 * u, my - 1 * u]], 3 * u);
};

type FaceOpt = {
  skin: string;
  nose?: "black" | "pink" | "none";
  glasses?: boolean;
  patches?: boolean;
  blush?: boolean;
  brow?: boolean;
  muzzle?: string;
};

const drawFace = (p: Pen, cx: number, cy: number, W: number, o: CreatureOpts, f: FaceOpt) => {
  const u = W / 100;
  const expr = o.expr;
  const bx = cx + 6 * u, ex = 16 * u, ey = cy;
  if (f.muzzle) p.ell(cx + 6 * u, cy + 15 * u, 17 * u, 12 * u, f.muzzle, 0);
  if (f.blush) {
    blush(p, cx - 17 * u, cy + 16 * u, 12 * u, f.skin);
    blush(p, cx + 31 * u, cy + 15 * u, 11 * u, f.skin);
  }
  if (f.patches) {
    for (const side of [-1, 1] as const) {
      const x = bx + side * ex;
      p.ell(x, ey + 1 * u, 15 * u, 17 * u, "#f6f2ea", 0);
    }
  }
  for (const side of [-1, 1] as const) {
    const x = bx + side * ex;
    drawEye(p, EYE[expr], x, ey, u, side, o.lookX, o.lookY, o.lid, f.skin);
    if (f.brow !== false) {
      const by = ey - (17 + BROW[expr]) * u;
      if (expr === "shock" || expr === "wide" || expr === "excited")
        p.arc(x, by, 9 * u, 3.5 * u, 200, 340, 3.4 * u);
      else p.stroke([[x - 8 * u, by + 2 * u], [x + 8 * u, by]], 3 * u);
    }
  }
  if (f.nose === "black") {
    p.ell(cx + 7 * u, cy + 11 * u, 5.5 * u, 4.2 * u, PUPIL, 0);
    p.dot(cx + 5.4 * u, cy + 9.6 * u, 1.6 * u, "rgba(255,255,255,0.85)");
  } else if (f.nose === "pink") {
    p.ell(cx + 7 * u, cy + 12 * u, 5 * u, 3.8 * u, "#e29aa0", 2.2 * u);
  }
  drawMouth(p, expr, cx + 6 * u, cy + 24 * u, u, o.mouth);
  if (f.glasses) {
    for (const side of [-1, 1] as const) {
      const x = bx + side * ex;
      p.ell(x, ey, 15 * u, 14 * u, null, 3.2 * u);
    }
    p.stroke([[bx - ex + 15 * u, ey], [bx + ex - 15 * u, ey]], 3 * u);
    p.stroke([[bx - ex - 15 * u, ey - 2 * u], [bx - ex - 24 * u, ey + 3 * u]], 3 * u);
    p.stroke([[bx + ex + 15 * u, ey - 2 * u], [bx + ex + 24 * u, ey + 3 * u]], 3 * u);
  }
};

// ---------------- creatures ----------------
/** limb: round-capped tapered stroke from shoulder along angle deg (0 = toward feet, + = toward sky/canvas-up) */
const limb = (p: Pen, ox: number, oy: number, angDeg: number, len: number, w: number, col: string, foot?: "hoof" | "paw" | "none") => {
  const a = rad(angDeg - 90); // 0 deg -> canvas-up
  const ex = ox + Math.cos(a) * len, ey = oy + Math.sin(a) * len;
  const mx = ox + Math.cos(a) * len * 0.55, my = oy + Math.sin(a) * len * 0.55;
  p.line([[ox, oy], [mx, my], [ex, ey]], col, w);
  if (foot === "hoof") p.ell(ex, ey, w * 0.7, w * 0.55, shade(col, 0.55), 2.5);
  else if (foot === "paw") p.ell(ex, ey, w * 0.75, w * 0.65, col, 2.5);
  return [ex, ey] as P2;
};

const bodyBlob = (p: Pen, cx: number, cy: number, rx: number, ry: number, col: string, light: number, bumps = 0, seed = 1) => {
  let pts: P2[];
  if (bumps > 0) {
    pts = [];
    const n = 40;
    for (let i = 0; i < n; i++) {
      const t = (i / n) * Math.PI * 2;
      const k = 1 + bumps * 0.07 * Math.sin(t * 7 + seed) + bumps * 0.04 * Math.sin(t * 11 + seed * 2);
      pts.push([cx + rx * k * Math.cos(t), cy + ry * k * Math.sin(t)]);
    }
  } else pts = ellPts(cx, cy, rx, ry);
  p.shadedFill(pts, col, shade(col, 0.68), light, Math.max(rx, ry));
  p.poly(pts, null, 7);
};

type Box = { HX: number; HY: number; HW: number; BX: number; BY: number; BRX: number; BRY: number };

/** Fıstık — hedgehog: cream face + belly, dense brown quill mass on the back/top-left, yellow knit scarf */
const drawHedgehog = (p: Pen, o: CreatureOpts, b: Box, light: number, seed: number) => {
  const { HX, HY, HW, BX, BY, BRX, BRY } = b;
  const skin = "#f0d9b4", skinD = shade(skin, 0.72);
  const quillD = "#6b4224", quillL = "#b57f42";
  const HRX = HW / 2, HRY = HW * 0.47;

  // back quills first (behind everything) — mass along the head's top-left and the body's back
  const headRing = (n: number, a0: number, a1: number, len0: number, len1: number, w: number, k: number) => {
    for (let i = 0; i < n; i++) {
      const t = n === 1 ? 0.5 : i / (n - 1);
      const a = a0 + (a1 - a0) * t;
      const r0 = 0.72;
      const ox = HX + Math.cos(a) * HRX * r0, oy = HY + Math.sin(a) * HRY * r0;
      const len = len0 + (len1 - len0) * rnd(seed, k + i);
      const toFace = clamp((a - rad(160)) / rad(180), 0, 1); // darker at the back (left), lighter toward the face
      spike(p, ox, oy, (a * 180) / Math.PI + (rnd(seed, k + i * 3) - 0.5) * 14, len, w, mix(quillD, quillL, toFace * 0.85), 3);
    }
  };
  headRing(13, rad(155), rad(345), 78, 128, 15, 10);
  for (let i = 0; i < 11; i++) {
    const t = i / 10;
    const a = rad(150 + t * 140);
    const ox = BX + Math.cos(a) * BRX * 0.66, oy = BY + Math.sin(a) * BRY * 0.66;
    const len = 72 + rnd(seed, 40 + i) * 52;
    spike(p, ox, oy, (a * 180) / Math.PI + (rnd(seed, 60 + i) - 0.5) * 16, len, 16, mix(quillD, quillL, 0.15 + t * 0.5), 3);
  }

  // legs behind the body, extending down-right so the feet clear the silhouette
  limb(p, BX - 25, BY + 150, 120, 235, 34, skin, "paw");
  limb(p, BX + 50, BY + 160, 150, 200, 34, skin, "paw");
  // body: cream with a soft belly
  bodyBlob(p, BX, BY, BRX, BRY, mix(skin, "#e6c69c", 0.35), light, 0, seed);
  p.ell(BX - 6, BY + 35, BRX * 0.62, BRY * 0.6, "#f7e9cf", 0);
  // arms in front of the body
  limb(p, BX - 40, BY + 40, 40 + o.armL, 128, 32, skin, "paw");
  limb(p, BX + 50, BY + 20, 40 + o.armR, 132, 32, skin, "paw");
  // head
  const hp = ellPts(HX, HY, HRX, HRY);
  p.shadedFill(hp, skin, skinD, light, HRX);
  p.poly(hp, null, 7);
  // quill cap over the head's top-left (drawn on top so bases read as growing quills)
  headRing(12, rad(160), rad(342), 46, 96, 13, 80);
  // ears tucked in the quills
  p.ell(HX - 62, HY - 62, 22, 19, skin, 6, 0, 360, -20);
  p.ell(HX - 62, HY - 62, 11, 9, mix(skin, BLUSH, 0.35), 0, 0, 360, -20);
  p.ell(HX + 48, HY - 74, 19, 16, skin, 6, 0, 360, 18);
  drawFace(p, HX, HY, HW, o, { skin, nose: "black", blush: true, muzzle: "#f7e9cf" });
  // yellow knit scarf across the neck with a hanging end and fringe
  const sc = "#e9b93c", scD = "#c7952a";
  p.line([[203, 396], [252, 428], [318, 444], [364, 430]], sc, 46);
  p.line([[214, 420], [196, 486], [204, 552]], sc, 34);
  p.stroke([[232, 410], [240, 444]], 4, scD);
  p.stroke([[268, 428], [274, 462]], 4, scD);
  p.stroke([[306, 438], [310, 470]], 4, scD);
  p.stroke([[342, 434], [344, 464]], 4, scD);
  for (let i = 0; i < 4; i++)
    p.stroke([[194 + i * 7, 552], [190 + i * 8, 578]], 5, scD);
};

/** Pofuduk — sheep: wool-cloud head, floppy pink ears, blue polka-dot pyjamas */
const drawSheep = (p: Pen, o: CreatureOpts, b: Box, light: number, seed: number) => {
  const { HX, HY, BX, BY, BRX, BRY } = b;
  const wool = "#f7f2e7", woolD = shade(wool, 0.84);
  const face = "#f7ddc7", faceD = shade(face, 0.78);
  const py = "#a6cfe9", pyD = shade(py, 0.74);
  const hoof = "#6f5f52";

  // legs (pyjama trousers + dark hooves) extending down-right past the body
  limb(p, BX - 30, BY + 155, 125, 225, 34, py, "hoof");
  limb(p, BX + 55, BY + 162, 152, 195, 34, py, "hoof");
  // pyjama body
  bodyBlob(p, BX, BY, BRX + 8, BRY + 6, py, light, 0, seed);
  p.clip(ellPts(BX, BY, BRX + 8, BRY + 6), () => {
    for (let i = 0; i < 16; i++) {
      const a = rnd(seed, 70 + i) * Math.PI * 2, r = Math.sqrt(rnd(seed, 90 + i));
      p.ell(BX + Math.cos(a) * r * (BRX + 6), BY + Math.sin(a) * r * (BRY + 4), 13, 13, "#ffffff", 0);
    }
  });
  p.poly(ellPts(BX, BY, BRX + 8, BRY + 6), null, 7);
  // sleeves
  limb(p, BX - 50, BY + 30, 35 + o.armL, 112, 32, py, "hoof");
  limb(p, BX + 55, BY + 15, 35 + o.armR, 116, 32, py, "hoof");
  // wool chest along the body's top edge
  cloudRing(p, BX - 20, BY - BRY * 0.72, BRX * 0.72, 40, 9, 44, wool, seed + 3, 5);
  // head: wool puff ring behind the face
  const FRX = 78, FRY = 72, FCX = HX + 8, FCY = HY + 8;
  cloudRing(p, FCX, FCY, FRX * 0.96, FRY * 0.98, 14, 46, wool, seed, 5);
  const fp = ellPts(FCX, FCY, FRX, FRY);
  p.shadedFill(fp, face, faceD, light, FRX);
  p.poly(fp, null, 7);
  drawFace(p, FCX, FCY, 165, o, { skin: face, nose: "pink", blush: true });
  // floppy ears with pink inners, over the wool
  const ear = (x: number, y: number, rot: number) => {
    p.ell(x, y, 33, 54, "#efe3d4", 6, 0, 360, rot);
    p.ell(x, y, 19, 38, mix("#efe3d4", BLUSH, 0.5), 0, 0, 360, rot);
  };
  ear(FCX - 96, FCY + 26, -25);
  ear(FCX + 100, FCY + 30, 25);
};

/** Pıtırcık — ladybug: spotted red shell, pale wings, big white eye patches, thin antennae */
const drawLadybug = (p: Pen, o: CreatureOpts, b: Box, light: number, seed: number) => {
  const { HX, HY, BX, BY, BRX, BRY } = b;
  const dark = "#312a26", darkD = "#1e1a17";
  const red = "#d8452f", redD = "#a92f22";
  const HRX = 96, HRY = 90;

  // wings behind the shell, sticking out past its upper-right edge
  const wing = "#dfe9f1";
  p.ell(BX + 100, BY - 120, 95, 38, wing, 5, 0, 360, -40);
  p.ell(BX + 65, BY - 165, 88, 34, wing, 5, 0, 360, -72);
  // legs behind the shell, extending below it
  limb(p, BX - 25, BY + 120, 130, 155, 24, dark, "paw");
  limb(p, BX + 45, BY + 130, 155, 138, 24, dark, "paw");
  // shell
  const shell = ellPts(BX + 12, BY - 8, BRX + 4, BRY - 26, 0, 360, -16);
  p.shadedFill(shell, red, redD, light, BRX);
  p.poly(shell, null, 7);
  p.clip(shell, () => {
    for (const [sx, sy, sr] of [[-42, -46, 27], [34, -58, 23], [6, 16, 29], [-58, 36, 21], [56, 26, 19], [-6, -6, 15]] as const)
      p.ell(BX + 12 + sx, BY - 8 + sy, sr, sr * 0.9, "#26201d", 0);
    p.stroke([[BX + 12, BY - 70], [BX + 8, BY + 74]], 6, "#26201d");
  });
  // little arms in front of the shell so the hands read
  limb(p, BX - 55, BY + 40, 45 + o.armL, 92, 22, dark, "paw");
  limb(p, BX + 55, BY + 25, 45 + o.armR, 95, 22, dark, "paw");
  // head
  const hp = ellPts(HX, HY, HRX, HRY);
  p.shadedFill(hp, dark, darkD, light, HRX);
  p.poly(hp, null, 7);
  // antennae
  p.line([[HX - 34, HY - 72], [HX - 58, HY - 128]], dark, 8);
  p.dot(HX - 61, HY - 134, 10, dark);
  p.line([[HX + 26, HY - 76], [HX + 50, HY - 130]], dark, 8);
  p.dot(HX + 53, HY - 136, 10, dark);
  drawFace(p, HX, HY, 190, o, { skin: dark, nose: "none", patches: true, brow: false });
};

/** Bilge Dede — turtle: wooden shell, cream plastron, green knit beanie, round glasses, walking cane */
const drawTurtle = (p: Pen, o: CreatureOpts, b: Box, light: number, seed: number) => {
  const { HX, HY, HW, BX, BY, BRX, BRY } = b;
  const skin = "#93ae72", skinD = shade(skin, 0.7);
  const spot = "#77925a";
  const HRX = 100, HRY = 94;
  const wood = "#8a6236", woodD = "#6b4a28";

  // shell on the back (left of the body), behind everything
  const shell = ellPts(BX - 34, BY - 6, BRX + 16, BRY - 18, 0, 360, -12);
  p.shadedFill(shell, wood, woodD, light, BRX);
  p.poly(shell, null, 7);
  p.clip(shell, () => {
    for (let i = 0; i < 5; i++)
      p.ell(BX - 34 + Math.cos(i * 1.3) * 58, BY - 6 + Math.sin(i * 1.3) * 72, 42, 36, null, 5);
    p.ell(BX - 34, BY - 6, 52, 58, null, 6);
  });
  // legs behind the body, extending down-right past the shell
  limb(p, BX - 30, BY + 155, 122, 225, 34, skin, "paw");
  limb(p, BX + 55, BY + 162, 150, 195, 34, skin, "paw");
  // body + cream plastron
  bodyBlob(p, BX, BY, BRX, BRY, skin, light, 0, seed);
  p.clip(ellPts(BX, BY, BRX, BRY), () => {
    for (let i = 0; i < 7; i++)
      p.ell(BX - 60 + rnd(seed, 10 + i) * 130, BY - 120 + rnd(seed, 30 + i) * 240, 15, 12, spot, 0);
  });
  const pl = ellPts(BX + 18, BY + 20, BRX * 0.66, BRY * 0.72, 0, 360, -8);
  p.shadedFill(pl, "#e8d9b5", "#cfc09a", light, BRX * 0.7);
  p.poly(pl, null, 6);
  p.clip(pl, () => {
    for (let i = -2; i <= 2; i++) p.stroke([[BX - 70, BY + 20 + i * 52], [BX + 120, BY + 20 + i * 52]], 4, "#c9b99a");
  });
  // arms
  limb(p, BX - 45, BY + 40, 30 + o.armL, 108, 32, skin, "paw");
  const [hx, hy] = limb(p, BX + 50, BY + 25, 30 + o.armR, 112, 32, skin, "paw");
  // head
  const hp = ellPts(HX, HY, HRX, HRY);
  p.shadedFill(hp, skin, skinD, light, HRX);
  p.poly(hp, null, 7);
  p.clip(ellPts(HX, HY, HRX, HRY), () => {
    for (let i = 0; i < 6; i++)
      p.ell(HX - 70 + rnd(seed, 50 + i) * 150, HY - 70 + rnd(seed, 70 + i) * 150, 14, 11, spot, 0);
  });
  drawFace(p, HX, HY, 200, o, { skin, nose: "none", glasses: true, brow: false, blush: true });
  // green knit beanie with brim + pom-pom, over the forehead
  const bn = "#5f9e6e", bnD = "#477a56", bnL = "#74b583";
  const cap = ellPts(HX, HY - 26, HRX + 6, HRY - 12, 180, 360, 0, 32);
  cap.push([HX + HRX + 6, HY - 4], [HX - HRX - 6, HY - 4]);
  p.shadedFill(cap, bn, bnD, light, HRX);
  p.poly(cap, null, 7);
  p.clip(cap, () => {
    for (let i = -4; i <= 4; i++) p.stroke([[HX + i * 26, HY - 130], [HX + i * 26, HY - 6]], 4, bnD);
  });
  p.line([[HX - HRX - 4, HY - 12], [HX - 40, HY + 2], [HX + 40, HY + 2], [HX + HRX + 4, HY - 12]], bn, 26);
  p.stroke([[HX - HRX - 4, HY - 12], [HX - 40, HY + 2], [HX + 40, HY + 2], [HX + HRX + 4, HY - 12]], 3, bnD);
  p.ell(HX + 6, HY - HRY - 22, 30, 27, bnL, 6);
  p.ell(HX - 4, HY - HRY - 30, 12, 11, "#8fcb9d", 0);
  // walking cane from the right hand down to the grass, routed outside the belly
  p.line([[hx, hy], [hx + 29, hy + 168], [hx + 39, hy + 398]], "#7d5b3a", 13);
  p.arc(hx - 2, hy - 6, 22, 20, 180, 330, 13, "#7d5b3a");
};

export function drawCreature(p: Pen, id: CreatureId, o: CreatureOpts): void {
  p.ol = 7;
  p.inkCol = CINK[id];
  const light = o.light, seed = o.seed, lean = o.lean;
  // recline layout: head upper-left, hips lower-right, feet bottom-right; lean tilts the whole figure a touch
  const b: Box = { HX: 230, HY: 310, HW: 225, BX: 330, BY: 620, BRX: 142, BRY: 192 };
  p.rot = [rad(lean * 0.35), 300, 640];
  if (id === "F") drawHedgehog(p, o, b, light, seed);
  else if (id === "P") drawSheep(p, o, b, light, seed);
  else if (id === "T") drawLadybug(p, o, b, light, seed);
  else drawTurtle(p, o, b, light, seed);
  p.rot = null;
  p.inkCol = INK;
}

// ---------------- effect drawings ----------------
export function fxContact(p: Pen, col: string): void {
  p.ell(64, 64, 52, 40, col, 0);
}
export function fxShadow(p: Pen, col: string): void {
  p.ell(64, 160, 55, 90, col, 0);
}
/** snore bubble: ink-rimmed cloud, k = 0..1 size */
export function fxSnore(p: Pen, k: number): void {
  const s = 0.35 + 0.65 * clamp(k, 0, 1);
  const cx = 64, cy = 64, R = 46 * s;
  p.ell(cx, cy, R * 1.15, R, "#e8f0ff", 7);
  p.ell(cx - R * 0.5, cy + R * 0.35, R * 0.55, R * 0.45, "#e8f0ff", 5);
  p.ell(cx + R * 0.55, cy + R * 0.3, R * 0.5, R * 0.4, "#e8f0ff", 5);
  p.ell(cx + R * 0.1, cy - R * 0.55, R * 0.5, R * 0.4, "#e8f0ff", 5);
  p.stroke([[cx - 8, cy + 6], [cx - 2, cy - 4], [cx + 6, cy + 4]], 5 * s);
}
/** Işıltı star-trail: bright star head + fading tail, k = intensity 0..1.4 */
export function fxStreak(p: Pen, k: number): void {
  const u = clamp(k, 0, 1.4);
  const g = p.g;
  // tail (soft gold, no ink — additive glow card)
  const gr = g.createLinearGradient(10, 100, 210, 30);
  gr.addColorStop(0, "rgba(255,210,122,0)");
  gr.addColorStop(0.55, `rgba(255,220,150,${0.35 * u})`);
  gr.addColorStop(1, `rgba(255,246,200,${0.85 * u})`);
  g.fillStyle = gr;
  g.beginPath();
  g.moveTo(6, 110); g.quadraticCurveTo(100, 70, 198, 34);
  g.lineTo(206, 48); g.quadraticCurveTo(105, 90, 14, 122);
  g.closePath(); g.fill();
  // star head
  const cx = 200, cy = 40, R = 34 * (0.7 + 0.3 * u);
  const spikeStar = (len: number, w: number) => {
    p.poly([[cx, cy - len], [cx + w, cy], [cx, cy + len], [cx - w, cy]], `rgba(255,246,200,${clamp(u, 0.2, 1)})`, 0);
    p.poly([[cx - len, cy], [cx, cy - w], [cx + len, cy], [cx, cy + w]], `rgba(255,246,200,${clamp(u * 0.85, 0.15, 1)})`, 0);
  };
  spikeStar(R * 1.7, R * 0.35);
  p.ell(cx, cy, R * 0.55, R * 0.55, "#fff6c8", 5);
  p.ell(cx, cy, R * 0.28, R * 0.28, "#ffffff", 0);
}
/** sparkle burst for the tıng moment */
export function fxTwinkle(p: Pen, k: number): void {
  const u = clamp(k, 0, 1.4);
  const cx = 64, cy = 64;
  for (let i = 0; i < 6; i++) {
    const a = rad(i * 60 + 15), L = (18 + 30 * u) * (i % 2 ? 0.7 : 1);
    p.line([[cx + Math.cos(a) * 8, cy + Math.sin(a) * 8], [cx + Math.cos(a) * L, cy + Math.sin(a) * L]],
      `rgba(255,246,200,${clamp(0.5 + 0.5 * u, 0, 1)})`, 6 - (i % 2) * 2, false);
  }
  p.ell(cx, cy, 14 + 8 * u, 14 + 8 * u, "#fff6c8", 4);
  p.ell(cx, cy, 6 + 4 * u, 6 + 4 * u, "#ffffff", 0);
}
