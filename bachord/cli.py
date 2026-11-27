"""Command-line entry point: parse -> classify -> perform -> render -> master -> export."""
import argparse
import sys
from pathlib import Path

from .audio import add_reverb, master, write_wav
from .classify import classify
from .common import log
from .export import write_midi, write_mp3
from .instruments import ALL_ROLES, ORCH_ROLES, VOICE_PRESETS, build_roles
from .load_midi import load_midi
from .load_musicxml import load_music21
from .model import DYN_LEVEL
from .performance import build_timemap, finalize_velocities, perform
from .synth import find_soundfont, render_fluidsynth


def parse_args(argv=None):
    ap = argparse.ArgumentParser(prog="bachord", description="Bachord — orchestral instrumental rendering of BWV 245/1 'Herr, unser Herrscher'")
    ap.add_argument("score", help="MusicXML / MXL / MIDI of the movement")
    ap.add_argument("--soundfont", default=None, help="GM SoundFont (.sf2/.sf3)")
    ap.add_argument("--out", default="herr_unser_herrscher.wav")
    ap.add_argument("--mp3", action="store_true", help="also write a 320 kbps MP3 (needs ffmpeg)")
    ap.add_argument("--midi-out", default=None, help="performance MIDI path (default: next to the WAV)")
    ap.add_argument("--tempo", default="76", help="quarter-note BPM, or 'score' to use the file's marks")
    ap.add_argument("--voices", default="auto", choices=["auto", "colla-parte"] + sorted(VOICE_PRESETS),
                    help="instruments for the SATB lines (auto: colla-parte orchestra for choir-only files, "
                         "brass when the full orchestra is in the score)")
    ap.add_argument("--continuo-keyboard", default="organ", choices=["organ", "harpsichord", "none"])
    ap.add_argument("--da-capo", default="auto", choices=["auto", "on", "off"])
    ap.add_argument("--fine-measure", type=int, default=None, help="measure number where the da capo ends")
    ap.add_argument("--no-expand-repeats", action="store_true")
    ap.add_argument("--base-dynamic", default="mf", choices=sorted(DYN_LEVEL))
    ap.add_argument("--final-rit", type=float, default=0.22, help="depth of the closing ritardando (0-0.5)")
    ap.add_argument("--humanize", type=float, default=0.004, help="timing spread in seconds (seeded)")
    ap.add_argument("--reverb", type=float, default=0.32, help="wet level (0 disables)")
    ap.add_argument("--rt60", type=float, default=2.3, help="reverb decay time in seconds")
    ap.add_argument("--gain", type=float, default=0.3, help="FluidSynth master gain")
    ap.add_argument("--sample-rate", type=int, default=44100)
    ap.add_argument("--assign", action="append", default=[],
                    help="override: 'REGEX=role' (roles: %s)" % ", ".join(sorted(ALL_ROLES)))
    ap.add_argument("--preview-seconds", type=float, default=None)
    ap.add_argument("--list-parts", action="store_true", help="print the part mapping and exit")
    return ap.parse_args(argv)


def parse_assigns(items):
    assigns = []
    for a in items:
        rx, _, role = a.rpartition("=")
        if not rx or role not in ALL_ROLES:
            sys.exit(f"Bad --assign '{a}' (use REGEX=role)")
        assigns.append((rx, role))
    return assigns


def choose_roles(song, voices_arg, keyboard):
    active = [pd for pd in song.parts if pd.role != "skip" and pd.events]
    choir_only = not any(pd.role in ORCH_ROLES or pd.role == "upper" for pd in active)
    voices = voices_arg
    if voices == "auto":
        voices = "colla-parte" if choir_only else "brass"
    if choir_only:
        log("\n[!] This file contains only the choir parts — Bach's orchestral material (the 18-bar "
            "introduction,\n    the violin semiquaver figures, the flute/oboe suspensions, the pulsing "
            "continuo) is NOT in it.\n    Rendering the choral lines doubled colla parte by the orchestra "
            "(voices='%s').\n    For the complete movement use a full-score MusicXML/MIDI." % voices)
    return build_roles(voices, keyboard)


def print_mapping(song, roles):
    log("\nPart -> instrument mapping")
    for pd in song.parts:
        layers = "—" if pd.role == "skip" else ", ".join(L.name for L in roles[pd.role])
        log(f"  {pd.label[:38]:38s} {pd.role:9s} {len(pd.events):6d} notes  -> {layers}")


def main(argv=None):
    args = parse_args(argv)
    score = Path(args.score)
    if not score.is_file():
        sys.exit(f"Score not found: {score}")
    assigns = parse_assigns(args.assign)
    sf_path = None if args.list_parts else find_soundfont(args.soundfont)  # fail fast, before parsing

    # 1. Load & classify
    if score.suffix.lower() in (".mid", ".midi"):
        song = load_midi(score, args)
    else:
        song = load_music21(score, args)
    classify(song, assigns)
    roles = choose_roles(song, args.voices, args.continuo_keyboard)
    print_mapping(song, roles)
    if args.list_parts:
        return

    # 2. Performance
    finalize_velocities(song, DYN_LEVEL[args.base_dynamic])
    tm = build_timemap(song, args.tempo, args.final_rit)
    chans = perform(song, roles, tm, args)
    end_time = max(n[1] for c in chans for n in c["notes"]) + 0.05
    if args.preview_seconds:
        end_time = min(end_time, args.preview_seconds)

    # 3. Render & master
    log(f"\nRendering {len(chans)} instrument layers, {end_time / 60:.1f} min ...")
    sr = args.sample_rate
    audio = render_fluidsynth(chans, sf_path, sr, end_time, args.gain)
    log("Adding hall reverb & mastering ...")
    audio = master(add_reverb(audio, sr, args.reverb, args.rt60), sr)

    # 4. Export
    out = Path(args.out)
    write_wav(audio, sr, out)
    log(f"WAV  -> {out}  ({len(audio) / sr / 60:.2f} min)")
    midi_out = Path(args.midi_out) if args.midi_out else out.with_suffix(".mid")
    write_midi(chans, midi_out)
    log(f"MIDI -> {midi_out}")
    if args.mp3:
        mp3 = write_mp3(out)
        if mp3:
            log(f"MP3  -> {mp3}")
