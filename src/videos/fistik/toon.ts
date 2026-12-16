// Fıstık ve Arkadaşları — creature drawings on the 600×1000 design canvas (Pen from the bridge template).
// Bean heads, plum variable-width ink (#241726), two-tone painted fills. Part 1 poses are RECLINING on the
// grass: the figure lies diagonally in the canvas, visual ground line near y=975, face visible to the lens.
// Every numeric input comes from the hand-posed X-sheet (no animation math here).
type P2 = [number, number];
type C3 = [number, number, number];
export const INK = "#241726";
const WHITE = "#ffffff";
const MOUTH = "#5a1e28";
const TONGUE = "#e86e78";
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
  ol = 12;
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
    if (w) { g.lineWidth = w; g.strokeStyle = INK; g.lineJoin = "round"; g.stroke(); }
  }
  ell(cx: number, cy: number, rx: number, ry: number, fill: string | null, ol?: number, a0 = 0, a1 = 360, rot = 0) {
    this.poly(ellPts(cx, cy, rx, ry, a0, a1, rot), fill, ol);
  }
  line(pts: P2[], fill: string, w: number, ink = true) {
    const g = this.g;
    g.lineCap = "round"; g.lineJoin = "round";
    if (ink) { this.path(pts, false); g.strokeStyle = INK; g.lineWidth = w + 2 * this.ol * 0.9; g.stroke(); }
    this.path(pts, false); g.strokeStyle = fill; g.lineWidth = w; g.stroke();
  }
  stroke(pts: P2[], w: number, fill = INK) {
    const g = this.g;
    g.lineCap = "round"; g.lineJoin = "round";
    this.path(pts, false); g.strokeStyle = fill; g.lineWidth = w; g.stroke();
  }
  arc(cx: number, cy: number, rx: number, ry: number, a0: number, a1: number, w: number, fill = INK) {
    const pts: P2[] = [];
    for (let i = 0; i <= 24; i++)
      pts.push([cx + rx * Math.cos(rad(a0 + ((a1 - a0) * i) / 24)), cy + ry * Math.sin(rad(a0 + ((a1 - a0) * i) / 24))]);
    this.stroke(pts, w, fill);
  }
  dot(cx: number, cy: number, r: number, fill = INK) {
    const [x, y] = this.P(cx, cy);
    this.g.beginPath(); this.g.arc(x, y, r, 0, Math.PI * 2); this.g.fillStyle = fill; this.g.fill();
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

const drawEye = (p: Pen, kind: EyeK, x: number, y: number, u: number, side: number, lookX: number, lookY: number, lid: number) => {
  const shut = kind === "shut" || lid >= 0.92;
  const half = !shut && (kind === "sleep" || kind === "lid" || lid > 0.35);
  const lx = x + lookX * 4 * u, ly = y + lookY * 3 * u;
  if (shut || (half && lid >= 0.85)) {
    p.stroke([[x - 9 * u, y], [x - 3 * u, y + 2 * u], [x + 4 * u, y + 2 * u], [x + 9 * u, y]], 3.2 * u);
    return;
  }
  if (kind === "shock") {
    p.ell(x, y, 12 * u, 13 * u, WHITE, 3 * u);
    p.dot(lx - side * 1.5 * u, ly + 2 * u, 4.2 * u);
    if (half) p.ell(x, y - 6 * u, 12 * u, 8 * u, "#ffe2c2", 0, 180, 360);
    return;
  }
  if (half) {
    p.ell(x, y, 9 * u, 8 * u, WHITE, 2.8 * u);
    p.clip(ellPts(x, y, 9 * u, 8 * u), () => p.ell(x, y - 7 * u, 10 * u, 7 * u, "#e8d4c0", 0));
    p.dot(lx, ly + 1.5 * u, 3.6 * u);
    p.stroke([[x - 9 * u, y - 1 * u], [x + 9 * u, y - 1 * u]], 2.6 * u);
    return;
  }
  if (kind === "happy") {
    p.arc(x, y + 4 * u, 9 * u, 7 * u, 200, 340, 3.4 * u);
    return;
  }
  if (kind === "sleep") {
    p.stroke([[x - 8 * u, y], [x - 2 * u, y + 2.5 * u], [x + 5 * u, y + 2 * u], [x + 9 * u, y - 1 * u]], 3 * u);
    return;
  }
  p.ell(x, y, 8.5 * u, 9.5 * u, WHITE, 2.8 * u);
  p.dot(lx, ly, 4.2 * u);
};

const drawMouth = (p: Pen, kind: Expr, mx: number, my: number, u: number, open: number) => {
  const o = clamp(open, 0, 1);
  if (kind === "yawn" || (kind === "shock" && o > 0.3) || (kind === "wide" && o > 0.3) || (kind === "laugh" && o > 0.4) || (kind === "excited" && o > 0.4)) {
    const rx = (10 + 14 * o) * u, ry = (6 + 20 * o) * u;
    p.ell(mx, my, rx, ry, MOUTH, 3.2 * u, 0, 180);
    if (o > 0.35) p.ell(mx, my + ry * 0.55, rx * 0.45, ry * 0.3, TONGUE, 0, 0, 180);
    if (kind === "yawn" || o > 0.7) {
      p.clip(ellPts(mx, my, rx, ry, 0, 180), () =>
        p.ell(mx, my - ry * 0.7, rx * 0.9, ry * 0.45, WHITE, 0, 0, 180));
    }
    p.ell(mx, my, rx, ry, null, 3.2 * u, 0, 180);
    return;
  }
  if (o > 0.12) {
    p.ell(mx, my, (5 + 8 * o) * u, (3 + 9 * o) * u, MOUTH, 2.6 * u, 0, 180);
    return;
  }
  if (kind === "grin" || kind === "excited") {
    p.arc(mx, my - 2 * u, 11 * u, 6 * u, 20, 160, 3.4 * u);
    return;
  }
  if (kind === "laugh" || kind === "smile") {
    p.arc(mx, my - 3 * u, 10 * u, 5.5 * u, 20, 160, 3.4 * u);
    return;
  }
  if (kind === "sleepy") {
    p.stroke([[mx - 6 * u, my], [mx + 5 * u, my + 1 * u]], 3 * u);
    return;
  }
  p.stroke([[mx - 7 * u, my - 1 * u], [mx + 7 * u, my - 1 * u]], 3 * u);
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
    const n = 36;
    for (let i = 0; i < n; i++) {
      const t = (i / n) * Math.PI * 2;
      const k = 1 + bumps * 0.07 * Math.sin(t * 7 + seed) + bumps * 0.04 * Math.sin(t * 11 + seed * 2);
      pts.push([cx + rx * k * Math.cos(t), cy + ry * k * Math.sin(t)]);
    }
  } else pts = ellPts(cx, cy, rx, ry);
  p.shadedFill(pts, col, shade(col, 0.62), light, Math.max(rx, ry));
  p.poly(pts, null, 11);
};

