// usage: node scripts/render-all.mjs [vidsCSV]   e.g. node scripts/render-all.mjs 1,2,3,4,5,6
import { spawnSync } from "node:child_process";
import fs from "node:fs";
import path from "node:path";

const vids = (process.argv[2] || "1,2,3,4,5,6").split(",").map((s) => s.trim()).filter(Boolean);
const root = path.resolve(process.cwd());
const audioSrc = path.join(root, "out", "audio");
const publicAudio = path.join(root, "public", "audio");
const outDir = path.join(root, "out", "fistik");
fs.mkdirSync(publicAudio, { recursive: true });
fs.mkdirSync(outDir, { recursive: true });

for (const f of fs.readdirSync(audioSrc)) {
  if (f.endsWith("_mix.wav")) fs.copyFileSync(path.join(audioSrc, f), path.join(publicAudio, f));
}

const gl = process.env.REMOTION_GL || "swangle";
const chromiumFlags = JSON.stringify({ "enable-unsafe-swiftshader": true });

for (const v of vids) {
  const id = `FistikP1V${v}`;
  const out = path.join(outDir, `p1v${v}.mp4`);
  console.log(`\n=== ${id} -> ${out}`);
  const r = spawnSync(
    "yarn",
    [
      "remotion",
      "render",
      "src/index.ts",
      id,
      out,
      `--gl=${gl}`,
      `--chromium-flags=${chromiumFlags}`,
      "--concurrency=2",
      "--timeout=180000",
      "--crf=18",
      "--codec=h264",
      "--audio-codec=aac",
      "--audio-bitrate=192k",
      "--enforce-audio-track",
      "--pixel-format=yuv420p",
      "--color-space=bt709",
    ],
    { stdio: "inherit", cwd: root, env: process.env },
  );
  if (r.status !== 0) {
    console.error(`FAILED ${id} status=${r.status}`);
    process.exit(r.status ?? 1);
  }
}
console.log("\nAll done:", vids.join(", "));
