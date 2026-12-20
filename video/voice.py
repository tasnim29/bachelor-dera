"""Speaks every line in lines.json and works out when each one starts. Writes OUT/timeline.json and OUT/voice-*.wav.
Usage: python voice.py OUT
To use a real recording, put OUT/<lang>-<number>.mp3 in place before running this."""
import asyncio, json, os, subprocess, sys, wave
import edge_tts, imageio_ffmpeg, numpy as np

RATE = 48000
BEFORE, BETWEEN, AFTER = 0.75, 0.45, 0.75  # seconds around the lines of a scene
here, out = os.path.dirname(os.path.abspath(__file__)), sys.argv[1]
os.makedirs(out, exist_ok=True)
script = json.load(open(os.path.join(here, "lines.json"), encoding="utf-8"))

def read(path):
    raw = subprocess.run([imageio_ffmpeg.get_ffmpeg_exe(), "-v", "error", "-i", path, "-ac", "1", "-ar", str(RATE), "-f", "s16le", "-"], capture_output=True, check=True).stdout
    sound = np.frombuffer(raw, np.int16).astype(np.float32) / 32768
    loud = np.flatnonzero(np.abs(sound) > 0.01)
    return sound[max(0, loud[0] - 1500): loud[-1] + 4000]

async def speak(lang, n, text):
    path = os.path.join(out, f"{lang}-{n}.mp3")
    if not os.path.exists(path):
        voice, speed = script["voices"][lang]
        await edge_tts.Communicate(text, voice, rate=speed).save(path)
    return read(path)

async def main():
    timeline = {}
    for lang in script["voices"]:
        texts = [line[lang] for scene in script["scenes"] for line in scene]
        clips = iter(await asyncio.gather(*(speak(lang, n, text) for n, text in enumerate(texts))))
        t, scenes, parts = 0.0, [], []
        for i, scene in enumerate(script["scenes"]):
            begin, lines = t, []
            t += BEFORE
            for line in scene:
                clip = next(clips)
                parts.append((t, clip / np.abs(clip).max() * 0.85))
                lines.append({"text": line[lang], "start": round(t, 3), "end": round(t + len(clip) / RATE, 3)})
                t += len(clip) / RATE + BETWEEN
            t += AFTER - BETWEEN
            if i == len(script["scenes"]) - 1: t += 1.6
            scenes.append({"start": round(begin, 3), "lines": lines})
        voice = np.zeros(int(t * RATE) + 1, np.float32)
        for start, clip in parts: voice[int(start * RATE):][:len(clip)] += clip
        with wave.open(os.path.join(out, f"voice-{lang}.wav"), "wb") as w:
            w.setnchannels(1); w.setsampwidth(2); w.setframerate(RATE); w.writeframes((voice * 32767).astype(np.int16).tobytes())
        timeline[lang] = {"length": round(t, 3), "scenes": scenes}
        print(lang, round(t, 1), "seconds;", [round(l["end"] - l["start"], 1) for s in scenes for l in s["lines"]])
    json.dump(timeline, open(os.path.join(out, "timeline.json"), "w", encoding="utf-8"), ensure_ascii=False)
asyncio.run(main())
