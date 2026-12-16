// Our cast as lit flat sprites in the night garden. Each frame every character asks for a drawing (a key + a draw
// call); the pool keeps one canvas per distinct drawing so the four friends share canvases across frames with the
// same pose key. Characters are yaw-only billboards shaded by cardShade(); contact blobs sit under them on the grass.
// Effects are unlit cards (soft or cut-out). Cards, effects and blobs live on the NOINK layer so the world ink pass
// never outlines their quads. stage(vid, f, cam) is a pure X-sheet lookup — no runtime animation math.
import * as THREE from "three";
import {
  Pen, drawCreature, fxContact, fxShadow, fxSnore, fxStreak, fxTwinkle,
  type CreatureId, type CreatureOpts, type Expr,
} from "./toon";
import { FPS, charAt, fxAt, type CharPose } from "./story";
import { LIGHTS } from "./lights";
import { NOINK } from "./ink";
import { cardShade, blobMaterial, CARD_K } from "./cardshade";

// ---------------- canvas pool ----------------
type Entry = { cv: HTMLCanvasElement; tex: THREE.CanvasTexture; w: number; h: number };
export type Req = { key: string; w: number; h: number; k: number; draw: (p: Pen) => void; tex?: THREE.CanvasTexture };
const makeEntry = (w: number, h: number): Entry => {
  const cv = document.createElement("canvas");
  cv.width = w; cv.height = h;
  const tex = new THREE.CanvasTexture(cv);
  tex.colorSpace = THREE.SRGBColorSpace; tex.anisotropy = 8;
  return { cv, tex, w, h };
};
export class Pool {
  private live = new Map<string, Entry>();
  private free: Entry[] = [];
  private reqs: Req[] = [];
  req(key: string, w: number, h: number, k: number, draw: (p: Pen) => void) {
    const r: Req = { key: `${w}x${h}|${key}`, w, h, k, draw };
    this.reqs.push(r);
    return r;
  }
  flush() {
    const want = new Map<string, Req[]>();
    for (const r of this.reqs) { const l = want.get(r.key); if (l) l.push(r); else want.set(r.key, [r]); }
    for (const [key, e] of this.live) if (!want.has(key)) { this.live.delete(key); this.free.push(e); }
    for (const [key, rs] of want) {
      let e = this.live.get(key);
      if (!e) {
        const r = rs[0], i = this.free.findIndex((x) => x.w === r.w && x.h === r.h);
        e = i >= 0 ? this.free.splice(i, 1)[0] : makeEntry(r.w, r.h);
        const g = e.cv.getContext("2d")!;
        g.setTransform(1, 0, 0, 1, 0, 0); g.clearRect(0, 0, e.w, e.h); g.setTransform(r.k, 0, 0, r.k, 0, 0);
        r.draw(new Pen(g));
        e.tex.needsUpdate = true;
        this.live.set(key, e);
      }
      for (const r of rs) r.tex = e.tex;
    }
    this.reqs = [];
  }
}

// ---------------- sprite meshes ----------------
const blank = (() => { const c = document.createElement("canvas"); c.width = c.height = 2; return new THREE.CanvasTexture(c); })();
/** metres per design unit: 1000 units tall = 2.16 m reclining card */
export const SU = 0.00216;
/** body: design (0,975) ground line maps to y=0 world; visual ground ~975 in a 600x1000 canvas */
const BODY = (() => { const g = new THREE.PlaneGeometry(600 * SU, 1000 * SU); g.translate(0, (975 - 500) * SU, 0); return g; })();
const CARD = new THREE.PlaneGeometry(1, 1);

/** lit flat character: cardShade() material, receives shadows, casts its silhouette when world.ts says so */
export class Actor {
  mesh: THREE.Mesh; mat: THREE.MeshLambertMaterial; dmat: THREE.MeshDepthMaterial; r: Req | null = null;
  constructor(parent: THREE.Object3D, geo: THREE.BufferGeometry = BODY) {
    this.mat = cardShade(new THREE.MeshLambertMaterial({ map: blank, alphaTest: 0.5, side: THREE.DoubleSide }));
    this.mat.alphaToCoverage = false;
    this.dmat = new THREE.MeshDepthMaterial({ depthPacking: THREE.RGBADepthPacking, map: blank, alphaTest: 0.5, side: THREE.DoubleSide });
    this.mesh = new THREE.Mesh(geo, this.mat);
    this.mesh.customDepthMaterial = this.dmat;
    this.mesh.onBeforeRender = (r) => { const rt = r.getRenderTarget(); CARD_K.uPx.value = (rt ? rt.height : r.domElement.height) / 1080; };
    this.mesh.castShadow = false; this.mesh.receiveShadow = true; this.mesh.visible = false;
    this.mesh.rotation.order = "YXZ"; this.mesh.renderOrder = 1; this.mesh.layers.set(NOINK);
    parent.add(this.mesh);
  }
  bind() { const t = this.r?.tex; if (t) { this.mat.map = t; this.dmat.map = t; } }
}

