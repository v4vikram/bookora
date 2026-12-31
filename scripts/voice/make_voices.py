"""Voice-over for a story: content/voices/<slug>.script.json -> public/audio/<slug>/*.mp3

    python scripts/voice/make_voices.py <slug> --model kokoro-v1.0.onnx --voices voices-v1.0.bin

Setup (Python 3.10-3.13): pip install kokoro-onnx soundfile scipy
Model files: github.com/thewh1teagle/kokoro-onnx, release "model-files-v1.0".
Kokoro-82M is Apache 2.0. It runs offline; no text leaves this computer.

A voice is a mix of Kokoro's four Hindi voices plus pitch (<1 = deeper) and
speed. Lines are written in Devanagari, because romanised Hindi is
mispronounced.

Also writes content/voices/<slug>.timing.json: the second at which each line
of a clip starts and who speaks it, so the reader can highlight the line
being spoken. A new speaker or the end of a sentence starts a new line;
components/book3d/story/lines.ts splits the page's text by the same rule.
"""
import argparse
import json
import re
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
timing_file = SITE / f"content/voices/{args.slug}.timing.json"
timing = json.loads(timing_file.read_text("utf8")) if timing_file.exists() else {}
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


def spoken_length(text):
    """roughly how long Hindi takes to say: consonants that keep their vowel, plus long vowels"""
    text = text.replace("\u093c", "")  # nukta
    full = len(re.findall("[\u0904-\u0939](?!\u094d)", text))
    long = len(re.findall("[\u093e\u0940\u0942\u0947-\u094c\u0906\u0908\u090a\u090f-\u0914]", text))
    return full + 0.35 * (long + text.count("\u094d"))


def line_starts(audio, sr, text):
    """seconds at which each sentence of `text` starts in `audio`

    Each sentence should end after its share of the speech (silences left out);
    the silence nearest to that is where it really ends. Checked against word
    times from speech recognition: 0.1 s off on average.
    """
    lines = [m.strip() for m in re.findall(r"[^।?!.]+[।?!.]+|[^।?!.]+$", text) if m.strip()]
    if len(lines) == 1:
        return [0.0]
    win = int(sr * 0.01)
    level = np.array([np.sqrt(np.mean(audio[i : i + win] ** 2)) for i in range(0, len(audio) - win, win)])
    quiet = level < 0.06 * np.percentile(level, 95)
    pauses, silent, i = [], 0.0, 0  # (speech before it, its end, its length) in seconds
    while i < len(quiet):
        j = i
        while j < len(quiet) and quiet[j]:
            j += 1
        if j - i >= 6 and 0 < i and j < len(quiet):
            pauses.append((i * 0.01 - silent, j * 0.01, (j - i) * 0.01))
            silent += (j - i) * 0.01
        i = max(j, i + 1)
    share = np.cumsum([spoken_length(line) for line in lines])
    due = [(len(audio) / sr - silent) * n / share[-1] for n in share[:-1]]
    best = {-1: (0.0, [])}
    for d in due:
        step = {}
        for k, (speech, _, length) in enumerate(pauses):
            before = [best[b] for b in best if b < k]
            if before:
                cost, path = min(before, key=lambda c: c[0])
                step[k] = (cost + abs(speech - d) - 0.25 * length, path + [k])
        best = step
    if not best:
        raise SystemExit(f"fewer pauses than sentences in: {text}")
    return [0.0] + [pauses[k][1] for k in min(best.values(), key=lambda c: c[0])[1]]


ids = args.only.split(",") if args.only else list(script["lines"])
for key in ids:
    parts, lines, at = [], [], 0.0
    for who, text, *then in script["lines"][key]:
        audio, sr = say(who, text, *then)
        lines += [{"t": round(at + t, 2), "who": who} for t in line_starts(audio, sr, text)]
        parts += [audio, np.zeros(int(sr * PAUSE))]
        at += len(audio) / sr + PAUSE
    full = np.concatenate(parts[:-1])
    full = np.tanh(full * 1.1)  # soft limit
    sf.write(out / f"{key}.mp3", full.astype("float32"), sr, format="MP3")
    timing[key] = lines
    print(key, round(len(full) / sr, 2), [line["t"] for line in lines], flush=True)

rows = [f"  {json.dumps(key)}: {json.dumps(timing[key])}" for key in script["lines"] if key in timing]
timing_file.write_text("{\n" + ",\n".join(rows) + "\n}\n", "utf8", newline="\n")
