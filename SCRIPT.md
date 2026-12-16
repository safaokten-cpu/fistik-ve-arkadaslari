# Fıstık ve Arkadaşları – 1. Bölüm: Kayıp Yıldız

Kaynak: kullanıcının PDF'i (`Fıstık ve Arkadaşları – 1. Bölüm Kayıp Yıldız.pdf`) — 16 parça × 30 s.
Bu proje: **1. Parça (0:00–0:30) → 6 video × 5.0 sn (150 kare @ 30 fps)**, yatay 16:9 (1920×1080).
Üretim kuralı: **her kare elle pozlanır (frame-by-frame X-sheet)** — runtime interpolasyon/tween yok.

## Tema / ders
- Karanlıktan korkmamak, kavga yerine birlikte düşünmek, yardımlaşmak (PDF'ten).
- Bu parça: gece sayma oyunu → uykucu Pofuduk → gökten düşen ışık merak bırakması.

## Karakterler (ses tarifleri PDF'ten)
| Karakter | Tür | Ses (edge-tts) | Karakter |
|---|---|---|---|
| Fıstık | kirpi | EmelNeural, pitch +35 Hz, rate +8% | Meraklı, enerjik çocuk |
| Pofuduk | kuzu | AhmetNeural, pitch −25 Hz, rate −28% | Yavaş, tatlı, uykulu; sık esner |
| Pıtırcık | uğur böceği | AhmetNeural, pitch +55 Hz, rate +32% | İnce, hızlı, şakacı |
| Bilge Dede | kaplumbağa | AhmetNeural, pitch −45 Hz, rate −30% | Yavaş, sıcak, sevecen |
| Işıltı | minik yıldız | EmelNeural, pitch +90 Hz, rate +15% | Çok ince, çınlayan (bu parçada sadece ışık izi) |

## 6 × 5 sn video bölünmesi (1. Parça)

### V1 — Yıldız sayımı başlıyor (0:00–0:05) — 150 f
- **Sahne:** Gece, çimenli bahçe. Geniş açı: Fıstık, Pofuduk, Pıtırcık sırt üstü/şurada uzanmış gökyüzüne bakar; Bilge Dede yanlarında oturur. Yıldızlar titrer (elle poz).
- **SFX:** [cırcır böcekleri, hafif rüzgâr] sürekli.
- **Voice:** Fıstık (heyecanlı): „Bir yıldız, iki yıldız, üç yıldız!" — f40–130.
- **Görsel reaksiyon:** Fıstık eliyle sayarken parmak kaldırır; her sayıda başparmak/parmak poz değişimi (elle).
- **Kamera:** geniş → yavaş itme (her kare elle yazılmış pos tablosu).

### V2 — Pıtırcık hızlanır (0:05–0:10) — 150 f
- **Sahne:** MS: Fıstık + Pıtırcık. Pıtırcık sıçrayarak hızla sayar.
- **Voice:** Pıtırcık (çok hızlı): „Dört, beş, altı, yedi, sekiz!" — f15–110.
- **Görsel:** Pıtırcık kanat çırpma (elle poz, hızlı), ağız flapsi hece hece; Fıstık şaşkın/gülümseyen bakış.
- **Kamera:** MS, hafif kamera creep (elle).

### V3 — Pofuduk esner (0:10–0:15) — 150 f
- **Sahne:** MS Pofuduk, yün bulutu gibi uzanmış.
- **Voice:** Pofuduk (yavaş, esneyerek): „Dokuuzuz… on…" — f25–120; esneme sesi SFX.
- **Görsel:** Esneme animasyonu (ağız aç→kapa, gözler kapanır), yün titremesi, uykululuk başı sallanması (elle).
- **Kamera:** MS Pofuduk, yavaş push (elle).

### V4 — Pofuduk uyudu (0:15–0:20) — 150 f
- **Sahne:** Pofuduk horlar; Fıstık kıkırdayarak bakar; Pıtırcık elini kulaklarına götürür.
- **SFX:** [horlama sesi] ritmik (elle zamanlı).
- **Voice:** Fıstık (gülerek): „Pofuduk yine uyudu!" — f55–135.
- **Görsel:** Horlama balonu/nokta efekti (Fx), Fıstık omuz titremesiyle güler (elle).
- **Kamera:** iki-shot (Fıstık + uyuyan Pofuduk), creep (elle).

### V5 — Sakin gece, merak büyür (0:20–0:25) — 150 f
- **Sahne:** Yeniden geniş: dördü de; Pofuduk horlamaya devam, diğerleri gökyüzüne bakar. Bir yıldız normalden parlak titrer (foreshadow).
- **SFX:** cırcır + rüzgâr + uzak horlama.
- **Voice:** yok (sessiz nefes beat) — sadece SFX/müzik.
- **Görsel:** Yıldız titremesi elle pozlanır; Fıstık/Pıtırcık bakışları yukarı kayar; rüzgârda çimen/çiçek salınımı (elle).
- **Kamera:** geniş, çok yavaş pan-up (elle kare kare).

### V6 — Kayıp yıldız (0:25–0:30) — 150 f
- **Sahne:** Gökyüzü; parlak bir şey süzülür [vınnn]; kamera aşağı iner — dördü şaşkın, yukarı bakar (parça sonu).
- **SFX:** [vınnn… tıng!] whoosh + parlama; cırcır kesilir.
- **Voice:** yok (görsel cliffhanger) — isteğe bağlı sehr küçük „Oo!" tepkisi yok; PDF'te yok, eklenmez.
- **Görsel:** Işıltı izi (yıldız fx kartı) f60–110 boyunca gökte süzülür, izinde parıltı; karakterler f95–110 arası tepki (gözler şaşkın, ağız „o"); son 20 f donmuş bakış değil — nefes/titreme devam (QA frozen uyarısı yok).
- **Kamera:** sky wide → tilt-down tepki (elle kare kare), son karelerde creep.

## Zamanlama sabitleri (ses kilitleri)
| Video | Voice start f | Voice end f | Öne çıkan SFX |
|---|---|---|---|
| V1 | 40 | 130 | crickets (bg), wind |
| V2 | 15 | 110 | wing flutter |
| V3 | 25 | 120 | yawn |
| V4 | 55 | 135 | snore loop |
| V5 | — | — | crickets, snore, wind, twinkle |
| V6 | — | — | whoosh vınnn @ f75, tıng @ f100 |

Ses standardı: müzik +3 dB, SFX −6 dB, ses değişmez (−14 LUFS hedef).
Altyazı/kap yok (kural).

## Kamera gramı (frame-by-frame)
- Her video 150 satırlık X-sheet: `cam[150]`, `F/P/T/D[150]` — hepsi elle yazılmış sayılar.
- Runtime'da `glide/mix/lerp/pushK` YOK; sadece tablo okuma.
- Her hold'da bile elle yazılmış mikro hareket (nefes 0.5–1 px, bakış kayması) — asla 12 f donuk kare yok.
- Sert kesimler büyük çerçeve değişimlerinde; küçük creep'ler elle kare kare.

## Çıktı
- `out/p1v1.mp4` … `out/p1v6.mp4` (1920×1080, 30 fps, 5.000 s, h264 crf16)
- Her videoda `voice/*.wav` + `audio/mix.wav` (48 kHz) mux edilir.
