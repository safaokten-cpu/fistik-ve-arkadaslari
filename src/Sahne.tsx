import React from "react";
import { AbsoluteFill, Audio, Img, Sequence, interpolate, staticFile, useCurrentFrame } from "remotion";

// Konumlar referans görselin ölçüsünde (2460x1080); ekran 1920 olduğu için iki yandan 270 kırpılır.
const KIRP = 270;

type K = { dosya: string; x: number; y: number; w: number; h: number; faz: number };
const DOSTLAR: K[] = [
  { dosya: "tosbik", x: 1592, y: 338, w: 535, h: 605, faz: 2.1 },
  { dosya: "pofuduk", x: 878, y: 468, w: 628, h: 462, faz: 4.0 },
  { dosya: "fistik", x: 385, y: 465, w: 585, h: 495, faz: 0 },
];
// Seslendirmeden çıkarılan ağız zamanları (her rakam 3 kare, 1 = ağız açık), video 1-4
const SES = [
  "00000000000000000001101100011010011010000000000000",
  "00000000000001001101010110111000000000000000000000",
  "00000000000000000101101111000111000000000000000000",
  "00000000000000000000000000011101101100000000000000",
];
const KONUSAN = ["fistik", "ugur", "pofuduk", "fistik"];

const arada = (f: number, a: number, b: number) => f >= a && f < b;
const ANLAR: Record<string, number[]> = { fistik: [28, 100], pofuduk: [55, 62], tosbik: [80, 135], ugur: [42, 118] };
// Son videodaki şaşırma anı (kayan yıldız)
const SASIRMA = 750 + 95;

const resim = (ad: string, f: number) => {
  const bolum = Math.min(5, Math.floor(f / 150));
  const k = f % 150;
  const uyuyor = ad === "pofuduk" && arada(f, 450, SASIRMA);
  const kapali = uyuyor || ANLAR[ad].some((a) => arada(k, a, a + 5));
  let acikAgiz = KONUSAN[bolum] === ad && SES[bolum][Math.floor(k / 3)] === "1";
  if (f >= SASIRMA) acikAgiz = true;
  // fistik ve ugur'un ana resminde ağız açık, diğerlerinde kapalı
  const anaAcik = ad === "fistik" || ad === "ugur";
  return `sahne_${ad}${acikAgiz !== anaAcik ? "_agiz" : ""}${kapali ? "_kapali" : ""}.png`;
};

const ATES = [[420, 640], [760, 520], [1180, 990], [1560, 700], [1900, 560], [2080, 880], [620, 930], [1430, 560]];

export const Sahne: React.FC = () => {
  const f = useCurrentFrame();
  const t = f / 30;
  const yaklas = interpolate(f % 150, [0, 149], [1, 1.04]);
  const ucX = Math.sin(t * 1.3) * 35;
  const ucY = Math.sin(t * 3.1) * 16;

  return (
    <AbsoluteFill style={{ backgroundColor: "#0b1a35", overflow: "hidden" }}>
      {[1, 2, 3, 4, 5, 6].map((v) => (
        <Sequence key={v} from={(v - 1) * 150} durationInFrames={150}>
          <Audio src={staticFile(`audio/p1v${v}_mix.wav`)} />
        </Sequence>
      ))}
      <AbsoluteFill style={{ transform: `scale(${yaklas})`, transformOrigin: "50% 65%" }}>
        <div style={{ position: "absolute", left: -KIRP, top: 0, width: 2460, height: 1080 }}>
          <Img src={staticFile("sahne_arka.jpg")} style={{ position: "absolute", width: 2460, height: 1080 }} />

          {DOSTLAR.map((k) => {
            const nefes = Math.sin(t * 2.2 + k.faz);
            return (
              <React.Fragment key={k.dosya}>
                <div style={{
                  position: "absolute", left: k.x + k.w * 0.1, top: k.y + k.h - 45, width: k.w * 0.8, height: 70,
                  background: "radial-gradient(closest-side, rgba(5,20,10,0.55), rgba(5,20,10,0))",
                }} />
                <Img src={staticFile(resim(k.dosya, f))} style={{
                  position: "absolute", left: k.x, top: k.y, width: k.w, height: k.h,
                  transformOrigin: "50% 100%",
                  transform: `scale(${1 - nefes * 0.006}, ${1 + nefes * 0.012})`,
                }} />
              </React.Fragment>
            );
          })}

          <Img src={staticFile(resim("ugur", f))} style={{
            position: "absolute", left: 1283 + ucX, top: 278 + ucY, width: 276, height: 247,
            transform: `rotate(${Math.sin(t * 2) * 4}deg)`,
          }} />

          {ATES.map(([x, y], i) => (
            <div key={i} style={{
              position: "absolute",
              left: x + Math.sin(t * 0.9 + i) * 25,
              top: y + Math.cos(t * 1.2 + i * 2) * 18,
              width: 22, height: 22, borderRadius: 11,
              background: "radial-gradient(closest-side, #fff7a8, rgba(255,230,90,0))",
              opacity: 0.55 + 0.45 * Math.sin(t * 3 + i * 1.7),
            }} />
          ))}
          {arada(f, 810, 865) && (
            <div style={{
              position: "absolute", left: 900 + (f - 810) * 17, top: 60 + (f - 810) * 3.5,
              width: 260, height: 10, borderRadius: 5, transform: "rotate(12deg)",
              background: "linear-gradient(90deg, rgba(255,240,150,0), #fff6b0)",
              boxShadow: "0 0 24px #ffe978",
            }} />
          )}
        </div>
      </AbsoluteFill>
    </AbsoluteFill>
  );
};
