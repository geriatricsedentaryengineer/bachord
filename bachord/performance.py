"""Performance modelling: dynamics, tempo/fermata time map, articulation, swells."""
import bisect
import math
from collections import defaultdict

import numpy as np

from .common import SEED
from .instruments import ROLE_ARTIC


def finalize_velocities(song, default_level):
    gdyn = sorted({d for pd in song.parts for d in pd.dyn})
    for pd in song.parts:
        if not pd.events:
            continue
        dyn = pd.dyn if pd.dyn else gdyn
        offs = [o for o, _ in dyn]
        mean = pd.mean_pitch
        for e in pd.events:
            lvl, last_mark = default_level, -1e9
            i = bisect.bisect_right(offs, e.start + 1e-6) - 1
            if i >= 0:
                lvl, last_mark = dyn[i][1], dyn[i][0]
            for s, en, d in pd.wedges:
                if s <= e.start < en:
                    lvl += d * (e.start - s) / max(en - s, 1e-6)
                elif e.start >= en and s >= last_mark - 1e-6:
                    lvl += d
            contour = 1.0 + float(np.clip(0.004 * (e.pitch - mean), -0.06, 0.06))
            v = lvl * e.metric * contour * e.vmod * (1.1 if e.accent else 1.0)
            if pd.use_midi_vel and e.midi_vel is not None:
                v = 0.5 * v + 0.5 * (e.midi_vel / 127.0)
            e.vel = float(np.clip(v, 0.12, 1.0))


class TimeMap:
    """Quarter-length -> seconds with tempo marks, ritardandi and fermata holds."""

    def __init__(self, tempo_pts, total_ql, fermatas, rits, step=1.0 / 96):
        n = int(math.ceil((total_ql + 32) / step)) + 2
        q = np.arange(n) * step
        offs = np.array([p[0] for p in tempo_pts], dtype=float)
        bpms = np.array([p[1] for p in tempo_pts], dtype=float)
        idx = np.clip(np.searchsorted(offs, q, side="right") - 1, 0, len(bpms) - 1)
        bpm = bpms[idx]
        fac = np.ones(n)
        for s, e, depth, hold in rits:
            x = np.clip((q - s) / max(e - s, 1e-6), 0.0, 1.0)
            if not hold:
                x = np.where(q > e, 0.0, x)
            fac *= 1.0 - depth * x ** 1.6
        spq = 60.0 / (bpm * fac)
        self.q = q
        self.cum = np.concatenate([[0.0], np.cumsum(spq[:-1] * step)])
        agg = {}
        for pt, d in fermatas:
            k = round(pt, 3)
            agg[k] = max(agg.get(k, 0.0), d)
        self.f_pts, extras = [], []
        for pt in sorted(agg):
            d = agg[pt]
            s_at = float(np.interp(pt, q, spq))
            is_end = abs(pt - total_ql) < 1e-3
            beats = float(np.clip(0.8 * d, 1.0, 3.0)) if is_end else float(np.clip(0.6 * d, 0.75, 2.0))
            self.f_pts.append(pt)
            extras.append(beats * s_at)
        self.f_cum = np.concatenate([[0.0], np.cumsum(extras)]) if extras else np.array([0.0])

    def t(self, ql):
        k = bisect.bisect_right(self.f_pts, ql + 1e-6)
        return float(np.interp(ql, self.q, self.cum)) + float(self.f_cum[k])


def clean_overlaps(notes):
    """Same-pitch overlaps on one channel would cut notes in the synth: trim/merge them."""
    notes.sort(key=lambda n: (n[0], n[2], -n[3]))
    out, last = [], {}
    for n in notes:
        p = n[2]
        prev = last.get(p)
        if prev is not None:
            if abs(prev[0] - n[0]) < 1e-4:
                prev[1] = max(prev[1], n[1])
                prev[3] = max(prev[3], n[3])
                continue
            if prev[1] > n[0] - 0.004:
                prev[1] = min(max(prev[0] + 0.001, n[0] - 0.004), n[0])
        out.append(n)
        last[p] = n
    return out


