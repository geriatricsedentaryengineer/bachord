# Bachord

A project where I tried to make an instrumental orchestral version of the opening chorus of Bach's Herr, unser Herrscher using nothing but Python and a SoundFont.

No vocals. The orchestra plays what Bach wrote for it, and the choir parts get handed to instruments (brass by default, or the orchestra doubles them if that's all the file has). Then it all goes through FluidSynth, gets some church-ish reverb, and you end up with a WAV/MP3 you can actually listen to.

Fair warning up front: it's a synth rendering. It won't sound like Gardiner. But it sounds a lot better than just dumping a MIDI file into a player, because it tries to *play* the music a bit like a baroque band would.

---

https://github.com/user-attachments/assets/e15d3299-bfc9-43ed-85e4-2f6cb395a374


---

## Installation

```bash
pip install music21 pretty_midi pyfluidsynth numpy scipy soundfile
brew install fluid-synth ffmpeg      # on Linux: sudo apt install fluidsynth ffmpeg
```

Grab a SoundFont (i use MuseScore's, it's free and sounds decent):

```bash
curl -LO https://ftp.osuosl.org/pub/musescore/soundfont/MuseScore_General/MuseScore_General.sf3

python bachord.py your_score.mxl --list-parts # check what it thinks each part is

python bachord.py your_score.mxl --soundfont MuseScore_General.sf3 --mp3
```

---

## About the score file 

The program doesn't magically know the music. You have to give it a score file. It takes `.mxl`, `.musicxml` or `.mid`.

If you can, use `.mxl` / MusicXML over MIDI. MusicXML keeps stuff like part names, lyrics, slurs, trills and fermatas, and the program uses all of that. With MIDI it has to guess a lot more.


**The [CPDL](https://cpdl.org/wiki/index.php/Johannespassion,_BWV_245_(Johann_Sebastian_Bach)) one is choir only.** The `.mxl` on CPDL (`Ws-bwv-jp01.mxl`) has just soprano, alto, tenor and bass, with no orchestra at all. That means no 18-bar intro, no swirling violins, no oboe/flute dissonances, no throbbing bass. The program notices this and tells you. It then does the next best thing: the orchestra plays the choir's lines (violins and winds on top, violas in the middle, cellos/bass/bassoon/organ on the bottom), which is actually how Bach's instruments often doubled the choir anyway. It sounds fine, but it's not *the* piece. If you want the real thing, you can search it on the internet (demo uses [this](https://tobis-notenarchiv.de/wp/en/bach-archive/vocal-works/passions/st-john-passion/)).

---

## Stuff you can tweak

These are the ones I actually use:

```bash
# just the first minute, so you're not waiting around
--preview-seconds 60

# tempo in quarter notes per minute (default 76, recordings are all over the place)
--tempo 66
--tempo score        # use whatever tempo is written in the file

# what plays the choir lines
--voices brass       # trumpet / horns / trombone + soft strings
--voices woodwinds   # clarinet / english horn / bassoons
--voices strings
--voices organ
--voices colla-parte # orchestra doubles the voices (auto-picked for choir-only files)

# organ or harpsichord in the continuo (or neither)
--continuo-keyboard harpsichord

# reverb: how much, and how long it rings
--reverb 0.15 --rt60 1.6     # drier
--reverb 0.45 --rt60 3.0     # cathedral

# how much it slows down at the end (0 = not at all)
--final-rit 0.3
```

If it guessed a part wrong (like calling the bass voice "tenor"), you can just tell it:

```bash
--assign "Basso=continuo"
--assign "Violino 2=violin2"
```

The left side is a regex matched against the part name, and the right side is the role. Roles are: flute, oboe, violin1, violin2, viola, continuo, cello, bassoon, organ, upper, soprano, alto, tenor, bass, skip.

The piece is in da capo form (A, B, then A again). If the file only says "Da capo" instead of writing the repeat out, the program tries to handle it. If it gets it wrong:

```bash
--da-capo on --fine-measure 95    # repeat the start up to bar 95
--da-capo off                     # don't repeat anything
```

Everything else is in `python bachord.py --help`.

---

## File

```
bachord.py           just calls bachord/cli.py
bachord/
  cli.py             all the command-line options, and runs the steps in order
  load_musicxml.py   reads .mxl/.musicxml (ornaments, slurs, da capo... all here)
  load_midi.py       reads .mid files
  classify.py        works out which part is which instrument
  instruments.py     the actual orchestra: which GM sound, how loud, where it's panned
  performance.py     the "make it musical" bits: dynamics, tempo, articulation
  synth.py           finds your SoundFont and drives FluidSynth
  audio.py           reverb, mastering, writing the WAV
  export.py          MIDI + MP3 export
  model.py           the basic data types (a note, a part, the whole song)
  common.py          random seed and a print helper
```

If you want it to *sound* different, `instruments.py` is where you swap instruments and fix balance. If you want it to *feel* different, go to `performance.py`.

---

## Things it doesn't do (yet?)

- Accidentals earlier in the same bar aren't considered when it works out trill notes. It only uses the key signature, so now and then a trill might use the wrong neighbour.
- The organ/harpsichord only plays the bass line. It doesn't improvise chords from the figured bass like a real continuo player would.
- It's only as good as your SoundFont. A better one makes a big difference.
