# Bachord

*Herr, unser Herrscher — but no singers.*

Bachord is a little project where I try to make an instrumental orchestral version of the opening chorus of Bach's St John Passion ("Herr, unser Herrscher") using nothing but Python and a SoundFont.

No vocals. The orchestra plays what Bach wrote for it, and the choir parts get handed to instruments (brass by default, or the orchestra doubles them if that's all the file has). Then it all goes through FluidSynth, gets some church-ish reverb, and you end up with a WAV/MP3 you can actually listen to.

Fair warning up front: it's a synth rendering. It won't sound like Gardiner. But it sounds a lot better than just dumping a MIDI file into a player, because it tries to *play* the music a bit like a baroque band would.

---

## Just let me run it

Install stuff:

```bash
pip install music21 pretty_midi pyfluidsynth numpy scipy soundfile
brew install fluid-synth ffmpeg      # on Linux: sudo apt install fluidsynth ffmpeg
```

Grab a SoundFont (I use MuseScore's, it's free and sounds decent):

```bash
curl -LO https://ftp.osuosl.org/pub/musescore/soundfont/MuseScore_General/MuseScore_General.sf3
```

First, check what it thinks each part is:

```bash
python bachord.py your_score.mxl --list-parts
```

If that looks sane, render it:

```bash
python bachord.py your_score.mxl --soundfont MuseScore_General.sf3 --mp3
```

You'll get `herr_unser_herrscher.wav`, `.mid` and `.mp3` in the folder you ran it from.

---

## About the score file (read this, it matters)

The program doesn't magically know the music. You have to give it a score file. It takes `.mxl`, `.musicxml` or `.mid`. PDFs and Capella `.cap` files won't work.

If you can, use `.mxl` / MusicXML over MIDI. MusicXML keeps stuff like part names, lyrics, slurs, trills and fermatas, and the program uses all of that. With MIDI it has to guess a lot more.

**The CPDL one is choir only.** I found this out the hard way. The `.mxl` on CPDL (`Ws-bwv-jp01.mxl`) has just soprano, alto, tenor and bass, with no orchestra at all. That means no 18-bar intro, no swirling violins, no oboe/flute dissonances, no throbbing bass. The program notices this and tells you. It then does the next best thing: the orchestra plays the choir's lines (violins and winds on top, violas in the middle, cellos/bass/bassoon/organ on the bottom), which is actually how Bach's instruments often doubled the choir anyway.

It sounds fine, but it's not *the* piece. If you want the real thing, you need a full-score file. Look on MuseScore.com for someone's full score of "Herr unser Herrscher" and export it as MusicXML. Or there are sequenced MIDIs of Bach's vocal works floating around (kunstderfuge.com, for example).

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

## How it works (the short version)

It goes in five steps:

1. **Read the score.** It pulls out every note and also the things around it: slurs, trills, grace notes, fermatas, dynamics, repeat marks.
2. **Figure out who's who.** "Flauto traverso I" → flute, "Violino II" → second violins, a part with lyrics → a choir voice, and so on.
3. **Make it sound played, not typed.** It decides how loud each note is, how long it's actually held, where the tempo stretches, and so on.
4. **Synthesize it** with FluidSynth.
5. **Polish it.** Reverb, level it out, trim the silence, save it.

## Where things live in the code

```
bachord.py   ← the thing you run, it just calls bachord/cli.py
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

## The algorithm bits, explained like a human

### Which part is which

It checks things in this order:

1. Did you tell it? (`--assign`)
2. Does the part have lyrics? Then it's a singer. It looks at the name for soprano/alto/tenor/bass.
3. Does the name look like an instrument? "Oboe", "Violino", "Continuo", "Viola" and so on, in a few languages.
4. If it's a MIDI file, it uses the instrument number.
5. Still no idea? It guesses from how high or low the part sits.

When the singers have no names (like the CPDL file, where every part is called "MusicXML Part"), it sorts them by average pitch: highest is soprano, lowest is bass. If the score has both a cello part and a continuo part playing exactly the same notes, it drops the duplicate so the bass doesn't get twice as loud.

### Ornaments

Bach's trills start on the note *above*, not on the written note, so that's what it does. It wiggles fast between the upper note and the main note for about three quarters of the note, then settles on the main note.

Grace notes land *on* the beat and steal time from the note after them. A single one takes about half of that note, the baroque appoggiatura way. A quick group of them just gets squeezed in.

Mordents are a quick main–neighbour–main flick.

### How loud each note is

Every note gets a loudness from a few things multiplied together:

- **The dynamic marking**, if there is one (p, f, etc.), plus crescendo/diminuendo hairpins. Otherwise it's mezzo-forte.
- **Where it falls in the bar.** The downbeat is a little stronger, offbeats a little lighter. This is a big part of why it doesn't sound robotic.
- **How high it is.** Higher notes in a line get a tiny bit more weight, so phrases have some shape.
- **Accents** get a small bump.

The actual numbers: downbeat ×1.07, other beats ×1.0, the last beat ×0.98, half-beats ×0.96, smaller stuff ×0.93. Pitch shaping is at most ±6%.

The balance *between* instruments (oboes vs violins vs bass) is done separately, with each channel's volume, so loudness and tone don't get tangled up.

### How long each note is held

Baroque playing is generally a bit detached, not one long smear. So notes are shortened a bit depending on who's playing: strings a little, winds less, and the continuo quite clearly. That's what gives the bass line its pulse. Slurred notes are played connected (and overlap very slightly), and staccato notes are cut to half. The gap is capped, so long notes don't get chopped weirdly.

### Tempo, slowing down, fermatas

The program counts in beats while reading, then converts beats into seconds at the end, and that conversion is where all the tempo stuff happens:

- It slows down over the last two bars (how much is up to `--final-rit`).
- It eases off a bit just before each fermata, then picks back up.
- Fermatas actually hold. Every part waits together, then carries on.
- If there's a da capo, it breathes a little before going back to the start.

### Little swells on long notes

Wind players (and singers) don't play a long note at one flat volume; it swells a bit and relaxes. So for long notes on wind and choir-line instruments, the expression controller rises toward the middle of the note and comes back down. It only does this when the note is alone on its channel, so it doesn't mess up anything else.

### Not too perfect

Every note gets nudged in time by a few milliseconds (random, but seeded). Chords and doubled instruments all move together, so it feels human without sounding sloppy.

### Making the actual sound

Normally MIDI gives you 16 channels, which isn't enough here, because every instrument has a couple of layers (like a solo violin sound plus a section sound). FluidSynth can do way more than 16, so every layer gets its own channel with its own volume and position in the stereo field. Violins I sit on the left and violins II on the right, like an old-style orchestra. If anything clips, it just re-renders a bit quieter.

FluidSynth's built-in reverb is turned off, because I make my own: basically a burst of noise that dies away over about 2.3 seconds and gets a bit darker as it fades (like sound in a stone church). The music is run through that. The bass is kept out of the reverb so it doesn't turn to mud.

Then it cleans up the very low rumble, makes it as loud as it can without clipping, cuts off the silence at the start and end, fades out, and saves.

---

## Will I get the same file every time?

Yes, if you use the same score, the same options and the same SoundFont. All the "random" stuff (timing nudges, the reverb noise) uses a fixed seed, and FluidSynth runs on a single thread.

---

## When stuff goes wrong

- **"SoundFont not found"**: the path's wrong or you haven't downloaded one. Pass the full path, like `--soundfont ~/Downloads/MuseScore_General.sf3`.
- **It only lists S/A/T/B and warns about choir-only**: yeah, your file has no orchestra in it. See the score section above.
- **A part's on the wrong instrument**: run `--list-parts`, then fix it with `--assign`.
- **The middle section repeats twice, or the start doesn't come back**: play with `--da-capo` and `--fine-measure`.
- **"SoundFont has no GM preset"**: your SoundFont isn't a General MIDI one. Use MuseScore_General, FluidR3_GM or GeneralUser GS.
- **Can't import fluidsynth**: you need the actual FluidSynth program installed too, not just the Python package (`brew install fluid-synth`).
- **No MP3**: install ffmpeg.

## Things it doesn't do (yet?)

- Accidentals earlier in the same bar aren't considered when it works out trill notes. It only uses the key signature, so now and then a trill might use the wrong neighbour.
- The organ/harpsichord only plays the bass line. It doesn't improvise chords from the figured bass like a real continuo player would.
- It's only as good as your SoundFont. A better one makes a big difference.

Have fun with it.
