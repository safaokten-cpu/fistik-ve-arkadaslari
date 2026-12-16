# Original gentle night lullaby for "Fıstık ve Arkadaşları – 1. Bölüm: Kayıp Yıldız" (NOT a march):
# music-box / celesta theme in F lydian-ish pentatonic colour, 3/4 at 72 bpm (bar = 2.5 s = half a video,
# every video = exactly 2 bars). One continuous 30 s render on the absolute part timeline, sliced per video
# by mix.py. Sections: V1-V4 soft bed | V5 warmer + rising anticipation | V6 suspense lift -> hard cut on
# the streak whoosh (27.5 s) -> small sparkle resolve on the tıng (28.333 s) -> sustained wonder chord.
import numpy as np
from dsp import SR, ns, rng, pan, place, fades, dbg, make_ir, convolve_st, integrated, hp
import instruments as I
import timeline as T

N = ns(T.TOTAL)                      # 30.000 s = 1,440,000 samples
BEAT, BAR = T.BEAT, T.BAR            # 0.8333 s, 2.5 s
F = I.m2f

# ---------------------------------------------------------------- the tune
# (abs time, duration, midi) - music-box/celesta melody, F major pentatonic (F G A C D) + lydian B colour
MELODY = [
    # V1 - "Bir yıldız, iki yıldız, üç yıldız!" (gentle, curious)
    (0.000, 0.80, 81), (0.833, 0.80, 84), (1.667, 0.83, 86),
    (2.500, 1.60, 84), (4.167, 0.80, 81),
    # V2 - Pıtırcık speeds up: the phrase hops a little more
    (5.000, 0.70, 86), (5.833, 0.70, 84), (6.667, 0.80, 81),
    (7.500, 0.80, 84), (8.333, 0.80, 86), (9.167, 0.80, 84),
    # V3 - sleepy: lower, longer
    (10.000, 0.80, 84), (10.833, 0.80, 81), (11.667, 0.83, 79),
    (12.500, 1.60, 81), (14.167, 0.80, 77),
    # V4 - sparse under the snoring and "Pofuduk yine uyudu!"
    (15.000, 0.80, 77), (16.667, 0.80, 81),
    (17.500, 0.80, 79), (18.333, 1.40, 77),
    # V5 - warmer, the line lifts towards the bright star
    (20.000, 0.80, 81), (20.833, 0.80, 84), (21.667, 0.83, 86),
    (22.500, 0.70, 84), (23.333, 0.70, 86), (24.167, 0.40, 89),
    (24.583, 0.30, 91), (24.917, 0.30, 93),
    # V6 lift - suspense arpeggio climbing into the streak (cut at 27.5)
    (25.000, 0.35, 86), (25.417, 0.35, 89), (25.833, 0.35, 91), (26.250, 0.35, 93),
    (26.667, 0.35, 96), (27.083, 0.42, 98),
    # resolve on the tıng + wonder chord to the end
    (28.333, 0.25, 96), (28.583, 0.25, 93), (28.833, 0.40, 89),
    (29.000, 1.00, 89),
]

# pad chords (start, end, midi) - F lydian world (B natural in the G chord)
PAD = [
    (0.000, 2.500, [53, 57, 60, 64]),      # Fmaj7
    (2.500, 5.000, [50, 53, 57, 60]),      # Dm7
    (5.000, 7.500, [55, 59, 62, 67]),      # G (lydian II)
    (7.500, 10.000, [48, 55, 60, 64]),     # C
    (10.000, 12.500, [53, 57, 60, 64]),    # F
    (12.500, 15.000, [57, 60, 64, 67]),    # Am7
    (15.000, 17.500, [55, 59, 62, 67]),    # G
    (17.500, 20.000, [48, 55, 60, 64]),    # C
    (20.000, 22.500, [53, 57, 60, 64, 67]),  # Fadd9 (warm)
    (22.500, 25.000, [50, 53, 57, 60]),    # Dm7
    (25.000, 26.500, [50, 53, 57, 60]),    # Dm (lift, swelling)
    (26.500, 27.500, [55, 57, 62, 67]),    # Gsus->G, tension, cut at 27.5
    (29.000, 30.000, [53, 57, 60, 64, 67]),  # Fadd9 wonder chord
]

BASS = [  # soft pizzicato roots, one per bar
    (0.000, 41), (2.500, 38), (5.000, 43), (7.500, 36), (10.000, 41), (12.500, 45),
    (15.000, 43), (17.500, 36), (20.000, 41), (22.500, 38), (25.000, 38), (26.500, 43),
    (29.000, 41),
]

VIBES_DOUBLES = [(t, d, m) for (t, d, m) in MELODY if 20.0 <= t < 25.0]   # V5 warm doubling

# music section targets (absolute integrated LUFS of the music stem in that window)
SEC_LUFS = {"bed": -25.5, "warm": -24.5, "lift": -23.5, "cut": None, "resolve": -27.0, "wonder": -24.5}

# relative balance inside the music (LU)
TARGET = {"celesta": 0.0, "musicbox": -1.0, "vibes": -3.5, "pad": -6.5, "pluck": -7.5, "triangle": -16.0}


class Band:
    def __init__(self):
        self.tr, self.send, self.cues = {}, {}, []

    def track(self, name, send):
        if name not in self.tr:
            self.tr[name] = np.zeros((2, N))
            self.send[name] = send
        return self.tr[name]

    def add(self, name, x, t, p=0.0, g=1.0):
        place(self.track(name, self.send[name]), pan(x, p) if np.ndim(x) == 1 else x, t, g)


