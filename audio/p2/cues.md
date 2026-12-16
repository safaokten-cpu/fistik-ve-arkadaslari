# Fıstık ve Arkadaşları – Part 2: Gökten Düşen Işık – soundtrack cue sheet (6 × 5.000 s)

All sound is original: synthesized in numpy/scipy (`sfx_gen.py` / `sfx_gen2.py` / `instruments.py`), placed by `p2/sfx.py` / `p2/music.py`, mixed by `p2/mix.py`. Voice = edge-tts (tr-TR Emel/Ahmet), gain only in the mix.

## Files
| file | content |
|---|---|
| `out/audio/p2v{1..6}_mix.wav` | final mix, 48 kHz, stereo, 24-bit, **240000 samples = 5.000 s** |
| `out/audio/p2v{N}_stem_{voice,music,sfx}.wav` | stems at mix gain with the master limiter curve applied |
| `voice/p2v{1..6}.wav` | dialogue stems (silence in V5/V6), speech peak −3 dBFS |
| `voice/words_p2.json` | word onset map used for the music duck |

Master: integrated **−14 LUFS (±1)** per video, true peak **≤ −1 dBTP**. Music ducked **−3 dB** under speech (key = words_p2.json). SFX events −6 dB under the voice.

## p2v1

- Master: integrated **-14.02 LUFS**, true peak **-1.20 dBTP**, LRA 2.6 LU, max momentary -8.9 LUFS, master gain +2.59 dB
- Limiter: max GR 1.44 dB, active (>0.1 dB) on 11.40 % of samples
- Stems: voice -11.8 LUFS, music -22.5 LUFS, sfx -26.0 LUFS (stem peaks dBFS: voice -1.0, music -12.3, sfx -11.2)
- Music section gains (dB): wonder -3.1, tiptoe +0.0, warm +0.0, sad +0.0, cliff +0.0
- Dialogue: **Ne** 1.25+0.24 | **oldu** 1.51+0.41 | **Sabah** 3.10+0.56 | **mı** 3.66+0.11 | **oldu** 3.77+0.39  (speech 1.25–4.16 s)

| t s | frame | cue | what | naive LU | applied LU | mix momentary LUFS |
|---|---|---|---|---|---|---|
| 0.000 | 0.0 | crickets | night cricket bed (loop-safe chirps, 4 near + 2 far voices) | — | bed -36.5 (abs) | -33.9 |
| 0.000 | 0.0 | wind | gentle night wind, slow gusts | — | bed -45.7 (abs) | -43.1 |
| 0.500 | 15.0 | whoosh_vinn | [vınnn] falling-light whoosh (f15) | -2 | -8.0 | -19.5 |
| 1.333 | 40.0 | ting | [tıng!] landing sparkle ping + shimmer (f40) | -4 | -10.0 | -21.5 |

ffmpeg ebur128 cross-check:
```
Summary:
  Integrated loudness:
    I:         -14.0 LUFS
    Threshold: -24.6 LUFS
  Loudness range:
    LRA:         2.6 LU
    Threshold: -34.0 LUFS
    LRA low:   -15.5 LUFS
    LRA high:  -12.9 LUFS
  True peak:
    Peak:       -1.2 dBFS
```

## p2v2

- Master: integrated **-14.02 LUFS**, true peak **-1.20 dBTP**, LRA 1.9 LU, max momentary -9.1 LUFS, master gain +1.53 dB
- Limiter: max GR 0.34 dB, active (>0.1 dB) on 2.10 % of samples
- Stems: voice -12.0 LUFS, music -22.8 LUFS, sfx -32.5 LUFS (stem peaks dBFS: voice -1.8, music -13.3, sfx -23.7)
- Music section gains (dB): wonder +0.0, tiptoe -1.2, warm +0.0, sad +0.0, cliff +0.0
- Dialogue: **Şşş** 0.55+0.66 | **Bakın** 2.00+0.52 | **çalılar** 2.65+0.37 | **parlıyor** 3.03+0.41  (speech 0.55–3.44 s)

