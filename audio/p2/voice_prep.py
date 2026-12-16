# Place the Part-2 edge-tts dialogue into exact 5.000 s / 48 kHz mono voice files
# and write voice/words_p2.json. Mirrors audio/voice_prep.py but reads p2 raws and
# never touches the Part-1 words.json (they stay side by side).
# Run: /usr/bin/python3 audio/p2/voice_prep.py
import json
import os
import subprocess
import sys

import numpy as np

HERE = os.path.dirname(os.path.abspath(__file__))
AUDIO = os.path.dirname(HERE)
sys.path.insert(0, AUDIO)
from dsp import SR, ns, read_wav, write_wav  # noqa: E402

import timeline as T  # noqa: E402  (audio/p2/timeline.py)

ROOT = os.path.dirname(AUDIO)
RAW = os.path.join(ROOT, "voice", "_raw")
OUT = os.path.join(ROOT, "voice")
FPS = 30
DUR = 5.0
N = ns(DUR)
PEAK_DB = -3.0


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
    win = T.VOICE_WIN.get(v)
    if win is None:
        write_wav(os.path.join(OUT, f"p2v{v}.wav"), np.zeros(N), bits=24)
        return None

    mp3 = os.path.join(RAW, f"p2v{v}.mp3")
    wjson = os.path.join(RAW, f"p2v{v}_words.json")
    raw_wav = f"/tmp/opencode/p2v{v}_dec.wav"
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
    if dur > window:
        scale = window / dur
        m = int(round(len(xs) * scale))
        xs = np.interp(np.linspace(0, len(xs) - 1, m), np.arange(len(xs)), xs)
        dur = window
    start = w0 + (window - dur) / 2.0
    start = max(0.0, min(start, w1 - dur))

    pk = np.abs(xs).max()
    if pk > 0:
        xs = xs * (10 ** (PEAK_DB / 20.0) / pk)

    out = np.zeros(N)
    i = ns(start)
    j = min(N, i + len(xs))
    out[i:j] = xs[: j - i]
    write_wav(os.path.join(OUT, f"p2v{v}.wav"), out, bits=24)

    words = json.load(open(wjson, encoding="utf-8"))
    placed = [{"w": w["w"], "t": float(round(start + (w["t"] - tr_a) * scale, 3)),
               "d": float(round(w["d"] * scale, 3))} for w in words]
    return placed


def main():
    result = {}
    for v in (1, 2, 3, 4, 5, 6):
        result[f"p2v{v}"] = process(v) or []
        print(f"v{v}:", result[f"p2v{v}"])
    with open(os.path.join(OUT, "words_p2.json"), "w", encoding="utf-8") as f:
        json.dump(result, f, ensure_ascii=False, indent=1)
    print("wrote", os.path.join(OUT, "words_p2.json"))

    for v in range(1, 7):
        x, sr = read_wav(os.path.join(OUT, f"p2v{v}.wav"))
        print(f"p2v{v}.wav: {x.shape[-1]} samples, {x.shape[-1] / SR:.3f} s, {sr} Hz, "
              f"peak {20 * np.log10(np.abs(x).max() + 1e-12):.1f} dBFS")


if __name__ == "__main__":
    main()
