"""MIDI loader (pretty_midi)."""
import bisect

import numpy as np

from .common import log
from .model import Ev, PartData, Song, metric_factor


def load_midi(path, args):
    import pretty_midi

    log(f"Parsing {path.name} with pretty_midi ...")
    pm = pretty_midi.PrettyMIDI(str(path))
    res = float(pm.resolution)

    def ql(t):
        return pm.time_to_tick(t) / res

    ts_list = [(ql(ts.time), ts.numerator, ts.denominator) for ts in pm.time_signature_changes]
    if not ts_list or ts_list[0][0] > 1e-6:
        ts_list.insert(0, (0.0, 4, 4))
    ts_offs = [t[0] for t in ts_list]

    def ts_at(s):
        o, num, den = ts_list[max(0, bisect.bisect_right(ts_offs, s + 1e-6) - 1)]
        bar = num * 4.0 / den
        beat = 1.5 if (den == 8 and num % 3 == 0 and num > 3) else 4.0 / den
        return o, bar, beat

    times, tempi = pm.get_tempo_changes()
    tempo_pts = [(round(ql(t), 4), float(b)) for t, b in zip(times, tempi)]

    parts = []
    bar_end, beat_end = 4.0, 1.0
    for i, inst in enumerate(pm.instruments):
        if inst.is_drum or not inst.notes:
            continue
        label = inst.name.strip() or pretty_midi.program_to_instrument_name(inst.program)
        evs = []
        for n in sorted(inst.notes, key=lambda n: (n.start, n.pitch)):
            s, e = ql(n.start), ql(n.end)
            if e - s <= 1e-6:
                continue
            o, bar, beat = ts_at(s)
            bar_end, beat_end = bar, beat
            evs.append(Ev(start=round(s, 6), dur=e - s, pitch=int(n.pitch),
                          metric=metric_factor((s - o) % bar, beat, bar), midi_vel=int(n.velocity)))
        vels = [n.velocity for n in inst.notes]
        parts.append(PartData(idx=i, label=label, events=evs, program=inst.program,
                              use_midi_vel=float(np.std(vels)) > 3.0))
    total = max(e.start + e.dur for pd in parts for e in pd.events)
    return Song(parts=parts, tempo_pts=tempo_pts, fermatas=[], total_ql=total,
                bar_len_end=bar_end, beat_len_end=beat_end)
