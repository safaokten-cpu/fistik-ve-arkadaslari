# Final mix for the six 5.000 s videos of Part 1: voice (gain only) + night lullaby music (ducked -3 dB
# under speech, keyed from voice/words.json, section levels from music.SEC_LUFS) + synthesized SFX stem.
# Each video is mastered to -14 LUFS integrated (+/-1) with a 4x-oversampled look-ahead limiter at <= -1.2 dBTP
# and written to out/audio/p1vN_mix.wav (48 kHz stereo, EXACTLY 240000 samples) plus the three stems.
# Also writes audio/cues.md (cue sheet + loudness report for all six videos).
import os
import json
import time
import subprocess
import numpy as np
from scipy import ndimage, signal
from dsp import (SR, ns, st, dbg, read_wav, write_wav, integrated, momentary, momentary_max, short_term, lra,
                 true_peak, fades)
import timeline as T
import music as M

HERE = os.path.dirname(os.path.abspath(__file__))
ROOT = os.path.dirname(HERE)
CACHE = os.path.join(HERE, "_cache")
OUT = os.path.join(ROOT, "out", "audio")
N = ns(T.DUR)                      # 240000 samples = 5.000 s
TARGET_LUFS = -14.0
CEIL_DBTP = -1.2
DUCK_DB = -3.0
VOICE_FALLBACK = -14.0             # V5/V6 (no dialogue): nominal voice level for SFX reference


def log(*a):
    print(f"[{time.strftime('%H:%M:%S')}]", *a, flush=True)


def cached(name, fn):
    os.makedirs(CACHE, exist_ok=True)
    p = os.path.join(CACHE, name + ".npy")
    if os.path.exists(p):
        log("cache hit", name)
        return np.load(p).astype(np.float64)
    x = fn()
    np.save(p, np.asarray(x, np.float32))
    return x


# ================================================================ helpers
def speech_spans(ws, merge=0.3):
    return T.spans(ws, merge)


def duck_db(spans, depth=DUCK_DB, pre=0.08, post=0.12, att=0.07, rel=0.45):
    ctrl = 1000
    nc = int(T.DUR * ctrl) + 2
    va = np.zeros(nc)
    for s, e in spans:
        va[max(0, int((s - pre) * ctrl)): int((e + post) * ctrl)] = 1.0
    ka, kr = 1 - np.exp(-1 / (att * ctrl)), 1 - np.exp(-1 / (rel * ctrl))
    env = np.zeros(nc)
    e = 0.0
    for i in range(nc):
        tgt = va[i]
        e += (tgt - e) * (ka if tgt > e else kr)
        env[i] = e
    return np.interp(np.arange(N) / SR, np.arange(nc) / ctrl, depth * env)


def section_gains(m_d, v):
    """per (video, music section) gain so each section hits music.SEC_LUFS (absolute, on the ducked music)"""
    t0 = (v - 1) * T.DUR
    gains = []
    for name, a, b in T.SECTIONS:
        a2, b2 = max(a, t0), min(b, t0 + T.DUR)
        if b2 - a2 < 0.05 or M.SEC_LUFS[name] is None:
            continue
        seg = slice(ns(a2 - t0), ns(b2 - t0))
        Lm = integrated(m_d[:, seg])
        if not np.isfinite(Lm) or Lm < -70:
            continue
        gains.append((name, a2 - t0, b2 - t0, M.SEC_LUFS[name] - Lm))
    return gains


def apply_gains(m, gains):
    curve = np.zeros(N)
    t = np.arange(N) / SR
    for name, a, b, g in gains:
        curve[(t >= a) & (t < b)] = g
    if gains:
        curve[t >= gains[-1][2]] = gains[-1][3]
    return m * dbg(curve)[None, :]


# ================================================================ limiter (4x oversampled look-ahead)
def limiter(x, ceil_db=CEIL_DBTP, look=0.003, rel=0.08):
    c = dbg(ceil_db)
    n = x.shape[1]
    up = np.abs(signal.resample_poly(x, 4, 1, axis=-1)).max(0)
    pk = np.pad(up, (0, max(0, 4 * n - len(up))))[: 4 * n].reshape(n, 4).max(1)
    gr = np.minimum(1.0, c / np.maximum(pk, 1e-12))
    La = max(1, ns(look))
    g1 = ndimage.minimum_filter1d(gr, 2 * La + 1, mode="nearest")
    g2 = g1.copy()
    idx = np.flatnonzero(g1 < 1.0)
    if len(idx):
        kr = 1 - np.exp(-1 / (rel * SR))
        gap = ns(rel * 8)
        brk = np.flatnonzero(np.diff(idx) > gap)
        starts = np.concatenate([[idx[0]], idx[brk + 1]])
        ends = np.concatenate([idx[brk], [idx[-1]]])
        for a, b_ in zip(starts, ends):
            e = min(n, b_ + gap)
            seg = g1[a:e]
            out = np.empty(len(seg))
            g = 1.0
            for k in range(len(seg)):
                g = min(seg[k], g + (1 - g) * kr)
                out[k] = g
            g2[a:e] = out
    g3 = ndimage.uniform_filter1d(g2, 2 * La + 1, mode="nearest")
    g3 = np.minimum(g3, 1.0)
    return x * g3[None, :], g3


