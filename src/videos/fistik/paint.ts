// Hand-painted night-garden textures drawn on canvases (cached): lawn grass, leaf clusters, bark, the distant hill
// silhouette, flower heads, the star flare and the moon disc. Every colour below is an ALBEDO: paint.ts pre-divides
// the wanted on-screen night colour by LIGHTS.night.lit (shade.ts untone round-trip), so under the two-tone moonlight
// the lawn lands at #2a4f46, the leaves at #2f5544 and so on — dark blue-green, never crushed black.
import * as THREE from "three";

export const rng = (seed: number) => {
  let s = (seed * 9301 + 49297) % 233280 || 1;
  return () => { s = (s * 16807) % 2147483647; return (s - 1) / 2147483646; };
};

const cache = new Map<string, THREE.CanvasTexture>();
/** cached canvas texture; `draw` gets the 2d context plus a seeded rng (same key = same picture) */
export function ctex(name: string, w: number, h: number, draw: (g: CanvasRenderingContext2D, r: () => number) => void): THREE.CanvasTexture {
  let t = cache.get(name);
  if (!t) {
    const cv = document.createElement("canvas");
    cv.width = w; cv.height = h;
    draw(cv.getContext("2d")!, rng(name.length * 131 + name.charCodeAt(0) * 17 + w + h));
    t = new THREE.CanvasTexture(cv);
    t.colorSpace = THREE.SRGBColorSpace;
    t.anisotropy = 8;
    t.wrapS = t.wrapT = THREE.RepeatWrapping;
    cache.set(name, t);
  }
  return t;
}

type R = () => number;
type G = CanvasRenderingContext2D;
const TAU = Math.PI * 2;
const U = (r: R, a: number, b: number) => a + (b - a) * r();
const pick = <T,>(r: R, a: readonly T[]) => a[Math.floor(r() * a.length) % a.length];

/** soft elliptical blotch (radial gradient) stretched sx along x — broad tone drift, no hard edge */
const blotch = (g: G, x: number, y: number, rad: number, sx: number, rgb: string, a: number) => {
  g.save(); g.translate(x, y); g.scale(sx, 1);
  const gr = g.createRadialGradient(0, 0, 0, 0, 0, rad);
  gr.addColorStop(0, `rgba(${rgb},${a})`); gr.addColorStop(1, `rgba(${rgb},0)`);
  g.fillStyle = gr; g.fillRect(-rad, -rad, rad * 2, rad * 2);
  g.restore();
};
/** scattered mark that wraps in x and y so the tile repeats seamlessly */
const wrap2 = (W: number, H: number, x: number, y: number, rad: number, fn: (x: number, y: number) => void) => {
  for (const ox of [0, -W, W]) for (const oy of [0, -H, H]) {
    const X = x + ox, Y = y + oy;
    if (X + rad > 0 && X - rad < W && Y + rad > 0 && Y - rad < H) fn(X, Y);
  }
};

// ---------------------------------------------------------------------------------------------------------------
/** Night lawn, 1024 px = 8 m (128 texels/m). On-screen: base #2a4f46, lit tufts #3a6a58, seams #142b28.
 *  Broad soft variation first (the ref lawn drifts over ~40 px at 1080p), then blade tufts, then four soft mower
 *  seams (never black: the darkest seam is a 35 % wash over the base), then sparse moonlit dew. */
