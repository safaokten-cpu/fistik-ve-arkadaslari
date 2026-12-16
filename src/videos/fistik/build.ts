// Night-garden scenery for Fıstık ve Arkadaşları: lawn, lobed bushes, trees, the distant hill silhouette, garden
// flowers and the near-lens foreground props (CAM's `fg` rows). Everything is built from shared cached geometry and
// two-tone materials (shade.ts); no external assets, so loadKit() resolves an empty Kit.
//
// ART TRICK — fake card normal: the moon key sits BEHIND the scene (LIGHTS.night az -40 = backlight, el 32), so a
// true geometric normal would turn every camera-facing card (flower/tuft planes, hill strip) into shade. All card
// surfaces therefore carry one fixed normal (-0.5, 0.85, 0.16) toward the lens-side of the moon: the front plane
// reads lit like a painted card, while a crossed second plane rotates into real shade (form without a second light).
// Spheres (bush/tree lobes) keep true normals; the two-tone term models them naturally.
import * as THREE from "three";
import { rng, ctex, grassHD, leafHD, barkHD, hillTex, flowerTex } from "./paint";
import { twoTone } from "./shade";

export type Kit = Record<string, THREE.Object3D>;

const TAU = Math.PI * 2;
const U = (r: () => number, a: number, b: number) => a + (b - a) * r();

// ---------------- shared materials (lazy, cached) ----------------
const mats = new Map<string, THREE.MeshLambertMaterial>();
const lam = (key: string, make: () => THREE.MeshLambertMaterialParameters) => {
  let m = mats.get(key);
  if (!m) { m = twoTone(new THREE.MeshLambertMaterial(make())); mats.set(key, m); }
  return m;
};
const grassMat = () => lam("grass", () => { const t = grassHD(); t.repeat.set(20, 20); return { map: t }; });
const leafMat = () => lam("leaf", () => { const t = leafHD(); t.repeat.set(2, 1); return { map: t }; });
const barkMat = () => lam("bark", () => { const t = barkHD(); t.repeat.set(1, 1); return { map: t }; });
const hillMat = () => lam("hill", () => ({ map: hillTex(), side: THREE.DoubleSide }));
const flowerMat = (i: number) => lam("flower" + i, () => ({ map: flowerTex(i), side: THREE.DoubleSide, alphaTest: 0.4 }));
const tuftMat = () => lam("tuft", () => ({ map: tuftTex(), side: THREE.DoubleSide, alphaTest: 0.4 }));

/** grass tuft card, 192 x 160 (width = h x 1.2): ~64 tapered blades, dark under-stroke, base->tip gradient.
 *  Rooted at the canvas bottom (v = 0 = card bottom after flipY), tips up; transparent elsewhere for alphaTest. */
const tuftTex = () => ctex("grassTuft", 192, 160, (g, r) => {
  g.clearRect(0, 0, 192, 160);
  g.lineCap = "round";
  for (let i = 0; i < 64; i++) {
    const x0 = U(r, 6, 186), lean = U(r, -30, 30), h = U(r, 40, 145), w = U(r, 2.2, 5.6);
    const x1 = x0 + lean, y0 = 159, y1 = y0 - h, cx = x0 + lean * 0.3, cy = y0 - h * 0.55;
    g.strokeStyle = "#424d40"; g.lineWidth = w + 2.4;
    g.beginPath(); g.moveTo(x0, y0); g.quadraticCurveTo(cx, cy, x1, y1); g.stroke();
    const gr = g.createLinearGradient(x0, y0, x1, y1);
    gr.addColorStop(0, "#424d40"); gr.addColorStop(0.5, "#5e7c60"); gr.addColorStop(1, "#668e6c");
    g.strokeStyle = gr; g.lineWidth = w;
    g.beginPath(); g.moveTo(x0, y0); g.quadraticCurveTo(cx, cy, x1, y1); g.stroke();
  }
});

// ---------------- shared geometry (cached) ----------------
const geos = new Map<string, THREE.BufferGeometry>();
const geo = (key: string, make: () => THREE.BufferGeometry) => {
  let g = geos.get(key);
  if (!g) { g = make(); geos.set(key, g); }
  return g;
};
/** art-trick normal shared by every card surface (see header) */
const CARD_N = new THREE.Vector3(-0.5, 0.85, 0.16).normalize();
/** unit card, base at y = 0, fake normal baked in (scale/rotate per use) */
const cardGeo = () => geo("card", () => {
  const g = new THREE.PlaneGeometry(1, 1).translate(0, 0.5, 0);
  const n = g.attributes.normal as THREE.BufferAttribute;
  for (let i = 0; i < n.count; i++) n.setXYZ(i, CARD_N.x, CARD_N.y, CARD_N.z);
  return g;
});
const lobeGeo = () => geo("lobe", () => new THREE.SphereGeometry(1, 18, 12));
const trunkGeo = () => geo("trunk", () => new THREE.CylinderGeometry(0.62, 1, 1, 10, 1, true).translate(0, 0.5, 0));