R = rng(20260115)


def _r():
    return rng(int(R.integers(1 << 30)))


def _vel(t):
    """section dynamics: soft bed, warmer V5, crescendo through the V6 lift"""
    if t < 20.0:
        return 0.55
    if t < 25.0:
        return 0.68
    if t < T.WHOOSH_T:
        return 0.55 + 0.45 * (t - 25.0) / (T.WHOOSH_T - 25.0)
    return 0.7


def build():
    b = Band()
    for name, send in [("celesta", 0.26), ("musicbox", 0.24), ("vibes", 0.22), ("pad", 0.30),
                       ("pluck", 0.10), ("triangle", 0.30)]:
        b.track(name, send)

    # melody: music box through the bed, celesta joins from V5 and leads the lift
    for (t, d, m) in MELODY:
        v = _vel(t) * (0.9 + 0.2 * float(_r().uniform()))
        if t < 20.0:
            b.add("musicbox", I.musicbox(F(m), 0.75 * v, _r()), t, 0.12)
        elif t < T.WHOOSH_T:
            b.add("celesta", I.celesta(F(m), 0.85 * v, _r()), t, 0.10)
            b.add("musicbox", I.musicbox(F(m), 0.45 * v, _r()), t, -0.15)
        else:  # resolve + wonder
            b.add("celesta", I.celesta(F(m), 0.9 * v, _r(), dur=1.6), t, 0.05)
            b.add("musicbox", I.musicbox(F(m), 0.5 * v, _r()), t, -0.1)

    # pad harmony
    for (t0, t1, ms) in PAD:
        vel = 0.5 * (0.75 if t0 < 20.0 else 1.0)
        if t0 >= 25.0 and t0 < T.WHOOSH_T:
            vel = 0.75                      # suspense swell
        if t0 >= 29.0:
            vel = 0.65
        b.add("pad", I.pad([F(m) for m in ms], t1 - t0 - 0.05, vel, _r(),
                           att=0.45 if t0 < 25.0 else 0.3, rel=0.5), t0, 0.0)

    # soft pizzicato bass
    for (t, m) in BASS:
        b.add("pluck", I.pluck(F(m), 0.7 * _vel(t), _r(), dur=1.1, bright=0.35), t, -0.05)

    # V5 warm vibes doubling of the melody
    for (t, d, m) in VIBES_DOUBLES:
        b.add("vibes", I.vibes(F(m), 0.4, _r(), dur=1.4, damp=0.8, trem_depth=0.18), t, -0.3)

    # tiny triangle accents on the section turns
    for t, g in [(20.0, 0.5), (25.0, 0.55), (29.0, 0.45)]:
        b.add("triangle", I.triangle(g, _r(), dur=1.2), t, 0.3)

    b.cues += [
        (0.0, "V1 bed: music-box theme (F lydian), pad Fmaj7 -> Dm7, pizz bass, 72 bpm 3/4"),
        (5.0, "V2: the phrase hops with Pıtırcık (G lydian colour)"),
        (10.0, "V3: sleepy lower line (F -> Am7)"),
        (15.0, "V4: sparse music box under the snore + 'Pofuduk yine uyudu!'"),
        (20.0, "V5 warmer: celesta joins, vibes double the melody, line lifts F6-G6-A6"),
        (25.0, "V6 suspense lift: swelling Dm pad + rising celesta arpeggio, crescendo"),
        (T.WHOOSH_T, "HARD CUT on the [vınnn] streak whoosh - music gated silent"),
        (T.TING_T, "sparkle resolve on the [tıng]: C7-A6-F6 celesta answer"),
        (29.0, "sustained Fadd9 wonder chord + soft triangle, rings to 30.0"),
    ]
    return b


def render(b, ref=-26.0):
    """normalise each track, sum, add the night-garden reverb, apply the whoosh cut + end fade.
    Returns (stereo (2, N30), per-track measured levels)."""
    hall = make_ir(1.35, 711, pre=0.015, hf=1.3)
    dry = np.zeros((2, N))
    wet = np.zeros((2, N))
    levels = {}
    for k, x in b.tr.items():
        if not np.any(x):
            continue
        L = integrated(x)
        g = dbg(ref + TARGET.get(k, -6) - L) if np.isfinite(L) and L > -70 else 1.0
        levels[k] = (round(float(L), 1), round(ref + TARGET.get(k, -6), 1))
        x = x * g
        b.tr[k] = x
        dry += x
        wet += b.send[k] * x
    out = dry + 0.65 * convolve_st(wet.mean(0), hall)
    out = hp(out, 32, 2)

    # hard cut on the streak whoosh (kills every tail), open again on the tıng
    gate = np.ones(N)
    a, z = ns(T.WHOOSH_T - 0.015), ns(T.WHOOSH_T + 0.005)
    gate[a:z] = np.linspace(1, 0, z - a)
    a2, z2 = ns(T.TING_T - 0.010), ns(T.TING_T + 0.012)
    gate[z:a2] = 0.0
    gate[a2:z2] = np.linspace(0, 1, z2 - a2)
    out *= gate[None, :]
    # gentle end of part
    e = ns(T.TOTAL - 0.08)
    out[:, e:] *= np.linspace(1, 0, N - e)[None, :]
    return out, levels
