# Picture timeline (read-only mirror of SCRIPT.md) for "Fıstık ve Arkadaşları – 1. Bölüm: Kayıp Yıldız",
# Part 1: six independent 5.000 s videos (150 frames @ 30 fps). Everything the SFX / music / mix modules
# need is a module-level constant or a small helper: voice windows per video, SFX cue frames (snore loop,
# whoosh/tıng, flutter, twinkle, yawn), wind/cricket bed levels, music section markers (absolute 30 s time).
import json
import os

FPS = 30
NV = 6
DUR = 5.0                       # per video, seconds (150 / 30)
N = int(round(DUR * FPS))       # 150 frames
TOTAL = NV * DUR                # 30.0 s across the whole part
fr = lambda f: f / FPS          # frame -> seconds (video-local)


def abs_t(v, f):
    """frame f of video v (1-based video) -> absolute seconds on the 30 s part timeline"""
    return (v - 1) * DUR + f / FPS


def v_of(t):
    """absolute seconds -> video index 1..6"""
    return min(NV, int(t // DUR) + 1)


# ---------------------------------------------------------------- voice (SCRIPT.md beat tables)
# video -> (start frame, end frame, character, line)  — speech must end by the end frame
VOICE = {
    1: (40, 130, "Fıstık", "Bir yıldız, iki yıldız, üç yıldız!"),
    2: (15, 110, "Pıtırcık", "Dört, beş, altı, yedi, sekiz!"),
    3: (25, 120, "Pofuduk", "Dokuuzuz… on…"),
    4: (55, 135, "Fıstık", "Pofuduk yine uyudu!"),
    5: None,                      # silent beat
    6: None,                      # cliffhanger, no dialogue
}
VOICE_WIN = {v: (VOICE[v][0], VOICE[v][1]) for v in range(1, 5)}

# ---------------------------------------------------------------- SFX cue frames (video-local)
SNORE = {4: (0, 150), 5: (0, 150)}        # snore loop runs the whole of V4 and V5 (Pofuduk keeps sleeping)
SNORE_LEVEL = {4: 1.0, 5: 0.55}           # V5 = distant snore
WHOOSH_F = 75                              # V6 [vınnn] streak whoosh  (t = 2.500 s)
TING_F = 100                               # V6 [tıng] sparkle ping    (t = 3.333 s)
CRICKET_CUT_F = {6: 70}                    # V6: crickets die just before the whoosh ("cırcır kesilir")
FLUTTER_FS = [18, 52, 86, 118]             # V2 wing-flutter bursts (Pıtırcık bouncing)
YAWN_F = (38, 118)                         # V3 yawn sigh spans most of the voice window
TWINKLE_FS = [28, 66, 108]                 # V5 star twinkles
WIND_LEVEL = {1: 0.55, 2: 0.5, 3: 0.5, 4: 0.6, 5: 0.85, 6: 0.5}
CRICKET_LEVEL = {1: 1.0, 2: 0.9, 3: 0.9, 4: 0.85, 5: 1.0, 6: 0.95}

# ---------------------------------------------------------------- music (absolute 30 s timeline)
# gentle night lullaby, music-box/celesta, 3/4 @ 72 bpm -> beat 0.8333 s, bar 2.5 s, each video = 2 bars
BPM = 72.0
BEAT = 60.0 / BPM               # 0.83333 s
BAR = 3 * BEAT                  # 2.5 s  (half a video)
SECTIONS = [                    # (name, abs start, abs end) - level automation + cue sheet
    ("bed", 0.0, 20.0),         # V1-V4 soft music-box bed under the counting dialogue
    ("warm", 20.0, 25.0),       # V5 warmer, rising anticipation
    ("lift", 25.0, 27.5),       # V6 suspense lift up to the streak whoosh
    ("cut", 27.5, 28.333),      # music gated silent on the whoosh (empty, kept for the report)
    ("resolve", 28.333, 29.0),  # sparkle resolve on the tıng
    ("wonder", 29.0, 30.0),     # sustained wonder chord to the end
]
WHOOSH_T = abs_t(6, WHOOSH_F)   # 27.500
TING_T = abs_t(6, TING_F)       # 28.333

# ---------------------------------------------------------------- words.json helper
def words(path=None):
    path = path or os.path.join(os.path.dirname(os.path.dirname(os.path.abspath(__file__))),
                                "voice", "words.json")
    return json.load(open(path, encoding="utf-8"))


def spans(ws, merge=0.3):
    """words.json entries [(w,t,d)] -> merged speech spans [(start, end)]"""
    out = []
    for w in ws:
        s, e = float(w["t"]), float(w["t"]) + float(w["d"])
        if out and s - out[-1][1] < merge:
            out[-1][1] = max(out[-1][1], e)
        else:
            out.append([s, e])
    return out
