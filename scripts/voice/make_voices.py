"""Voice-over for a story: content/voices/<slug>.script.json -> public/audio/<slug>/*.mp3

    python scripts/voice/make_voices.py <slug> --model kokoro-v1.0.onnx --voices voices-v1.0.bin

Setup (Python 3.10-3.13): pip install kokoro-onnx soundfile scipy
Model files: github.com/thewh1teagle/kokoro-onnx, release "model-files-v1.0".
Kokoro-82M is Apache 2.0. It runs offline; no text leaves this computer.

A voice is a mix of Kokoro's four Hindi voices plus pitch (<1 = deeper) and
speed. Lines are written in Devanagari, because romanised Hindi is
mispronounced. Also writes content/voices/<slug>.seconds.json, which the
reader uses to type the text at the speed of the voice.
"""
import argparse
import json
from fractions import Fraction
from pathlib import Path

import numpy as np
import soundfile as sf
from kokoro_onnx import Kokoro
from scipy.signal import resample_poly

SITE = Path(__file__).resolve().parents[2]
PAUSE = 0.38  # seconds between two speakers

ap = argparse.ArgumentParser()
ap.add_argument("slug")
ap.add_argument("--model", required=True)
ap.add_argument("--voices", required=True)
ap.add_argument("--only", help="comma separated ids, e.g. v3,v3-after")
args = ap.parse_args()

script = json.loads((SITE / f"content/voices/{args.slug}.script.json").read_text("utf8"))
out = SITE / "public/audio" / args.slug
out.mkdir(parents=True, exist_ok=True)
seconds_file = SITE / f"content/voices/{args.slug}.seconds.json"
seconds = json.loads(seconds_file.read_text("utf8")) if seconds_file.exists() else {}
kokoro = Kokoro(args.model, args.voices)


def trim(a):
    loud = np.flatnonzero(np.abs(a) > 0.01)
    return a[max(0, loud[0] - 500) : loud[-1] + 1500] if len(loud) else a


def first_words(a, sr):
    """what was spoken before the first real pause"""
    win = int(sr * 0.02)
    level = np.array([np.sqrt(np.mean(a[i : i + win] ** 2)) for i in range(0, len(a) - win, win)])
    quiet = level < 0.12 * level.max()
    start = int(np.argmax(~quiet))
    for i in range(start + 8, len(quiet) - 3):
        if quiet[i : i + 3].all():
            return a[: (i + 2) * win]
    raise SystemExit("no pause found; put a comma after the words to keep")


def say(who, text, then=""):
    # one-word lines come out garbled on their own, so they are spoken as the
    # start of a longer sentence (`then`) and cut off at the pause
    v = script["voices"][who]
    style = sum(kokoro.get_voice_style(name) * w for name, w in v["mix"].items())
    # resampling changes pitch and length together, so speak slower/faster to cancel the length
    audio, sr = kokoro.create(f"{text} {then}".strip(), voice=style, speed=float(np.clip(v["speed"] / v["pitch"], 0.5, 2)), lang="hi")
    if then:
        audio = first_words(audio, sr)
    f = Fraction(1 / v["pitch"]).limit_denominator(100)
    audio = trim(resample_poly(audio, f.numerator, f.denominator))
    rms = np.sqrt(np.mean(audio**2))
    return audio * (0.085 / rms), sr


ids = args.only.split(",") if args.only else list(script["lines"])
for key in ids:
    parts = []
    for who, text, *then in script["lines"][key]:
        audio, sr = say(who, text, *then)
        parts += [audio, np.zeros(int(sr * PAUSE))]
    full = np.concatenate(parts[:-1])
    full = np.tanh(full * 1.1)  # soft limit
    sf.write(out / f"{key}.mp3", full.astype("float32"), sr, format="MP3")
    seconds[key] = round(len(full) / sr, 2)
    print(key, seconds[key], flush=True)

for stale in set(seconds) - set(script["lines"]):
    del seconds[stale]
seconds_file.write_text(json.dumps(seconds, indent=2) + "\n", "utf8", newline="\n")