export const grassHD = () => ctex("grassHD", 1024, 1024, (g, r) => {
  const S = 1024;
  g.fillStyle = "#58735c"; g.fillRect(0, 0, S, S);
  for (let i = 0; i < 18; i++) {
    const x = U(r, 0, S), y = U(r, 0, S), rad = U(r, 110, 300), light = r() > 0.5;
    wrap2(S, S, x, y, rad * 1.4, (xx, yy) => blotch(g, xx, yy, rad * 1.4, 1.4, light ? "150,188,138" : "46,68,54", 0.3));
  }
  // mower seams: soft wide wash + a thin darker core + a faint lit lip, wavy but closing exactly on the tile edge
  g.lineCap = "round";
  for (let i = 0; i < 4; i++) {
    const y0 = U(r, 60, S - 60), amp = U(r, 5, 20), w = U(r, 5, 10), k = 1 + Math.floor(r() * 3);
    const at = (x: number) => y0 + Math.sin((x / S) * TAU * k + i) * amp;
    const path = (dy: number) => {
      g.beginPath();
      for (let x = 0; x <= S; x += 32) { const y = at(x) + dy; if (x === 0) g.moveTo(x, y); else g.lineTo(x, y); }
      g.stroke();
    };
    g.strokeStyle = "rgba(44,58,48,0.15)"; g.lineWidth = w * 3.2; path(0);
    g.strokeStyle = "rgba(34,46,40,0.34)"; g.lineWidth = w; path(0);
    g.strokeStyle = "rgba(150,180,150,0.13)"; g.lineWidth = 2.5; path(-w * 1.1);
  }
  // blade tufts: three-stroke clumps, light blades toward the tips
  g.lineWidth = 2; g.lineJoin = "round";
  for (let i = 0; i < 1500; i++) {
    const x = U(r, 0, S), y = U(r, 0, S), h = U(r, 7, 17), lean = U(r, -4, 4), light = r() < 0.38;
    wrap2(S, S, x, y, 22, (xx, yy) => {
      g.strokeStyle = light ? "rgba(152,188,142,0.45)" : "rgba(52,76,58,0.5)";
      g.beginPath();
      g.moveTo(xx - 3 + lean, yy - h); g.lineTo(xx, yy); g.lineTo(xx + 3 + lean, yy - h * 0.8);
      g.stroke();
    });
  }
  // moonlit dew: a handful of cool specks, never pure white
  for (let i = 0; i < 14; i++) {
    const x = U(r, 0, S), y = U(r, 0, S);
    wrap2(S, S, x, y, 8, (xx, yy) => {
      g.fillStyle = "rgba(206,222,255,0.5)"; g.beginPath(); g.arc(xx, yy, 2.6, 0, TAU); g.fill();
      g.fillStyle = "rgba(240,248,255,0.75)"; g.beginPath(); g.arc(xx - 0.8, yy - 0.8, 1.2, 0, TAU); g.fill();
    });
  }
});

/** Leaf clusters for bushes and tree crowns, 512 px tiled ~2 m. On-screen #2f5544 with lit #3d6852 leaves and
 *  dark seams between them (ink-outline read without waiting for the post-process ink pass). */
export const leafHD = () => ctex("leafHD", 512, 512, (g, r) => {
  const S = 512;
  g.fillStyle = "#5d795b"; g.fillRect(0, 0, S, S);
  for (let i = 0; i < 26; i++) {
    const x = U(r, 0, S), y = U(r, 0, S), rad = U(r, 60, 150), light = r() > 0.5;
    wrap2(S, S, x, y, rad * 1.3, (xx, yy) => blotch(g, xx, yy, rad * 1.3, 1.3, light ? "140,175,130" : "44,62,50", 0.32));
  }
  g.lineJoin = "round";
  for (let i = 0; i < 430; i++) {
    const x = U(r, 0, S), y = U(r, 0, S), rx = U(r, 12, 26), ry = rx * U(r, 0.45, 0.62), a = U(r, 0, TAU);
    const col = pick(r, ["#5d795b", "#688c67", "#4e6a4e", "#74966c", "#637f5e"]);
    wrap2(S, S, x, y, 32, (xx, yy) => {
      g.save(); g.translate(xx, yy); g.rotate(a);
      g.fillStyle = col; g.strokeStyle = "rgba(36,46,38,0.72)"; g.lineWidth = 2.2;
      g.beginPath(); g.ellipse(0, 0, rx, ry, 0, 0, TAU); g.fill(); g.stroke();
      g.fillStyle = "rgba(214,232,204,0.16)";
      g.beginPath(); g.ellipse(-rx * 0.25, -ry * 0.3, rx * 0.45, ry * 0.4, 0, 0, TAU); g.fill();
      g.restore();
    });
  }
  // dark gaps where the clusters part — soft, alpha-washed, never black
  for (let i = 0; i < 22; i++) {
    const x = U(r, 0, S), y = U(r, 0, S), rad = U(r, 22, 60);
    wrap2(S, S, x, y, rad, (xx, yy) => blotch(g, xx, yy, rad, 1.6, "34,44,38", 0.3));
  }
});

/** Bark, 256 x 512 (one tile around the trunk): vertical grooves with lit ridges, on-screen #53413a. */
export const barkHD = () => ctex("barkHD", 256, 512, (g, r) => {
  const W = 256, H = 512;
  g.fillStyle = "#7d6754"; g.fillRect(0, 0, W, H);
  for (let i = 0; i < 30; i++) {
    const x = U(r, 0, W), y = U(r, 0, H), rad = U(r, 30, 90), light = r() > 0.55;
    wrap2(W, H, x, y, rad, (xx, yy) => blotch(g, xx, yy, rad, 0.7, light ? "190,168,140" : "70,54,42", 0.22));
  }
  g.lineCap = "round";
  for (let i = 0; i < 26; i++) {
    const x0 = U(r, 0, W), w = U(r, 3, 7), sway = U(r, -14, 14), phase = U(r, 0, TAU);
    const at = (y: number) => x0 + Math.sin((y / H) * TAU + phase) * sway;
    const path = (dx: number) => {
      g.beginPath();
      for (let y = 0; y <= H; y += 32) { const x = at(y) + dx; if (y === 0) g.moveTo(x, y); else g.lineTo(x, y); }
      g.stroke();
    };
    for (const ox of [0, -W, W]) {
      g.save(); g.translate(ox, 0);
      g.strokeStyle = "rgba(58,44,34,0.5)"; g.lineWidth = w; path(0);
      g.strokeStyle = "rgba(206,186,156,0.22)"; g.lineWidth = Math.max(1.5, w * 0.4); path(-w * 0.85);
      g.restore();
    }
  }
  g.lineCap = "butt";
  for (let i = 0; i < 40; i++) { // short horizontal breaks so the grooves do not read as pinstripes
    const x = U(r, 0, W), y = U(r, 0, H), w = U(r, 8, 26);
    g.strokeStyle = "rgba(52,40,32,0.35)"; g.lineWidth = U(r, 2, 4);
    g.beginPath(); g.moveTo(x, y); g.lineTo(x + w, y + U(r, -4, 4)); g.stroke();
  }
});

