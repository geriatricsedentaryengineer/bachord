"""MusicXML / MXL loader (music21): notes, ornaments, slurs, dynamics, fermatas, da capo."""
import bisect
import dataclasses
import re
import sys

from .common import log
from .model import DYN_LEVEL, Ev, PartData, Song, metric_factor, neighbor_midi


def part_label(p):
    names = []
    for attr in ("partName", "partAbbreviation"):
        v = getattr(p, attr, None)
        if v and str(v).strip() and str(v).strip() not in names:
            names.append(str(v).strip())
    try:
        inst = p.getInstrument(returnDefault=False)
        if inst is not None:
            for v in (inst.instrumentName, inst.partName):
                if v and str(v).strip() and str(v).strip() not in names:
                    names.append(str(v).strip())
    except Exception:
        pass
    return " / ".join(names) if names else f"Part {p.id}"


def load_music21(path, args):
    from music21 import converter, stream, expressions, dynamics, tempo, meter, spanner

    log(f"Parsing {path.name} with music21 ...")
    sc = converter.parse(str(path))
    if isinstance(sc, stream.Opus):
        sc = sc.scores[0]
    orig_len = float(sc.highestTime)
    if not args.no_expand_repeats:
        try:
            ex = sc.expandRepeats()
            if ex is not None and len(ex.parts) == len(sc.parts):
                sc = ex
        except Exception as e:
            log(f"  repeat expansion skipped ({e})")
    exp_len = float(sc.highestTime)

    tempo_pts = {}
    for mm in sc.recurse().getElementsByClass(tempo.MetronomeMark):
        try:
            bpm = mm.getQuarterBPM()
            if bpm:
                tempo_pts.setdefault(round(float(mm.getOffsetInHierarchy(sc)), 4), float(bpm))
        except Exception:
            pass

    parts, fermatas = [], []
    dc_found, fine_off = False, None
    measure_ends = {}
    bar_len_end, beat_len_end, score_end = 3.0, 1.0, 0.0

    for pi, p in enumerate(sc.parts):
        label = part_label(p)
        ps = p.stripTies(inPlace=False)
        if not list(ps.getElementsByClass(stream.Measure)):
            ps = ps.makeMeasures()
        events, dyn = [], []
        ts, ks = None, None

        for m in ps.getElementsByClass(stream.Measure):
            if m.timeSignature is not None:
                ts = m.timeSignature
            if ts is None:
                ts = m.getContextByClass(meter.TimeSignature) or meter.TimeSignature("4/4")
            if m.keySignature is not None:
                ks = m.keySignature
            bar = float(ts.barDuration.quarterLength)
            beat = float(ts.beatDuration.quarterLength)
            pad = float(m.paddingLeft or 0.0)
            moff = float(m.offset)
            mend = moff + float(m.duration.quarterLength)
            score_end = max(score_end, mend)
            bar_len_end, beat_len_end = bar, beat
            if pi == 0 and m.number is not None and m.number not in measure_ends:
                measure_ends[m.number] = mend

            for d in m.recurse().getElementsByClass(dynamics.Dynamic):
                val = str(d.value).lower()
                if val in DYN_LEVEL:
                    dyn.append((moff + float(d.getOffsetInHierarchy(m)), DYN_LEVEL[val]))
            for te in m.recurse().getElementsByClass(expressions.TextExpression):
                txt = (te.content or "").lower()
                if re.search(r"da\s*capo|d\.\s*c\.", txt):
                    dc_found = True
                if re.search(r"\bfine\b", txt) and fine_off is None:
                    fine_off = mend
            for rx in m.recurse():
                cname = type(rx).__name__
                if cname.startswith("DaCapo"):
                    dc_found = True
                elif cname == "Fine" and fine_off is None:
                    fine_off = mend

            def add(st, du, pitches, metric, vmod, **fl):
                if du <= 1e-6:
                    return
                for mp in pitches:
                    events.append(Ev(start=round(st, 6), dur=float(du), pitch=int(mp),
                                     metric=metric, vmod=vmod, **fl))

            containers = [(0.0, m)] + [(float(v.offset), v) for v in m.voices]
            for c_off, c in containers:
                pending = []
                for el in c.notes:
                    if not el.pitches:
                        continue
                    ql = float(el.duration.quarterLength)
                    if el.duration.isGrace or ql == 0.0:
                        pending.append(el)
                        continue
                    rel = c_off + float(el.offset)
                    start, dur = moff + rel, ql
                    metric = metric_factor((pad + rel) % bar if bar > 0 else 0.0, beat, bar)
                    exprs = list(getattr(el, "expressions", []) or [])
                    arts = {type(a).__name__ for a in (el.articulations or [])}
                    flags = dict(
                        stacc=bool(arts & {"Staccato", "Staccatissimo", "Spiccato"}),
                        ten=bool(arts & {"Tenuto", "DetachedLegato"}),
                        accent=bool(arts & {"Accent", "StrongAccent"}),
                        fermata=any(isinstance(x, expressions.Fermata) for x in exprs),
                    )
                    if flags["fermata"]:
                        fermatas.append((start + dur, dur))
                    pitches = [pp.midi for pp in el.pitches]

                    # Grace notes: baroque on-beat appoggiaturas (long single, short groups/slashed)
                    if pending:
                        ng = len(pending)
                        slash = any(getattr(g.duration, "slash", False) for g in pending)
                        if ng == 1 and not slash:
                            gds = [min(dur * (2.0 / 3.0 if el.duration.dots else 0.5), 1.5)]
                        else:
                            gds = [min(0.125, dur / (ng + 1))] * ng
                        t0 = start
                        for g, gd in zip(pending, gds):
                            add(t0, gd, [pp.midi for pp in g.pitches], metric,
                                1.06 if (ng == 1 and not slash) else 0.95, legato=True)
                            t0 += gd
                        dur -= (t0 - start)
                        start = t0
                        metric = 0.94
                        pending = []

                    single = len(pitches) == 1
                    trill = next((x for x in exprs if "Trill" in type(x).__name__
                                  and "Inverted" not in type(x).__name__), None)
                    mord = next((x for x in exprs if "Mordent" in type(x).__name__), None)
                    if single and trill is not None and dur >= 0.25:
                        main = pitches[0]
                        up = neighbor_midi(el.pitches[0], +1, ks, getattr(trill, "accidental", None))
                        sub = 0.125 if dur >= 0.75 else 0.0625
                        n_alt = int((dur * 0.75) // sub)
                        n_alt -= n_alt % 2
                        if n_alt >= 2:
                            for k in range(n_alt):  # baroque trill: start on the upper note
                                add(start + k * sub, sub, [up if k % 2 == 0 else main],
                                    metric if k == 0 else 0.9, 1.0 if k == 0 else 0.9, legato=True)
                            add(start + n_alt * sub, dur - n_alt * sub, [main], 0.92, 0.95, **flags)
                            continue
                    if single and mord is not None and dur >= 0.25:
                        main = pitches[0]
                        direction = +1 if "Inverted" in type(mord).__name__ else -1
                        nb = neighbor_midi(el.pitches[0], direction, ks, getattr(mord, "accidental", None))
                        s = 0.0625
                        add(start, s, [main], metric, 1.0, legato=True)
                        add(start + s, s, [nb], 0.9, 0.9, legato=True)
                        add(start + 2 * s, dur - 2 * s, [main], 0.95, 0.97, **flags)
                        continue
                    add(start, dur, pitches, metric, 1.0, **flags)

        # slurs & hairpins from the (unstripped) part
        slurs, wedges = [], []
        try:
            sps = list(p.recurse().getElementsByClass(spanner.Spanner))
        except Exception:
            sps = []
        for sp in sps:
            try:
                cname = type(sp).__name__
                els = sp.getSpannedElements()
                if not els:
                    continue
                s = float(els[0].getOffsetInHierarchy(p))
                last = els[-1]
                ls = float(last.getOffsetInHierarchy(p))
                if cname == "Slur":
                    slurs.append((s, ls))
                elif cname in ("Crescendo", "Diminuendo"):
                    e = ls + float(last.quarterLength)
                    wedges.append((s, e, 0.12 if cname == "Crescendo" else -0.12))
            except Exception:
                continue

        has_lyrics = any(n.lyrics for n in ps.recurse().notes)
        events.sort(key=lambda e: (e.start, e.pitch))
        parts.append(PartData(idx=pi, label=label, events=events, has_lyrics=has_lyrics,
                              dyn=sorted(dyn), wedges=wedges, slurs=slurs))

    for pd in parts:
        apply_slurs(pd)

    total = max([score_end] + [e.start + e.dur for pd in parts for e in pd.events])
    song = Song(parts=parts, tempo_pts=sorted(tempo_pts.items()), fermatas=fermatas,
                total_ql=total, bar_len_end=bar_len_end, beat_len_end=beat_len_end)

    # ---- Da capo (A-B-A): only if music21 did not already expand it ----
    want_dc = args.da_capo == "on" or (args.da_capo == "auto" and dc_found)
    if want_dc and exp_len <= orig_len + 1e-3:
        fo = measure_ends.get(args.fine_measure) if args.fine_measure else None
        if fo is None:
            fo = fine_off
        if fo is None:  # Bach marks the end of the A section with a fermata
            internal = sorted(pt for pt, _ in fermatas if pt < total - 1e-3)
            fo = internal[0] if internal else None
        if fo is None:
            if args.da_capo == "on":
                sys.exit("Da capo requested but no Fine found: pass --fine-measure N")
            log("  'Da capo' found but no Fine/fermata — not expanding (use --fine-measure N)")
        else:
            apply_da_capo(song, fo)
            log(f"  Da capo applied: A section (0–{fo:g} ql) repeated after {song.dc_return:g} ql")
    elif dc_found and exp_len > orig_len + 1e-3:
        log("  Da capo expanded by music21")
    return song


def apply_slurs(pd):
    if not pd.slurs:
        return
    sl = sorted(pd.slurs)
    starts = [s for s, _ in sl]
    for e in pd.events:
        i = bisect.bisect_right(starts, e.start + 1e-6)
        for j in range(max(0, i - 8), i):
            s, ls = sl[j]
            if s - 1e-6 <= e.start < ls - 1e-6:
                e.legato = True
                break


def apply_da_capo(song, fine_off):
    shift = song.total_ql
    for pd in song.parts:
        extra = []
        for e in pd.events:
            if e.start < fine_off - 1e-6:
                extra.append(dataclasses.replace(e, start=round(e.start + shift, 6),
                                                 dur=min(e.dur, fine_off - e.start)))
        pd.events.extend(extra)
        pd.dyn = sorted(pd.dyn + [(o + shift, l) for o, l in pd.dyn if o < fine_off])
        pd.wedges = pd.wedges + [(s + shift, en + shift, d) for s, en, d in pd.wedges if s < fine_off]
    ferm = []
    for pt, d in song.fermatas:
        if abs(pt - fine_off) < 1e-3:  # first time through the Fine fermata is not observed
            ferm.append((pt + shift, d))
        elif pt < fine_off:
            ferm.append((pt, d))
            ferm.append((pt + shift, d))
        else:
            ferm.append((pt, d))
    song.fermatas = ferm
    song.dc_return = shift
    song.total_ql = shift + fine_off
