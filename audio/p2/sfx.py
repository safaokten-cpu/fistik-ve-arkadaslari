# SFX cue sheet + renderer for the six 5 s videos of Part 2 ("Gökten Düşen Izik").
# Night beds (crickets + wind) carry over from Part 1's design; event SFX are Part-2 specific:
# [vınnn]+[tıng!] light fall (V1), bush-glow shimmers (V2), faint hiccup (V5), childlike sob
# breaths (V6). Levels follow the same convention as audio/sfx.py: events -6 dB under voice.
import os
import sys

import numpy as np

HERE = os.path.dirname(os.path.abspath(__file__))
AUDIO = os.path.dirname(HERE)
sys.path.insert(0, AUDIO)
sys.path.insert(0, HERE)

from dsp import (SR, ns, rng, dbg, lp, hp, pan, st, place, fades, widen, make_ir, convolve_st,
                 momentary_max, integrated)  # noqa: E402
import sfx_gen as G  # noqa: E402
import sfx_gen2 as G2  # noqa: E402
import timeline as T  # noqa: E402  (p2)

N = ns(T.DUR)
SFX_DB = -6.0
VOICE_REF = -14.0
CRICKET_LUFS = -36.5
WIND_LUFS = -40.5


class Cue:
    def __init__(self, t, name, desc, gen, naive, kind="event", p=0.0, extra=0.0, send=0.10,
                 group=None, end=None, bed_lufs=None, anchor=0.0):
        self.t, self.name, self.desc, self.gen = t, name, desc, gen
        self.kind, self.p, self.extra, self.send, self.end, self.anchor = kind, p, extra, send, end, anchor
        self.group = group or name
        self.naive = naive
        if kind == "bed":
            self.target = bed_lufs if bed_lufs is not None else naive
            self.applied = None
        else:
            self.applied = naive + SFX_DB + extra
            self.target = None
        self.measured = None


def _cues(v):
    C = []
    R = rng(2000 + v)
    rr = lambda: rng(int(R.integers(1 << 30)))
    add = C.append

    # ---------------- night beds (all six videos, softer as the part ends)
    ck = T.CRICKET_LEVEL[v] * (10 ** (CRICKET_LUFS / 20))
    add(Cue(0.0, "crickets", "night cricket bed (loop-safe chirps, 4 near + 2 far voices)",
            (lambda r=rr(): (G.crickets(T.DUR, r, 4), 0.0)), None, "bed", send=0.0,
            bed_lufs=CRICKET_LUFS + 20 * np.log10(max(T.CRICKET_LEVEL[v], 1e-6))))
    add(Cue(0.0, "wind", "gentle night wind, slow gusts",
            (lambda r=rr(): (G.wind(T.DUR, r, T.WIND_LEVEL[v]), 0.0)), None, "bed", send=0.0,
            bed_lufs=WIND_LUFS + 20 * np.log10(max(T.WIND_LEVEL[v], 1e-6))))

    # ---------------- V1: the light falls — [vınnn… tıng!]
    if v == 1:
        add(Cue(T.fr(T.WHOOSH_F), "whoosh_vinn", "[vınnn] falling-light whoosh (f15)",
                (lambda r=rr(): G.whoosh_vinn(r)), -2, p=0.1, send=0.2))
        add(Cue(T.fr(T.TING_F), "ting", "[tıng!] landing sparkle ping + shimmer (f40)",
                (lambda r=rr(): G.sparkle_ting(r)), -4, p=-0.1, send=0.22))

    # ---------------- V2: glowing bushes shimmer
    if v == 2:
        for f in T.GLOW_FS:
            add(Cue(T.fr(f), "glow", f"bush-glow shimmer (f{f})",
                    (lambda r=rr(): G2.glow_shimmer(r)), -14, p=rr().uniform(-0.4, 0.4),
                    send=0.18, group="glow"))

    # ---------------- V5: faint hiccup under the quiet
    if v == 5:
        add(Cue(T.fr(T.HICCUP_F), "hiccup", "[ince hıçkırık] small startled catch-breath (f42)",
                (lambda r=rr(): G2.hiccup(r)), -8, p=-0.2, send=0.16))

    # ---------------- V6: childlike sob breaths (the crying behind the bush)
    if v == 6:
        for k, f in enumerate(T.SOB_FS):
            add(Cue(T.fr(f), "sob", f"childlike sob breath {k + 1} (f{f})",
                    (lambda r=rr(): G2.sob_breath(r)), -7 + k, p=0.15,
                    send=0.18, group="sob"))
    return C


def cues(v):
    return _cues(v)


# ================================================================ render
def render(v, v_ref):
    C = _cues(v)
    out = np.zeros((2, N))
    send = np.zeros(N)
    for c in C:
        x, anchor = c.gen()
        x = np.asarray(x, float)
        x = pan(x, c.p) if x.ndim == 1 else x
        if c.kind == "bed":
            cur = integrated(x)
            if np.isfinite(cur):
                x = x * dbg(c.target - cur)
            c.measured = c.target
        else:
            tgt = v_ref + c.applied
            cur = momentary_max(x)
            if np.isfinite(cur):
                x = x * dbg(tgt - cur)
            c.measured = momentary_max(x) - v_ref
        if c.send > 0:
            G._place_mono(send, c.send * x.mean(0), c.t - anchor)
        place(out, x, c.t - anchor)
    night = make_ir(0.9, 71, pre=0.012, hf=1.7, early=[(0.08, 0.4, -0.5), (0.13, 0.3, 0.55)])
    out += 0.5 * convolve_st(send, night)
    out = hp(out, 28, 2)
    end = ns(T.DUR - 0.10)
    out[:, end:] *= np.linspace(1, 0, N - end)[None, :] ** 2
    return out, C