/** unlit effect card: hard cut-out (ink drawings) or soft see-through (glow) */
export class Fx {
  mesh: THREE.Mesh; mat: THREE.MeshBasicMaterial; soft: THREE.MeshBasicMaterial; blob: THREE.MeshBasicMaterial; r: Req | null = null;
  constructor(parent: THREE.Object3D) {
    this.mat = new THREE.MeshBasicMaterial({ map: blank, alphaTest: 0.5, side: THREE.DoubleSide });
    this.mat.alphaToCoverage = false;
    this.soft = new THREE.MeshBasicMaterial({ map: blank, transparent: true, depthWrite: false, side: THREE.DoubleSide });
    this.blob = blobMaterial(blank);
    this.mesh = new THREE.Mesh(CARD, this.mat);
    this.mesh.visible = false; this.mesh.layers.set(NOINK);
    parent.add(this.mesh);
  }
  use(soft: boolean) { this.mesh.material = soft ? this.soft : this.mat; }
  setLayer(layer: number) { this.mesh.layers.set(layer); }
  get tint() { return (this.mesh.material as THREE.MeshBasicMaterial).color; }
  bind() {
    const t = this.r?.tex;
    if (!t) return;
    if (this.r!.key.includes("|blob|")) {
      if (t.generateMipmaps) { t.generateMipmaps = false; t.minFilter = THREE.LinearFilter; t.needsUpdate = true; }
      this.blob.map = t; this.mesh.material = this.blob; this.mesh.renderOrder = 0.5;
    } else { this.mat.map = t; this.soft.map = t; this.mesh.renderOrder = 0; }
  }
}

// ---------------- placements ----------------
export type Place = {
  key: string; draw: (p: Pen) => void; x: number; y: number; z: number;
  scale?: number; mirror?: boolean; yaw?: number; roll?: number; size?: [number, number, number];
};
export type FxPlace = {
  key: string; cw: number; ch: number; draw: (p: Pen) => void;
  x: number; y: number; z: number; w: number; h: number;
  flat?: boolean; rot?: number; soft?: boolean;
};
/** sun = world direction TOWARD the sun (always passed by world.ts) */
export type CamInfo = { pos: THREE.Vector3; right: THREE.Vector3; sun?: THREE.Vector3 };

export type Stage = { places: Place[]; fx: FxPlace[] };

const hh = (i: number, s = 0) => { const v = Math.sin(i * 127.1 + s * 311.7) * 43758.5453; return v - Math.floor(v); };
const q = (v: number, n = 120) => Math.round(v * n) / n;
const SUN = new THREE.Vector3(0.5, 0.75, -0.4).normalize();
const tmp = new THREE.Vector3();

/** canvas angle the sun comes FROM on an upright card facing the camera, in 45-degree steps */
const light2D = (cam: CamInfo, mirror: boolean) => {
  if (cam.sun) SUN.copy(cam.sun).normalize();
  const sx = SUN.dot(cam.right) * (mirror ? -1 : 1), sy = -SUN.y;
  return Math.round(Math.atan2(sy, sx) / (Math.PI / 4)) * (Math.PI / 4);
};

/** drawing resolution by distance: [canvas w, h, scale from the 600 x 1000 design]; sized for the 1920 x 1080 final */
const tier = (d: number): [number, number, number] =>
  d < 2.8 ? [1800, 3000, 3.0] : d < 5.5 ? [1080, 1800, 1.8] : d < 14 ? [480, 800, 0.8] : [240, 400, 0.4];

const fkey = (o: object) => JSON.stringify(o, (_k, v) => (typeof v === "number" ? q(v) : v));

const CREATURE: Record<CreatureId, { expr: Expr }> = {
  F: { expr: "neutral" }, P: { expr: "neutral" }, T: { expr: "neutral" }, D: { expr: "neutral" },
};

