// The night garden as one three.js scene: gradient sky dome, twinkling star field, moon disc + the special
// foreshadow star, the two-tone moonlight rig (one camera-relative DirectionalLight key, hemisphere fill, the
// streak's PointLight), fog, and the cast/effects integration (stage() from cast.ts). update(vid, f, camera, scene)
// is a pure function of the hand-posed X-sheet row: camera, uniforms, wind, fg windows, then the actor/fx pools.
// Returns the DOF focus point (dofAt focus, else the camera look).
import * as THREE from "three";
import { buildGarden, fgProp, loadKit, type Kit } from "./build";
import { rng, starPoint, moonTex } from "./paint";
import { LIGHTS, LOOK } from "./lights";
import { TONE, CHAR, untone } from "./shade";
import { NOINK } from "./ink";
import { Pool, Actor, Fx, stage } from "./cast";
import { FPS, V_FRAMES, camAt, dofAt, fxAt, kickAt, videoDef } from "./story";

export { loadKit };

const TAU = Math.PI * 2;

// ---------------- sky / stars ----------------
/** 150 stars on a r = 900 dome (inside the 1100 sky, inside the 1500 far plane), 22 % warm */
const starGeo = () => {
  const r = rng(90210), N = 150;
  const pos = new Float32Array(N * 3), phase = new Float32Array(N), amp = new Float32Array(N),
    base = new Float32Array(N), size = new Float32Array(N), warm = new Float32Array(N);
  for (let i = 0; i < N; i++) {
    const el = Math.asin(0.08 + 0.9 * r()), az = r() * TAU, ce = Math.cos(el);
    pos[i * 3] = Math.cos(az) * ce * 900; pos[i * 3 + 1] = Math.sin(el) * 900; pos[i * 3 + 2] = Math.sin(az) * ce * 900;
    phase[i] = r() * TAU; amp[i] = 0.12 + r() * 0.3; base[i] = 0.4 + r() * 0.5;
    size[i] = 1.7 + 2.6 * r() * r(); warm[i] = r();
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute("position", new THREE.BufferAttribute(pos, 3));
  g.setAttribute("aPhase", new THREE.BufferAttribute(phase, 1));
  g.setAttribute("aAmp", new THREE.BufferAttribute(amp, 1));
  g.setAttribute("aBase", new THREE.BufferAttribute(base, 1));
  g.setAttribute("aSize", new THREE.BufferAttribute(size, 1));
  g.setAttribute("aWarm", new THREE.BufferAttribute(warm, 1));
  return g;
};
const STAR_VERT = /* glsl */ `
attribute float aPhase; attribute float aAmp; attribute float aBase; attribute float aSize; attribute float aWarm;
uniform float uT;
varying vec3 vC; varying float vA;
void main() {
  vA = max(aBase + aAmp * sin(uT * 4.3 + aPhase), 0.04);
  vC = mix(vec3(0.82, 0.88, 1.0), vec3(1.0, 0.94, 0.8), step(0.78, aWarm));
  vec4 mv = modelViewMatrix * vec4(position, 1.0);
  gl_Position = projectionMatrix * mv;
  gl_PointSize = aSize * (900.0 / max(-mv.z, 1.0));
}`;
/** round soft point (gl_PointCoord falloff), additive so a twinkle of 0 adds nothing — no black dot */
const STAR_FRAG = /* glsl */ `
varying vec3 vC; varying float vA;
void main() {
  vec2 q = gl_PointCoord - 0.5;
  float d = length(q) * 2.0;
  if (d > 1.0) discard;
  gl_FragColor = vec4(vC * ((1.0 - smoothstep(0.3, 1.0, d)) * vA), 1.0);
}`;

/** wind sway for plant groups: touches rotation.x/z only, so the authored rotation.y yaw survives */
const sway = (o: THREE.Object3D, wind: number, amp: number, t: number, phase: number) => {
  o.rotation.z = wind * amp * Math.sin(t * 3.1 + phase);
  o.rotation.x = wind * amp * 0.6 * Math.sin(t * 2.3 + phase * 1.7);
};
const FG_AMP: Record<string, number> = { bush: 0.03, flower: 0.1, grass: 0.16 };

export class World {
  root = new THREE.Group();
  private pool = new Pool();
  private actors: Actor[] = [];
  private fxs: Fx[] = [];
  private hemi: THREE.HemisphereLight;
  private moon: THREE.DirectionalLight;
  private streak: THREE.PointLight;
  private sky: THREE.Mesh;
  private skyMat: THREE.ShaderMaterial;
  private stars: THREE.Points;
  private starMat: THREE.ShaderMaterial;
  private moonSp: THREE.Sprite;
  private special: THREE.Sprite;
  private fog = new THREE.Fog("#1e2c52", 30, 320);
  private sunCache = new Map<number, THREE.Vector3>();
  private fgs: { o: THREE.Object3D; vid: number; a: number; b: number; phase: number; amp: number }[] = [];
  private builtVids = new Set<number>();
  private flowers: THREE.Group[] = [];
  private frustum = new THREE.Frustum();
  private m4 = new THREE.Matrix4();
  private v = new THREE.Vector3();
  private sph = new THREE.Sphere();
  private right = new THREE.Vector3();

  constructor(kit: Kit) {
    const R = this.root;
    // ---- sky dome: 5 colour stops by elevation (LOOK.night.sky), tone-map inverted each frame ----
    this.skyMat = new THREE.ShaderMaterial({
      uniforms: { c0: { value: new THREE.Color() }, c1: { value: new THREE.Color() }, c2: { value: new THREE.Color() },
        c3: { value: new THREE.Color() }, c4: { value: new THREE.Color() }, e: { value: new THREE.Vector4() } },
      vertexShader: "varying vec3 vP; void main(){ vP = normalize(position); gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }",
      fragmentShader: `uniform vec3 c0, c1, c2, c3, c4; uniform vec4 e; varying vec3 vP;
        void main(){ float el = asin(clamp(normalize(vP).y, -1.0, 1.0));
          vec3 c = mix(c0, c1, smoothstep(0.0, e.x, el));
          c = mix(c, c2, smoothstep(e.x, e.y, el));
          c = mix(c, c3, smoothstep(e.y, e.z, el));
          c = mix(c, c4, smoothstep(e.z, e.w, el));
          gl_FragColor = vec4(c, 1.0); }`,
      side: THREE.BackSide, depthWrite: false, fog: false,
    });
    this.sky = new THREE.Mesh(new THREE.SphereGeometry(1100, 48, 24), this.skyMat);
    this.sky.renderOrder = -1; this.sky.frustumCulled = false; this.sky.layers.set(NOINK);
    R.add(this.sky);

    // ---- star field (points; twinkle in the shader from uT) ----
    this.starMat = new THREE.ShaderMaterial({
      uniforms: { uT: { value: 0 } },
      vertexShader: STAR_VERT, fragmentShader: STAR_FRAG,
      transparent: true, depthWrite: false, blending: THREE.AdditiveBlending,
    });
    this.stars = new THREE.Points(starGeo(), this.starMat);
    this.stars.renderOrder = 1; this.stars.frustumCulled = false; this.stars.layers.set(NOINK);
    R.add(this.stars);

    // ---- moon disc + special foreshadow star (sprites, world-fixed; frustum-culled off-frame) ----
    this.moonSp = new THREE.Sprite(new THREE.SpriteMaterial({ map: moonTex(), fog: false, depthWrite: false }));
    untone("#dfe8ff", this.moonSp.material.color).multiplyScalar(1.18); // just over 1.0 -> bloom picks it up
    this.moonSp.position.set(-11, 13, -30); this.moonSp.scale.setScalar(3.0);
    this.moonSp.renderOrder = 2; this.moonSp.layers.set(NOINK);
    R.add(this.moonSp);
    this.special = new THREE.Sprite(new THREE.SpriteMaterial({
      map: starPoint(), fog: false, depthWrite: false, blending: THREE.AdditiveBlending,
    }));
    this.special.position.set(2.5, 14, -18);
    this.special.renderOrder = 3; this.special.layers.set(NOINK);
    R.add(this.special);

    // ---- light rig: one camera-relative moon key (the ONLY shadow caster), hemisphere fill, streak point ----
    const L = LIGHTS.night;
    this.hemi = new THREE.HemisphereLight(L.sky, L.ground, L.hemiI);
    this.moon = new THREE.DirectionalLight(L.sunCol, L.sunI);
    this.moon.castShadow = true;
    this.moon.shadow.mapSize.set(2048, 2048);
    this.streak = new THREE.PointLight("#d8e6ff", 0, 60, 1.7);
    R.add(this.hemi, this.moon, this.moon.target, this.streak);

    // ---- garden ----
    this.flowers = buildGarden(R, kit).flowers;
  }

  /** camera-relative moon direction, frozen per shot: the shot's mean view direction turned by az toward screen
   *  right, lifted by el (LIGHTS.night az -40, el 32 = backlight-left, cool moon key) */
  private moonDir(vid: number): THREE.Vector3 {
    let v = this.sunCache.get(vid);
    if (v) return v;
    const L = LIGHTS.night;
    let fx = 0, fz = 0;
    for (let f = 0; f < V_FRAMES; f += 3) {
      const c = camAt(vid, f), x = c.look[0] - c.pos[0], z = c.look[2] - c.pos[2], n = Math.hypot(x, z) || 1;
      fx += x / n; fz += z / n;
    }
    const n = Math.hypot(fx, fz) || 1; fx /= n; fz /= n;
    const az = THREE.MathUtils.degToRad(L.az), el = THREE.MathUtils.degToRad(L.el);
    const hx = fx * Math.cos(az) - fz * Math.sin(az), hz = fz * Math.cos(az) + fx * Math.sin(az); // right = (-fz, fx)
    v = new THREE.Vector3(hx * Math.cos(el), Math.sin(el), hz * Math.cos(el)).normalize();
    this.sunCache.set(vid, v);
    return v;
  }

  /** build this video's near-lens fg props on demand (one object per fg row, kept for the whole render) */
  private ensureFg(vid: number) {
    if (this.builtVids.has(vid)) return;
    this.builtVids.add(vid);
    videoDef(vid).fg.forEach((fg, i) => {
      const o = fgProp(fg.kind, fg.s);
      o.position.set(fg.pos[0], fg.pos[1], fg.pos[2]);
      o.rotation.y = fg.yaw;
      o.visible = false;
      this.fgs.push({ o, vid, a: fg.a, b: fg.b, phase: i * 2.399, amp: FG_AMP[fg.kind] ?? 0.1 });
      this.root.add(o);
    });
  }

  private actor(i: number) { while (this.actors.length <= i) this.actors.push(new Actor(this.root)); return this.actors[i]; }
  private fx(i: number) { while (this.fxs.length <= i) this.fxs.push(new Fx(this.root)); return this.fxs[i]; }

  update(vid: number, f: number, cam: THREE.PerspectiveCamera, scene: THREE.Scene): THREE.Vector3 {
    const L = LIGHTS.night, K = LOOK.night;
    const c = camAt(vid, f), kick = kickAt(vid, f), t = f / FPS, fxr = fxAt(vid, f);

    // ---- camera: hand-posed row + the streak-whoosh kick (jolt up, roll) ----
    cam.position.set(c.pos[0], c.pos[1] + kick * 0.015, c.pos[2]);
    cam.up.set(0, 1, 0);
    cam.lookAt(c.look[0], c.look[1], c.look[2]);
    cam.rotateZ(c.roll + kick * 0.01);
    cam.fov = c.fov; cam.near = 0.2; cam.far = 1500;
    cam.updateProjectionMatrix(); cam.updateMatrixWorld();
    cam.layers.enable(NOINK); // sky/stars/moon live on NOINK but the main render still shows them

    // ---- DOF focus (returned for the post pass) ----
    const fv = dofAt(vid, f).focus;
    const focus = new THREE.Vector3(fv ? fv[0] : c.look[0], fv ? fv[1] : c.look[1], fv ? fv[2] : c.look[2]);
    const dist = cam.position.distanceTo(focus);

    // ---- two-tone + card uniforms (LIGHTS/LOOK are the single source of truth) ----
    TONE.uLitCol.value.set(...L.lit); TONE.uShadeCol.value.set(...L.shade); TONE.uShadeLift.value.set(...L.lift);
    TONE.uLambert.value = L.lambert; TONE.uSideK.value = L.sideK; TONE.uTerm.value = L.term;
    TONE.uBounce.value.set(...K.bounce); TONE.uSat.value = K.sat;
    CHAR.uCharTint.value.set(...L.charTint); CHAR.uCharShade.value = L.charShade; CHAR.uGrad.value = L.charGrad;
    CHAR.uBodyGrad.value = L.bodyGrad; CHAR.uSideTint.value.set(...L.sideTint);

    // ---- fog (LIGHTS.night.fog, not the sky's zenith) + sky stops ----
    untone(L.fog, this.fog.color); this.fog.near = L.fogNear; this.fog.far = L.fogFar;
    scene.fog = this.fog; scene.background = null;
    const su = this.skyMat.uniforms;
    K.sky.c.forEach((h, i) => untone(h, su["c" + i].value));
    const e = K.sky.e.map((deg) => THREE.MathUtils.degToRad(deg));
    su.e.value.set(e[1], e[2], e[3], e[4]);
    this.sky.position.copy(cam.position);

    // ---- star twinkle + the special foreshadow star (scale/brightness from the X-sheet twinkle row) ----
    this.starMat.uniforms.uT.value = t;
    const tw = fxr.twinkle ?? 0;
    this.special.scale.setScalar(0.62 + 0.34 * tw);
    (this.special.material as THREE.SpriteMaterial).color.setRGB(tw * 1.05, tw * 1.1, tw * 1.25);

    // ---- light rig: sunDir frozen per shot, shadow box fitted around the focus ----
    const sunDir = this.moonDir(vid);
    this.hemi.color.set(L.sky); this.hemi.groundColor.set(L.ground); this.hemi.intensity = L.hemiI;
    this.moon.color.set(L.sunCol); this.moon.intensity = L.sunI;
    const Rr = THREE.MathUtils.clamp(dist * 1.15 + 7, 12, 95);
    this.moon.position.copy(focus).addScaledVector(sunDir, 220);
    this.moon.target.position.copy(focus);
    const sc = this.moon.shadow.camera;
    sc.left = -Rr; sc.right = Rr; sc.top = Rr; sc.bottom = -Rr; sc.near = 20; sc.far = 480;
    sc.updateProjectionMatrix();
    this.moon.shadow.bias = L.bias;
    this.moon.shadow.normalBias = L.normalBias * (Rr / 12);

    // ---- streak glow light (vid6 whoosh; the streak card itself is an Fx) ----
    const stRow = fxr.streak;
    if (stRow && stRow.on) {
      this.streak.position.set(stRow.x, stRow.y, stRow.z);
      this.streak.intensity = 50 * stRow.s;
    } else this.streak.intensity = 0;

    // ---- wind + fg windows (fg props built on demand, swayed per kind) ----
    const wind = fxr.wind ?? 0.35;
    this.ensureFg(vid);
    for (const it of this.fgs) {
      const on = it.vid === vid && f >= it.a && f < it.b;
      it.o.visible = on;
      if (on) sway(it.o, wind, it.amp, t, it.phase);
    }
    for (let i = 0; i < this.flowers.length; i++) sway(this.flowers[i], wind, 0.1, t, i * 2.399);

    // ---- cast + effects (stage contract: frame index, camInfo {pos, right, sun}) ----
    const right = this.right.setFromMatrixColumn(cam.matrixWorld, 0);
    const st = stage(vid, f, { pos: cam.position, right, sun: sunDir });
    this.frustum.setFromProjectionMatrix(this.m4.multiplyMatrices(cam.projectionMatrix, cam.matrixWorldInverse));
    let ai = 0;
    const used: Actor[] = [];
    for (const p of st.places) {
      const s = p.scale ?? 1;
      if (!this.frustum.intersectsSphere(this.sph.set(this.v.set(p.x, p.y + 1.1 * s, p.z), 3.5))) continue;
      const a = this.actor(ai++);
      const [w, h, k] = p.size ?? [300, 500, 0.5];
      a.r = this.pool.req(p.key, w, h, k, p.draw);
      a.mesh.visible = true;
      a.mesh.position.set(p.x, p.y, p.z);
      a.mesh.rotation.set(0, p.yaw ?? Math.atan2(cam.position.x - p.x, cam.position.z - p.z), p.roll ?? 0);
      a.mesh.scale.set(p.mirror ? -s : s, s, s);
      a.mesh.castShadow = L.actorShadow;
      used.push(a);
    }
    for (let i = ai; i < this.actors.length; i++) this.actors[i].mesh.visible = false;
    let fi = 0;
    const fused: Fx[] = [];
    for (const p of st.fx) {
      if (!this.frustum.intersectsSphere(this.sph.set(this.v.set(p.x, p.y, p.z), Math.max(p.w, p.h)))) continue;
      const e = this.fx(fi++);
      e.r = this.pool.req(p.key, p.cw, p.ch, 1, p.draw);
      e.use(!!p.soft);
      e.setLayer(p.flat ? NOINK : 0);
      e.tint.setRGB(1, 1, 1);
      e.mesh.visible = true;
      e.mesh.position.set(p.x, p.y, p.z);
      if (p.flat) e.mesh.rotation.set(-Math.PI / 2, 0, p.rot ?? 0);
      else { e.mesh.quaternion.copy(cam.quaternion); e.mesh.rotateZ(p.rot ?? 0); }
      e.mesh.scale.set(p.w, p.h, 1);
      fused.push(e);
    }
    for (let i = fi; i < this.fxs.length; i++) this.fxs[i].mesh.visible = false;
    this.pool.flush();
    for (const a of used) a.bind();
    for (const e of fused) e.bind();
    return focus;
  }
}
