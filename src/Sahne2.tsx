import React from "react";
import { AbsoluteFill, Audio, Img, Sequence, interpolate, staticFile, useCurrentFrame } from "remotion";

// Part 2 – Gökten Düşen Işık. Same night-garden plate and cast PNGs as Sahne (Part 1 stays
// untouched); this is its own composition with its own p2v* audio and its own beats:
// V1 light falls into the bushes + Pofuduk startles | V2 Pıtırcık whispers | V3 Fıstık creeps
// closer | V4 Bilge Dede reassures | V5 faint hiccup | V6 crying behind the bush (cliffhanger).
const KIRP = 270;

type K = { dosya: string; x: number; y: number; w: number; h: number; faz: number };
const DOSTLAR: K[] = [
  { dosya: "tosbik", x: 1592, y: 338, w: 535, h: 605, faz: 2.1 },
  { dosya: "pofuduk", x: 878, y: 468, w: 628, h: 462, faz: 4.0 },
  { dosya: "fistik", x: 385, y: 465, w: 585, h: 495, faz: 0 },
];
// Seslendirmeden çıkarılan ağız zamanları (her rakam 3 kare, 1 = ağız açık), video 1-4
const SES = [
  "00000000000011111111000000000001111111111110000000",
  "00000111111110000000111111111111111100000000000000",
  "00000000000000111111111111111111000000000000000000",
  "00000000000000001111111111111111111111111111100000",
];
const KONUSAN = ["pofuduk", "ugur", "fistik", "tosbik"];

const arada = (f: number, a: number, b: number) => f >= a && f < b;
const ANLAR: Record<string, number[]> = { fistik: [40, 118], pofuduk: [70, 130], tosbik: [55, 125], ugur: [30, 105] };

// Çalı: ışığın düştüğü yer (görünen alan 270..2190; sol kenardaki gerçek çalılık)
const CALI = { x: 345, y: 595, r: 135 };

const resim = (ad: string, f: number) => {
  const bolum = Math.min(5, Math.floor(f / 150));
  const k = f % 150;
  const kapali = ANLAR[ad].some((a) => arada(k, a, a + 5));
  let acikAgiz = bolum < 4 && KONUSAN[bolum] === ad && SES[bolum][Math.floor(k / 3)] === "1";
  // V6: herkes çalıya bakıyor, ağzı kapalı (konuşma yok)
  const anaAcik = ad === "fistik" || ad === "ugur";
  return `sahne_${ad}${acikAgiz !== anaAcik ? "_agiz" : ""}${kapali ? "_kapali" : ""}.png`;
};

const ATES = [[420, 640], [760, 520], [1180, 990], [1560, 700], [1900, 560], [2080, 880], [620, 930], [1430, 560]];

// Işığın gökten çalıya süzülüşü (V1, kare 8→40) ve [tıng] parlaması (f40)
const isikYolu = (f: number) => {
  const p = Math.min(1, Math.max(0, (f - 8) / 32));
  const e = 1 - (1 - p) ** 3;
  const x0 = 1180, y0 = 50;
  const x = x0 + (CALI.x - x0) * e;
  const y = y0 + (CALI.y - 30 - y0) * e;
  return { x, y, p, e };
};

