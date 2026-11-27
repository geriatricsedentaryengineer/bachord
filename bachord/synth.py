"""SoundFont lookup and multi-channel FluidSynth rendering (pyfluidsynth)."""
import os
import sys
from pathlib import Path

import numpy as np

from .common import log


SF_CANDIDATES = [
    "MuseScore_General.sf3", "MuseScore_General.sf2", "FluidR3_GM.sf2", "GeneralUser GS v1.471.sf2",
    "~/Downloads/MuseScore_General.sf3", "~/Downloads/FluidR3_GM.sf2",
    "~/Library/Audio/Sounds/Banks/MuseScore_General.sf3", "~/Library/Audio/Sounds/Banks/FluidR3_GM.sf2",
    "/Applications/MuseScore 4.app/Contents/Resources/sound/MS Basic.sf3",
    "/Applications/MuseScore 3.app/Contents/Resources/sound/MuseScore_General.sf3",
    "/usr/share/sounds/sf3/MuseScore_General.sf3", "/usr/share/sounds/sf2/FluidR3_GM.sf2",
    "/usr/share/soundfonts/FluidR3_GM.sf2", "/usr/share/soundfonts/default.sf2",
    "/usr/share/sounds/sf2/default-GM.sf2", "/usr/share/sounds/sf2/TimGM6mb.sf2",
    "/usr/local/share/soundfonts/default.sf2", "/opt/homebrew/share/soundfonts/default.sf2",
    "C:/soundfonts/FluidR3_GM.sf2",
]


def find_soundfont(arg):
    if arg:
        p = Path(arg).expanduser()
        if p.is_file():
            return p.resolve()
        sys.exit(f"SoundFont not found: {p.resolve()}\n"
                 "Download MuseScore_General.sf3 (~38 MB) from\n"
                 "  https://ftp.osuosl.org/pub/musescore/soundfont/MuseScore_General/MuseScore_General.sf3\n"
                 "and pass its full path, e.g. --soundfont ~/Downloads/MuseScore_General.sf3")
    for c in [os.environ.get("SOUNDFONT")] + SF_CANDIDATES:
        if c and Path(c).expanduser().is_file():
            return Path(c).expanduser().resolve()
    sys.exit("No SoundFont found. Pass --soundfont path/to/MuseScore_General.sf3 (or FluidR3_GM.sf2, "
             "GeneralUser GS, etc. — any General-MIDI-mapped SF2/SF3).")


def channel_numbers(n):
    chs, c = [], 0
    while len(chs) < n:
        if c % 16 != 9:  # skip percussion channels
            chs.append(c)
        c += 1
    return chs


def render_fluidsynth(chans, sf_path, sr, end_time, gain):
    import inspect
    import fluidsynth

    chs = channel_numbers(len(chans))
    nch = max(16, ((chs[-1] // 16) + 1) * 16) if chs else 16
    if nch > 256:
        sys.exit("Too many instrument layers (>240).")
    events, seq = [], 0
    smp = lambda t: int(round(t * sr))
    for ch, c in zip(chs, chans):
        for s, e, p, v in c["notes"]:
            if s >= end_time:
                continue
            e = min(e, end_time)
            events.append((smp(s), 2, seq, ch, p, v)); seq += 1
            events.append((max(smp(e), smp(s) + 1), 0, seq, ch, p, 0)); seq += 1
        for t, val in c["ccs"]:
            if t < end_time:
                events.append((smp(t), 1, seq, ch, 11, int(np.clip(val, 0, 127)))); seq += 1
    events.sort()
    tail = int(4.0 * sr)

    while True:
        kw = dict(gain=gain, samplerate=float(sr))
        if "channels" in inspect.signature(fluidsynth.Synth.__init__).parameters:
            kw["channels"] = nch
        synth = fluidsynth.Synth(**kw)
        for k, v in (("synth.polyphony", 1024), ("synth.reverb.active", 0),
                     ("synth.chorus.active", 0), ("synth.cpu-cores", 1)):
            try:
                synth.setting(k, v)
            except Exception:
                pass
        sfid = synth.sfload(str(sf_path))
        if sfid == -1:
            sys.exit(f"FluidSynth could not load {sf_path}")
        for ch, c in zip(chs, chans):
            L = c["layer"]
            if synth.program_select(ch, sfid, 0, L.program) != 0:
                sys.exit(f"SoundFont has no GM preset bank 0 / program {L.program} ({L.name}).")
            for cc, val in ((7, L.volume), (10, c["pan"]), (11, 100), (64, 0), (91, 0), (93, 0)):
                synth.cc(ch, cc, int(val))

        chunks, cur = [], 0
        for s, kind, _, ch, a, b in events:
            if s > cur:
                chunks.append(np.asarray(synth.get_samples(s - cur), dtype=np.int16))
                cur = s
            if kind == 0:
                synth.noteoff(ch, a)
            elif kind == 1:
                synth.cc(ch, a, b)
            else:
                synth.noteon(ch, a, b)
        chunks.append(np.asarray(synth.get_samples(tail), dtype=np.int16))
        synth.delete()
        raw = np.concatenate(chunks)
        peak = int(np.abs(raw.astype(np.int32)).max()) if raw.size else 0
        if peak >= 32000 and gain > 0.02:
            gain *= 0.6
            log(f"  synth output clipped, re-rendering with gain {gain:.3f}")
            continue
        return raw.reshape(-1, 2).astype(np.float32) / 32768.0