def swell_ccs(notes, min_len=0.9):
    """Messa di voce (CC11) on long notes that do not overlap other notes on the channel."""
    groups = defaultdict(list)
    for n in notes:
        groups[round(n[0], 5)].append(n)
    starts = sorted(groups)
    ccs, max_end_prev = [], -1.0
    for gi, s in enumerate(starts):
        end = max(n[1] for n in groups[s])
        nxt = starts[gi + 1] if gi + 1 < len(starts) else float("inf")
        if max_end_prev <= s + 1e-4 and nxt >= end - 0.03 and end - s >= min_len:
            T = end - s
            k = max(2, int(T / 0.05))
            for j in range(k + 1):
                x = j / k
                val = 86 + 30 * math.sin(math.pi * x) ** 1.5 + 10 * x
                ccs.append((s + x * T * 0.995, int(round(val))))
            ccs.append((end, 100))
        max_end_prev = max(max_end_prev, end)
    return ccs


def perform(song, roles, tm, args):
    rng = np.random.default_rng(SEED)
    counts = defaultdict(int)
    for pd in song.parts:
        if pd.role != "skip" and pd.events:
            counts[pd.role] += 1
    seen = defaultdict(int)
    chans = []
    h = max(args.humanize, 0.0)
    for pd in song.parts:
        if pd.role == "skip" or not pd.events:
            continue
        k, n = seen[pd.role], counts[pd.role]
        seen[pd.role] += 1
        pan_shift = 0 if n == 1 else int(round((k - (n - 1) / 2.0) * 12))
        base_art = ROLE_ARTIC.get(pd.role, 0.9)
        jit = {}
        for e in pd.events:  # one shared timing offset per onset of a part (chords stay together)
            key = round(e.start, 4)
            if key not in jit:
                jit[key] = float(np.clip(rng.normal(0.0, h), -3 * h, 3 * h)) if h > 0 else 0.0
        for L in roles[pd.role]:
            notes = []
            for e in pd.events:
                pitch = e.pitch + L.transpose
                if L.transpose and pitch < L.low_limit:
                    pitch = e.pitch
                if not 0 <= pitch <= 127:
                    continue
                if e.fermata or e.legato or e.ten:
                    f = 1.0
                elif e.stacc:
                    f = 0.5
                else:
                    f = min(1.0, base_art * L.artic)
                gap = (1.0 - f) * e.dur if e.stacc else min((1.0 - f) * e.dur, 0.2)
                j = jit[round(e.start, 4)]
                s = tm.t(e.start) + j
                en = tm.t(e.start + e.dur - gap) + j + (0.015 if e.legato else 0.0)
                en = max(en, s + 0.03)
                vel = int(np.clip(round((18 + 109 * e.vel) * L.vel), 1, 127))
                notes.append([max(s, 0.0), en, pitch, vel])
            notes = clean_overlaps(notes)
            ccs = swell_ccs(notes) if L.swell else []
            chans.append(dict(layer=L, pan=int(np.clip(L.pan + pan_shift, 0, 127)),
                              notes=notes, ccs=ccs, part=pd.label))
    return chans


def build_timemap(song, tempo_arg, final_rit, default_qpm=76.0):
    """Tempo (fixed or from the score) + closing rit., pre-fermata easing and fermata holds."""
    if tempo_arg.strip().lower() == "score" and song.tempo_pts:
        tempo_pts = list(song.tempo_pts)
        if tempo_pts[0][0] > 0:
            tempo_pts = [(0.0, tempo_pts[0][1])] + tempo_pts
    elif tempo_arg.strip().lower() == "score":
        tempo_pts = [(0.0, default_qpm)]
    else:
        tempo_pts = [(0.0, float(tempo_arg))]

    total = song.total_ql
    fermatas = list(song.fermatas)
    if not any(abs(p - total) < 1e-3 for p, _ in fermatas):
        fermatas.append((total, song.beat_len_end))  # let the final chord breathe
    rits = [(total - 2 * song.bar_len_end, total, float(np.clip(final_rit, 0, 0.6)), True)]
    for p, _ in fermatas:
        if p < total - 1e-3:
            rits.append((p - 1.5 * song.beat_len_end, p, 0.12, False))
    if song.dc_return:
        rits.append((song.dc_return - song.bar_len_end, song.dc_return, 0.08, False))
    return TimeMap(tempo_pts, total, fermatas, rits)
