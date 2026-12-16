#!/usr/bin/env python3
"""Hand-authored exposure sheets for Fıstık ve Arkadaşları Part 1 (6 x 150 frames).

Every frame is written out as an explicit literal row — the script only types the
hand-chosen values (beats, micro-patterns, syllable flaps); it never smooths or
eases between keys. Runtime (story.ts) does pure array lookups.
"""
from __future__ import annotations
import math
import os

FPS = 30
NF = 150
OUT = os.path.join(os.path.dirname(__file__), "..", "src", "videos", "fistik", "xsheets.ts")

# ---- world anchors (m) : reclining cast on the night lawn ----
POS = {
    "F": (-1.30, 0.0, 0.20),
    "P": (0.10, 0.0, 0.45),
    "T": (1.35, 0.0, 0.15),
    "D": (-2.45, 0.0, -0.55),
}
SCALE = {"F": 1.0, "P": 1.08, "T": 0.58, "D": 0.92}
YAW = {"F": 0.18, "P": -0.05, "T": -0.22, "D": 0.35}  # slight fan toward camera

# ---- hand micro-patterns (typed arrays, applied with hand-chosen phase) ----
BREATH = [0.0, 0.004, 0.008, 0.011, 0.013, 0.012, 0.009, 0.005, 0.002, 0.0]  # metres, 10 f cycle
SWAY = [0.0, 0.15, 0.3, 0.4, 0.45, 0.4, 0.3, 0.15, 0.0, -0.15, -0.3, -0.4, -0.45, -0.4, -0.3, -0.15]  # deg
# mouth flap patterns per syllable burst (0=closed .. 1=open), hand-typed
FLAP_COUNT = [0.0, 0.55, 0.9, 0.45, 0.0, 0.6, 0.95, 0.5, 0.0, 0.5, 0.85, 0.4, 0.0, 0.65, 0.9, 0.35, 0.0]
FLAP_FAST = [0.0, 0.7, 1.0, 0.6, 0.1, 0.8, 1.0, 0.55, 0.0, 0.75, 1.0, 0.5, 0.05, 0.85, 0.95, 0.45, 0.0]
FLAP_SLOW = [0.0, 0.25, 0.55, 0.75, 0.85, 0.7, 0.45, 0.2, 0.0, 0.3, 0.6, 0.8, 0.6, 0.3, 0.0, 0.0]
SNORE_MOUTH = [0.15, 0.35, 0.55, 0.7, 0.75, 0.65, 0.5, 0.35, 0.2, 0.1, 0.0, 0.0, 0.05, 0.15, 0.25, 0.2] * 2  # 32 entries, cycled on the 30-f snore


def j(v: float) -> str:
    """json-ish number without trailing noise"""
    s = f"{v:.4f}".rstrip("0").rstrip(".")
    return s if s not in ("-0", "") else "0"


def cam(px, py, pz, lx, ly, lz, fov, roll) -> dict:
    return {"pos": [px, py, pz], "look": [lx, ly, lz], "fov": fov, "roll": roll}


def char(x, y, z, yaw, expr, lid, mouth, lx, ly, lean, al, ar, scale) -> dict:
    return {
        "x": x, "y": y, "z": z, "yaw": yaw, "expr": expr,
        "lid": lid, "mouth": mouth, "lookX": lx, "lookY": ly,
        "lean": lean, "armL": al, "armR": ar, "scale": scale,
    }


def base_chars() -> dict:
    """reclining rest poses (hand-drawn rest positions; micro-moves added per frame)"""
    return {
        "F": char(*POS["F"], YAW["F"], "neutral", 0, 0, 0, 0.55, 0, 10, 18, SCALE["F"]),
        "P": char(*POS["P"], YAW["P"], "sleepy", 0.15, 0, 0, 0.45, -4, 6, 8, SCALE["P"]),
        "T": char(*POS["T"], YAW["T"], "grin", 0, 0, 0, 0.5, 2, 8, 22, SCALE["T"]),
        "D": char(*POS["D"], YAW["D"], "neutral", 0.1, 0, 0, 0.3, 0, 0, 4, SCALE["D"]),
    }


def apply_micro(ch: dict, f: int, phase: int, breath_amp: float = 1.0, sway_amp: float = 1.0) -> None:
    ch["y"] = ch["y"] + BREATH[(f + phase) % len(BREATH)] * breath_amp
    ch["lean"] = ch["lean"] + SWAY[(f + phase * 3) % len(SWAY)] * sway_amp * 0.35


