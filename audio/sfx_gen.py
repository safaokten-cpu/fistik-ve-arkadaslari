# Procedural sound effects for "Fıstık ve Arkadaşları – 1. Bölüm" (own numpy synthesis, no samples):
# night cricket bed (loop-safe), gentle wind, yawn sigh, cartoon snore cycle, bright rising "vınnn" whoosh
# with a doppler-ish tail, bell "tıng" sparkle with shimmer, ladybug wing flutter, star twinkle shimmer.
# Shared helpers: noise colours, envelopes, STFT band sweeps, formant (source-filter) vocal sighs.
import numpy as np
from scipy import signal
from dsp import (SR, TAU, ns, tt, rng, lp, hp, bp, reson, peq, colored, smooth_noise, ramp, fades, shape,
                 phase, modal, pan, st, widen)


def _place_mono(buf, x, t):
    i = ns(t)
    a, b = max(0, i), min(len(buf), i + len(x))
    if b > a:
        buf[a:b] += x[a - i: b - i]


# ================================================================ ambience beds
def crickets(dur, r, voices=4, loop=True):
    """night cricket bed: each voice is a high carrier pulsed by its own chirp rhythm.
    Chirp periods are quantised to an integer number per `dur`, so the bed tiles seamlessly (loopable)."""
    n = ns(dur)
    t = np.arange(n) / SR
    y = np.zeros(n)
    for v in range(voices):
        f = r.uniform(4150, 5300) * (1 + 0.004 * np.sin(TAU * r.uniform(0.2, 0.5) * t + r.uniform(0, TAU)))
        rate = r.uniform(1.4, 2.6)                                   # chirps per second
        k = max(1, int(round(rate * dur))) if loop else int(rate * dur) + 1
        per = dur / k                                                 # exact chirp period -> loop-safe
        ph = r.uniform(0, per)
        u = np.mod(t + ph, per) / per                                 # 0..1 inside each chirp
        # trill inside the chirp (~30 Hz) with a soft attack/decay shape
        trill = 0.5 + 0.5 * np.sin(TAU * r.uniform(28, 40) * t + r.uniform(0, TAU))
        env = np.sin(np.pi * np.clip(u, 0, 1)) ** 1.6
        env *= np.where(u < 0.12, u / 0.12, 1.0)
        y += np.sin(TAU * f * t + r.uniform(0, TAU)) * env * (0.55 + 0.45 * trill) * r.uniform(0.5, 1.0)
    # a couple of far, lower ground crickets for depth
    for v in range(2):
        f = r.uniform(3300, 3800)
        rate = r.uniform(2.4, 3.4)
        k = max(1, int(round(rate * dur))) if loop else int(rate * dur) + 1
        per = dur / k
        u = np.mod(t + r.uniform(0, per), per) / per
        env = np.sin(np.pi * np.clip(u, 0, 1)) ** 2
        y += np.sin(TAU * f * t + r.uniform(0, TAU)) * env * 0.35
    return y * 0.5


def wind(dur, r, level=1.0, gust=0.16, bright=780):
    """gentle night wind: low-passed pink noise breathing on a slow gust curve + a thin high hiss"""
    n = ns(dur)
    g = 0.55 + 0.45 * smooth_noise(n, r, gust)
    w = lp(colored(n, r, 1.1), bright, 2) * g
    w += 0.18 * bp(colored(n, r, 0.6), 900, 3400, 1) * g ** 2
    return w * level * 0.6


# ================================================================ vocal-ish (source-filter)
VOW = {"a": (730, 1090, 2440, 3400), "o": (570, 840, 2410, 3400), "u": (300, 870, 2240, 3300), "U": (440, 1020, 2240, 3300),
       "A": (640, 1190, 2390, 3400), "e": (530, 1840, 2480, 3500), "i": (270, 2290, 3010, 3600), "er": (490, 1350, 1690, 3300)}
BWS = np.array([85.0, 110.0, 160.0, 220.0])


def vox(f0, forms, amp, r, scale=1.0, tilt=1.15, breath=0.14, fmax=5500.0, jitter=0.014):
    """additive source-filter voice: f0 (n,), forms (n, 4) formant tracks, amp (n,) -> mono"""
    n = len(f0)
    jit = 1 + jitter * smooth_noise(n, r, 18.0)
    ph = phase(f0 * jit)
    y = np.zeros(n)
    K = int(fmax / max(f0.min(), 60))
    Fm = forms * scale
    for k in range(1, K + 1):
        fk = k * f0
        H = np.ones(n)
        for i in range(4):
            Fi = Fm[:, i]
            H *= Fi ** 2 / np.sqrt((Fi ** 2 - fk ** 2) ** 2 + (fk * BWS[i] * (1 + 0.3 * (scale - 1))) ** 2)
        y += H * k ** (-tilt) * np.sin(k * ph + r.uniform(0, TAU)) * (fk < fmax)
    asp = peq(bp(r.standard_normal(n), 500, 5000, 1), float(np.mean(Fm[:, 1])), 8, 1.5)
    y = y / (np.std(y) + 1e-9) + breath * asp / (np.std(asp) + 1e-9)
    return y * amp


