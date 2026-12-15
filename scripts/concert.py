# /// script
# requires-python = ">=3.10"
# dependencies = ["numpy", "scipy", "soundfile"]
# ///
"""Optional: uv run scripts/concert.py. Only this render needs the six CC0 recordings."""
from fractions import Fraction
from functools import cache
from io import BytesIO
from pathlib import Path
from urllib.parse import quote
from urllib.request import urlopen

import numpy as np
import soundfile as sf
from scipy import signal

# VSCO 2 Community Edition, Sam Gossner & Simon Dalzell. See README for credits.
SOURCE = "https://raw.githubusercontent.com/sgossner/VSCO-2-CE/440300901dfe9275fd84e0b7763af1f8443ae62e/Strings/"
RATE = 24000
SECONDS = 6.1

# Attack (s), MIDI note, duration including bow release (s), dynamic.
# The cello starts alone. The violin takes the rising phrase; both resolve on G.
CELLO = [
    (.025, 43, 1.04, .98), (.942, 50, .61, .69), (1.445, 47, .67, .78),
    (1.950, 48, 1.19, .96), (2.953, 45, .63, .83), (3.430, 50, .82, .88),
    (4.124, 43, 1.54, .96),
]
VIOLIN = [
    (.505, 67, .57, .78), (.998, 71, .58, .70), (1.480, 74, .55, .72),
    (1.980, 76, .87, .78), (2.721, 74, .35, .70), (2.969, 72, .59, .69),
    (3.470, 71, .38, .69), (3.750, 69, .47, .63), (4.162, 67, 1.51, .76),
]


def frames(t):
    return round(t * RATE)


@cache
def recording(root):
    if root < 60:
        name = {43: "G1", 47: "B1", 50: "D2"}[root]
        path = f"Cello Section/susvib/susvib_{name}_v3_1.wav"
    else:
        name = {67: "G4", 69: "A4", 76: "E5"}[root]
        path = f"Solo Violin/Arco Vib/LLVln_ArcoVib_{name}_f.wav"
    with urlopen(SOURCE + quote(path), timeout=30) as response:
        audio, rate = sf.read(BytesIO(response.read()), always_2d=True)
    return audio[:2 * rate].mean(axis=1), rate


def part(score, pan, release):
    track = np.zeros(frames(SECONDS))
    for start, pitch, duration, level in score:
        root = {45: 47, 48: 47, 71: 69, 72: 69, 74: 76}.get(pitch, pitch)
        audio, rate = recording(root)
        ratio = Fraction(RATE / rate * 2 ** ((root - pitch) / 12)).limit_denominator(2000)
        note = signal.resample_poly(audio, ratio.numerator, ratio.denominator)[:frames(duration)]
        # Balance the sustained tone without flattening the bow attack or vibrato.
        note *= level / np.sqrt(np.mean(note[frames(.085):frames(.50)] ** 2))
        note[:frames(.02)] *= np.linspace(0, 1, frames(.02))
        tail = frames(.46 if duration > 1.4 else min(.4 * duration, release))
        note[-tail:] *= np.cos(np.linspace(0, np.pi / 2, tail)) ** 2
        track[frames(start):frames(start) + len(note)] += note
    return track[:, None] * np.sqrt([1 - pan, 1 + pan])


def render():
    # Match the left/right seating in the picture while keeping both parts audible in mono.
    mix = part(VIOLIN, -.24, .166) + part(CELLO, .24, .21)
    rng = np.random.default_rng(529)
    envelope = np.exp(-np.arange(frames(.78)) / frames(.123))
    envelope[:frames(.031)] = 0
    for channel in mix.T:
        room = signal.lfilter(*signal.butter(1, 5700, fs=RATE), rng.normal(size=len(envelope)) * envelope)
        room /= np.linalg.norm(room)
        channel += .38 * signal.fftconvolve(channel, room)[:len(channel)]
    mix[-frames(.30):] *= np.linspace(1, 0, frames(.30))[:, None]
    mix *= .47 / np.max(np.abs(mix))
    sf.write(Path(__file__).resolve().parents[1] / "assets/concert.wav", mix, RATE, subtype="PCM_16")


if __name__ == "__main__":
    render()
