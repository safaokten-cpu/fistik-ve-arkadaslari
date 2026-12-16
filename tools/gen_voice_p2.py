# Generate the Part-2 dialogue with edge-tts (Turkish neural voices) + word-boundary timing.
# Run with the Termux python (edge-tts lives there):  /data/data/com.termux/files/usr/bin/python3 tools/gen_voice_p2.py
# Writes per video: voice/_raw/p2vN.mp3 + voice/_raw/p2vN_words.json
# Character voices stay consistent with Part 1 (Fıstık=Emel, Pıtırcık=Ahmet high, Pofuduk=Ahmet low);
# Bilge Dede is new: deep, slow Ahmet (grandpa).
import asyncio
import json
import os
import sys

import edge_tts

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
RAW = os.path.join(ROOT, "voice", "_raw")

VOICES = {
    # video: (text, voice, pitch, rate)   pitch in Hz, rate in %
    1: ("Ne oldu? Sabah mı oldu?", "tr-TR-AhmetNeural", "-20Hz", "-8%"),
    2: ("Şşş! Bakın, çalılar parlıyor!", "tr-TR-AhmetNeural", "+50Hz", "+24%"),
    3: ("Hadi bakalım… yavaşça…", "tr-TR-EmelNeural", "+35Hz", "+4%"),
    4: ("Yavaş olun çocuklar, korkutmayın.", "tr-TR-AhmetNeural", "-45Hz", "-16%"),
}

RETRIES = 4


async def synth(v, text, voice, pitch, rate, mp3, wjson):
    c = edge_tts.Communicate(text, voice, pitch=pitch, rate=rate, boundary="WordBoundary")
    words = []
    with open(mp3, "wb") as f:
        async for chunk in c.stream():
            if chunk["type"] == "audio":
                f.write(chunk["data"])
            elif chunk["type"] == "WordBoundary":
                words.append({"w": chunk["text"],
                              "t": chunk["offset"] / 1e7,
                              "d": chunk["duration"] / 1e7})
    if os.path.getsize(mp3) < 1000:
        raise RuntimeError("empty audio")
    with open(wjson, "w", encoding="utf-8") as f:
        json.dump(words, f, ensure_ascii=False, indent=1)
    return words


async def main():
    os.makedirs(RAW, exist_ok=True)
    only = [int(a) for a in sys.argv[1:]] or sorted(VOICES)
    for v in only:
        text, voice, pitch, rate = VOICES[v]
        mp3 = os.path.join(RAW, f"p2v{v}.mp3")
        wjson = os.path.join(RAW, f"p2v{v}_words.json")
        if os.path.exists(mp3) and os.path.exists(wjson) and os.path.getsize(mp3) > 1000:
            print(f"v{v}: cached")
            continue
        ok = False
        for attempt in range(RETRIES):
            try:
                words = await synth(v, text, voice, pitch, rate, mp3, wjson)
                dur = max((w["t"] + w["d"] for w in words), default=0)
                print(f"v{v}: OK  words={[(w['w'], round(w['t'], 2)) for w in words]}  span={dur:.2f}s")
                ok = True
                break
            except Exception as e:
                print(f"v{v}: attempt {attempt + 1} failed: {e}", flush=True)
                await asyncio.sleep(2 + 3 * attempt)
        if not ok:
            print(f"v{v}: FAILED after {RETRIES} attempts")
            return 1
    return 0


if __name__ == "__main__":
    sys.exit(asyncio.run(main()))