/** Distant hill / treeline band, 1024 x 512, v = 1 along the ridge so the painted treeline rides the silhouette.
 *  On-screen #24405e (cool, already half-way into the fog colour #2a3a6a). */
export const hillTex = () => ctex("hillTex", 1024, 512, (g, r) => {
  const W = 1024, H = 512;
  const gr = g.createLinearGradient(0, H, 0, 0);
  gr.addColorStop(0, "#48586a"); gr.addColorStop(0.55, "#53646f"); gr.addColorStop(1, "#5d7080");
  g.fillStyle = gr; g.fillRect(0, 0, W, H);
  for (let i = 0; i < 40; i++) {
    const x = U(r, 0, W), y = U(r, 0, H), rad = U(r, 60, 200), light = r() > 0.6;
    wrap2(W, H, x, y, rad, (xx, yy) => blotch(g, xx, yy, rad, 1.5, light ? "150,172,196" : "40,54,74", 0.22));
  }
  // treeline: soft dark bumps hanging just under the ridge (v = 1)
  for (let i = 0; i < 90; i++) {
    const x = U(r, 0, W), rad = U(r, 26, 70), y = H - U(r, 8, 70);
    wrap2(W, H, x, y, rad, (xx, yy) => blotch(g, xx, yy, rad, 1.1, "34,46,64", 0.5));
  }
  for (let i = 0; i < 60; i++) { // pale gaps and a few far lights / clearings
    const x = U(r, 0, W), y = U(r, 0, H * 0.9), rad = U(r, 10, 34);
    wrap2(W, H, x, y, rad, (xx, yy) => blotch(g, xx, yy, rad, 1.3, "168,188,214", 0.18));
  }
});

/** One flower head + stem on transparent canvas, 128 x 192 (2:3). Five variants, moonlit pastels that stay clean
 *  under LIGHTS.night.lit (petal albedo saturates at white, which is why the targets sit a stop under pure white). */
export const flowerTex = (i: number) => ctex("flower" + (i % 5), 128, 192, (g, r) => {
  const W = 128, H = 192, cx = 64;
  const petal = ["#e6e0f6", "#f6f0a0", "#f6c2d4", "#d8e8ff", "#f7d0a0"][i % 5];
  const edge = ["#8e86b4", "#b6a44a", "#c07a96", "#8fa8cc", "#c08f62"][i % 5];
  // stem + two leaves (drawn first so the head overlaps them)
  g.lineCap = "round";
  const stem = (dx: number) => {
    g.beginPath(); g.moveTo(cx + dx * 0.3, H - 4);
    g.quadraticCurveTo(cx + dx, H * 0.6, cx + dx * 0.4, 78 + Math.abs(dx)); g.stroke();
  };
  g.strokeStyle = "rgba(30,44,34,0.85)"; g.lineWidth = 11; stem(0);
  g.strokeStyle = "#5e8a5c"; g.lineWidth = 7; stem(0);
  for (const s of [-1, 1]) {
    g.save(); g.translate(cx + s * 4, H * 0.72); g.rotate(s * 0.75);
    g.fillStyle = "rgba(30,44,34,0.85)"; g.beginPath(); g.ellipse(0, 0, 30, 13, 0, 0, TAU); g.fill();
    g.fillStyle = "#5e8a5c"; g.beginPath(); g.ellipse(0, 0, 26, 10, 0, 0, TAU); g.fill();
    g.restore();
  }
  // petals
  const n = 6;
  for (let k = 0; k < n; k++) {
    const a = (k / n) * TAU + 0.3, px = cx + Math.cos(a) * 26, py = 66 + Math.sin(a) * 26;
    g.save(); g.translate(px, py); g.rotate(a);
    g.fillStyle = petal; g.strokeStyle = edge; g.lineWidth = 3;
    g.beginPath(); g.ellipse(0, 0, 22, 15, 0, 0, TAU); g.fill(); g.stroke();
    g.fillStyle = "rgba(255,255,255,0.35)";
    g.beginPath(); g.ellipse(-4, -4, 10, 6, 0, 0, TAU); g.fill();
    g.restore();
  }
  g.fillStyle = "#f6d97a"; g.strokeStyle = "#a8842e"; g.lineWidth = 3;
  g.beginPath(); g.arc(cx, 66, 15, 0, TAU); g.fill(); g.stroke();
  g.fillStyle = "rgba(120,88,30,0.7)";
  for (let k = 0; k < 7; k++) {
    const a = U(r, 0, TAU), rr = U(r, 3, 10);
    g.beginPath(); g.arc(cx + Math.cos(a) * rr, 66 + Math.sin(a) * rr, 1.8, 0, TAU); g.fill();
  }
});