// ---------------- distant hill strip ----------------
const HILL_W = 170, HILL_H = 13, HILL_N = 90, HILL_Z = -48;
const hillTop = (x: number) =>
  HILL_H * (0.84 + 0.11 * Math.sin(x * 0.085) + 0.05 * Math.sin(x * 0.033 + 1.7) + 0.03 * Math.sin(x * 0.21 + 0.4));
/** wavy silhouette strip in local space (y 0..top), ridge samples v = 0 so hillTex's painted treeline rides it */
const hillGeo = () => geo("hill", () => {
  const g = new THREE.BufferGeometry();
  const pos: number[] = [], uv: number[] = [], nor: number[] = [], idx: number[] = [];
  for (let i = 0; i <= HILL_N; i++) {
    const x = -HILL_W / 2 + (HILL_W * i) / HILL_N, y = hillTop(x);
    pos.push(x, 0, 0, x, y, 0);                    // base first, ridge second
    uv.push((x + 85) / 60, 1, (x + 85) / 60, 0);   // 60 m per tile, repeat; ridge v = 0
    nor.push(CARD_N.x, CARD_N.y, CARD_N.z, CARD_N.x, CARD_N.y, CARD_N.z);
  }
  for (let i = 0; i < HILL_N; i++) {
    const a = i * 2;
    idx.push(a, a + 2, a + 3, a, a + 3, a + 1);     // CCW seen from +z (the lens side)
  }
  g.setAttribute("position", new THREE.Float32BufferAttribute(pos, 3));
  g.setAttribute("uv", new THREE.Float32BufferAttribute(uv, 2));
  g.setAttribute("normal", new THREE.Float32BufferAttribute(nor, 3));
  g.setIndex(idx);
  return g;
});

// ---------------- plants ----------------
/** clustered lobes, base at y = 0, total height ~h (sunk bottom lobes give a grounded silhouette) */
const makeBush = (h: number, seed: number): THREE.Group => {
  const r = rng(seed), g = new THREE.Group(), leaf = leafMat(), lobe = lobeGeo();
  const put = (x: number, y: number, z: number, rad: number, sy = 1) => {
    const m = new THREE.Mesh(lobe, leaf);
    m.position.set(x, y, z); m.scale.set(rad, rad * sy, rad); m.rotation.y = r() * TAU;
    m.castShadow = true; m.receiveShadow = true;
    g.add(m);
  };
  put(0, 0.44 * h, 0, 0.48 * h, 0.92);
  const a0 = r() * TAU;
  for (let i = 0; i < 5; i++) {
    const a = a0 + (i * TAU) / 5 + U(r, -0.35, 0.35), d = U(r, 0.3, 0.44) * h;
    put(Math.cos(a) * d, U(r, 0.24, 0.36) * h, Math.sin(a) * d, U(r, 0.28, 0.38) * h);
  }
  put(U(r, -0.05, 0.05) * h, 0.7 * h, U(r, -0.05, 0.05) * h, U(r, 0.24, 0.3) * h);
  return g;
};
/** tapered trunk + crown lobes, base at y = 0, total height ~h */
const makeTree = (h: number, seed: number): THREE.Group => {
  const r = rng(seed), g = new THREE.Group(), leaf = leafMat(), lobe = lobeGeo();
  const put = (x: number, y: number, z: number, rad: number, sy = 1) => {
    const m = new THREE.Mesh(lobe, leaf);
    m.position.set(x, y, z); m.scale.set(rad, rad * sy, rad); m.rotation.y = r() * TAU;
    m.castShadow = true; m.receiveShadow = true;
    g.add(m);
  };
  const trunk = new THREE.Mesh(trunkGeo(), barkMat());
  trunk.scale.set(0.045 * h, 0.42 * h, 0.045 * h);
  trunk.castShadow = true; trunk.receiveShadow = true;
  g.add(trunk);
  put(0, 0.6 * h, 0, 0.24 * h, 1.15);
  const a0 = r() * TAU;
  for (let i = 0; i < 4; i++) {
    const a = a0 + (i * TAU) / 4 + U(r, -0.3, 0.3), d = U(r, 0.12, 0.2) * h;
    put(Math.cos(a) * d, U(r, 0.5, 0.62) * h, Math.sin(a) * d, U(r, 0.14, 0.2) * h);
  }
  put(U(r, -0.03, 0.03) * h, 0.8 * h, U(r, -0.03, 0.03) * h, U(r, 0.13, 0.17) * h, 1.2);
  return g;
};
/** two crossed head cards (0 / 90 deg), base at y = 0, height h, width h x 0.667 (texture is 128 x 192) */
const makeFlower = (h: number, seed: number): THREE.Group => {
  const r = rng(seed), g = new THREE.Group(), mat = flowerMat(Math.floor(r() * 5)), w = h * 0.667;
  for (const ry of [0, Math.PI / 2]) {
    const m = new THREE.Mesh(cardGeo(), mat);
    m.scale.set(w, h, 1); m.rotation.y = ry;
    m.castShadow = true; m.receiveShadow = true;
    g.add(m);
  }
  return g;
};
/** three crossed tuft cards at 0 / 120 / 240 deg (+-0.15 rad jitter), base at y = 0, height h, width h x 1.2 */
const makeTuft = (h: number, seed: number): THREE.Group => {
  const r = rng(seed), g = new THREE.Group(), mat = tuftMat(), w = h * 1.2;
  for (const base of [0, (Math.PI * 2) / 3, (Math.PI * 4) / 3]) {
    const m = new THREE.Mesh(cardGeo(), mat);
    m.scale.set(w, h, 1); m.rotation.y = base + U(r, -0.15, 0.15);
    m.castShadow = true; m.receiveShadow = true;
    g.add(m);
  }
  return g;
};

