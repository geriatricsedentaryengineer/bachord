#!/usr/bin/env python3
"""
Bachord — J. S. Bach — Johannes-Passion BWV 245, No. 1 "Herr, unser Herrscher" — orchestral instrumental rendering.

  pip install music21 pretty_midi pyfluidsynth numpy scipy soundfile
  python bachord.py score.mxl --list-parts
  python bachord.py score.mxl --soundfont ~/Downloads/MuseScore_General.sf3 --mp3
"""
from bachord.cli import main

if __name__ == "__main__":
    main()
