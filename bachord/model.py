"""Core data model (notes, parts, song) and music-theory helpers."""
from dataclasses import dataclass, field

import numpy as np


@dataclass
class Ev:
    start: float            # quarter lengths
    dur: float              # quarter lengths
    pitch: int
    metric: float = 1.0
    vmod: float = 1.0
    legato: bool = False
    stacc: bool = False
    ten: bool = False
    accent: bool = False
    fermata: bool = False
    midi_vel: int = None
    vel: float = 0.74


@dataclass
class PartData:
    idx: int
    label: str
    events: list
    has_lyrics: bool = False
    dyn: list = field(default_factory=list)      # [(offset, level)]
    wedges: list = field(default_factory=list)   # [(start, end, delta)]
    slurs: list = field(default_factory=list)    # [(start, last_note_start)]
    program: int = None
    role: str = ""
    use_midi_vel: bool = False

    @property
    def mean_pitch(self):
        return float(np.mean([e.pitch for e in self.events])) if self.events else 60.0


@dataclass
class Song:
    parts: list
    tempo_pts: list         # [(ql, qpm)] from the file
    fermatas: list          # [(point_ql, held_dur_ql)]
    total_ql: float
    bar_len_end: float
    beat_len_end: float
    dc_return: float = None  # ql where the da capo jump happens (if expanded)


DYN_LEVEL = {"pppp": 0.30, "ppp": 0.36, "pp": 0.44, "p": 0.54, "mp": 0.64, "mf": 0.74, "f": 0.84,
             "ff": 0.93, "fff": 1.0, "sf": 0.90, "sfz": 0.92, "fz": 0.90, "fp": 0.80, "sfp": 0.85,
             "rf": 0.86, "rfz": 0.88}

STEP_PC = {"C": 0, "D": 2, "E": 4, "F": 5, "G": 7, "A": 9, "B": 11}
STEPS = "CDEFGAB"


def metric_factor(pos, beat_len, bar_len):
    """Baroque metric hierarchy: downbeat > beats > half-beats > smaller subdivisions."""
    if abs(pos) < 1e-6 or abs(pos - bar_len) < 1e-6:
        return 1.07
    r = pos / beat_len
    if abs(r - round(r)) < 1e-6:
        last_beat = abs((pos + beat_len) - bar_len) < 1e-6
        return 0.98 if last_beat else 1.0
    sub = (pos % beat_len) / beat_len
    if abs(sub - 0.5) < 1e-6:
        return 0.96
    return 0.93


def neighbor_midi(p, direction, ks, acc_override=None):
    """Diatonic neighbour within the key signature (used for trills/mordents)."""
    i = STEPS.index(p.step) + direction
    octv = p.implicitOctave
    if i > 6:
        i -= 7
        octv += 1
    if i < 0:
        i += 7
        octv -= 1
    step = STEPS[i]
    alter = 0.0
    if acc_override is not None:
        alter = float(acc_override.alter)
    elif ks is not None:
        a = ks.accidentalByStep(step)
        alter = float(a.alter) if a is not None else 0.0
    return int(round(12 * (octv + 1) + STEP_PC[step] + alter))
