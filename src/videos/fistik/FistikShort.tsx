// Fıstık ve Arkadaşları — one video (150 frames @ 30 fps, 1920×1080). Post chain (look-match pass):
//   InkPass (world ink lines, own pass) -> lens blur pre + main (thin-lens DOF per frame from dofAt) ->
//   [bloom (emissive only) + NEUTRAL tone mapping + colour grade] (one merged EffectPass), MSAA 4.
// Ink runs before the DOF so lines blur with what they belong to; bloom after the DOF so glows defocus with their
// source; the grade is display-referred, so it comes after tone mapping. Every pixel-sized parameter is specified
// at 1920×1080 and scaled with the output size, so stills at --scale 0.5 match the final.
import React, { useEffect, useMemo, useState } from "react";
import * as THREE from "three";
import { AbsoluteFill, Audio, continueRender, delayRender, getInputProps, staticFile, useCurrentFrame } from "remotion";
import { ThreeCanvas } from "@remotion/three";
import { useThree } from "@react-three/fiber";
import { EffectComposer } from "@react-three/postprocessing";
import { BlendFunction, BloomEffect, ToneMappingEffect, ToneMappingMode } from "postprocessing";
import { World, loadKit } from "./world";
import { InkPass, noInkFallback } from "./ink";
import { LensBlur, GrainEffect } from "./lensblur";
import { GradeEffect, GRADES, GRADE_STRENGTH, gradeFor } from "./grade";
import { Kit } from "./build";
import { V_FRAMES, dofAt, videoDef } from "./story";

export const VIDEO_FRAMES = V_FRAMES;
export type FistikProps = { vid: number };

/** A/B switches for test stills only (Remotion inputProps `{ post: { ink: false, ... } }`); everything is on by default.
 *  `off: true` skips EffectComposer entirely (raw scene); `ms` overrides EffectComposer multisampling. */
type PostToggles = {
  ink: boolean; lens: boolean; pre: boolean; bloom: boolean; grade: boolean; grain: boolean;
  off: boolean; ms: number;
};
const toggles = (): PostToggles => ({
  ink: true, lens: true, pre: true, bloom: true, grade: true, grain: false, off: false, ms: 4,
  ...((getInputProps() as { post?: Partial<PostToggles> }).post ?? {}),
});

/** Bloom for emissive sources only. MIP chain starts at half of 1080 height so the glow keeps the same size
 *  relative to the frame at 0.5 and 1.0 scale. ADD blend: HDR-safe. */
const makeBloom = () => {
  const b = new BloomEffect({
    blendFunction: BlendFunction.ADD, intensity: 0.5, luminanceThreshold: 1.0,
    luminanceSmoothing: 0.2, mipmapBlur: true, levels: 6, radius: 0.6,
  });
  const mip = b.mipmapBlurPass;
  const setSize = mip.setSize.bind(mip);
  mip.setSize = (w: number, h: number) => setSize(Math.round((1920 * w) / Math.max(h, 1)), 1920);
  return b;
};

const fwd = new THREE.Vector3(), fpt = new THREE.Vector3();

/** Hold the still/video until the first R3F advance after mount has run (EffectComposer builds in useEffect). */
const FirstFrameHold: React.FC = () => {
  const { advance } = useThree();
  const [handle] = useState(() => delayRender("fistik first frame"));
  useEffect(() => {
    const id = requestAnimationFrame(() => {
      advance(performance.now());
      continueRender(handle);
    });
    return () => cancelAnimationFrame(id);
  }, [advance, handle]);
  return null;
};

const useKit = () => {
  const [kit, setKit] = useState<Kit | null>(null);
  const [handle] = useState(() => delayRender("fistik kit"));
  useEffect(() => { loadKit().then((k) => { setKit(k); continueRender(handle); }); }, [handle]);
  return kit;
};

const Inner: React.FC<{ vid: number; kit: Kit }> = ({ vid, kit }) => {
  const f = useCurrentFrame();
  const { camera, scene } = useThree();
  const world = useMemo(() => new World(kit), [kit]);
  const target = useMemo(() => new THREE.Vector3(), []);
  const on = useMemo(toggles, []);
  const fx = useMemo(() => ({
    ink: new InkPass(scene, camera as THREE.PerspectiveCamera),
    lens: new LensBlur({ maxCoC: 24, nearScale: 1.2 }),
    bloom: makeBloom(),
    tone: new ToneMappingEffect({ mode: ToneMappingMode.NEUTRAL }),
    grade: new GradeEffect(GRADES.night, GRADE_STRENGTH.night),
    grain: new GrainEffect({ amount: 0.025, cellPx: 1.5 }),
  }), [camera, scene]);
  useEffect(() => () => fx.ink.dispose(), [fx]);
  const post = useMemo(() => (
    on.off ? null : (
      <EffectComposer multisampling={on.ms}>
        {on.ink ? <primitive object={fx.ink} dispose={null} /> : null}
        {on.lens && on.pre ? <primitive object={fx.lens.pre} dispose={null} /> : null}
        {on.lens ? <primitive object={fx.lens.main} dispose={null} /> : null}
        {on.bloom ? <primitive object={fx.bloom} dispose={null} /> : null}
        <primitive object={fx.tone} dispose={null} />
        {on.grade ? <primitive object={fx.grade} dispose={null} /> : null}
        {on.grain ? <primitive object={fx.grain} dispose={null} /> : null}
      </EffectComposer>
    )
  ), [fx, on]);
  const cam = camera as THREE.PerspectiveCamera;
  target.copy(world.update(vid, f, cam, scene));
  noInkFallback(world.root);
  const d = dofAt(vid, f);
  cam.getWorldDirection(fwd);
  if (d.focus) fpt.set(...d.focus); else fpt.copy(target);
  fx.lens.focus = Math.max(0.3, fpt.sub(cam.position).dot(fwd));
  fx.lens.cInf = d.cInf;
  gradeFor(fx.grade, videoDef(vid).light);
  fx.grain.seed = f;
  return (
    <>
      <primitive object={world.root} dispose={null} />
      {post}
    </>
  );
};

/** test stills only: inputProps `{ post: { dpr: 0.5 } }` forces the WebGL buffer size */
const dprOverride = () => (getInputProps() as { post?: { dpr?: number } }).post?.dpr;

const ShotView: React.FC<{ vid: number; kit: Kit }> = ({ vid, kit }) => (
  <AbsoluteFill>
    <ThreeCanvas
      width={1920}
      height={1080}
      {...(dprOverride() ? { dpr: dprOverride() } : {})}
      shadows
      gl={{
        antialias: false, stencil: false, alpha: false, depth: true,
        powerPreference: "high-performance", toneMappingExposure: 1.0,
      }}
      onCreated={({ gl }) => { gl.setClearColor("#0d1430", 1); }}
      camera={{ fov: 42, near: 0.2, far: 1500 }}
    >
      <Inner vid={vid} kit={kit} />
      <FirstFrameHold />
    </ThreeCanvas>
  </AbsoluteFill>
);

export const FistikShort: React.FC<FistikProps> = ({ vid }) => {
  const kit = useKit();
  if (!kit) return null;
  return (
    <AbsoluteFill style={{ background: "#0d1430" }}>
      <ShotView vid={vid} kit={kit} />
      <Audio src={staticFile(`audio/p1v${vid}_mix.wav`)} />
    </AbsoluteFill>
  );
};
