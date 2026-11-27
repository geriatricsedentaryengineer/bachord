"""MIDI and MP3 export."""
import shutil
import subprocess

import numpy as np

from .common import log
from .performance import clean_overlaps


def write_midi(chans, path):
    import pretty_midi

    pm = pretty_midi.PrettyMIDI(resolution=960, initial_tempo=120.0)
    byprog = {}
    for c in chans:
        L = c["layer"]
        g = byprog.setdefault(L.program, dict(notes=[], pans=[], vols=[], name=L.name))
        g["notes"] += [list(n) for n in c["notes"]]
        g["pans"].append(c["pan"])
        g["vols"].append(L.volume)
    if len(byprog) > 15:
        log("  [warn] more than 15 programs: the exported MIDI will share channels")
    for prog in sorted(byprog):
        g = byprog[prog]
        ins = pretty_midi.Instrument(program=prog, name=g["name"])
        for s, e, p, v in clean_overlaps(g["notes"]):
            ins.notes.append(pretty_midi.Note(velocity=int(v), pitch=int(p), start=float(s), end=float(e)))
        ins.control_changes += [pretty_midi.ControlChange(10, int(np.mean(g["pans"])), 0.0),
                                pretty_midi.ControlChange(7, int(max(g["vols"])), 0.0)]
        pm.instruments.append(ins)
    pm.write(str(path))


def write_mp3(wav_path, bitrate="320k"):
    if not shutil.which("ffmpeg"):
        log("ffmpeg not found — MP3 skipped")
        return None
    mp3 = wav_path.with_suffix(".mp3")
    subprocess.run(["ffmpeg", "-y", "-loglevel", "error", "-i", str(wav_path),
                    "-c:a", "libmp3lame", "-b:a", bitrate, str(mp3)], check=True)
    return mp3
