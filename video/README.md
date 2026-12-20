# The how-it-works video

A one-minute film in Bangla and English, made from the app's own drawings. The results are in `public/video/`.

| File | What it holds |
| --- | --- |
| `lines.json` | What the narrator says, and which voices |
| `scene.js`, `scene.css` | The seven scenes and their movement, timed to the voice |
| `art.tsx` | The drawings taken from the app |
| `voice.py` | Speaks the lines and works out the timing |
| `sound.py` | Makes the music and sound effects, and mixes everything |
| `render.mjs` | Draws every frame in Chrome |
| `make.py` | Runs all of it |

## Making it again

Needs Chrome and Python, with the tools kept outside the project:

```
python -m venv ../video-tools
../video-tools/Scripts/python -m pip install edge-tts imageio-ffmpeg numpy
pnpm build
../video-tools/Scripts/python video/make.py ../video-work
```

Voices already made in the work folder are used again, so delete its `.mp3` files after changing the words.

## Using a real voice

Record each line as its own file and save it in the work folder as `bn-0.mp3`, `bn-1.mp3` and so on, in the order of `lines.json` (`en-0.mp3` for English). Then run `make.py`: the scenes follow the new timing.

`edge-tts` sends the lines to Microsoft's online voices in an unofficial way. Replace them with a recording or a licensed voice before launching the app as a business.