// ---------------- layout ----------------
/** bush [x, z, h]: ringed behind and beside the cast's standing area */
const BUSHES: [number, number, number][] = [
  [-4.6, -3.0, 1.15], [4.2, -2.6, 1.0], [-6.8, -5.6, 1.35], [6.6, -5.0, 1.25],
  [-3.6, -6.6, 0.95], [3.6, -7.2, 1.1], [-9.0, -2.4, 1.4], [8.8, -6.2, 1.5],
];
/** trees [x, z, h]: a broken canopy line in front of the hill strip */
const TREES: [number, number, number][] = [
  [-13, -11, 5.2], [-6.5, -14, 6.0], [0.5, -13, 5.6], [7, -14.5, 6.4], [13.5, -10.5, 5.0], [-17, -7.5, 4.6],
];
/** cast ground marks (F, P, T, D): flowers keep 1.3 m clear of each */
const CAST: [number, number][] = [[-1.3, 0.2], [0.1, 0.45], [1.35, 0.15], [-2.45, -0.55]];

export type Garden = {
  ground: THREE.Mesh; bushes: THREE.Group[]; trees: THREE.Group[]; hill: THREE.Mesh; flowers: THREE.Group[];
};

/** the whole garden, added under `root` (kit is unused here: this project ships no external models) */
export const buildGarden = (root: THREE.Object3D, kit: Kit): Garden => {
  const ground = new THREE.Mesh(new THREE.PlaneGeometry(160, 160).rotateX(-Math.PI / 2), grassMat());
  ground.receiveShadow = true;
  root.add(ground);

  const bushes = BUSHES.map(([x, z, h], i) => {
    const o = makeBush(h, 101 + i * 37);
    o.position.set(x, 0, z); root.add(o); return o;
  });
  const trees = TREES.map(([x, z, h], i) => {
    const o = makeTree(h, 501 + i * 53);
    o.position.set(x, 0, z); root.add(o); return o;
  });

  const hill = new THREE.Mesh(hillGeo(), hillMat());
  hill.position.z = HILL_Z;
  root.add(hill);

  // 18 flowers: seeded rejection sampling — never at the lens (z <= 2.8), never on the standing area, 1.3 m off
  // every cast mark; deterministic from seed 4711 (guard caps the loop)
  const r = rng(4711);
  const flowers: THREE.Group[] = [];
  let guard = 0;
  while (flowers.length < 18 && guard++ < 400) {
    const rad = 1.7 + r() * 2.3, a = r() * TAU;
    const x = Math.cos(a) * rad, z = Math.sin(a) * rad;
    if (z > 2.8) continue;
    if (z > -1.2 && x > -3.3 && x < 2.3) continue;
    if (CAST.some(([cx, cz]) => Math.hypot(x - cx, z - cz) < 1.3)) continue;
    const o = makeFlower(0.30 + r() * 0.22, 7000 + Math.floor(r() * 100000));
    o.position.set(x, 0, z);
    o.rotation.y = U(r, -0.55, 0.55);
    root.add(o);
    flowers.push(o);
  }
  return { ground, bushes, trees, hill, flowers };
};

// ---------------- near-lens foreground (CAM's fg rows) ----------------
let fgN = 0;
/** one fg prop: base at y = 0, height h (fg.pos = [x, 0, z], fg.yaw on rotation.y). No cast shadows (they would
 *  slam the ground right at the lens); world.ts toggles visibility from the fg row window and sways it. */
export const fgProp = (kind: "bush" | "flower" | "grass", h: number): THREE.Object3D => {
  const seed = 9001 + fgN++ * 137;
  const o = kind === "bush" ? makeBush(h, seed) : kind === "flower" ? makeFlower(h, seed) : makeTuft(h, seed);
  o.traverse((c) => { const m = c as THREE.Mesh; if (m.isMesh) { m.castShadow = false; m.receiveShadow = true; } });
  return o;
};

// ---------------- kit ----------------
let kitP: Promise<Kit> | null = null;
/** no GLB/kenney assets in this project: resolves {} (kept so the world.ts loadKit contract stands) */
export const loadKit = () => (kitP ??= Promise.resolve({}));