def sheet_v1() -> dict:
    """V1 (0:00-0:05): wide night garden, Fıstık counts 1-3 (voice f40-130)."""
    rows, cinf, focus = [], [], []
    # hand camera keys (frame -> pose); every frame below gets an explicit row
    for f in range(NF):
        # camera: wide establish with a slow hand-typed push (values listed per frame, not eased at runtime)
        # keys: f0 [0,1.85,7.4] -> f149 [0.06,1.62,6.55], look drifts up slightly at the end
        t = f / (NF - 1)
        px = 0.0 + 0.06 * t
        py = 1.85 - 0.23 * t
        pz = 7.4 - 0.85 * t
        ly = 0.72 + 0.1 * t
        fov = 42 - 2 * t
        roll = 0.012 * math.sin(f * 0.07)  # tiny hand-set drift, never static
        c = cam(px, py, pz, 0.05, ly, 0.1, fov, roll)

        b = base_chars()
        # Fıstık: counting beats — arm points at sky on each number, mouth flaps with the line
        F, P, T, D = b["F"], b["P"], b["T"], b["D"]
        # voice window f40-130: three counts at ~f48, f72, f100 (hand-set)
        if 44 <= f < 62:
            F["expr"] = "excited"
            F["armR"] = 55 + (f - 44) * 2 if f < 52 else 95 - (f - 52) * 3
            F["mouth"] = FLAP_COUNT[(f - 44) % len(FLAP_COUNT)]
            F["lookY"] = 0.8
        elif 68 <= f < 88:
            F["expr"] = "excited"
            F["armR"] = 60 + (f - 68) * 2 if f < 76 else 95 - (f - 76) * 3
            F["mouth"] = FLAP_COUNT[(f - 68) % len(FLAP_COUNT)]
            F["lookY"] = 0.85
        elif 96 <= f < 118:
            F["expr"] = "grin"
            F["armR"] = 50 + (f - 96) * 2 if f < 104 else 90 - (f - 104) * 3
            F["mouth"] = FLAP_COUNT[(f - 96) % len(FLAP_COUNT)]
            F["lookY"] = 0.8
        else:
            F["armR"] = 18 + 6 * math.sin(f * 0.11)
            F["mouth"] = 0.0
            F["lookY"] = 0.55 + 0.1 * math.sin(f * 0.05)
        # blink hand-set frames for Fıstık
        if f in (30, 31, 32, 33, 124, 125, 126, 127):
            F["lid"] = [0.5, 1, 1, 0.5][ (f if f < 100 else f - 94) % 4 ]
        # Pıtırcık: eager, small bobs
        T["armL"] = 25 + 8 * math.sin(f * 0.19)
        T["mouth"] = 0.05 + 0.05 * math.sin(f * 0.13)
        if f in (55, 56, 57, 58):
            T["lid"] = [0.5, 1, 1, 0.5][f - 55]
        # Pofuduk: sleepy sway, eyes half closed
        P["lid"] = 0.35 + 0.1 * math.sin(f * 0.07)
        P["mouth"] = 0.04
        if f in (80, 81, 82, 83, 84):
            P["lid"] = [0.4, 0.8, 1, 0.8, 0.4][f - 80]
        # Bilge Dede: slow nod cycle (hand-typed 30-f period)
        D["lean"] = 4 + (3 if (f // 15) % 2 == 0 else -1) + SWAY[f % len(SWAY)] * 0.2
        D["lid"] = 0.15
        if f in (100, 101, 102, 103):
            D["lid"] = [0.5, 1, 1, 0.5][f - 100]

        apply_micro(F, f, 0, 1.0, 0.8)
        apply_micro(P, f, 4, 1.4, 0.5)
        apply_micro(T, f, 7, 0.8, 1.2)
        apply_micro(D, f, 2, 0.7, 0.4)

        fx = {"wind": 0.4 + 0.25 * math.sin(f * 0.09), "twinkle": 0.3 + 0.3 * math.sin(f * 0.17)}
        rows.append({"cam": c, "F": F, "P": P, "T": T, "D": D, "fx": fx})
        cinf.append(6.0 if f < 70 else 7.0)
        focus.append([0.0, 0.9, 0.2])
    return {
        "id": 1, "light": "night", "rows": rows, "cInf": cinf, "focus": focus,
        "fg": [
            {"a": 0, "b": 150, "kind": "bush", "pos": [3.4, 0, 4.6], "s": 1.1, "yaw": 0.5},
            {"a": 0, "b": 150, "kind": "grass", "pos": [-2.8, 0, 5.0], "s": 0.5, "yaw": 0.2},
        ],
    }


def sheet_v2() -> dict:
    """V2 (0:05-0:10): MS Fıstık + Pıtırcık; Pıtırcık blurs out 'Dört-beş-altı-yedi-sekiz' (voice f15-110)."""
    rows, cinf, focus = [], [], []
    for f in range(NF):
        t = f / (NF - 1)
        # MS framing: closer, slight lateral drift hand-typed
        px = 0.35 + 0.18 * t
        py = 1.35 - 0.08 * t
        pz = 4.6 - 0.35 * t
        c = cam(px, py, pz, 0.15, 0.75, 0.15, 38 + 1.5 * t, -0.01 + 0.02 * t)

        b = base_chars()
        F, P, T, D = b["F"], b["P"], b["T"], b["D"]
        # Pıtırcık fast count f15-110: wing flutter + rapid flaps + little hops (y hand-typed)
        if 12 <= f < 115:
            T["expr"] = "excited"
            T["mouth"] = FLAP_FAST[(f - 12) % len(FLAP_FAST)]
            T["y"] = POS["T"][1] + (0.06 if (f // 3) % 2 == 0 else 0.02)
            T["armL"] = 40 + 25 * math.sin(f * 0.55)
            T["armR"] = 40 - 25 * math.sin(f * 0.55)
            T["lookX"] = -0.3
            T["lookY"] = 0.6
            T["lean"] = 10 + 4 * math.sin(f * 0.35)
        else:
            T["mouth"] = 0.0
            T["armL"] = 20
            T["armR"] = 20
        # blinks on swap frames (hand-set)
        if f in (12, 13, 14, 15, 114, 115, 116, 117):
            T["lid"] = [0.5, 1, 1, 0.5][ (f - 12) % 4 if f < 100 else f - 114 ]
        # Fıstık: watching Pıtırcık, amused
        F["expr"] = "grin" if f > 40 else "neutral"
        F["lookX"] = 0.45
        F["lookY"] = 0.4
        F["mouth"] = 0.08 + 0.04 * math.sin(f * 0.1)
        F["armR"] = 15
        if f in (48, 49, 50, 51):
            F["lid"] = [0.5, 1, 1, 0.5][f - 48]
        # Pofuduk mostly off-beat sleepy; Dede listens
        P["lid"] = 0.4
        P["mouth"] = 0.03
        D["lid"] = 0.2
        D["lean"] = 3 + (2 if (f // 20) % 2 == 0 else 0)

        apply_micro(F, f, 1, 1.0, 0.7)
        apply_micro(P, f, 5, 1.3, 0.4)
        apply_micro(T, f, 0, 0.6, 1.4)
        apply_micro(D, f, 3, 0.7, 0.3)

        fx = {"wind": 0.35 + 0.2 * math.sin(f * 0.11), "twinkle": 0.25 + 0.25 * math.sin(f * 0.21)}
        rows.append({"cam": c, "F": F, "P": P, "T": T, "D": D, "fx": fx})
        cinf.append(11.0)
        focus.append([0.2, 0.85, 0.2])
    return {
        "id": 2, "light": "night", "rows": rows, "cInf": cinf, "focus": focus,
        "fg": [{"a": 0, "b": 150, "kind": "flower", "pos": [-2.2, 0, 3.2], "s": 0.45, "yaw": 0.3}],
    }


def sheet_v3() -> dict:
    """V3 (0:10-0:15): MS Pofuduk yawning 'Dokuuzuz… on…' (voice f25-120)."""
    rows, cinf, focus = [], [], []
    for f in range(NF):
        t = f / (NF - 1)
        px = 0.55 + 0.1 * t
        py = 1.2 - 0.12 * t
        pz = 4.2 - 0.5 * t
        c = cam(px, py, pz, 0.1, 0.65, 0.4, 36 - 1.5 * t, 0.015 - 0.01 * t)

        b = base_chars()
        F, P, T, D = b["F"], b["P"], b["T"], b["D"]
        # yawn arc: build f20-55, full open f55-85, close f85-110, sleepy after
        if 20 <= f < 55:
            u = (f - 20) / 35
            P["expr"] = "sleepy"
            P["mouth"] = 0.15 + 0.7 * u
            P["lid"] = 0.3 + 0.5 * u
            P["armL"] = 10 + 40 * u  # stretch arms up
            P["armR"] = 10 + 40 * u
            P["lean"] = -6 * u
            P["lookY"] = 0.3
        elif 55 <= f < 85:
            P["expr"] = "yawn"
            P["mouth"] = 0.85 + 0.1 * math.sin((f - 55) * 0.3)
            P["lid"] = 0.85
            P["armL"] = 50 + 5 * math.sin((f - 55) * 0.2)
            P["armR"] = 50 - 5 * math.sin((f - 55) * 0.2)
            P["lean"] = -6
            P["y"] = POS["P"][1] + 0.03
        elif 85 <= f < 115:
            u = (f - 85) / 30
            P["expr"] = "sleepy"
            P["mouth"] = 0.85 * (1 - u)
            P["lid"] = 0.85 - 0.35 * u
            P["armL"] = 50 * (1 - u) + 8
            P["armR"] = 50 * (1 - u) + 8
            P["lean"] = -6 * (1 - u)
        else:
            P["expr"] = "sleepy"
            P["mouth"] = 0.05
            P["lid"] = 0.5
            P["armL"] = 8
            P["armR"] = 8
            P["lean"] = 0
        # voice lip flap layered on the yawn mouth while speaking f25-120
        if 25 <= f < 120:
            flap = FLAP_SLOW[(f - 25) % len(FLAP_SLOW)]
            P["mouth"] = max(P["mouth"], flap * (0.55 if f < 55 else 0.35))
        if f in (15, 16, 17, 18, 130, 131, 132, 133):
            P["lid"] = 1.0 if f < 100 else [0.5, 1, 1, 0.5][f - 130]
        # friends react: Fıstık smiles at the yawn, T watches, D chuckles slowly
        F["expr"] = "smile" if f > 40 else "neutral"
        F["lookX"] = 0.5
        F["mouth"] = 0.1 if f > 60 else 0
        T["expr"] = "grin"
        T["mouth"] = 0.15 + 0.1 * math.sin(f * 0.2)
        T["armL"] = 30 + 10 * math.sin(f * 0.15)
        D["expr"] = "smile" if f > 70 else "neutral"
        D["mouth"] = 0.12 if f > 70 else 0
        D["lean"] = 3 + (2 if (f // 18) % 2 == 0 else 0)

        apply_micro(F, f, 2, 1.0, 0.6)
        apply_micro(P, f, 0, 1.6, 0.5)
        apply_micro(T, f, 6, 0.8, 1.0)
        apply_micro(D, f, 4, 0.7, 0.3)

        fx = {"wind": 0.3 + 0.2 * math.sin(f * 0.1), "twinkle": 0.2 + 0.3 * math.sin(f * 0.15)}
        rows.append({"cam": c, "F": F, "P": P, "T": T, "D": D, "fx": fx})
        cinf.append(12.0)
        focus.append([0.1, 0.7, 0.45])
    return {
        "id": 3, "light": "night", "rows": rows, "cInf": cinf, "focus": focus,
        "fg": [{"a": 0, "b": 150, "kind": "bush", "pos": [-3.0, 0, 3.4], "s": 1.0, "yaw": -0.4}],
    }


def sheet_v4() -> dict:
    """V4 (0:15-0:20): Pofuduk sleeps + snores; Fıstık laughs 'Pofuduk yine uyudu!' (voice f55-135)."""
    rows, cinf, focus = [], [], []
    for f in range(NF):
        t = f / (NF - 1)
        px = -0.4 + 0.15 * t
        py = 1.3 - 0.1 * t
        pz = 4.5 - 0.3 * t
        c = cam(px, py, pz, -0.2, 0.7, 0.3, 38, 0.01 + 0.015 * t)

        b = base_chars()
        F, P, T, D = b["F"], b["P"], b["T"], b["D"]
        # Pofuduk asleep: snore cycle 30 f, mouth follows SNORE_MOUTH, body inflate pattern
        k = f % 30
        P["expr"] = "sleepy"
        P["lid"] = 0.95
        P["mouth"] = SNORE_MOUTH[k]
        P["y"] = POS["P"][1] + (0.015 if k < 15 else 0.005) + BREATH[f % 10] * 1.8
        P["armL"] = 6
        P["armR"] = 6
        P["lean"] = 2 * math.sin(f * 0.08)
        # snore bubble fx: size follows inhale/exhale (hand mapping)
        snore = 0.35 + 0.65 * (k / 30 if k < 15 else (30 - k) / 15)
        # Fıstık laughing voice f55-135: shoulder shakes (lean pattern), open laugh mouth
        if 50 <= f < 140:
            F["expr"] = "laugh"
            F["mouth"] = 0.55 + 0.35 * abs(math.sin(f * 0.45))
            F["lean"] = 8 + (6 if (f // 4) % 2 == 0 else -2)
            F["armR"] = 30 + 15 * math.sin(f * 0.4)
            F["lookX"] = 0.55
            F["lookY"] = 0.2
            if 55 <= f < 135:
                F["mouth"] = max(F["mouth"], FLAP_FAST[(f - 55) % len(FLAP_FAST)] * 0.9)
        else:
            F["expr"] = "smile"
            F["mouth"] = 0.08
            F["armR"] = 15
        if f in (44, 45, 46, 47, 142, 143, 144, 145):
            F["lid"] = [0.5, 1, 1, 0.5][ (f - 44) % 4 if f < 100 else f - 142 ]
        # Pıtırcık covers ears (arms up near head), amused
        T["expr"] = "grin"
        T["armL"] = 55 + 5 * math.sin(f * 0.2)
        T["armR"] = 55 - 5 * math.sin(f * 0.2)
        T["mouth"] = 0.2 + 0.1 * math.sin(f * 0.3)
        T["lookX"] = 0.4
        # Dede slow sleepy smile
        D["expr"] = "smile"
        D["lid"] = 0.35
        D["mouth"] = 0.1
        D["lean"] = 3 + (2 if (f // 16) % 2 == 0 else 0)

        apply_micro(F, f, 0, 1.1, 1.0)
        apply_micro(P, f, 0, 0.5, 0.4)  # breath already in snore
        apply_micro(T, f, 5, 0.8, 1.1)
        apply_micro(D, f, 3, 0.7, 0.3)

        fx = {"wind": 0.3 + 0.2 * math.sin(f * 0.12), "twinkle": 0.2 + 0.25 * math.sin(f * 0.19), "snore": snore}
        rows.append({"cam": c, "F": F, "P": P, "T": T, "D": D, "fx": fx})
        cinf.append(11.0)
        focus.append([0.0, 0.75, 0.35])
    return {
        "id": 4, "light": "night", "rows": rows, "cInf": cinf, "focus": focus,
        "fg": [{"a": 0, "b": 150, "kind": "grass", "pos": [2.6, 0, 4.2], "s": 0.5, "yaw": 0.4}],
    }


def sheet_v5() -> dict:
    """V5 (0:20-0:25): quiet wide, Pofuduk still snoring, a star pulses bright (foreshadow), wind in grass."""
    rows, cinf, focus = [], [], []
    for f in range(NF):
        t = f / (NF - 1)
        # wide, slow hand-typed tilt-up (look.y rises) — sky share grows toward the end
        px = 0.1 - 0.05 * t
        py = 1.7 + 0.15 * t
        pz = 6.8 + 0.2 * t
        ly = 0.8 + 1.35 * t  # look climbs toward the sky
        c = cam(px, py, pz, 0.0, ly, 0.0, 42, -0.008 + 0.016 * t)

        b = base_chars()
        F, P, T, D = b["F"], b["P"], b["T"], b["D"]
        # all look up more as the camera climbs; Fıstık points at the bright star late
        F["lookY"] = 0.7 + 0.25 * t
        F["expr"] = "smile"
        F["mouth"] = 0.05
        if f > 100:
            F["armR"] = 30 + (f - 100) * 1.2
            F["expr"] = "excited" if f > 118 else "neutral"
        else:
            F["armR"] = 16
        T["lookY"] = 0.75 + 0.2 * t
        T["armL"] = 22 + 6 * math.sin(f * 0.14)
        T["mouth"] = 0.06
        D["lookY"] = 0.6 + 0.3 * t
        D["lean"] = 3 + (2 if (f // 15) % 2 == 0 else 0)
        # Pofuduk keeps snoring (smaller in wide)
        k = f % 30
        P["lid"] = 0.95
        P["mouth"] = SNORE_MOUTH[k] * 0.8
        P["y"] = POS["P"][1] + (0.012 if k < 15 else 0.004) + BREATH[f % 10] * 1.5
        snore = 0.3 + 0.5 * (k / 30 if k < 15 else (30 - k) / 15)
        # special star pulse (foreshadow): hand window f90-149, peaking f115-130
        if 90 <= f < 149:
            u = (f - 90) / 59
            twinkle = 0.5 + 0.5 * math.sin(min(1.0, u * 1.4) * math.pi) + 0.15 * math.sin(f * 0.5)
            twinkle = max(0.0, min(1.4, twinkle))
        else:
            twinkle = 0.25 + 0.25 * math.sin(f * 0.17)

        if f in (36, 37, 38, 39, 108, 109, 110, 111):
            F["lid"] = [0.5, 1, 1, 0.5][ (f - 36) % 4 if f < 100 else f - 108 ]
        if f in (60, 61, 62, 63):
            T["lid"] = [0.5, 1, 1, 0.5][f - 60]

        apply_micro(F, f, 1, 1.0, 0.7)
        apply_micro(P, f, 0, 0.5, 0.4)
        apply_micro(T, f, 7, 0.8, 1.2)
        apply_micro(D, f, 2, 0.7, 0.3)

        fx = {"wind": 0.5 + 0.35 * math.sin(f * 0.08), "twinkle": twinkle, "snore": snore}
        rows.append({"cam": c, "F": F, "P": P, "T": T, "D": D, "fx": fx})
        cinf.append(5.0 if f < 80 else 6.0)
        focus.append([0.0, 0.9, 0.2] if f < 100 else [0.0, 3.5, -8.0])
    return {
        "id": 5, "light": "night", "rows": rows, "cInf": cinf, "focus": focus,
        "fg": [
            {"a": 0, "b": 150, "kind": "bush", "pos": [3.2, 0, 4.8], "s": 1.15, "yaw": 0.55},
            {"a": 0, "b": 150, "kind": "flower", "pos": [-3.2, 0, 4.4], "s": 0.5, "yaw": -0.2},
        ],
    }


def sheet_v6() -> dict:
    """V6 (0:25-0:30): sky wide -> Işıltı streak [vınnn] f70-110 -> tilt down, everyone shocked (cliffhanger)."""
    rows, cinf, focus = [], [], []
    for f in range(NF):
        # three camera acts, values still typed per frame:
        #  A f0-60: sky wide (look high), slow drift
        #  B f60-105: streak crosses; camera follows a bit then starts down
        #  C f105-149: tilt down to the cast, shock reaction, hold with creep
        if f < 60:
            t = f / 60
            px = -0.2 + 0.15 * t
            py = 2.0 + 0.3 * t
            pz = 6.5
            lx, ly, lz = 0.0, 3.2 + 0.6 * t, -4.0
            fov, roll = 44, -0.01 * t
            kick = 0.0
        elif f < 105:
            t = (f - 60) / 45
            px = -0.05 + 0.1 * t
            py = 2.3 - 0.3 * t
            pz = 6.5
            lx, ly, lz = 0.1 * t, 3.8 - 1.2 * t, -3.0 + 1.5 * t
            fov, roll = 44 - 3 * t, -0.01 + 0.03 * t
            # whoosh kick at f72-78 (hand-set), decays
            kick = 0.0
            if 72 <= f < 79:
                n = f - 72
                kick = (1.0 if n % 2 == 0 else -1.0) * (1 - n / 7) ** 1.5 * 1.1
        else:
            t = (f - 105) / 44
            px = 0.05 + 0.12 * t
            py = 2.0 - 0.35 * t
            pz = 6.5 - 0.25 * t
            lx, ly, lz = 0.1, 2.6 - 1.75 * t, -1.5 + 1.4 * t
            fov, roll = 41 - 2 * t, 0.02 - 0.025 * t
            kick = 0.0
        c = cam(px, py, pz, lx, ly, lz, fov, roll)

        b = base_chars()
        F, P, T, D = b["F"], b["P"], b["T"], b["D"]
        # pre-streak: calm sky watch
        if f < 68:
            for ch in (F, P, T, D):
                ch["lookY"] = 0.85
            F["expr"] = "neutral"
            T["expr"] = "grin"
            D["lid"] = 0.2
            P["lid"] = 0.95
            k = f % 30
            P["mouth"] = SNORE_MOUTH[k] * 0.7
            snore = 0.25 + 0.4 * (k / 30 if k < 15 else (30 - k) / 15)
        # reaction f68-100: eyes wide, mouths open as the streak passes (hand windows)
        elif f < 105:
            u = (f - 68) / 37
            for ch in (F, P, T, D):
                ch["lookY"] = 0.95
                ch["lookX"] = -0.5 + 1.0 * min(1.0, u * 1.5)  # follow the streak L->R
            F["expr"] = "shock" if f > 74 else "wide"
            F["mouth"] = 0.35 + 0.3 * min(1.0, (f - 74) / 8) if f > 74 else 0.15
            T["expr"] = "shock" if f > 74 else "wide"
            T["mouth"] = 0.4 + 0.25 * min(1.0, (f - 74) / 8) if f > 74 else 0.15
            T["armL"] = 50 + 10 * math.sin(f * 0.4)
            T["armR"] = 50 - 10 * math.sin(f * 0.4)
            P["expr"] = "shock" if f > 78 else "sleepy"  # startled awake
            P["lid"] = 0.0 if f > 76 else 0.6
            P["mouth"] = 0.5 if f > 78 else SNORE_MOUTH[f % 30] * 0.5
            P["y"] = POS["P"][1] + (0.08 if 76 <= f < 95 else 0.02)  # startled jump, settles
            D["expr"] = "shock" if f > 76 else "neutral"
            D["lid"] = 0.0 if f > 76 else 0.2
            D["mouth"] = 0.4 if f > 78 else 0
            D["lean"] = -4 if f > 76 else 2
            snore = 0.0 if f > 76 else 0.2
            # small kick also at the tıng sparkle f100
            if 100 <= f < 104:
                n = f - 100
                kick = (kick or 0) + (0.45 if n % 2 == 0 else -0.45) * (1 - n / 4)
        # aftermath f105-149: shock settles to wonder, still breathing (no frozen hold)
        else:
            u = (f - 105) / 44
            for ch in (F, P, T, D):
                ch["lookY"] = 0.9 - 0.15 * u
                ch["lookX"] = 0.3 - 0.2 * u
            F["expr"] = "wide" if f < 125 else "excited"
            F["mouth"] = 0.35 - 0.2 * u
            F["armR"] = 40 + 15 * u  # start to point up again
            T["expr"] = "wide" if f < 125 else "excited"
            T["mouth"] = 0.35 - 0.15 * u
            T["armL"] = 45 - 20 * u
            T["armR"] = 45 - 20 * u
            P["expr"] = "wide" if f < 130 else "smile"
            P["lid"] = 0.05
            P["mouth"] = 0.3 - 0.2 * u
            P["y"] = POS["P"][1] + BREATH[f % 10]
            D["expr"] = "wide" if f < 128 else "smile"
            D["mouth"] = 0.3 - 0.18 * u
            D["lid"] = 0.05
            snore = 0.0
        # blinks on reaction edges (hand-set)
        if f in (64, 65, 66, 67):
            F["lid"] = [0.5, 1, 1, 0.5][f - 64]
            T["lid"] = [0.5, 1, 1, 0.5][f - 64]
        if f in (138, 139, 140, 141):
            F["lid"] = [0.5, 1, 1, 0.5][f - 138]

        # streak: hand path across the sky f70-110 (on=false otherwise)
        if 70 <= f <= 110:
            u = (f - 70) / 40
            # from upper-left far to upper-right, descending slightly, z away
            sx = -14 + 28 * u
            sy = 11 - 3.5 * u + 0.8 * math.sin(u * math.pi)
            sz = -22 + 6 * u
            ss = 1.15 - 0.35 * u
            streak = {"x": sx, "y": sy, "z": sz, "s": ss, "on": True}
        elif 66 <= f < 70:
            # tiny pre-glint at the edge
            streak = {"x": -15.5, "y": 11.4, "z": -22.5, "s": 0.55, "on": True}
        else:
            streak = None
        # sparkle pop at f100 (tıng)
        twinkle = 1.4 if 98 <= f < 106 else (0.3 + 0.3 * math.sin(f * 0.2))

        apply_micro(F, f, 0, 1.1, 0.9)
        apply_micro(P, f, 4, 1.2, 0.5)
        apply_micro(T, f, 7, 0.7, 1.2)
        apply_micro(D, f, 2, 0.7, 0.4)

        fx: dict = {"wind": 0.4 + 0.25 * math.sin(f * 0.1), "twinkle": twinkle}
        if streak:
            fx["streak"] = streak
        if snore and snore > 0:
            fx["snore"] = snore
        row: dict = {"cam": c, "F": F, "P": P, "T": T, "D": D, "fx": fx}
        if kick:
            row["kick"] = kick
        rows.append(row)

        # DOF: sky sharp early, faces sharp after the tilt-down
        if f < 70:
            cinf.append(4.0)
            focus.append([0.0, 4.0, -10.0])
        elif f < 105:
            cinf.append(6.0)
            focus.append([0.0, 3.0, -8.0])
        else:
            cinf.append(12.0)
            focus.append([0.0, 0.85, 0.2])
    return {
        "id": 6, "light": "night", "rows": rows, "cInf": cinf, "focus": focus,
        "fg": [{"a": 105, "b": 150, "kind": "bush", "pos": [-3.4, 0, 4.5], "s": 1.1, "yaw": -0.5}],
    }


def emit() -> None:
    sheets = [sheet_v1(), sheet_v2(), sheet_v3(), sheet_v4(), sheet_v5(), sheet_v6()]
    lines: list[str] = []
    lines.append("// Hand-posed X-sheet data for Fıstık ve Arkadaşları – Part 1 (emitted by tools/gen_xsheet.py — literals only;")
    lines.append("// runtime does pure row lookups, never interpolates). Every frame 0..149 has an explicit row.")
    lines.append("""export type CamPose = { pos: [number, number, number]; look: [number, number, number]; fov: number; roll: number };
export type CharPose = {
  x: number; y: number; z: number;
  yaw: number;
  expr: string;
  lid: number;
  mouth: number;
  lookX: number;
  lookY: number;
  lean: number;
  armL: number;
  armR: number;
  scale: number;
};
export type FxRow = {
  streak?: { x: number; y: number; z: number; s: number; on: boolean };
  snore?: number;
  twinkle?: number;
  wind?: number;
};
export type SheetRow = {
  cam: CamPose;
  F: CharPose; P: CharPose; T: CharPose; D: CharPose;
  fx: FxRow;
  kick?: number;
};
export type Sheet = {
  id: number;
  light: "night";
  rows: SheetRow[];
  cInf: number[];
  focus: ([number, number, number] | null)[];
  fg: { a: number; b: number; kind: "bush" | "flower" | "grass"; pos: [number, number, number]; s: number; yaw: number }[];
};

export const XSHEETS: Sheet[] = [""")

    def emit_char(ch: dict) -> str:
        return (
            f"{{x:{j(ch['x'])},y:{j(ch['y'])},z:{j(ch['z'])},yaw:{j(ch['yaw'])},expr:\"{ch['expr']}\","
            f"lid:{j(ch['lid'])},mouth:{j(ch['mouth'])},lookX:{j(ch['lookX'])},lookY:{j(ch['lookY'])},"
            f"lean:{j(ch['lean'])},armL:{j(ch['armL'])},armR:{j(ch['armR'])},scale:{j(ch['scale'])}}}"
        )

    def emit_cam(c: dict) -> str:
        p, lk = c["pos"], c["look"]
        return (
            f"{{pos:[{j(p[0])},{j(p[1])},{j(p[2])}],look:[{j(lk[0])},{j(lk[1])},{j(lk[2])}],"
            f"fov:{j(c['fov'])},roll:{j(c['roll'])}}}"
        )

    def emit_fx(fx: dict) -> str:
        parts = []
        if "wind" in fx:
            parts.append(f"wind:{j(fx['wind'])}")
        if "twinkle" in fx:
            parts.append(f"twinkle:{j(fx['twinkle'])}")
        if "snore" in fx:
            parts.append(f"snore:{j(fx['snore'])}")
        if fx.get("streak"):
            s = fx["streak"]
            parts.append(
                f"streak:{{x:{j(s['x'])},y:{j(s['y'])},z:{j(s['z'])},s:{j(s['s'])},on:{'true' if s['on'] else 'false'}}}"
            )
        return "{" + ",".join(parts) + "}"

    for sh in sheets:
        lines.append(f"  {{ id: {sh['id']}, light: \"night\",")
        lines.append("    rows: [")
        for r in sh["rows"]:
            kick = f",kick:{j(r['kick'])}" if "kick" in r else ""
            lines.append(
                "      {cam:" + emit_cam(r["cam"])
                + ",F:" + emit_char(r["F"])
                + ",P:" + emit_char(r["P"])
                + ",T:" + emit_char(r["T"])
                + ",D:" + emit_char(r["D"])
                + ",fx:" + emit_fx(r["fx"]) + kick + "},"
            )
        lines.append("    ],")
        lines.append("    cInf: [" + ",".join(j(v) for v in sh["cInf"]) + "],")
        foc = []
        for p in sh["focus"]:
            foc.append("null" if p is None else f"[{j(p[0])},{j(p[1])},{j(p[2])}]")
        lines.append("    focus: [" + ",".join(foc) + "],")
        fgs = []
        for g in sh["fg"]:
            fgs.append(
                f"{{a:{g['a']},b:{g['b']},kind:\"{g['kind']}\",pos:[{j(g['pos'][0])},{j(g['pos'][1])},{j(g['pos'][2])}],s:{j(g['s'])},yaw:{j(g['yaw'])}}}"
            )
        lines.append("    fg: [" + ",".join(fgs) + "],")
        lines.append("  },")
    lines.append("];")
    lines.append("")
    text = "\n".join(lines)
    with open(OUT, "w", encoding="utf-8") as fh:
        fh.write(text)
    print(f"wrote {OUT} ({len(text)} bytes, {sum(len(s['rows']) for s in sheets)} rows)")


if __name__ == "__main__":
    emit()