| t s | frame | cue | what | naive LU | applied LU | mix momentary LUFS |
|---|---|---|---|---|---|---|
| 0.000 | 0.0 | crickets | night cricket bed (loop-safe chirps, 4 near + 2 far voices) | — | bed -36.9 (abs) | -35.4 |
| 0.000 | 0.0 | wind | gentle night wind, slow gusts | — | bed -46.5 (abs) | -45.0 |
| 1.000 | 30.0 | glow | bush-glow shimmer (f30) | -14 | -20.0 | -31.9 |
| 2.500 | 75.0 | glow | bush-glow shimmer (f75) | -14 | -20.0 | -31.9 |
| 4.000 | 120.0 | glow | bush-glow shimmer (f120) | -14 | -20.0 | -31.9 |

ffmpeg ebur128 cross-check:
```
Summary:
  Integrated loudness:
    I:         -14.0 LUFS
    Threshold: -24.3 LUFS
  Loudness range:
    LRA:         2.0 LU
    Threshold: -33.5 LUFS
    LRA low:   -14.5 LUFS
    LRA high:  -12.5 LUFS
  True peak:
    Peak:       -1.2 dBFS
```

## p2v3

- Master: integrated **-14.05 LUFS**, true peak **-1.20 dBTP**, LRA 0.7 LU, max momentary -9.1 LUFS, master gain +7.35 dB
- Limiter: max GR 6.56 dB, active (>0.1 dB) on 22.96 % of samples
- Stems: voice -12.2 LUFS, music -18.1 LUFS, sfx -29.8 LUFS (stem peaks dBFS: voice -0.6, music -6.7, sfx -19.8)
- Music section gains (dB): wonder +0.0, tiptoe -0.6, warm +0.0, sad +0.0, cliff +0.0
- Dialogue: **Hadi** 1.49+0.33 | **bakalım** 1.81+0.46 | **yavaşça** 2.48+0.60  (speech 1.49–3.08 s)

| t s | frame | cue | what | naive LU | applied LU | mix momentary LUFS |
|---|---|---|---|---|---|---|
| 0.000 | 0.0 | crickets | night cricket bed (loop-safe chirps, 4 near + 2 far voices) | — | bed -37.4 (abs) | -30.1 |
| 0.000 | 0.0 | wind | gentle night wind, slow gusts | — | bed -45.7 (abs) | -38.3 |

ffmpeg ebur128 cross-check:
```
Summary:
  Integrated loudness:
    I:         -14.1 LUFS
    Threshold: -24.0 LUFS
  Loudness range:
    LRA:         1.3 LU
    Threshold: -33.0 LUFS
    LRA low:   -14.0 LUFS
    LRA high:  -12.6 LUFS
  True peak:
    Peak:       -1.2 dBFS
```

## p2v4

- Master: integrated **-14.00 LUFS**, true peak **-1.20 dBTP**, LRA 0.9 LU, max momentary -9.4 LUFS, master gain +1.30 dB
- Limiter: max GR 0.02 dB, active (>0.1 dB) on 0.00 % of samples
- Stems: voice -12.6 LUFS, music -20.3 LUFS, sfx -35.6 LUFS (stem peaks dBFS: voice -1.7, music -8.5, sfx -27.3)
- Music section gains (dB): wonder +0.0, tiptoe +0.0, warm -2.5, sad +0.0, cliff +0.0
- Dialogue: **Yavaş** 1.70+0.62 | **olun** 2.32+0.27 | **çocuklar** 2.59+0.69 | **korkutmayın** 3.48+0.89  (speech 1.70–4.37 s)

| t s | frame | cue | what | naive LU | applied LU | mix momentary LUFS |
|---|---|---|---|---|---|---|
| 0.000 | 0.0 | crickets | night cricket bed (loop-safe chirps, 4 near + 2 far voices) | — | bed -37.4 (abs) | -36.1 |
| 0.000 | 0.0 | wind | gentle night wind, slow gusts | — | bed -46.5 (abs) | -45.2 |

ffmpeg ebur128 cross-check:
```
Summary:
  Integrated loudness:
    I:         -14.0 LUFS
    Threshold: -24.1 LUFS
  Loudness range:
    LRA:         0.9 LU
    Threshold: -33.0 LUFS
    LRA low:   -13.6 LUFS
    LRA high:  -12.7 LUFS
  True peak:
    Peak:       -1.2 dBFS
```