/** Soft star point with a small four-point flare, 96 px. */
export const starPoint = () => ctex("starPoint", 96, 96, (g) => {
  const C = 48;
  const core = g.createRadialGradient(C, C, 0, C, C, 44);
  core.addColorStop(0, "rgba(255,255,255,1)");
  core.addColorStop(0.22, "rgba(232,240,255,0.85)");
  core.addColorStop(0.55, "rgba(190,210,255,0.22)");
  core.addColorStop(1, "rgba(170,195,255,0)");
  g.fillStyle = core; g.fillRect(0, 0, 96, 96);
  g.globalCompositeOperation = "lighter";
  for (const [w, len] of [[4.5, 46], [4.5, 46]] as const) {
    const hx = g.createLinearGradient(C - len, C, C + len, C);
    hx.addColorStop(0, "rgba(200,220,255,0)"); hx.addColorStop(0.5, "rgba(255,255,255,0.75)"); hx.addColorStop(1, "rgba(200,220,255,0)");
    g.fillStyle = hx; g.fillRect(C - len, C - w / 2, len * 2, w);
    const vy = g.createLinearGradient(C, C - len, C, C + len);
    vy.addColorStop(0, "rgba(200,220,255,0)"); vy.addColorStop(0.5, "rgba(255,255,255,0.6)"); vy.addColorStop(1, "rgba(200,220,255,0)");
    g.fillStyle = vy; g.fillRect(C - w / 2, C - len, w, len * 2);
  }
  g.globalCompositeOperation = "source-over";
});

/** Moon: pale disc #dfe8ff with a soft limb, faint maria and a thin halo. The sprite colour (world.ts) carries the
 *  untone(#dfe8ff) x 1.18 linear boost that pushes it just over 1.0 for the bloom pass. */
export const moonTex = () => ctex("moonTex", 256, 256, (g) => {
  const C = 128;
  const halo = g.createRadialGradient(C, C, 70, C, C, 126);
  halo.addColorStop(0, "rgba(214,226,255,0.30)"); halo.addColorStop(0.45, "rgba(200,214,255,0.10)"); halo.addColorStop(1, "rgba(190,206,255,0)");
  g.fillStyle = halo; g.fillRect(0, 0, 256, 256);
  const disc = g.createRadialGradient(C - 10, C - 12, 10, C, C, 88);
  disc.addColorStop(0, "rgba(255,255,255,1)");
  disc.addColorStop(0.7, "rgba(240,246,255,1)");
  disc.addColorStop(0.9, "rgba(223,232,255,0.98)");
  disc.addColorStop(1, "rgba(223,232,255,0)");
  g.fillStyle = disc; g.beginPath(); g.arc(C, C, 88, 0, TAU); g.fill();
  g.save(); g.beginPath(); g.arc(C, C, 84, 0, TAU); g.clip();
  const maria: [number, number, number, number][] = [
    [96, 108, 26, 20], [150, 132, 20, 16], [120, 156, 16, 13], [156, 96, 14, 12], [86, 142, 12, 10],
  ];
  for (const [x, y, rx, ry] of maria) {
    const gr = g.createRadialGradient(x, y, 0, x, y, rx);
    gr.addColorStop(0, "rgba(176,192,232,0.5)"); gr.addColorStop(1, "rgba(176,192,232,0)");
    g.fillStyle = gr; g.beginPath(); g.ellipse(x, y, rx, ry, 0, 0, TAU); g.fill();
  }
  const lit = g.createRadialGradient(C - 34, C - 40, 4, C - 34, C - 40, 76);
  lit.addColorStop(0, "rgba(255,255,255,0.55)"); lit.addColorStop(1, "rgba(255,255,255,0)");
  g.fillStyle = lit; g.fillRect(0, 0, 256, 256);
  g.restore();
});
