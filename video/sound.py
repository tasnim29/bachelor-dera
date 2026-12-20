"""Makes the music and sound effects from scratch, so nothing is copyrighted, and mixes them under the voice.
Usage: python sound.py OUT LANG   (after voice.py and render.mjs)"""
import json, os, sys, wave
import numpy as np

RATE = 48000
out, lang = sys.argv[1:]
rng = np.random.default_rng(7)
length = json.load(open(os.path.join(out, "timeline.json"), encoding="utf-8"))[lang]["length"]
size = int(length * RATE)
time = lambda d: np.arange(int(d * RATE)) / RATE
pitch = lambda note: 440 * 2 ** ((note - 69) / 12)

def add(track, start, clip, level=1.0):
    i = int(start * RATE)
    if 0 <= i < len(track):
        part = clip[: len(track) - i]
        track[i : i + len(part)] += part * level

def pluck(note, d=1.1):
    """A small plucked string, like a ukulele."""
    period = int(RATE / pitch(note))
    loop = rng.uniform(-1, 1, period)
    loop = (loop + np.roll(loop, 1) + np.roll(loop, 2)) / 3
    parts = []
    for _ in range(int(d * RATE / period) + 1):
        parts.append(loop)
        loop = (loop + np.roll(loop, 1)) * 0.4975
    s = np.concatenate(parts)[: int(d * RATE)]
    return s * np.linspace(1, 0, len(s))

def bass(note):
    t = time(0.45)
    return np.sin(2 * np.pi * pitch(note) * t) * np.exp(-5 * t)

def shaker():
    t = time(0.06)
    return np.diff(rng.normal(0, 1, len(t)), prepend=0) * np.exp(-70 * t)

def bell(notes, gap=0.09, d=1.2):
    s = np.zeros(int((d + gap * len(notes)) * RATE))
    t = time(d)
    for i, n in enumerate(notes):
        f = pitch(n)
        ring = np.sin(2 * np.pi * f * t) + 0.35 * np.sin(2 * np.pi * f * 2.76 * t) * np.exp(-6 * t)
        add(s, i * gap, ring * np.exp(-4.5 * t))
    return s

def slide(a, b, d, fade):
    t = time(d)
    return np.sin(2 * np.pi * np.cumsum(a * (b / a) ** (t / d)) / RATE) * np.exp(-fade * t)

def whoosh():
    t = time(0.6)
    return np.convolve(rng.normal(0, 1, len(t)), np.ones(24) / 24, "same") * np.sin(np.pi * t / 0.6) ** 2 * 2.2

EFFECTS = {
    "pop": (slide(320, 780, 0.12, 18), 0.32),
    "boing": (slide(240, 560, 0.25, 9), 0.34),
    "click": (slide(1500, 700, 0.05, 60), 0.4),
    "tick": (slide(900, 1100, 0.05, 60), 0.16),
    "whoosh": (whoosh(), 0.2),
    "ding": (bell([84, 88]), 0.2),
    "chime": (bell([79, 84, 88, 91], 0.07), 0.15),
    "coin": (bell([95, 100], 0.06, 0.5), 0.13),
    "bell": (bell([88, 84, 88, 84], 0.14), 0.3),
}

BEAT = 60 / 104
CHORDS = [(48, (67, 72, 76, 79)), (43, (67, 71, 74, 79)), (45, (69, 72, 76, 81)), (41, (69, 72, 77, 81))]
PICK = [0, 2, 1, 3, 2, 1, 3, 2]
music = np.zeros(size + RATE * 2)
for bar in range(int(length / (BEAT * 4)) + 1):
    start = bar * BEAT * 4
    low, notes = CHORDS[bar % 4]
    for beat, level in ((0, 0.3), (1.5, 0.16), (2, 0.3)):
        add(music, start + beat * BEAT, bass(low), level)
    for i, n in enumerate(PICK):
        add(music, start + i * BEAT / 2, pluck(notes[n]), 0.5 if i % 4 == 0 else 0.36)
        add(music, start + i * BEAT / 2, shaker(), 0.05 if i % 2 else 0.025)
    if bar % 8 >= 4:
        add(music, start + 3 * BEAT, pluck(notes[3] + 12), 0.25)
music = music[:size]

with wave.open(os.path.join(out, f"voice-{lang}.wav")) as w:
    voice = np.frombuffer(w.readframes(w.getnframes()), np.int16) / 32768
voice = np.pad(voice, (0, max(0, size - len(voice))))[:size]
# The music steps back while someone is speaking.
window = int(0.35 * RATE)
energy = np.cumsum(np.pad(np.abs(voice), (window, 0)))
near = np.roll((energy[window:] - energy[:-window]) / window, -window // 2)
duck = 1 - 0.62 * np.clip(near / 0.03, 0, 1)
at = np.arange(size) / RATE
fade = np.clip(np.minimum(at / 0.4, (length - at) / 1.6), 0, 1)
effects = np.zeros(size)
for start, name in json.load(open(os.path.join(out, f"sfx-{lang}.json"))):
    clip, level = EFFECTS[name]
    add(effects, start, clip, level * 0.8)
music = music / np.abs(music).max() * 0.42 * duck * fade
mix = np.tanh((voice + music + effects) * 1.05)
mix *= 0.89 / np.abs(mix).max()

speaking = near > 0.02
level = lambda s: round(float(20 * np.log10(np.sqrt(np.mean(s**2)) + 1e-9)), 1)
print(lang, "dB while speaking: voice", level(voice[speaking]), "music", level(music[speaking]), "| music alone", level(music[~speaking]), "| effects", level(effects[np.abs(effects) > 0.005]))
with wave.open(os.path.join(out, f"mix-{lang}.wav"), "wb") as w:
    w.setnchannels(1)
    w.setsampwidth(2)
    w.setframerate(RATE)
    w.writeframes((mix * 32767).astype(np.int16).tobytes())
