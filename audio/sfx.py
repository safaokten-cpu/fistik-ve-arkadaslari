# SFX cue sheet + renderer for the six 5 s videos of Part 1 (timeline.py drives every frame number).
# Convention: EVENT levels are naive LU relative to that video's voice stem (max momentary), then placed
# SFX_DB = -6 dB under it (the mix standard); ambience BEDS get an absolute integrated LUFS target and are
# never reduced. Everything is synthesized in sfx_gen.py (no samples).
import numpy as np
from dsp import (SR, ns, tt, rng, dbg, lp, hp, pan, st, place, fades, widen, make_ir, convolve_st,
                 momentary_max, integrated)
import sfx_gen as G
import timeline as T

N = ns(T.DUR)
SFX_DB = -6.0
VOICE_REF = -14.0               # fallback when a video has no dialogue (V5/V6)
CRICKET_LUFS = -36.5            # absolute bed targets in the final mix
WIND_LUFS = -40.5


class Cue:
    def __init__(self, t, name, desc, gen, naive, kind="event", p=0.0, extra=0.0, send=0.10,
                 group=None, end=None, bed_lufs=None, anchor=0.0):
        self.t, self.name, self.desc, self.gen = t, name, desc, gen
        self.kind, self.p, self.extra, self.send, self.end, self.anchor = kind, p, extra, send, end, anchor
        self.group = group or name
        self.naive = naive
        if kind == "bed":
            self.target = bed_lufs if bed_lufs is not None else naive   # absolute integrated LUFS
            self.applied = None
        else:
            self.applied = naive + SFX_DB + extra                       # relative to voice
            self.target = None
        self.measured = None


def _cues(v):
    C = []
    R = rng(1000 + v)
    rr = lambda: rng(int(R.integers(1 << 30)))
    add = C.append

    # ---------------- night beds: crickets + gentle wind (all six videos)
    ck = T.CRICKET_LEVEL[v] * (10 ** (CRICKET_LUFS / 20))
    end_ck = (T.CRICKET_CUT_F[v] / T.FPS + 0.12) if v in T.CRICKET_CUT_F else None   # V6: crickets die before the whoosh
    add(Cue(0.0, "crickets", "night cricket bed (loop-safe chirps, 4 near + 2 far voices)",
            (lambda r=rr(): (G.crickets(T.DUR, r, 4), 0.0)), None, "bed", send=0.0,
            bed_lufs=CRICKET_LUFS + 20 * np.log10(max(T.CRICKET_LEVEL[v], 1e-6)), end=end_ck))
    add(Cue(0.0, "wind", "gentle night wind, slow gusts", (lambda r=rr(): (G.wind(T.DUR, r, T.WIND_LEVEL[v]), 0.0)),
            None, "bed", send=0.0,
            bed_lufs=WIND_LUFS + 20 * np.log10(max(T.WIND_LEVEL[v], 1e-6))))

    # ---------------- V1: nothing extra beyond the beds (Fıstık counts stars)
    # ---------------- V2: Pıtırcık's wing flutters while he bounces through the counting
    if v == 2:
        for f in T.FLUTTER_FS:
            add(Cue(T.fr(f), "wing_flutter", f"ladybug wing-flap burst (f{f})",
                    (lambda r=rr(): (G.wing_flutter(r, r.uniform(0.4, 0.55)), 0.0)), -13,
                    p=0.35, send=0.08, group="flutter"))

    # ---------------- V3: the big yawn sigh under the sleepy counting
    if v == 3:
        add(Cue(2.30, "yawn", "long sleepy yawn-sigh (inhale -> open 'aaah' -> exhale), under 'Dokuuzuz… on…'",
                (lambda r=rr(): G.yawn(r, 2.1)), -5, p=-0.15, send=0.12))

    # ---------------- V4 + V5: Pofuduk's snore loop (V5 = distant)
    for vv in (4, 5):
        if v != vv:
            continue
        lvl = T.SNORE_LEVEL[v]
        naive = -9 + 20 * np.log10(lvl)
        for k in range(4):
            tm = k * 1.45
            if tm >= T.DUR:
                break
            add(Cue(tm, "snore", f"cartoon snore cycle {k + 1}{' (distant)' if vv == 5 else ''} (inhale + fluttery exhale)",
                    (lambda r=rr(): G.snore_cycle(r)), naive, p=0.25 if vv == 4 else 0.45,
                    send=0.14 if vv == 4 else 0.2, group="snore"))

    # ---------------- V5: star twinkle shimmers
    if v == 5:
        for f in T.TWINKLE_FS:
            add(Cue(T.fr(f), "twinkle", f"star twinkle shimmer (f{f})",
                    (lambda r=rr(): (G.twinkle_shimmer(0.9, r, 3.0), 0.0)), -15, p=rr().uniform(-0.5, 0.5),
                    send=0.18, group="twinkle"))

    # ---------------- V6: the falling star
    if v == 6:
        add(Cue(T.fr(T.WHOOSH_F), "whoosh_vinn", "[vınnn] falling-star whoosh: bright rising band + tonal glide, doppler tail (f75)",
                (lambda r=rr(): G.whoosh_vinn(r)), -2, p=0.1, send=0.2))
        add(Cue(T.fr(T.TING_F), "ting", "[tıng!] bell sparkle ping + shimmer chase (f100)",
                (lambda r=rr(): G.sparkle_ting(r)), -4, p=-0.1, send=0.22))
    return C


def cues(v):
    return _cues(v)


# ================================================================ render
def render(v, v_ref):
    """v = video 1..6, v_ref = integrated LUFS of that video's voice stem (or VOICE_REF fallback).
    Returns (stereo SFX stem, cue list with measured levels)."""
    C = _cues(v)
    out = np.zeros((2, N))
    send = np.zeros(N)
    for c in C:
        x, anchor = c.gen()
        x = np.asarray(x, float)
        x = pan(x, c.p) if x.ndim == 1 else x
        if c.end is not None:                       # bed cut (V6 crickets)
            k = ns(c.end - (c.t - anchor))
            if 0 < k < x.shape[1]:
                f = ns(0.12)
                x = x[:, :k].copy()
                x[:, max(0, k - f):] *= np.linspace(1, 0, min(f, k))[-min(f, k):][None, :]
        if c.kind == "bed":
            cur = integrated(x)
            if np.isfinite(cur):
                x = x * dbg(c.target - cur)
            c.measured = c.target                     # absolute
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