## p2v5

- Master: integrated **-14.00 LUFS**, true peak **-3.22 dBTP**, LRA 1.7 LU, max momentary -10.2 LUFS, master gain +7.58 dB
- Limiter: max GR -0.00 dB, active (>0.1 dB) on 0.00 % of samples
- Stems: voice -99.0 LUFS, music -14.2 LUFS, sfx -28.2 LUFS (stem peaks dBFS: voice -240.0, music -3.6, sfx -9.1)
- Music section gains (dB): wonder +0.0, tiptoe +0.0, warm +0.0, sad -4.3, cliff +0.0
- Dialogue: none

| t s | frame | cue | what | naive LU | applied LU | mix momentary LUFS |
|---|---|---|---|---|---|---|
| 0.000 | 0.0 | crickets | night cricket bed (loop-safe chirps, 4 near + 2 far voices) | — | bed -39.6 (abs) | -32.0 |
| 0.000 | 0.0 | wind | gentle night wind, slow gusts | — | bed -47.4 (abs) | -39.9 |
| 1.400 | 42.0 | hiccup | [ince hıçkırık] small startled catch-breath (f42) | -8 | -14.0 | -20.4 |

ffmpeg ebur128 cross-check:
```
Summary:
  Integrated loudness:
    I:         -14.0 LUFS
    Threshold: -24.0 LUFS
  Loudness range:
    LRA:         1.9 LU
    Threshold: -33.8 LUFS
    LRA low:   -14.8 LUFS
    LRA high:  -12.9 LUFS
  True peak:
    Peak:       -3.2 dBFS
```

## p2v6

- Master: integrated **-14.00 LUFS**, true peak **-2.93 dBTP**, LRA 1.7 LU, max momentary -10.1 LUFS, master gain +7.41 dB
- Limiter: max GR -0.00 dB, active (>0.1 dB) on 0.00 % of samples
- Stems: voice -99.0 LUFS, music -14.6 LUFS, sfx -22.7 LUFS (stem peaks dBFS: voice -240.0, music -3.2, sfx -9.3)
- Music section gains (dB): wonder +0.0, tiptoe +0.0, warm +0.0, sad +0.0, cliff -3.0
- Dialogue: none

| t s | frame | cue | what | naive LU | applied LU | mix momentary LUFS |
|---|---|---|---|---|---|---|
| 0.000 | 0.0 | crickets | night cricket bed (loop-safe chirps, 4 near + 2 far voices) | — | bed -40.9 (abs) | -33.5 |
| 0.000 | 0.0 | wind | gentle night wind, slow gusts | — | bed -48.5 (abs) | -41.0 |
| 0.600 | 18.0 | sob | childlike sob breath 1 (f18) | -7 | -13.0 | -19.6 |
| 1.833 | 55.0 | sob | childlike sob breath 2 (f55) | -6 | -12.0 | -18.6 |
| 3.167 | 95.0 | sob | childlike sob breath 3 (f95) | -5 | -11.0 | -17.6 |

ffmpeg ebur128 cross-check:
```
Summary:
  Integrated loudness:
    I:         -14.0 LUFS
    Threshold: -24.0 LUFS
  Loudness range:
    LRA:         1.9 LU
    Threshold: -33.2 LUFS
    LRA low:   -14.7 LUFS
    LRA high:  -12.7 LUFS
  True peak:
    Peak:       -2.9 dBFS
```

## Music map (curious night adventure, F lydian world, 3/4 @ 72 bpm, bar = 2.5 s)

| time s | video | music |
|---|---|---|
| 0.500 | V1 | V1 wonder: rising music-box sparkle on the [vınnn], Fmaj7 -> G |
| 5.000 | V2 | V2 tiptoe: short stepping notes, Dm7, quiet |
| 10.000 | V3 | V3 creep: steps lower, C -> Dm7 |
| 15.000 | V4 | V4 warm: Bilge Dede line, celesta joins, Fadd9 |
| 20.000 | V5 | V5 sad: sparse Dm -> Am7 under the hiccup |
| 25.000 | V6 | V6 cliff: open fifth D-A-E, unresolved, rings out |