def lufs(x):
    v = integrated(x)
    return v if np.isfinite(v) else -99.0


def ffmpeg_ebur(path):
    try:
        r = subprocess.run(["ffmpeg", "-hide_banner", "-nostats", "-i", path, "-af", "ebur128=peak=true",
                            "-f", "null", "-"], capture_output=True, text=True, timeout=300)
        txt = r.stderr
        i = txt.rfind("Summary:")
        if i < 0:
            return txt[-1500:]
        out = []
        for line in txt[i:].splitlines():
            out.append(line.rstrip())
            if line.strip().startswith("Peak:"):
                break
        return chr(10).join(l for l in out if l)
    except Exception as e:  # noqa
        return f"ffmpeg check failed: {e}"


# ================================================================ per-video mix
def mix_video(v, words_all, m30, report):
    wkey = f"p1v{v}"
    ws = words_all.get(wkey) or []
    spans = speech_spans(ws)

    # ---- voice
    vx, sr = read_wav(os.path.join(ROOT, "voice", f"p1v{v}.wav"))
    assert sr == SR and vx.shape[-1] == N, (sr, vx.shape)
    voice = st(vx[0] if vx.shape[0] == 1 else vx.mean(0))
    v_ref = integrated(voice)
    if not np.isfinite(v_ref) or v_ref < -70:
        v_ref = VOICE_FALLBACK
    log(f"{wkey}: voice {lufs(voice):.2f} LUFS (ref {v_ref:.1f}), TP {true_peak(voice):.2f} dBTP, "
        f"speech spans {[(round(a, 2), round(b, 2)) for a, b in spans]}")

    # ---- music: slice the global 30 s render, section levels, -3 dB speech duck
    t0 = (v - 1) * T.DUR
    m = m30[:, ns(t0): ns(t0) + N].copy()
    dk = duck_db(spans)
    m_d = m * dbg(dk)[None, :]
    gains = section_gains(m_d, v)
    m = apply_gains(m_d, gains)
    log(f"{wkey}: music section gains " + ", ".join(f"{n} {g:+.1f} dB" for n, _a, _b, g in gains))

    # ---- sfx
    import sfx
    s, C = sfx.render(v, v_ref)
    log(f"{wkey}: sfx {lufs(s):.2f} LUFS, {len(C)} cues")

    # ---- master to -14 LUFS
    # 15 ms fade-in: the music slice truncates reverb tails from the previous video (and beds start
    # mid-chirp), which would tick at sample 0
    m = fades(m, 0.015, 0.0)
    s = fades(s, 0.015, 0.0)
    mix0 = voice + m + s
    G = TARGET_LUFS - lufs(mix0)
    y, g3 = None, None
    for it in range(6):
        y, g3 = limiter(mix0 * dbg(G))
        L = lufs(y)
        log(f"{wkey}: master iter {it}: gain {G:+.2f} dB -> {L:.2f} LUFS, TP {true_peak(y):.2f} dBTP, "
            f"max GR {-20 * np.log10(g3.min()):.2f} dB")
        if abs(L - TARGET_LUFS) < 0.05:
            break
        G += TARGET_LUFS - L
    y = fades(y, 0.0, 0.02)
    assert y.shape == (2, N) and y.shape[1] == 240000

    # stems at mix gain WITH the master limiter curve applied -> they sum exactly to the mix, no clipping
    gv = fades(voice * dbg(G) * g3[None, :], 0.0, 0.02)
    gm = fades(m * dbg(G) * g3[None, :], 0.0, 0.02)
    gs = fades(s * dbg(G) * g3[None, :], 0.0, 0.02)
    os.makedirs(OUT, exist_ok=True)
    write_wav(os.path.join(OUT, f"p1v{v}_mix.wav"), y)
    write_wav(os.path.join(OUT, f"p1v{v}_stem_voice.wav"), gv)
    write_wav(os.path.join(OUT, f"p1v{v}_stem_music.wav"), gm)
    write_wav(os.path.join(OUT, f"p1v{v}_stem_sfx.wav"), gs)

    I_, TP, LRA = lufs(y), true_peak(y), lra(y)
    grdb = -20 * np.log10(g3)
    eb = ffmpeg_ebur(os.path.join(OUT, f"p1v{v}_mix.wav"))
    peaks = {k: 20 * np.log10(np.abs(x).max() + 1e-12) for k, x in (("voice", gv), ("music", gm), ("sfx", gs))}
    row = dict(v=v, I=I_, TP=TP, LRA=LRA, G=G, gr_max=float(grdb.max()),
               gr_over=float((grdb > 0.1).mean() * 100), v_I=lufs(gv), m_I=lufs(gm), s_I=lufs(gs),
               peaks=peaks, words=ws, spans=spans, gains=gains, cues=C, eb=eb,
               v_ref_raw=v_ref, Mmax=float(momentary_max(y)))
    report.append(row)
    log(f"{wkey}: DONE integrated {I_:.2f} LUFS, TP {TP:.2f} dBTP")
    return row