def vowel_track(n, segs):
    """segs = [(time_s, vowel)] -> (n, 4) smooth formant tracks"""
    t = np.arange(n) / SR
    out = np.zeros((n, 4))
    for i in range(4):
        out[:, i] = np.interp(t, [s[0] for s in segs], [VOW[s[1]][i] for s in segs])
    return out


def _track(n, pts, t):
    return np.interp(t, [p[0] for p in pts], [p[1] for p in pts])


# ================================================================ character SFX
def yawn(r, dur=2.1, base=128.0):
    """long sleepy yawn-sigh: quick inhale, voiced 'aaah' opening then closing, breathy exhale tail.
    Returns (mono, anchor_time_of_the_opened_vowel_peak)."""
    n = ns(dur)
    t = np.arange(n) / SR
    # 1) inhale (0 - 0.42): rising band-passed noise + a little nasal hum
    in_env = np.clip(t / 0.06, 0, 1) * np.clip((0.42 - t) / 0.1, 0, 1)

    def g_in(Tm, Fq):
        fc = 500 + 2200 * np.clip(Tm / 0.42, 0, 1)
        return np.exp(-0.5 * (np.log2(np.maximum(Fq[:, None], 20) / fc[None, :]) / 0.7) ** 2)
    inh = shape(colored(n, r, 0.5), g_in, 512, 128) * in_env * 0.5
    # 2) voiced yawn (0.30 - 1.75): pitch glides down, vowel a -> o -> u, amp swells then falls
    segs = [(0.0, "a"), (0.9, "a"), (1.3, "o"), (dur, "u")]
    f0 = base * _track(n, [(0, 1.12), (0.45, 1.18), (1.1, 1.0), (1.7, 0.86), (dur, 0.8)], t)
    amp = np.clip((t - 0.28) / 0.35, 0, 1) * np.clip((1.85 - t) / 0.55, 0, 1)
    amp *= 1 - 0.35 * np.clip((t - 1.2) / 0.7, 0, 1)
    voiced = vox(f0, vowel_track(n, segs), amp, r, scale=1.0, tilt=1.2, breath=0.3)
    # 3) exhale tail (1.6 - dur): falling noise
    ex_env = np.clip((t - 1.55) / 0.2, 0, 1) * np.exp(-np.maximum(t - 1.7, 0) / 0.5)

    def g_ex(Tm, Fq):
        fc = 2400 * np.exp(-Tm / 1.1) + 300
        return np.exp(-0.5 * (np.log2(np.maximum(Fq[:, None], 20) / fc[None, :]) / 1.0) ** 2)
    ex = shape(colored(n, r, 0.8), g_ex, 512, 128) * ex_env * 0.45
    y = voiced + inh + ex
    return fades(y, 0.01, 0.08), 1.05


def snore_cycle(r, dur=1.45):
    """one cartoonish snore cycle: nasal INHALE (rising whistle) then fluttery EXHALE ('prrr').
    Cycle edges are near-silent so copies tile seamlessly (loopable)."""
    n = ns(dur)
    t = np.arange(n) / SR
    # --- inhale 0 -> 0.58
    ti = t < 0.62
    in_env = np.where(ti, np.clip(t / 0.05, 0, 1) * np.clip((0.58 - t) / 0.12, 0, 1), 0.0)

    def g_in(Tm, Fq):
        fc = 320 + 1500 * np.clip(Tm / 0.58, 0, 1) ** 1.3
        return np.exp(-0.5 * (np.log2(np.maximum(Fq[:, None], 20) / fc[None, :]) / 0.5) ** 2)
    inh = shape(colored(n, r, 0.7), g_in, 512, 128) * in_env
    # nasal whistle partial that slides up with the inhale
    wf = 420 + 700 * np.clip(t / 0.58, 0, 1) ** 1.5
    whistle = (np.sin(phase(wf)) + 0.35 * np.sin(2 * phase(wf))) * in_env * 0.35
    # --- exhale 0.62 -> 1.42: low flutter (lip/vibrato trill) sliding down
    te = np.clip((t - 0.62) / 0.8, 0, 1)
    ex_env = np.where(t >= 0.6, np.clip((t - 0.62) / 0.06, 0, 1) * np.exp(-np.maximum(t - 0.7, 0) / 0.34), 0.0)
    flut_rate = 22 - 8 * te                                    # trill slows down
    trill = 0.55 + 0.45 * np.sin(phase(flut_rate))
    bf = 92 * (1 - 0.28 * te)                                  # body pitch drops through the exhale
    body = (np.sin(phase(bf)) + 0.5 * np.sin(1.6 * phase(bf)) + 0.25 * np.sin(2.4 * phase(bf) + 1))
    exh = body * trill * ex_env * 0.8
    exh += lp(colored(n, r, 1.4), 700, 1) * ex_env * 0.35
    y = inh * 0.9 + whistle + exh
    return fades(y, 0.004, 0.012), 0.0


