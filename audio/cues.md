# Fıstık ve Arkadaşları – 1. Bölüm: Kayıp Yıldız – soundtrack cue sheet (Part 1, 6 × 5.000 s)

All sound is original: synthesized in numpy/scipy (`sfx_gen.py` / `instruments.py`), placed by `sfx.py` / `music.py`, mixed by `mix.py`. Voice = edge-tts (tr-TR Emel/Ahmet), gain only in the mix.

## Files
| file | content |
|---|---|
| `out/audio/p1v{1..6}_mix.wav` | final mix, 48 kHz, stereo, 24-bit, **240000 samples = 5.000 s** |
| `out/audio/p1v{N}_stem_{voice,music,sfx}.wav` | stems at mix gain with the master limiter curve applied (they sum exactly to the mix) |
| `voice/p1v{1..6}.wav` | dialogue stems (silence in V5/V6), speech peak −3 dBFS |
| `voice/words.json` | word onset map used for the music duck |

Master: integrated **−14 LUFS (±1)** per video, true peak **≤ −1 dBTP** (limiter ceiling −1.2 dBTP, 4× oversampled look-ahead). Music ducked **−3 dB** under speech (key = words.json). Music section targets −10…−12 LU under the nominal −14 LUFS voice; SFX events −6 dB under the voice.

## p1v1

- Master: integrated **-14.02 LUFS**, true peak **-1.20 dBTP**, LRA 0.6 LU, max momentary -7.9 LUFS, master gain +4.68 dB
- Limiter: max GR 3.61 dB, active (>0.1 dB) on 16.08 % of samples
- Stems: voice -11.8 LUFS, music -21.0 LUFS, sfx -31.5 LUFS (stem peaks dBFS: voice -1.3, music -10.8, sfx -22.8)
- Music section gains (dB): bed +2.4
- Dialogue: **Bir** 1.74+0.22 | **yıldız** 1.96+0.43 | **iki** 2.44+0.22 | **yıldız** 2.67+0.42 | **üç** 3.16+0.13 | **yıldız** 3.32+0.44  (speech 1.74–3.76 s)

| t s | frame | cue | what | naive LU | applied LU | mix momentary LUFS |
|---|---|---|---|---|---|---|
| 0.000 | 0.0 | crickets | night cricket bed (loop-safe chirps, 4 near + 2 far voices) | — | bed -36.5 (abs) | -31.8 |
| 0.000 | 0.0 | wind | gentle night wind, slow gusts | — | bed -45.7 (abs) | -41.0 |

ffmpeg ebur128 cross-check:
```
Summary:
  Integrated loudness:
    I:         -14.0 LUFS
    Threshold: -24.0 LUFS
  Loudness range:
    LRA:         0.7 LU
    Threshold: -32.7 LUFS
    LRA low:   -13.1 LUFS
    LRA high:  -12.5 LUFS
  True peak:
    Peak:       -1.2 dBFS
```

## p1v2

- Master: integrated **-14.04 LUFS**, true peak **-1.20 dBTP**, LRA 1.8 LU, max momentary -8.5 LUFS, master gain +3.62 dB
- Limiter: max GR 2.28 dB, active (>0.1 dB) on 26.93 % of samples
- Stems: voice -11.0 LUFS, music -22.0 LUFS, sfx -30.8 LUFS (stem peaks dBFS: voice -0.9, music -10.3, sfx -13.4)
- Music section gains (dB): bed +1.3
- Dialogue: **Dört** 1.04+0.33 | **beş** 1.50+0.24 | **altı** 1.83+0.30 | **yedi** 2.21+0.26 | **sekiz** 2.53+0.39  (speech 1.04–2.92 s)

| t s | frame | cue | what | naive LU | applied LU | mix momentary LUFS |
|---|---|---|---|---|---|---|
| 0.000 | 0.0 | crickets | night cricket bed (loop-safe chirps, 4 near + 2 far voices) | — | bed -37.4 (abs) | -33.8 |
| 0.000 | 0.0 | wind | gentle night wind, slow gusts | — | bed -46.5 (abs) | -42.9 |
| 0.600 | 18.0 | wing_flutter | ladybug wing-flap burst (f18) | -13 | -19.0 | -29.3 |
| 1.733 | 52.0 | wing_flutter | ladybug wing-flap burst (f52) | -13 | -19.0 | -29.3 |
| 2.867 | 86.0 | wing_flutter | ladybug wing-flap burst (f86) | -13 | -19.0 | -29.3 |
| 3.933 | 118.0 | wing_flutter | ladybug wing-flap burst (f118) | -13 | -19.0 | -29.3 |

