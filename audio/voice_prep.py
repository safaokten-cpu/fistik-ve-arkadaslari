# Place the edge-tts dialogue into exact 5.000 s / 48 kHz mono voice files and write voice/words.json.
# - decode mp3 -> 48 kHz, trim leading/trailing silence
# - centre the speech inside the SCRIPT.md voice window [f_start, f_end] (never past f_end)
# - peak-normalise speech to -3 dBFS, pad/crop to exactly 240000 samples
# Run with the system python:  /usr/bin/python3 audio/voice_prep.py
import json
import os
import subprocess
import sys

import numpy as np

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from dsp import SR, ns, read_wav, write_wav  # noqa: E402

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
RAW = os.path.join(ROOT, "voice", "_raw")
OUT = os.path.join(ROOT, "voice")
FPS = 30
DUR = 5.0
N = ns(DUR)
PEAK_DB = -3.0

# video -> (voice start frame, voice end frame) from SCRIPT.md
WIN = {1: (40, 130), 2: (15, 110), 3: (25, 120), 4: (55, 135), 5: None, 6: None}


def trim(x, thr_rel=0.02, pad=0.03):
    k = ns(0.01)
    sm = np.convolve(np.abs(x), np.ones(k) / k, "same")
    thr = thr_rel * sm.max()
    idx = np.flatnonzero(sm > thr)
    if len(idx) == 0:
        return x, 0.0, len(x) / SR
    a = max(0, idx[0] - ns(pad))
    b = min(len(x), idx[-1] + ns(pad))
    return x[a:b], a / SR, b / SR


def process(v):
    win = WIN[v]
    if win is None:                       # no dialogue videos: silence
        write_wav(os.path.join(OUT, f"p1v{v}.wav"), np.zeros(N), bits=24)
        return None

    mp3 = os.path.join(RAW, f"p1v{v}.mp3")
    wjson = os.path.join(RAW, f"p1v{v}_words.json")
    raw_wav = f"/tmp/opencode/p1v{v}_dec.wav"
    subprocess.run(["ffmpeg", "-y", "-v", "error", "-i", mp3, "-ar", str(SR), "-ac", "1", raw_wav], check=True)
    x, sr = read_wav(raw_wav)
    x = x[0] if x.ndim == 2 else x
    assert sr == SR

    xs, tr_a, tr_b = trim(x)
    dur = len(xs) / SR

    f0, f1 = win
    w0, w1 = f0 / FPS, f1 / FPS
    window = w1 - w0
    scale = 1.0
    if dur > window:                      # should not happen with these lines: scale to fit
        scale = window / dur
        m = int(round(len(xs) * scale))
        xs = np.interp(np.linspace(0, len(xs) - 1, m), np.arange(len(xs)), xs)
        dur = window
    start = w0 + (window - dur) / 2.0     # centre inside the window (end always <= f_end)
    start = max(0.0, min(start, w1 - dur))

    # peak-normalise the speech to -3 dBFS
    pk = np.abs(xs).max()
    if pk > 0:
        xs = xs * (10 ** (PEAK_DB / 20.0) / pk)

    out = np.zeros(N)
    i = ns(start)
    j = min(N, i + len(xs))
    out[i:j] = xs[: j - i]
    write_wav(os.path.join(OUT, f"p1v{v}.wav"), out, bits=24)

    words = json.load(open(wjson, encoding="utf-8"))
    # raw word times are relative to the raw mp3; speech (after trim) starts at tr_a
    placed = [{"w": w["w"], "t": float(round(start + (w["t"] - tr_a) * scale, 3)),
               "d": float(round(w["d"] * scale, 3))} for w in words]
    return placed


def main():
    result = {}
    for v in (1, 2, 3, 4, 5, 6):
        result[f"p1v{v}"] = process(v) or []
        print(f"v{v}:", result[f"p1v{v}"])
    with open(os.path.join(OUT, "words.json"), "w", encoding="utf-8") as f:
        json.dump(result, f, ensure_ascii=False, indent=1)
    print("wrote", os.path.join(OUT, "words.json"))

    # verify durations
    for v in range(1, 7):
        x, sr = read_wav(os.path.join(OUT, f"p1v{v}.wav"))
        print(f"p1v{v}.wav: {x.shape[-1]} samples, {x.shape[-1] / SR:.3f} s, {sr} Hz, peak {20 * np.log10(np.abs(x).max() + 1e-12):.1f} dBFS")


if __name__ == "__main__":
    main()