const drawFace = (p: Pen, cx: number, cy: number, W: number, o: CreatureOpts, muzzleCol: string, hasGlasses = false) => {
  const u = W / 100;
  const expr = o.expr;
  const ex = 13 * u, ey = cy + 2 * u;
  const bx = cx + 6 * u;
  for (const side of [-1, 1] as const) {
    const x = bx + side * ex;
    drawEye(p, EYE[expr], x, ey, u, side, o.lookX, o.lookY, o.lid);
    const by = ey - (18 + BROW[expr]) * u;
    if (expr === "shock" || expr === "wide" || expr === "excited")
      p.arc(x, by, 9 * u, 3.5 * u, 200, 340, 3.6 * u);
    else p.stroke([[x - 8 * u, by + 2 * u], [x + 8 * u, by]], 3.2 * u);
  }
  // muzzle / nose
  if (muzzleCol) {
    p.ell(cx + 4 * u, cy + 14 * u, 16 * u, 11 * u, muzzleCol, 0);
    p.ell(cx + 4 * u, cy + 11 * u, 5 * u, 3.5 * u, INK, 0);
  } else {
    p.ell(cx + 4 * u, cy + 12 * u, 4.5 * u, 3.5 * u, INK, 0);
  }
  drawMouth(p, expr, cx + 5 * u, cy + 24 * u, u, o.mouth);
  if (hasGlasses) {
    for (const side of [-1, 1] as const) {
      const x = bx + side * ex;
      p.ell(x, ey, 14 * u, 13 * u, null, 3.2 * u);
    }
    p.stroke([[bx - ex + 14 * u, ey], [bx + ex - 14 * u, ey]], 3 * u);
  }
};

