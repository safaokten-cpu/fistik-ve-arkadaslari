# Part 2 picture timeline: "Gökten Düşen Işık" (6 x 5.000 s, 150 frames @ 30 fps each).
# Separate from Part 1's timeline.py — Part 1 stays untouched. Shares only dsp/instruments/sfx_gen.
# Story beats: light falls into the bushes + Pofuduk startles awake (V1), Pıtırcık whispers (V2),
# Fıstık creeps closer (V3), Bilge Dede reassures (V4), faint hiccup (V5), crying cliffhanger (V6).
import json
import os

FPS = 30
NV = 6
DUR = 5.0
N = int(round(DUR * FPS))       # 150 frames
TOTAL = NV * DUR                # 30.0 s
fr = lambda f: f / FPS

ROOT = os.path.dirname(os.path.dirname(os.path.dirname(os.path.abspath(__file__))))

# video -> (start frame, end frame, character, line)
VOICE = {
    1: (45, 145, "Pofuduk", "Ne oldu? Sabah mı oldu?"),
    2: (30, 135, "Pıtırcık", "Şşş! Bakın, çalılar parlıyor!"),
    3: (35, 125, "Fıstık", "Hadi bakalım… yavaşça…"),
    4: (40, 145, "Bilge Dede", "Yavaş olun çocuklar, korkutmayın."),
    5: None,
    6: None,
}
VOICE_WIN = {v: (VOICE[v][0], VOICE[v][1]) for v in range(1, 5)}

# ---------------------------------------------------------------- SFX cue frames (video-local)
WHOOSH_F = 15                              # V1 [vınnn] light falls (t = 0.500 s)
TING_F = 40                                 # V1 [tıng!] landing sparkle (t = 1.333 s)
HICCUP_F = 42                               # V5 faint hiccup (t = 1.400 s)
SOB_FS = [18, 55, 95]                       # V6 sob breaths
GLOW_FS = [30, 75, 120]                     # V2 bush-glow shimmers
CRICKET_LEVEL = {1: 1.0, 2: 0.95, 3: 0.9, 4: 0.9, 5: 0.7, 6: 0.6}
WIND_LEVEL = {1: 0.55, 2: 0.5, 3: 0.55, 4: 0.5, 5: 0.45, 6: 0.4}

# ---------------------------------------------------------------- music (absolute 30 s timeline)
# curious night adventure: same F-lydian world as Part 1, 3/4 @ 72 bpm, bar = 2.5 s
BPM = 72.0
BEAT = 60.0 / BPM
BAR = 3 * BEAT
SECTIONS = [
    ("wonder", 0.0, 5.0),       # V1 light falls
    ("tiptoe", 5.0, 15.0),      # V2-V3 cautious approach
    ("warm", 15.0, 20.0),       # V4 Bilge Dede reassures
    ("sad", 20.0, 25.0),        # V5 hiccup
    ("cliff", 25.0, 30.0),      # V6 crying, unresolved
]
WHOOSH_T = (WHOOSH_F) / FPS    # 0.500 abs (V1)
TING_T = (TING_F) / FPS        # 1.333 abs (V1)


def words(path=None):
    path = path or os.path.join(ROOT, "voice", "words_p2.json")
    return json.load(open(path, encoding="utf-8"))


def spans(ws, merge=0.3):
    out = []
    for w in ws:
        s, e = float(w["t"]), float(w["t"]) + float(w["d"])
        if out and s - out[-1][1] < merge:
            out[-1][1] = max(out[-1][1], e)
        else:
            out.append([s, e])
    return out
