# Instrument samples

The recordings in this folder come from **tonejs-instruments** by Nicholaus Brosowsky
(https://github.com/nbrosowsky/tonejs-instruments), licensed under
[Creative Commons Attribution 3.0](https://creativecommons.org/licenses/by/3.0/).

Changes made for bachordview: samples thinned to roughly one every three semitones, trimmed to 1.6–3.6 seconds
with a short fade-out, converted to mono 64 kbps MP3 and packed as base64 inside one JavaScript file per
instrument (so they load from any static host, and even from `file://`). See `tools/build_samples.py`.