/** one creature drawing in the 600 x 1000 design space, sized by distance, lit from the scene's sun */
const place = (
  cam: CamInfo, id: CreatureId, pose: CharPose, x: number, y: number, z: number,
): Place => {
  const d = cam.pos.distanceTo(tmp.set(x, y + 1.0 * (pose.scale || 1), z));
  const [w, h, k] = tier(d);
  const mirror = pose.yaw < 0; // sheet yaw sign doubles as facing for the 2D light cache
  const light = light2D(cam, mirror);
  const o: CreatureOpts = {
    light, seed: id.charCodeAt(0), expr: pose.expr as Expr, lid: pose.lid, mouth: pose.mouth,
    lookX: pose.lookX, lookY: pose.lookY, lean: pose.lean, armL: pose.armL, armR: pose.armR, recline: true,
  };
  const key = `${id}|${fkey(o)}`;
  return {
    key, x, y, z, scale: pose.scale, mirror: false,
    // yaw: face the camera (billboard) with the sheet's authored tilt added
    yaw: Math.atan2(cam.pos.x - x, cam.pos.z - z) + pose.yaw,
    draw: (p) => drawCreature(p, id, o),
    size: [w, h, k],
  };
};

/** soft ground shadow under a reclining card (night preset blob colour), multiply-ish soft ellipse */
const blob = (out: Stage, x: number, y: number, z: number, sc = 1) => {
  const c = LIGHTS.night.blob;
  const hex = "#" + c.map((v) => Math.round(255 * Math.min(1, v)).toString(16).padStart(2, "0")).join("");
  out.fx.push({
    key: `blob|contact|${hex}`, cw: 128, ch: 256, draw: (p) => fxShadow(p, hex),
    x, y: y + 0.02, z, w: 0.7 * sc, h: 0.45 * sc, flat: true,
    rot: 0,
  });
};

const SNORE_POS: Record<string, [number, number, number]> = {
  // relative to Pofuduk's sheet position at the origin-ish: offset up-right of the head
};

/** everything with a face in video `vid` at frame f (pure X-sheet lookups) */
export const stage = (vid: number, f: number, cam: CamInfo): Stage => {
  const out: Stage = { places: [], fx: [] };
  const ids: CreatureId[] = ["F", "P", "T", "D"];
  for (const id of ids) {
    const pose = charAt(vid, f, id);
    // characters whose pose is fully off / invisible: sheet uses scale 0 as a cut
    if (pose.scale <= 0.001) continue;
    out.places.push(place(cam, id, pose, pose.x, pose.y, pose.z));
    blob(out, pose.x, pose.y, pose.z, pose.scale);
  }
  const fxr = fxAt(vid, f);
  // snore bubble rises from Pofuduk's mouth while the sheet has snore > 0
  if ((fxr.snore ?? 0) > 0.02) {
    const k = fxr.snore!;
    const P = charAt(vid, f, "P");
    if (P.scale > 0.001) {
      const u = (f % 30) / 30; // 1 s loop, quantised by the sheet key
      out.fx.push({
        key: `snore${q(k, 20)}${q(u, 12)}`, cw: 128, ch: 128,
        draw: (p) => fxSnore(p, k * (0.55 + 0.45 * u)),
        x: P.x + 0.35 * P.scale, y: P.y + (1.15 + 0.45 * u) * P.scale, z: P.z - 0.05,
        w: (0.28 + 0.12 * u) * P.scale * k, h: (0.28 + 0.12 * u) * P.scale * k,
        rot: 0.15 * Math.sin(u * Math.PI * 2),
      });
    }
  }
  // Işıltı streak (vid 6 whoosh): gold trail card facing camera
  const st = fxr.streak;
  if (st && st.on && st.s > 0.01) {
    out.fx.push({
      key: `streak${q(st.s, 20)}`, cw: 240, ch: 140,
      draw: (p) => fxStreak(p, st.s),
      x: st.x, y: st.y, z: st.z,
      w: 2.6 * st.s + 0.4, h: (2.6 * st.s + 0.4) * (140 / 240),
      soft: true,
      rot: -0.35,
    });
  }
  // sparkle burst on the tıng / count accents (when the sheet sets twinkle high near a character)
  const tw = fxr.twinkle ?? 0;
  if (tw > 0.85) {
    const F = charAt(vid, f, "F");
    if (F.scale > 0.001) {
      out.fx.push({
        key: `tw${q(tw, 20)}`, cw: 128, ch: 128,
        draw: (p) => fxTwinkle(p, tw),
        x: F.x + 0.55 * F.scale, y: F.y + 1.55 * F.scale, z: F.z - 0.1,
        w: 0.55 * F.scale, h: 0.55 * F.scale,
        soft: true,
      });
    }
  }
  return out;
};

export { FPS };