ffmpeg ebur128 cross-check:
```
Summary:
  Integrated loudness:
    I:         -14.0 LUFS
    Threshold: -24.0 LUFS
  Loudness range:
    LRA:         1.8 LU
    Threshold: -32.9 LUFS
    LRA low:   -14.3 LUFS
    LRA high:  -12.5 LUFS
  True peak:
    Peak:       -1.2 dBFS
```

## p1v3

- Master: integrated **-14.04 LUFS**, true peak **-1.20 dBTP**, LRA 0.9 LU, max momentary -8.7 LUFS, master gain +3.33 dB
- Limiter: max GR 3.15 dB, active (>0.1 dB) on 14.57 % of samples
- Stems: voice -11.7 LUFS, music -22.2 LUFS, sfx -28.1 LUFS (stem peaks dBFS: voice -1.3, music -9.6, sfx -13.5)
- Music section gains (dB): bed +2.9
- Dialogue: **Dokuuzuz** 1.17+1.51 | **on** 2.80+0.38  (speech 1.17–3.18 s)

| t s | frame | cue | what | naive LU | applied LU | mix momentary LUFS |
|---|---|---|---|---|---|---|
| 0.000 | 0.0 | crickets | night cricket bed (loop-safe chirps, 4 near + 2 far voices) | — | bed -37.4 (abs) | -34.1 |
| 0.000 | 0.0 | wind | gentle night wind, slow gusts | — | bed -46.5 (abs) | -43.2 |
| 2.300 | 69.0 | yawn | long sleepy yawn-sigh (inhale -> open 'aaah' -> exhale), under 'Dokuuzuz… on…' | -5 | -11.0 | -22.0 |

ffmpeg ebur128 cross-check:
```
Summary:
  Integrated loudness:
    I:         -14.0 LUFS
    Threshold: -24.7 LUFS
  Loudness range:
    LRA:         1.0 LU
    Threshold: -33.3 LUFS
    LRA low:   -14.0 LUFS
    LRA high:  -13.0 LUFS
  True peak:
    Peak:       -1.2 dBFS
```

## p1v4

- Master: integrated **-14.03 LUFS**, true peak **-1.20 dBTP**, LRA 1.1 LU, max momentary -7.6 LUFS, master gain +6.85 dB
- Limiter: max GR 5.29 dB, active (>0.1 dB) on 18.29 % of samples
- Stems: voice -10.5 LUFS, music -18.8 LUFS, sfx -24.6 LUFS (stem peaks dBFS: voice -1.1, music -5.8, sfx -11.1)
- Music section gains (dB): bed +3.8
- Dialogue: **Pofuduk** 2.55+0.39 | **yine** 2.96+0.26 | **uyudu** 3.21+0.38  (speech 2.55–3.59 s)

| t s | frame | cue | what | naive LU | applied LU | mix momentary LUFS |
|---|---|---|---|---|---|---|
| 0.000 | 0.0 | crickets | night cricket bed (loop-safe chirps, 4 near + 2 far voices) | — | bed -37.9 (abs) | -31.1 |
| 0.000 | 0.0 | wind | gentle night wind, slow gusts | — | bed -44.9 (abs) | -38.1 |
| 0.000 | 0.0 | snore | cartoon snore cycle 1 (inhale + fluttery exhale) | -9 | -15.0 | -22.6 |
| 1.450 | 43.5 | snore | cartoon snore cycle 2 (inhale + fluttery exhale) | -9 | -15.0 | -22.6 |
| 2.900 | 87.0 | snore | cartoon snore cycle 3 (inhale + fluttery exhale) | -9 | -15.0 | -22.6 |
| 4.350 | 130.5 | snore | cartoon snore cycle 4 (inhale + fluttery exhale) | -9 | -15.0 | -22.6 |

ffmpeg ebur128 cross-check:
```
Summary:
  Integrated loudness:
    I:         -14.0 LUFS
    Threshold: -24.0 LUFS
  Loudness range:
    LRA:         1.8 LU
    Threshold: -33.1 LUFS
    LRA low:   -14.6 LUFS
    LRA high:  -12.9 LUFS
  True peak:
    Peak:       -1.2 dBFS
```

## p1v5

- Master: integrated **-14.00 LUFS**, true peak **-4.79 dBTP**, LRA 0.7 LU, max momentary -10.5 LUFS, master gain +9.86 dB
- Limiter: max GR -0.00 dB, active (>0.1 dB) on 0.00 % of samples
- Stems: voice -99.0 LUFS, music -14.6 LUFS, sfx -22.6 LUFS (stem peaks dBFS: voice -240.0, music -5.5, sfx -11.0)
- Music section gains (dB): warm -1.9
- Dialogue: none

