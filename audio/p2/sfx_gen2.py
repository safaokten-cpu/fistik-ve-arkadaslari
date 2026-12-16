# Extra SFX for Part 2 only ("Gökten Düşen Işık"): small hiccup + childlike sob breaths + bush-glow
# shimmer glue. Reuses helpers from audio/dsp.py and audio/sfx_gen.py (Part 1 untouched).
import numpy as np
from dsp import SR, ns, rng, phase, fades, colored, shape, hp, lp, bp, peq, modal, tt
import sfx_gen as G
import timeline as T

_place_mono = G._place_mono
_track = G._track


def hiccup(r, dur=0.55):
    """[ince bir hıçkırık] a tiny startled catch-breath: sharp nasal inhale chirp + short voiced
    'hi' that clips off. Returns (mono, anchor = peak of the voiced part)."""
    n = ns(dur)
    t = np.arange(n) / SR
    # 1) quick inhale 0 - 0.16: rising band noise
    in_env = np.clip(t / 0.02, 0, 1) * np.clip((0.16 - t) / 0.04, 0, 1)

    def g_in(Tm, Fq):
        fc = 700 + 2400 * np.clip(Tm / 0.16, 0, 1)
        return np.exp(-0.5 * (np.log2(np.maximum(Fq[:, None], 20) / fc[None, :]) / 0.6) ** 2)
    inh = shape(colored(n, r, 0.4), g_in, 512, 128) * in_env * 0.7
    # 2) voiced catch 0.12 - 0.34: high little 'hi' (child f0 ~ 340 Hz) that ducks away fast
    f0 = 340 * _track(n, [(0, 1.0), (0.14, 1.25), (0.24, 0.9), (dur, 0.85)], t)
    amp = np.clip((t - 0.11) / 0.03, 0, 1) * np.clip((0.36 - t) / 0.08, 0, 1)
    segs = [(0.0, "i"), (0.2, "i"), (dur, "e")]
    voiced = G.vox(f0, G.vowel_track(n, segs), amp, r, scale=1.05, tilt=1.3, breath=0.35)
    y = voiced + inh
    return fades(y, 0.004, 0.10), 0.22


def sob_breath(r, dur=1.15, f0_base=380.0):
    """one small crying breath: squeezed inhale hiccough + a soft falling 'hıı' whine + sigh out.
    Returns (mono, anchor = 0.35)."""
    n = ns(dur)
    t = np.arange(n) / SR
    # squeezed inhale 0 - 0.22
    in_env = np.clip(t / 0.025, 0, 1) * np.clip((0.22 - t) / 0.05, 0, 1)

    def g_in(Tm, Fq):
        fc = 600 + 2000 * np.clip(Tm / 0.22, 0, 1)
        return np.exp(-0.5 * (np.log2(np.maximum(Fq[:, None], 20) / fc[None, :]) / 0.55) ** 2)
    inh = shape(colored(n, r, 0.55), g_in, 512, 128) * in_env * 0.85
    # whine 0.18 - 0.95: pitch sags, vowel i -> e, amp swells then dies
    f0 = f0_base * _track(n, [(0, 1.0), (0.22, 1.18), (0.5, 1.05), (0.9, 0.82), (dur, 0.78)], t)
    amp = np.clip((t - 0.16) / 0.10, 0, 1) * np.clip((1.02 - t) / 0.35, 0, 1)
    segs = [(0.0, "i"), (0.45, "i"), (0.8, "e"), (dur, "e")]
    voiced = G.vox(f0, G.vowel_track(n, segs), amp, r, scale=1.0, tilt=1.35, breath=0.4)
    # breathy sob tail
    ex_env = np.clip((t - 0.75) / 0.15, 0, 1) * np.exp(-np.maximum(t - 0.9, 0) / 0.35)
    ex = lp(colored(n, r, 1.1), 2600, 1) * ex_env * 0.4
    y = voiced + inh + ex
    return fades(y, 0.006, 0.12), 0.35


def glow_shimmer(r, dur=1.4, f0=1568.0):
    """soft bush-glow pulse: a warm high sine swell with a little bell dust, no hard attack."""
    n = ns(dur)
    t = np.arange(n) / SR
    env = np.sin(np.pi * np.clip(t / dur, 0, 1)) ** 1.6
    ph = phase(np.full(n, f0) * (1 + 0.004 * np.sin(phase(3.1 * np.ones(n)))))
    y = (np.sin(ph) + 0.35 * np.sin(2 * ph) + 0.15 * np.sin(3 * ph + 0.7)) * env * 0.5
    for k in range(5):
        tm = 0.08 + 0.16 * k + r.uniform(0, 0.06)
        tw = modal(0.4, [(f0 * r.uniform(2.0, 3.6), 0.4, 0.08), (f0 * r.uniform(5.0, 8.0), 0.18, 0.03)], r)
        tw *= 1 - np.exp(-tt(0.4) / 0.0005)
        _place_mono(y, tw * r.uniform(0.12, 0.3) * env.max() * np.exp(-k / 2.5), tm)
    y += hp(colored(n, r, 0.3), 6000) * env ** 2 * 0.08
    return fades(y, 0.12, 0.3), 0.0