def main():
    t_start = time.time()
    os.makedirs(OUT, exist_ok=True)
    words_all = T.words()

    import music
    b = music.build()

    def _m():
        out, levels = music.render(b)
        log("music tracks:", levels)
        return out
    m30 = cached("music30", _m)
    log("music rendered", f"{lufs(m30):.2f} LUFS over {m30.shape[1] / SR:.3f} s")

    report = []
    for v in range(1, 7):
        mix_video(v, words_all, m30, report)

    write_cues(report, words_all, list(b.cues))
    log(f"all done in {time.time() - t_start:.0f} s")


# ================================================================ cue sheet
def write_cues(report, words_all, mcues):
    L = []
    w = L.append
    w("# Fıstık ve Arkadaşları – 1. Bölüm: Kayıp Yıldız – soundtrack cue sheet (Part 1, 6 × 5.000 s)")
    w("")
    w("All sound is original: synthesized in numpy/scipy (`sfx_gen.py` / `instruments.py`), placed by "
      "`sfx.py` / `music.py`, mixed by `mix.py`. Voice = edge-tts (tr-TR Emel/Ahmet), gain only in the mix.")
    w("")
    w("## Files")
    w("| file | content |")
    w("|---|---|")
    w("| `out/audio/p1v{1..6}_mix.wav` | final mix, 48 kHz, stereo, 24-bit, **240000 samples = 5.000 s** |")
    w("| `out/audio/p1v{N}_stem_{voice,music,sfx}.wav` | stems at mix gain with the master limiter curve applied (they sum exactly to the mix) |")
    w("| `voice/p1v{1..6}.wav` | dialogue stems (silence in V5/V6), speech peak −3 dBFS |")
    w("| `voice/words.json` | word onset map used for the music duck |")
    w("")
    w("Master: integrated **−14 LUFS (±1)** per video, true peak **≤ −1 dBTP** (limiter ceiling −1.2 dBTP, "
      "4× oversampled look-ahead). Music ducked **−3 dB** under speech (key = words.json). "
      "Music section targets −10…−12 LU under the nominal −14 LUFS voice; SFX events −6 dB under the voice.")
    w("")
    for r in report:
        v = r["v"]
        w(f"## p1v{v}")
        w("")
        w(f"- Master: integrated **{r['I']:.2f} LUFS**, true peak **{r['TP']:.2f} dBTP**, LRA {r['LRA']:.1f} LU, "
          f"max momentary {r['Mmax']:.1f} LUFS, master gain {r['G']:+.2f} dB")
        w(f"- Limiter: max GR {r['gr_max']:.2f} dB, active (>0.1 dB) on {r['gr_over']:.2f} % of samples")
        w(f"- Stems: voice {r['v_I']:.1f} LUFS, music {r['m_I']:.1f} LUFS, sfx {r['s_I']:.1f} LUFS "
          f"(stem peaks dBFS: voice {r['peaks']['voice']:.1f}, music {r['peaks']['music']:.1f}, sfx {r['peaks']['sfx']:.1f})")
        w(f"- Music section gains (dB): " + (", ".join(f"{n} {g:+.1f}" for n, _a, _b, g in r["gains"]) or "—"))
        if r["words"]:
            w("- Dialogue: " + " | ".join(
                f"**{x['w']}** {x['t']:.2f}+{x['d']:.2f}" for x in r["words"]) +
              f"  (speech {r['spans'][0][0]:.2f}–{r['spans'][-1][1]:.2f} s)")
        else:
            w("- Dialogue: none")
        w("")
        w("| t s | frame | cue | what | naive LU | applied LU | mix momentary LUFS |")
        w("|---|---|---|---|---|---|---|")
        for c in sorted(r["cues"], key=lambda c: c.t):
            if c.kind == "bed":
                naive, applied = "—", f"bed {c.target:.1f} (abs)"
                mixl = f"{c.target + r['G']:.1f}"
            else:
                naive, applied = f"{c.naive:+.0f}", f"{c.applied:+.1f}"
                mixl = f"{r['v_ref_raw'] + (c.measured or 0) + r['G']:.1f}"
            w(f"| {c.t:.3f} | {c.t * T.FPS:.1f} | {c.name} | {c.desc} | {naive} | {applied} | {mixl} |")
        w("")
        w("ffmpeg ebur128 cross-check:")
        w("```")
        w(r["eb"])
        w("```")
        w("")
    w("## Music map (original lullaby, F lydian pentatonic colour, 3/4 @ 72 bpm, bar = 2.5 s)")
    w("")
    w("| time s | video | music |")
    w("|---|---|---|")
    for t, d in sorted(mcues):
        w(f"| {t:.3f} | V{int(t // 5) + 1} | {d} |")
    w("")
    open(os.path.join(HERE, "cues.md"), "w", encoding="utf-8").write("\n".join(L))


if __name__ == "__main__":
    main()
