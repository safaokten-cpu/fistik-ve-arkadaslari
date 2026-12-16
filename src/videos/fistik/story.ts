// Fıstık ve Arkadaşları – 1. Parça: hand-posed frame-by-frame X-sheets.
// RULE (user): every frame is posed explicitly — no runtime glide/mix/lerp/pushK. Tables are the animation.
// Each video = 150 frames (5.00 s @ 30 fps). Rows were authored as exposure-sheet lines (tools/gen_xsheet.py
// emits the literals); at runtime camAt/poseAt are pure array lookups.
import { XSHEETS, type SheetRow, type CharPose, type CamPose, type FxRow } from "./xsheets";

export const FPS = 30;
export const V_FRAMES = 150;
export const NVID = 6;
export type V3 = [number, number, number];
export type { CharPose, CamPose, FxRow, SheetRow };

export type Light = "night";
export type CharId = "F" | "P" | "T" | "D";

export type VideoDef = {
  id: number;
  light: Light;
  /** per-frame hand-posed rows, length V_FRAMES */
  rows: SheetRow[];
  /** lens: per-frame cInf (px @ 1080-height reference) */
  cInf: number[];
  /** lens focus point per frame (world), null = use camera look */
  focus: (V3 | null)[];
  /** near framing props: visible while a <= f < b */
  fg: { a: number; b: number; kind: "bush" | "flower" | "grass"; pos: V3; s: number; yaw: number }[];
};

export const clamp01 = (x: number) => Math.max(0, Math.min(1, x));

/** pure lookup — the X-sheet row at frame f (clamped) */
export const rowAt = (vid: number, f: number): SheetRow => {
  const rows = XSHEETS[vid - 1].rows;
  const i = Math.max(0, Math.min(V_FRAMES - 1, Math.round(f)));
  return rows[i];
};

export const camAt = (vid: number, f: number): CamPose => rowAt(vid, f).cam;

export const charAt = (vid: number, f: number, id: CharId): CharPose => {
  const r = rowAt(vid, f);
  return id === "F" ? r.F : id === "P" ? r.P : id === "T" ? r.T : r.D;
};

export const fxAt = (vid: number, f: number): FxRow => rowAt(vid, f).fx;

export const videoDef = (vid: number): VideoDef => XSHEETS[vid - 1];

export const dofAt = (vid: number, f: number): { cInf: number; focus: V3 | null } => {
  const d = videoDef(vid);
  const i = Math.max(0, Math.min(V_FRAMES - 1, Math.round(f)));
  return { cInf: d.cInf[i], focus: d.focus[i] };
};

/** impact kick on the streak whoosh (hand-set start frames, 7-frame decay, sign flips — authored in the sheet as kick units) */
export const kickAt = (vid: number, f: number): number => {
  const r = rowAt(vid, f);
  return r.kick ?? 0;
};

export const SHOT_COUNT = NVID;
