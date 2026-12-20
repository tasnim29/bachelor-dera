"""Makes both videos: voice, pictures, sound, then one MP4 per language in public/video.
Usage: python video/make.py OUT   (see README.md)"""
import json, os, shutil, subprocess, sys
import imageio_ffmpeg

here, out = os.path.dirname(os.path.abspath(__file__)), os.path.abspath(sys.argv[1])
public = os.path.join(here, "..", "public", "video")
os.makedirs(public, exist_ok=True)
run = lambda *command: subprocess.run(command, check=True)
ffmpeg = [imageio_ffmpeg.get_ffmpeg_exe(), "-v", "error", "-y"]

run(sys.executable, os.path.join(here, "voice.py"), out)
times = json.load(open(os.path.join(out, "timeline.json"), encoding="utf-8"))
for lang in ("bn", "en"):
    film = os.path.join(public, f"how-it-works-{lang}")
    frames = os.path.join(out, f"frames-{lang}")
    shutil.rmtree(frames, ignore_errors=True)
    run("node", os.path.join(here, "render.mjs"), out, lang)
    run(sys.executable, os.path.join(here, "sound.py"), out, lang)
    run(*ffmpeg, "-framerate", "30", "-i", os.path.join(frames, "%05d.jpg"), "-i", os.path.join(out, f"mix-{lang}.wav"),
        "-vf", "scale=out_color_matrix=bt709:out_range=tv,format=yuv420p", "-colorspace", "bt709", "-color_primaries", "bt709", "-color_trc", "bt709",
        "-c:v", "libx264", "-preset", "slow", "-crf", "24", "-tune", "animation", "-c:a", "aac", "-b:a", "128k",
        "-af", "loudnorm=I=-16:TP=-1.5:LRA=11", "-ar", "48000", "-shortest", "-movflags", "+faststart", film + ".mp4")
    # The picture shown before playing: the three questions, between two subtitles.
    poster = round((times[lang]["scenes"][0]["lines"][-1]["end"] + 0.36) * 30)
    run(*ffmpeg, "-i", os.path.join(frames, f"{poster:05d}.jpg"), "-vf", "scale=1280:-1", "-q:v", "4", "-update", "1", film + ".jpg")
    print(lang, round(os.path.getsize(film + ".mp4") / 1e6, 1), "MB", flush=True)