export function drawCreature(p: Pen, id: CreatureId, o: CreatureOpts): void {
  p.ol = 12;
  const light = o.light, seed = o.seed;
  const lean = o.lean;
  // recline layout: head upper-left, hips lower-right, feet bottom-right; lean tilts the whole figure a touch
  const HX = 230, HY = 310, HW = 210; // head centre / width
  const BX = 330, BY = 620, BRX = 145, BRY = 195; // body centre / radii
  p.rot = [rad(lean * 0.35), 300, 640];

  if (id === "F") {
    // kirpi — quills first (behind), then body, limbs, head
    const quill = shade("#c47a3a", 0.85);
    for (let i = 0; i < 14; i++) {
      const t = -0.15 + (i / 13) * 1.35;
      const a = rad(-20 - t * 110);
      const ox = BX + 30 + Math.cos(a + Math.PI) * 40, oy = BY - 120 + Math.sin(a + Math.PI) * 30;
      const len = 70 + rnd(seed, i) * 55;
      const ex = ox + Math.cos(a) * len, ey = oy + Math.sin(a) * len;
      p.line([[ox, oy], [(ox + ex) / 2, (oy + ey) / 2 - 6], [ex, ey]], quill, 16 - (i % 3) * 2);
    }
    limb(p, BX - 40, BY + 40, 40 + o.armL, 130, 34, "#e8a060", "paw");
    limb(p, BX + 50, BY + 20, 40 + o.armR, 135, 34, "#e8a060", "paw");
    limb(p, BX - 30, BY + 150, 10, 120, 36, "#e8a060", "paw");
    limb(p, BX + 55, BY + 155, -8, 115, 36, "#e8a060", "paw");
    bodyBlob(p, BX, BY, BRX, BRY, "#e8a060", light, 2, seed);
    p.ell(BX - 10, BY + 40, 70, 90, "#f5c9a0", 0); // belly
    // head
    const hp = ellPts(HX, HY, HW / 2, HW * 0.47);
    p.shadedFill(hp, "#e8a060", shade("#e8a060", 0.6), light, HW / 2);
    p.poly(hp, null, 12);
    // cream muzzle
    p.ell(HX + 30, HY + 45, 55, 38, "#f5e0c0", 0);
    drawFace(p, HX, HY, HW, o, "#f5e0c0", false);
    // ear nubs in the quills
    p.ell(HX - 70, HY - 55, 22, 18, "#e8a060", 7);
    p.ell(HX + 55, HY - 65, 20, 16, "#e8a060", 7);
  } else if (id === "P") {
    // kuzu — fluffy wool cloud
    limb(p, BX - 50, BY + 30, 35 + o.armL, 115, 32, "#f0e6d8", "hoof");
    limb(p, BX + 55, BY + 15, 35 + o.armR, 120, 32, "#f0e6d8", "hoof");
    limb(p, BX - 35, BY + 160, 8, 110, 34, "#f0e6d8", "hoof");
    limb(p, BX + 60, BY + 165, -6, 105, 34, "#f0e6d8", "hoof");
    bodyBlob(p, BX, BY, BRX + 15, BRY + 10, "#f4efe6", light, 5, seed);
    // wool bumps highlight
    p.ell(BX - 40, BY - 50, 50, 40, "#fbf8f1", 0);
    // head: face wool ring + soft face
    for (let i = 0; i < 10; i++) {
      const a = (i / 10) * Math.PI * 2;
      p.ell(HX + Math.cos(a) * 88, HY + Math.sin(a) * 82, 38, 34, "#f4efe6", 6);
    }
    const fp = ellPts(HX + 8, HY + 10, 78, 72);
    p.shadedFill(fp, "#f5d7c2", shade("#f5d7c2", 0.72), light, 78);
    p.poly(fp, null, 10);
    drawFace(p, HX + 8, HY + 10, 165, o, "#f5d7c2", false);
    // floppy ears
    p.ell(HX - 95, HY + 20, 34, 55, "#e8cfc0", 8, 0, 360, -25);
    p.ell(HX + 100, HY + 25, 32, 52, "#e8cfc0", 8, 0, 360, 25);
  } else if (id === "T") {
    // uğur böceği — small, shell on the back (upper-right of body)
    limb(p, BX - 35, BY + 50, 45 + o.armL, 95, 24, "#2a2a32", "paw");
    limb(p, BX + 45, BY + 35, 45 + o.armR, 98, 24, "#2a2a32", "paw");
    limb(p, BX - 25, BY + 140, 15, 90, 26, "#2a2a32", "paw");
    limb(p, BX + 50, BY + 145, 0, 88, 26, "#2a2a32", "paw");
    // shell
    const shell = ellPts(BX + 20, BY - 10, BRX - 10, BRY - 30, 0, 360, -18);
    p.shadedFill(shell, "#d94a3d", shade("#b03028", 0.75), light, BRX);
    p.poly(shell, null, 12);
    p.clip(shell, () => {
      for (const [sx, sy, sr] of [[-40, -40, 28], [35, -55, 24], [10, 20, 30], [-55, 40, 22], [55, 30, 20]] as const)
        p.ell(BX + 20 + sx, BY - 10 + sy, sr, sr * 0.9, "#2a2a32", 0);
    });
    // head (black with white patches handled in face)
    const hp = ellPts(HX, HY, 95, 88);
    p.shadedFill(hp, "#2e2e38", "#1a1a22", light, 95);
    p.poly(hp, null, 12);
    // antennae
    p.line([[HX - 30, HY - 75], [HX - 55, HY - 130]], "#2a2a32", 8);
    p.dot(HX - 58, HY - 135, 10, "#2a2a32");
    p.line([[HX + 25, HY - 78], [HX + 48, HY - 132]], "#2a2a32", 8);
    p.dot(HX + 51, HY - 137, 10, "#2a2a32");
    drawFace(p, HX, HY, 190, o, "", false);
    // white eye patches
    p.ell(HX - 28, HY - 5, 34, 38, "#f4f0e8", 0);
    p.ell(HX + 40, HY - 5, 34, 38, "#f4f0e8", 0);
    drawFace(p, HX, HY, 190, o, "", false);
  } else {
    // kaplumbağa — shell on back, spectacles
    limb(p, BX - 45, BY + 40, 30 + o.armL, 110, 32, "#7a9a62", "paw");
    limb(p, BX + 50, BY + 25, 30 + o.armR, 115, 32, "#7a9a62", "paw");
    limb(p, BX - 35, BY + 155, 5, 115, 34, "#7a9a62", "paw");
    limb(p, BX + 58, BY + 160, -10, 110, 34, "#7a9a62", "paw");
    // shell
    const shell = ellPts(BX + 15, BY - 5, BRX + 5, BRY - 20, 0, 360, -12);
    p.shadedFill(shell, "#6b8f4e", shade("#3f5c32", 0.8), light, BRX);
    p.poly(shell, null, 13);
    p.clip(shell, () => {
      for (let i = 0; i < 5; i++)
        p.ell(BX + 15 + Math.cos(i * 1.3) * 55, BY - 5 + Math.sin(i * 1.3) * 70, 40, 34, null, 6);
      p.ell(BX + 15, BY - 5, 50, 55, null, 8);
    });
    // head
    const hp = ellPts(HX, HY, 100, 92);
    p.shadedFill(hp, "#8fb878", shade("#8fb878", 0.62), light, 100);
    p.poly(hp, null, 12);
    // grey brow tuft
    for (let i = 0; i < 5; i++)
      p.line([[HX - 50 + i * 26, HY - 78], [HX - 58 + i * 28, HY - 115]], "#c8c4bc", 10);
    drawFace(p, HX, HY, 200, o, "", true);
  }
  p.rot = null;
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
  const spike = (len: number, w: number) => {
    p.poly([[cx, cy - len], [cx + w, cy], [cx, cy + len], [cx - w, cy]], `rgba(255,246,200,${clamp(u, 0.2, 1)})`, 0);
    p.poly([[cx - len, cy], [cx, cy - w], [cx + len, cy], [cx, cy + w]], `rgba(255,246,200,${clamp(u * 0.85, 0.15, 1)})`, 0);
  };
  spike(R * 1.7, R * 0.35);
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
