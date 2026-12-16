// usage: node scripts/fistik-stills.mjs <vid> <outPrefix> <frame,frame,...> [scale]
// bundles once, GPU via ANGLE/SwiftShader, jpeg. Comp id = FistikP1V{vid}.
import fs from "node:fs";
if (process.env.REMOTION_TMP) {
  fs.mkdirSync(process.env.REMOTION_TMP, { recursive: true });
  process.env.TEMP = process.env.TMP = process.env.REMOTION_TMP;
}
import { bundle } from "@remotion/bundler";
import { renderStill, selectComposition } from "@remotion/renderer";
import path from "node:path";

const [vidArg, prefix, frames, scale = "0.5"] = process.argv.slice(2);
if (!vidArg || !prefix || !frames) {
  console.error("usage: node scripts/fistik-stills.mjs <vid> <outPrefix> <frame,frame,...> [scale]");
  process.exit(1);
}
const vid = Number(vidArg);
// null => Remotion downloads its own browser (no local Chromium path)
const browserExecutable = process.env.REMOTION_BROWSER || null;
const chromiumOptions = {
  gl: process.env.REMOTION_GL || "swangle",
  enableMultiProcessOnLinux: false,
  flags: { "enable-unsafe-swiftshader": true },
};
const post = { lens: false, pre: false, bloom: false, grain: false };
const serveUrl = await bundle({
  entryPoint: path.resolve(process.env.BRIDGE_ENTRY || "src/index.ts"),
  publicDir: path.resolve("public"),
});
const composition = await selectComposition({
  serveUrl, id: `FistikP1V${vid}`, browserExecutable, chromiumOptions,
});
const onBrowserLog = (l) => {
  if (l.type === "error" || l.type === "warning")
    console.log(`[${l.type}]`, l.text.slice(0, 400));
};
for (const f of frames.split(",").map(Number)) {
  const t0 = Date.now();
  await renderStill({
    composition, serveUrl, frame: f, output: `${prefix}${f}.jpg`,
    imageFormat: "jpeg", jpegQuality: 80, scale: Number(scale),
    browserExecutable, chromiumOptions, timeoutInMilliseconds: 120000, onBrowserLog,
    inputProps: { post },
  });
  console.log("still", f, ((Date.now() - t0) / 1000).toFixed(1) + "s");
}