def whoosh_vinn(r, dur=1.15, rise=0.5):
    """the falling star [vınnn]: bright rising noise band + a tonal glide that climbs, peaks, then a
    doppler-ish tail (pitch and brightness fall away). Returns (mono, anchor = time of the peak)."""
    n = ns(dur)
    t = np.arange(n) / SR
    u = np.clip(t / rise, 0, 1)
    env = np.where(t < rise, u ** 2.0, np.exp(-(t - rise) / 0.34))
    # noise band: 380 Hz -> 3600 Hz up to the peak, then drops away (doppler)
    def g_nz(Tm, Fq):
        fc = np.where(Tm < rise, 380 + 3300 * np.clip(Tm / rise, 0, 1) ** 1.4,
                      3600 * np.exp(-(Tm - rise) / 0.42) + 320)
        return np.exp(-0.5 * (np.log2(np.maximum(Fq[:, None], 20) / fc[None, :]) / 0.55) ** 2)
    nz = shape(colored(n, r, 0.5), g_nz, 1024, 256)
    y = nz * env * 1.2
    # tonal "vınnn": glide up to the peak, then a falling doppler tail
    tf = np.where(t < rise, 300 + 1150 * u ** 1.6, 1450 * np.exp(-(t - rise) / 0.30) + 340)
    ph = phase(tf)
    tone = (np.sin(ph) + 0.3 * np.sin(2 * ph + 0.4) + 0.12 * np.sin(3 * ph + 1.1))
    y += tone * env * 0.55
    # bright air on top
    y += hp(colored(n, r, 0.2), 5000) * env ** 2 * 0.25
    return fades(y, 0.01, 0.06), rise


def sparkle_ting(r, dur=1.7, f0=None):
    """[tıng!] bell-like ping: inharmonic metal partials + a shimmer of tiny high bells that follows it.
    Returns (mono, anchor = 0, the ping is on the cue)."""
    n = ns(dur)
    t = np.arange(n) / SR
    f0 = f0 or r.uniform(2250, 2650)
    ping = modal(dur, [(f0, 1.0, 0.85), (f0 * 2.76, 0.5, 0.30), (f0 * 5.40, 0.26, 0.12),
                       (f0 * 8.93, 0.12, 0.05), (f0 * 13.3, 0.06, 0.025)], r)
    ping *= 1 - np.exp(-t / 0.0006)
    hit = hp(r.standard_normal(n), 4500) * np.exp(-t / 0.0012) * 0.5
    y = ping + hit
    # shimmer: a little run of high twinkles chasing the ping
    for k in range(6):
        tm = 0.06 + 0.11 * k + r.uniform(0, 0.05)
        tw = modal(0.5, [(f0 * r.uniform(1.5, 3.2), 0.5, 0.10), (f0 * r.uniform(4.5, 7.5), 0.2, 0.04)], r)
        tw *= 1 - np.exp(-tt(0.5) / 0.0005)
        _place_mono(y, tw * r.uniform(0.15, 0.4) * np.exp(-k / 3.0), tm)
    return fades(y, 0.0005, 0.25), 0.0


def wing_flutter(r, dur=0.5, rate=34.0):
    """ladybug wing flap burst: fast amplitude flutter over a band of air, quick in and out"""
    n = ns(dur)
    t = np.arange(n) / SR
    env = np.sin(np.pi * np.clip(t / dur, 0, 1)) ** 1.4
    rr = rate * (1 + 0.25 * smooth_noise(n, r, 3.0))
    flut = (0.5 + 0.5 * np.sin(phase(rr))) ** 2.2
    air = bp(colored(n, r, 0.4), 650, 4200, 1)
    y = air * flut * env
    y += bp(r.standard_normal(n), 900, 3000, 1) * np.exp(-t / 0.01) * 0.3 * env[0]
    return fades(y, 0.004, 0.03)


def twinkle_shimmer(dur, r, density=2.6, level=1.0):
    """star twinkle: sparse soft high bell tones over a thin shimmering band (V5)"""
    n = ns(dur)
    y = np.zeros(n)
    tm = r.uniform(0.05, 0.35)
    while tm < dur - 0.4:
        f = np.exp(r.uniform(np.log(1900), np.log(4200)))
        b = modal(0.7, [(f, 1.0, 0.5), (f * 2.76, 0.35, 0.15), (f * 5.4, 0.12, 0.05)], r)
        b *= 1 - np.exp(-tt(0.7) / 0.0005)
        _place_mono(y, b * r.uniform(0.25, 0.7), tm)
        tm += r.exponential(1.0 / density)
    t = np.arange(n) / SR
    band = bp(colored(n, r, 0.3), 5500, 11000, 1)
    band *= (0.35 + 0.65 * (0.5 + 0.5 * np.sin(TAU * r.uniform(0.5, 1.1) * t + r.uniform(0, TAU)))) ** 2
    band *= np.clip(t / 0.4, 0, 1) * np.clip((dur - t) / 0.6, 0, 1)
    y = y + band * 0.10
    return fades(y * level, 0.05, 0.3)