| t s | frame | cue | what | naive LU | applied LU | mix momentary LUFS |
|---|---|---|---|---|---|---|
| 0.000 | 0.0 | crickets | night cricket bed (loop-safe chirps, 4 near + 2 far voices) | — | bed -36.5 (abs) | -26.6 |
| 0.000 | 0.0 | wind | gentle night wind, slow gusts | — | bed -41.9 (abs) | -32.1 |
| 0.000 | 0.0 | snore | cartoon snore cycle 1 (distant) (inhale + fluttery exhale) | -14 | -20.2 | -24.3 |
| 0.933 | 28.0 | twinkle | star twinkle shimmer (f28) | -15 | -21.0 | -25.1 |
| 1.450 | 43.5 | snore | cartoon snore cycle 2 (distant) (inhale + fluttery exhale) | -14 | -20.2 | -24.3 |
| 2.200 | 66.0 | twinkle | star twinkle shimmer (f66) | -15 | -21.0 | -25.1 |
| 2.900 | 87.0 | snore | cartoon snore cycle 3 (distant) (inhale + fluttery exhale) | -14 | -20.2 | -24.3 |
| 3.600 | 108.0 | twinkle | star twinkle shimmer (f108) | -15 | -21.0 | -25.1 |
| 4.350 | 130.5 | snore | cartoon snore cycle 4 (distant) (inhale + fluttery exhale) | -14 | -20.2 | -24.3 |

ffmpeg ebur128 cross-check:
```
Summary:
  Integrated loudness:
    I:         -14.0 LUFS
    Threshold: -24.0 LUFS
  Loudness range:
    LRA:         0.7 LU
    Threshold: -33.5 LUFS
    LRA low:   -14.0 LUFS
    LRA high:  -13.2 LUFS
  True peak:
    Peak:       -4.8 dBFS
```

## p1v6

- Master: integrated **-14.00 LUFS**, true peak **-3.95 dBTP**, LRA 0.6 LU, max momentary -11.3 LUFS, master gain +9.43 dB
- Limiter: max GR -0.00 dB, active (>0.1 dB) on 0.00 % of samples
- Stems: voice -99.0 LUFS, music -14.9 LUFS, sfx -19.7 LUFS (stem peaks dBFS: voice -240.0, music -4.8, sfx -4.4)
- Music section gains (dB): lift -2.8, resolve -6.9, wonder -2.4
- Dialogue: none

| t s | frame | cue | what | naive LU | applied LU | mix momentary LUFS |
|---|---|---|---|---|---|---|
| 0.000 | 0.0 | crickets | night cricket bed (loop-safe chirps, 4 near + 2 far voices) | — | bed -36.9 (abs) | -27.5 |
| 0.000 | 0.0 | wind | gentle night wind, slow gusts | — | bed -46.5 (abs) | -37.1 |
| 2.500 | 75.0 | whoosh_vinn | [vınnn] falling-star whoosh: bright rising band + tonal glide, doppler tail (f75) | -2 | -8.0 | -12.6 |
| 3.333 | 100.0 | ting | [tıng!] bell sparkle ping + shimmer chase (f100) | -4 | -10.0 | -14.6 |

ffmpeg ebur128 cross-check:
```
Summary:
  Integrated loudness:
    I:         -14.0 LUFS
    Threshold: -24.1 LUFS
  Loudness range:
    LRA:         0.6 LU
    Threshold: -33.9 LUFS
    LRA low:   -14.2 LUFS
    LRA high:  -13.6 LUFS
  True peak:
    Peak:       -4.0 dBFS
```

## Music map (original lullaby, F lydian pentatonic colour, 3/4 @ 72 bpm, bar = 2.5 s)

| time s | video | music |
|---|---|---|
| 0.000 | V1 | V1 bed: music-box theme (F lydian), pad Fmaj7 -> Dm7, pizz bass, 72 bpm 3/4 |
| 5.000 | V2 | V2: the phrase hops with Pıtırcık (G lydian colour) |
| 10.000 | V3 | V3: sleepy lower line (F -> Am7) |
| 15.000 | V4 | V4: sparse music box under the snore + 'Pofuduk yine uyudu!' |
| 20.000 | V5 | V5 warmer: celesta joins, vibes double the melody, line lifts F6-G6-A6 |
| 25.000 | V6 | V6 suspense lift: swelling Dm pad + rising celesta arpeggio, crescendo |
| 27.500 | V6 | HARD CUT on the [vınnn] streak whoosh - music gated silent |
| 28.333 | V6 | sparkle resolve on the [tıng]: C7-A6-F6 celesta answer |
| 29.000 | V6 | sustained Fadd9 wonder chord + soft triangle, rings to 30.0 |