export const Sahne2: React.FC = () => {
  const f = useCurrentFrame();
  const t = f / 30;
  const yaklas = interpolate(f, [0, 899], [1, 1.05]);
  const ucX = Math.sin(t * 1.3) * 35;
  const ucY = Math.sin(t * 3.1) * 16;
  const bolum = Math.min(5, Math.floor(f / 150));
  const k = f % 150;

  // V1: Pofuduk sıçrayarak uyanır (kare 6-26 pop)
  const sirtlama = arada(f, 6, 30) ? Math.sin(((f - 6) / 24) * Math.PI) : 0;
  // V3: Fıstık yavaşça öne kayar
  const oneKay = interpolate(f, [300, 360], [0, 1], { extrapolateLeft: "clamp", extrapolateRight: "clamp" });
  // V5-V6: çalı titrer (hıçkırık / ağlama)
  const titresim = bolum >= 4 ? Math.sin(t * 18) * (bolum === 4 ? 2 : 5) : 0;
  // V6: sahne hafif kararır
  const kararma = interpolate(f, [750, 820], [0, 0.28], { extrapolateLeft: "clamp", extrapolateRight: "clamp" });

  const { x: isikX, y: isikY, p: isikP } = isikYolu(f);
  const isikGorunur = arada(f, 8, 44);
  const tingle = arada(f, 40, 62) ? 1 - (f - 40) / 22 : 0;

  // Çalı parıltısı: V1 iniş sonrası sürekli, V5-V6 nabız atar
  const caliParla = (() => {
    if (f < 40) return 0;
    if (f < 600) return interpolate(f, [40, 70], [0, 1], { extrapolateRight: "clamp" });
    const nabiz = 0.55 + 0.45 * Math.sin((f - 600) / (bolum === 5 ? 18 : 26));
    return nabiz * (bolum === 5 ? 0.75 : 1);
  })();

  return (
    <AbsoluteFill style={{ backgroundColor: "#0b1a35", overflow: "hidden" }}>
      {[1, 2, 3, 4, 5, 6].map((v) => (
        <Sequence key={v} from={(v - 1) * 150} durationInFrames={150}>
          <Audio src={staticFile(`audio/p2v${v}_mix.wav`)} />
        </Sequence>
      ))}
      <AbsoluteFill style={{ transform: `scale(${yaklas})`, transformOrigin: "50% 65%" }}>
        <div style={{ position: "absolute", left: -KIRP, top: 0, width: 2460, height: 1080 }}>
          <Img src={staticFile("sahne_arka.jpg")} style={{ position: "absolute", width: 2460, height: 1080 }} />

          {/* Parlayan çalı */}
          <div style={{
            position: "absolute",
            left: CALI.x - CALI.r, top: CALI.y - CALI.r * 0.75,
            width: CALI.r * 2, height: CALI.r * 1.5,
            transform: `translate(${titresim}px, ${titresim * 0.4}px)`,
            background: `radial-gradient(closest-side, rgba(255,240,160,${0.75 * caliParla}), rgba(190,230,140,${0.4 * caliParla}) 45%, rgba(120,200,120,0) 78%)`,
            opacity: caliParla,
          }} />
          <div style={{
            position: "absolute",
            left: CALI.x - CALI.r * 0.55, top: CALI.y - CALI.r * 0.35,
            width: CALI.r * 1.1, height: CALI.r * 0.9,
            transform: `translate(${titresim * 1.4}px, 0)`,
            background: `radial-gradient(closest-side, rgba(255,255,220,${0.9 * caliParla}), rgba(255,230,120,0) 70%)`,
            opacity: caliParla,
          }} />

          {DOSTLAR.map((k2) => {
            const nefes = Math.sin(t * 2.2 + k2.faz);
            const pop = k2.dosya === "pofuduk" ? sirtlama : 0;
            const kay = k2.dosya === "fistik" ? oneKay * 36 : 0;
            return (
              <React.Fragment key={k2.dosya}>
                <div style={{
                  position: "absolute", left: k2.x + k2.w * 0.1, top: k2.y + k2.h - 45,
                  width: k2.w * 0.8, height: 70,
                  background: "radial-gradient(closest-side, rgba(5,20,10,0.55), rgba(5,20,10,0))",
                }} />
                <Img src={staticFile(resim(k2.dosya, f))} style={{
                  position: "absolute", left: k2.x + kay, top: k2.y, width: k2.w, height: k2.h,
                  transformOrigin: "50% 100%",
                  transform: `scale(${(1 - nefes * 0.006) * (1 + pop * 0.08)}, ${(1 + nefes * 0.012) * (1 + pop * 0.1)}) translateY(${-pop * 14}px)`,
                }} />
              </React.Fragment>
            );
          })}

          <Img src={staticFile(resim("ugur", f))} style={{
            position: "absolute",
            left: 1283 + ucX + (bolum >= 2 ? oneKay * 90 : 0),
            top: 278 + ucY - (bolum >= 2 ? oneKay * 30 : 0),
            width: 276, height: 247,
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

          {/* Göğe düşen ışık (V1) */}
          {isikGorunur && (
            <svg width={200} height={340} viewBox="0 0 200 340"
              style={{ position: "absolute", left: isikX - 100, top: isikY - 40, overflow: "visible", opacity: isikP < 0.15 ? isikP / 0.15 : 1 }}>
              <defs>
                <linearGradient id="dusIz" x1="0" y1="0" x2="0" y2="1">
                  <stop offset="0" stopColor="#ffe978" stopOpacity="0" />
                  <stop offset="0.7" stopColor="#fff3b8" stopOpacity="0.75" />
                  <stop offset="1" stopColor="#ffffff" stopOpacity="0.95" />
                </linearGradient>
                <radialGradient id="dusBas" cx="50%" cy="50%" r="50%">
                  <stop offset="0" stopColor="#ffffff" stopOpacity="0.95" />
                  <stop offset="0.4" stopColor="#fff6c4" stopOpacity="0.7" />
                  <stop offset="1" stopColor="#ffe978" stopOpacity="0" />
                </radialGradient>
              </defs>
              <path d="M96 10 C 92 120, 94 220, 100 280 L 108 280 C 110 220, 108 120, 106 10 Z"
                fill="url(#dusIz)" opacity={0.55} style={{ filter: "blur(6px)" }} />
              <path d="M99 16 C 96 120, 97 220, 101 278 L 105 278 C 107 220, 105 120, 104 16 Z"
                fill="url(#dusIz)" />
              <circle cx="102" cy="292" r="42" fill="url(#dusBas)" />
              <circle cx="102" cy="292" r="9" fill="#fffef2" />
            </svg>
          )}
          {/* [tıng] parlaması */}
          {tingle > 0 && (
            <div style={{
              position: "absolute", left: CALI.x - 90, top: CALI.y - 90,
              width: 180, height: 180, borderRadius: 90,
              background: `radial-gradient(closest-side, rgba(255,255,235,${0.95 * tingle}), rgba(255,235,120,${0.55 * tingle}) 40%, rgba(255,220,80,0) 75%)`,
              transform: `scale(${1 + (1 - tingle) * 0.6})`,
            }} />
          )}

          {/* V6 karartma + vinyet */}
          {kararma > 0 && (
            <div style={{
              position: "absolute", inset: 0,
              background: `radial-gradient(ellipse at 55% 60%, rgba(4,10,24,0) 30%, rgba(4,10,24,${kararma}) 100%)`,
              backgroundColor: `rgba(4,10,24,${kararma * 0.35})`,
            }} />
          )}
        </div>
      </AbsoluteFill>
    </AbsoluteFill>
  );
};
