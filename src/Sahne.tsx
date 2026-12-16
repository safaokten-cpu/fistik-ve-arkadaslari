import React from "react";
import { AbsoluteFill, Img, interpolate, staticFile, useCurrentFrame } from "remotion";

// Konumlar referans görselin ölçüsünde (2460x1080); ekran 1920 olduğu için iki yandan 270 kırpılır.
const KIRP = 270;

type K = { dosya: string; x: number; y: number; w: number; h: number; faz: number };
const DOSTLAR: K[] = [
  { dosya: "sahne_tosbik.png", x: 1592, y: 338, w: 535, h: 605, faz: 2.1 },
  { dosya: "sahne_pofuduk.png", x: 878, y: 468, w: 628, h: 462, faz: 4.0 },
  { dosya: "sahne_fistik.png", x: 385, y: 465, w: 585, h: 495, faz: 0 },
];
// Göz kırpma kareleri (30 kare = 1 saniye). Her karakter farklı zamanda kırpar.
const kirpiyor = (f: number, anlar: number[]) => anlar.some((a) => f >= a && f < a + 5);
const ANLAR: Record<string, number[]> = {
  "sahne_fistik.png": [28, 100],
  "sahne_pofuduk.png": [55, 62],
  "sahne_tosbik.png": [80, 135],
  "sahne_ugur.png": [42, 118],
};
const goz = (f: number, dosya: string) =>
  kirpiyor(f, ANLAR[dosya]) ? dosya.replace(".png", "_kapali.png") : dosya;

const ATES = [[420, 640], [760, 520], [1180, 990], [1560, 700], [1900, 560], [2080, 880], [620, 930], [1430, 560]];

export const Sahne: React.FC = () => {
  const f = useCurrentFrame();
  const t = f / 30;
  const yaklas = interpolate(f, [0, 149], [1, 1.04]);
  const ucX = Math.sin(t * 1.3) * 35;
  const ucY = Math.sin(t * 3.1) * 16;

  return (
    <AbsoluteFill style={{ backgroundColor: "#0b1a35", overflow: "hidden" }}>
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
                <Img src={staticFile(goz(f, k.dosya))} style={{
                  position: "absolute", left: k.x, top: k.y, width: k.w, height: k.h,
                  transformOrigin: "50% 100%",
                  transform: `scale(${1 - nefes * 0.006}, ${1 + nefes * 0.012})`,
                }} />
              </React.Fragment>
            );
          })}

          <Img src={staticFile(goz(f, "sahne_ugur.png"))} style={{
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
        </div>
      </AbsoluteFill>
    </AbsoluteFill>
  );
};
