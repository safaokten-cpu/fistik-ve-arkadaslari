# Part 2 music: curious night adventure (NOT the Part-1 lullaby — separate file, Part 1 untouched).
# Same F-lydian pentatonic world, 3/4 @ 72 bpm (bar = 2.5 s, each video = 2 bars) so the two parts
# feel like one episode. Arc: wonder (light falls) -> tiptoe (creep closer) -> warm (Bilge Dede
# reassures) -> sad (hiccup) -> unresolved cliff (crying behind the bush).
import os
import sys

import numpy as np

HERE = os.path.dirname(os.path.abspath(__file__))
AUDIO = os.path.dirname(HERE)
sys.path.insert(0, AUDIO)
sys.path.insert(0, HERE)

from dsp import SR, ns, rng, pan, place, fades, make_ir, convolve_st, integrated, hp, dbg  # noqa: E402
import instruments as I  # noqa: E402
import timeline as T  # noqa: E402  (p2)

N = ns(T.TOTAL)
BEAT, BAR = T.BEAT, T.BAR
F = I.m2f

# ---------------------------------------------------------------- the tune
# (abs time, duration, midi) — music-box / celesta, F major pentatonic + lydian B colour
MELODY = [
    # V1 - wonder: the light falls, a rising sparkle question
    (0.500, 0.55, 84), (1.333, 0.55, 89), (2.000, 0.80, 86),
    (2.917, 0.70, 84), (3.750, 1.10, 81),
    # V2 - tiptoe: short stepping notes, Pıtırcık whispers
    (5.000, 0.45, 81), (5.667, 0.45, 84), (6.333, 0.45, 86),
    (7.500, 0.55, 84), (8.333, 0.45, 81), (9.167, 0.70, 79),
    # V3 - creep closer: same steps a shade lower, longer
    (10.000, 0.55, 79), (10.833, 0.55, 81), (11.667, 0.55, 84),
    (12.500, 1.40, 81), (14.167, 0.65, 77),
    # V4 - warm: Bilge Dede's low reassuring line
    (15.000, 0.90, 72), (16.250, 0.90, 76), (17.500, 1.10, 79),
    (18.750, 1.10, 76),
    # V5 - sad: sparse, the hiccup answers a hanging note
    (20.000, 0.70, 77), (21.250, 0.70, 74), (22.500, 1.60, 72),
    # V6 - cliff: two soft steps then an open fifth that never resolves
    (25.000, 0.80, 74), (26.250, 0.80, 77), (27.500, 2.40, 72),
]

# pad chords (start, end, midi)
PAD = [
    (0.000, 2.500, [53, 57, 60, 64]),       # Fmaj7 wonder
    (2.500, 5.000, [55, 59, 62, 67]),       # G lydian lift
    (5.000, 7.500, [50, 53, 57, 60]),       # Dm7 tiptoe
    (7.500, 10.000, [53, 57, 60, 64]),      # F
    (10.000, 12.500, [48, 55, 60, 64]),     # C creep
    (12.500, 15.000, [50, 53, 57, 60]),     # Dm7
    (15.000, 17.500, [53, 57, 60, 64, 67]), # Fadd9 warm
    (17.500, 20.000, [55, 59, 62, 67]),     # G
    (20.000, 22.500, [50, 53, 57, 64]),     # Dm sad
    (22.500, 25.000, [45, 52, 57, 60]),     # Am7 hanging
    (25.000, 27.500, [50, 53, 57, 62]),     # Dm(sus colour) cliff
    (27.500, 30.000, [50, 57, 62]),         # open fifth D-A-E, unresolved to the end
]

BASS = [
    (0.000, 41), (2.500, 43), (5.000, 38), (7.500, 41), (10.000, 36), (12.500, 38),
    (15.000, 41), (17.500, 43), (20.000, 38), (22.500, 33), (25.000, 38), (27.500, 38),
]

# celesta doubles the melody only in the warm V4 and the sad V5-V6
CELESTA_DOUBLES = [(t, d, m) for (t, d, m) in MELODY if 15.0 <= t]

SEC_LUFS = {"wonder": -25.0, "tiptoe": -25.5, "warm": -24.0, "sad": -26.0, "cliff": -25.0}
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


R = rng(20260116)


def _r():
    return rng(int(R.integers(1 << 30)))


def _vel(t):
    if t < 5.0:
        return 0.62
    if t < 15.0:
        return 0.5
    if t < 20.0:
        return 0.66
    if t < 25.0:
        return 0.48
    return 0.55


def build():
    b = Band()
    for name, send in [("celesta", 0.26), ("musicbox", 0.24), ("vibes", 0.22), ("pad", 0.30),
                       ("pluck", 0.10), ("triangle", 0.30)]:
        b.track(name, send)

    for (t, d, m) in MELODY:
        v = _vel(t) * (0.9 + 0.2 * float(_r().uniform()))
        if t < 15.0:
            b.add("musicbox", I.musicbox(F(m), 0.75 * v, _r()), t, 0.12)
        elif t < 25.0:
            b.add("celesta", I.celesta(F(m), 0.85 * v, _r()), t, 0.10)
            b.add("musicbox", I.musicbox(F(m), 0.45 * v, _r()), t, -0.15)
        else:
            b.add("celesta", I.celesta(F(m), 0.8 * v, _r(), dur=1.8), t, 0.05)
            b.add("musicbox", I.musicbox(F(m), 0.45 * v, _r()), t, -0.1)

    for (t0, t1, ms) in PAD:
        vel = 0.5 * (0.8 if t0 < 15.0 else 1.0)
        if t0 >= 25.0:
            vel = 0.55
        b.add("pad", I.pad([F(m) for m in ms], t1 - t0 - 0.05, vel, _r(),
                           att=0.45 if t0 < 25.0 else 0.55, rel=0.6), t0, 0.0)

    for (t, m) in BASS:
        b.add("pluck", I.pluck(F(m), 0.7 * _vel(t), _r(), dur=1.1, bright=0.35), t, -0.05)

    for (t, d, m) in CELESTA_DOUBLES:
        b.add("vibes", I.vibes(F(m), 0.4, _r(), dur=1.5, damp=0.8, trem_depth=0.18), t, -0.3)

    for t, g in [(0.5, 0.55), (15.0, 0.5), (20.0, 0.35)]:
        b.add("triangle", I.triangle(g, _r(), dur=1.2), t, 0.3)

    b.cues += [
        (0.5, "V1 wonder: rising music-box sparkle on the [vınnn], Fmaj7 -> G"),
        (5.0, "V2 tiptoe: short stepping notes, Dm7, quiet"),
        (10.0, "V3 creep: steps lower, C -> Dm7"),
        (15.0, "V4 warm: Bilge Dede line, celesta joins, Fadd9"),
        (20.0, "V5 sad: sparse Dm -> Am7 under the hiccup"),
        (25.0, "V6 cliff: open fifth D-A-E, unresolved, rings out"),
    ]
    return b


def render(b, ref=-26.0):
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
    e = ns(T.TOTAL - 0.08)
    out[:, e:] *= np.linspace(1, 0, N - e)[None, :]
    return out, levels
