// J. S. Bach: Johannes-Passion, BWV 245
// No. 1 Chorus "Herr, unser Herrscher" (complete, with da capo)
//
// Paste into https://strudel.cc and press Ctrl+Enter. 1 cycle = 1 bar of 4/4.
// Form: bars 1-95, then da capo 1-58 (Fine) = 153 bars, about 9 minutes.
//
// Notation: "g4:2" means the note sounds for 2x its written slot. It is used for
// ties over the barline, and "g4:0.5" for staccato.

setcpm(67/4) // quarter note = 67, as in the score

// Start anywhere: 1 = beginning, 19 = chorus entry, 58 = B section, 96 = da capo
const START = 1

// ---- Flauto traverso I + Oboe I (unison throughout) ----
const winds1 = [
  // A: instrumental ritornello
  "~ eb5:1.5",
  "~ c5 f#4@2",
  "g4@3 g5:2",
  "~ c5 f5:3@2",
  "~", // 5
  "eb5:1.5",
  "~@2 d5 c5",
  "bb4 bb5:1.5",
  "~ g5 c#5@2",
  "d5 c6:2", // 10
  "~@2 b5 a5",
  "b5 bb5:2",
  "~@2 a5 g5",
  "a5 ab5:2",
  "~@2 g5 f#5", // 15
  "g5:2.5",
  "~",
  "~ f#5",
  // A: chorus enters, "Herr, unser Herrscher"
  "g5 ~ eb5:1.5@2",
  "~ c5 f#4@2", // 20
  "g4 g5@2 f#5",
  "g5 eb5@2 [d5 c5]",
  "bb4 d5 g5:1.5@2",
  "~ c5 f5:2@2",
  "~ eb5", // 25
  "d5@3 c5",
  "f5 eb5:2",
  "~@2 d5 c5",
  "bb4 bb5:1.5",
  "~ g5 e5@2", // 30
  "f#5 d5 bb5:1.5@2",
  "~ g5 c#5@2",
  "d5 ~@2 d5",
  "c5 bb4 a4 c5",
  "bb4 g5 f5 eb5", // 35
  "d5 c5 b4 d5",
  "c5 ~ a5:2@2",
  "~ g5:2",
  "~ f#5",
  "g5 ~ eb5:1.5@2", // 40
  "~ c5 f#4@2",
  "g4 g5@2 f#5",
  "g5 eb5@2 [d5 c5]",
  "bb4 g5 f5@2",
  "eb5:1.5", // 45
  "~@2 d5 c5",
  "bb4 bb5:1.5",
  "~ g5 c#5@2",
  "d5 c6:2",
  "~@2 b5 a5", // 50
  "b5 bb5:2",
  "~@2 a5 g5",
  "a5 ab5:2",
  "~@2 g5 f#5",
  "g5:2.5", // 55
  "~",
  "~ f#5",
  // bar 58: Fine (2nd time) / B section begins on beat 3
  "g5 ~@2 eb5",
  "db5 c5 bb4 ab4",
  "g4 bb4@2 c5", // 60
  "bb4 ab4 g4 f4",
  "e4 [g4 c4] f4 ~",
  "~ f5 eb5 d5",
  "c5 eb5 d5 ~",
  "~ d5 c5 bb4", // 65
  "a4 c5 [bb4 a4 bb4 c5] [bb4 a4 bb4 c5]",
  "[bb4 a4 bb4 c5] [bb4 a4 bb4 c5] [bb4 a4 bb4 c5] [bb4 a4 bb4 c5]",
  "bb4 ~@3",
  "~",
  "~ f4 e4 c#5", // 70
  "d5 bb5@2 [a5 g5]",
  "f5 f#5",
  "g5@3 f#5",
  "bb5@3 a5:2",
  "~ g5 c#5 d5", // 75
  "e5",
  "d5 c5 b4@2",
  "d5@2 e5 a5",
  "g5 f5 e5 d5",
  "c#5 e5 d5 ~", // 80
  "~ d5 c5 bb4",
  "a4 c5 [bb4 a4 bb4 c5] [bb4 a4 bb4 c5]",
  "[bb4 a4 bb4 c5] [bb4 a4 bb4 c5] a4 ~",
  "~",
  "d5", // 85
  "c#5 b4 c#5@2",
  "c5",
  "b4 a4 b4@2",
  "bb4",
  "a4 g4 a4:2@2", // 90
  "~ g#4",
  "g4 f#4",
  "f4 f5:2",
  "~ e5",
  // last bar of B, then da capo
  "d5 ~@3", // 95
]
const winds1Fine = "g5:3 ~@3"

// ---- Flauto traverso II ----
const flute2 = [
  // A: instrumental ritornello
  "~ d5@2 g4",
  "c5:1.5",
  "~ bb4",
  "ab5@3 f5",
  "b4 c5 d5:2@2", // 5
  "~ c5",
  "f#5 g5 a5:2@2",
  "~@2 g5 f5",
  "e5 g5:2",
  "~@2 f#5 e5", // 10
  "f#5 f5:2",
  "~@2 e5 d5",
  "e5 eb5:2",
  "~@2 d5 c5",
  "d5", // 15
  "c#5 c5",
  "b4 bb4",
  "a4",
  // A: chorus enters, "Herr, unser Herrscher"
  "bb4 d5@2 g4",
  "c5:1.25", // 20
  "~ bb4 a4@2",
  "g4 g5@2 f#5",
  "g5 ~@2 eb5",
  "ab5@3 f5",
  "b4 c5:1.5", // 25
  "~ b4 eb5:1.5@2",
  "~ d5@2 c5",
  "f#5 g5 a5:2@2",
  "~@2 g5 f5",
  "e5@2 g5 bb4", // 30
  "a4 a5@2 d5",
  "g5@3 [bb4@2 c5 bb4 c5 bb4 c5 bb4 c5 bb4 c5 bb4 c5 bb4 c5 bb4]",
  "a4 d5 c5 bb4",
  "a4 g4 f#4 a4",
  "g4 ~@2 g5", // 35
  "f5 eb5 d5 f5",
  "eb5",
  "d5",
  "c5",
  "bb4 d5@2 g4", // 40
  "c5:1.25",
  "~ bb4 a4@2",
  "g4 g5@2 f#5",
  "g5 g4 d5:2@2",
  "~ c5", // 45
  "f#5 g5 a5:2@2",
  "~@2 g5 f5",
  "e5 g5:2",
  "~@2 f#5 e5",
  "f#5 f5:2", // 50
  "~@2 e5 d5",
  "e5 eb5:2",
  "~@2 d5 c5",
  "d5",
  "c#5 c5", // 55
  "b4 bb4",
  "a4",
  // bar 58: Fine (2nd time) / B section begins on beat 3
  "bb4 ~@3",
  "~ eb5 db5 c5",
  "bb4 db5 c5 ~", // 60
  "~ c5 bb4 ab4",
  "g4 bb4 ab4 f5",
  "eb5 d5 c5 bb4",
  "a4 c5@2 d5",
  "c5 bb4 a4 g4", // 65
  "f#4 [a4 d4] [g4 f#4 g4 a4] [g4 f#4 g4 a4]",
  "[g4 f#4 g4 a4] [g4 f#4 g4 a4] [g4 f#4 g4 a4] [g4 f#4 g4 a4]",
  "bb4 ~@3",
  "~",
  "~", // 70
  "~ f4 e4 c#5",
  "d5 c5",
  "bb4 a4:1.5",
  "~ g4 c5@2",
  "bb4", // 75
  "a4 g4 f4@2",
  "f5@3 d5",
  "b4@2 c#5 ~",
  "~ a5 g5 f5",
  "e5 g5 f5 d5", // 80
  "c5 bb4 a4 g4",
  "f#4 [a4 d4] [g4 f#4 g4 a4] [g4 f#4 g4 a4]",
  "[g4 f#4 g4 a4] [g4 f#4 g4 e4] a4 ~",
  "~",
  "~", // 85
  "g4",
  "f#4 e4 f#4@2",
  "f4",
  "e4 d4 e4@2",
  "eb4 eb5", // 90
  "d5 c#5 d5:6@2",
  "~",
  "~",
  "~ c#5",
  // last bar of B, then da capo
  "d5 ~@3", // 95
]
const flute2Fine = "bb4:3 ~@3"

// ---- Oboe II (doubles flute II except bars 66-67 and 82-83) ----
const oboe2 = [
  // A: instrumental ritornello
  "~ d5@2 g4",
  "c5:1.5",
  "~ bb4",
  "ab5@3 f5",
  "b4 c5 d5:2@2", // 5
  "~ c5",
  "f#5 g5 a5:2@2",
  "~@2 g5 f5",
  "e5 g5:2",
  "~@2 f#5 e5", // 10
  "f#5 f5:2",
  "~@2 e5 d5",
  "e5 eb5:2",
  "~@2 d5 c5",
  "d5", // 15
  "c#5 c5",
  "b4 bb4",
  "a4",
  // A: chorus enters, "Herr, unser Herrscher"
  "bb4 d5@2 g4",
  "c5:1.25", // 20
  "~ bb4 a4@2",
  "g4 g5@2 f#5",
  "g5 ~@2 eb5",
  "ab5@3 f5",
  "b4 c5:1.5", // 25
  "~ b4 eb5:1.5@2",
  "~ d5@2 c5",
  "f#5 g5 a5:2@2",
  "~@2 g5 f5",
  "e5@2 g5 bb4", // 30
  "a4 a5@2 d5",
  "g5@3 [bb4@2 c5 bb4 c5 bb4 c5 bb4 c5 bb4 c5 bb4 c5 bb4 c5 bb4]",
  "a4 d5 c5 bb4",
  "a4 g4 f#4 a4",
  "g4 ~@2 g5", // 35
  "f5 eb5 d5 f5",
  "eb5",
  "d5",
  "c5",
  "bb4 d5@2 g4", // 40
  "c5:1.25",
  "~ bb4 a4@2",
  "g4 g5@2 f#5",
  "g5 g4 d5:2@2",
  "~ c5", // 45
  "f#5 g5 a5:2@2",
  "~@2 g5 f5",
  "e5 g5:2",
  "~@2 f#5 e5",
  "f#5 f5:2", // 50
  "~@2 e5 d5",
  "e5 eb5:2",
  "~@2 d5 c5",
  "d5",
  "c#5 c5", // 55
  "b4 bb4",
  "a4",
  // bar 58: Fine (2nd time) / B section begins on beat 3
  "bb4 ~@3",
  "~ eb5 db5 c5",
  "bb4 db5 c5 ~", // 60
  "~ c5 bb4 ab4",
  "g4 bb4 ab4 f5",
  "eb5 d5 c5 bb4",
  "a4 c5@2 d5",
  "c5 bb4 a4 g4", // 65
  "f#4 a4 [d4 c4 d4 eb4] [d4 c4 d4 eb4]",
  "[d4 c4 d4 eb4] [d4 c4 d4 eb4] [d4 c4 d4 eb4] [d4 c4 d4 f#4]",
  "bb4 ~@3",
  "~",
  "~", // 70
  "~ f4 e4 c#5",
  "d5 c5",
  "bb4 a4:1.5",
  "~ g4 c5@2",
  "bb4", // 75
  "a4 g4 f4@2",
  "f5@3 d5",
  "b4@2 c#5 ~",
  "~ a5 g5 f5",
  "e5 g5 f5 d5", // 80
  "c5 bb4 a4 g4",
  "f#4 a4 [d4 c4 d4 eb4] [d4 c4 d4 eb4]",
  "[d4 c4 d4 eb4] [d4 c4 d4 e4] f4 ~",
  "~",
  "~", // 85
  "g4",
  "f#4 e4 f#4@2",
  "f4",
  "e4 d4 e4@2",
  "eb4 eb5", // 90
  "d5 c#5 d5:6@2",
  "~",
  "~",
  "~ c#5",
  // last bar of B, then da capo
  "d5 ~@3", // 95
]
const oboe2Fine = "bb4:3 ~@3"

// ---- Violino I ----
const violin1 = [
  // A: instrumental ritornello
  "[d4 c4 d4 eb4] [d4 c4 d4 eb4] [d4 c4 d4 eb4] [d4 c4 d4 eb4]",
  "[c4 bb3 c4 d4] [c4 bb3 c4 d4] [c4 bb3 c4 d4] [c4 bb3 c4 d4]",
  "[d4 c4 d4 eb4] [d4 c4 d4 eb4] [d4 c4 d4 eb4] [d4 c4 d4 eb4]",
  "[c4 b3 c4 d4] [c4 b3 c4 d4] [c4 b3 c4 d4] [c4 b3 c4 eb4]",
  "[d4 c4 d4 eb4] [d4 c4 d4 eb4] [d4 c4 d4 eb4] [d4 c4 d4 b3]", // 5
  "[g4 f4 g4 ab4] [g4 f4 g4 ab4] [g4 f#4 g4 a4] [g4 f#4 g4 bb4]",
  "[a4 g4 a4 c5] [a4 g4 a4 bb4] [a4 g4 a4 bb4] [a4 g4 a4 f#4]",
  "[bb4 a4 bb4 c5] [bb4 a4 bb4 c5] [bb4 a4 bb4 a4] [bb4 a4 bb4 d5]",
  "[c#5 b4 c#5 d5] [c#5 b4 c#5 d5] [e5 d5 e5 f5] [e5 d5 e5 f5]",
  "[d5 c5 d5 eb5] [d5 c5 d5 eb5] [d5 c5 d5 eb5] [c5 bb4 c5 eb5]", // 10
  "[d5 c5 d5 eb5] [d5 c5 d5 eb5] [d5 c5 d5 eb5] [d5 c5 d5 eb5]",
  "[d5 c5 d5 eb5] [d5 c5 d5 b4] [g4 f4 g4 a4] [bb4 a4 bb4 d5]",
  "[c5 bb4 c5 d5] [c5 bb4 c5 d5] [c5 bb4 c5 d5] [eb5 f5 eb5 d5]",
  "[c5 bb4 c5 d5] [c5 bb4 c5 a4] [f4 eb4 f4 g4] [ab4 g4 ab4 c5]",
  "[bb4 ab4 bb4 c5] [bb4 ab4 bb4 c5] [bb4 a4 bb4 c5] [d5 eb5 d5 c5]", // 15
  "[bb4 a4 bb4 c5] [bb4 a4 bb4 c5] [a4 g4 a4 bb4] [a4 g4 a4 c5]",
  "[d5 c5 d5 eb5] [d5 c5 d5 f5] [e5 d5 e5 f#5] [g5 f#5 g5 a5]",
  "[d5 c5 d5 eb5] [d5 c5 d5 eb5] [c5 bb4 c5 d5] [c5 bb4 c5 d5]",
  // A: chorus enters, "Herr, unser Herrscher"
  "[bb4 a4 bb4 c5] [bb4 a4 bb4 c5] [bb4 a4 bb4 c5] [bb4 a4 bb4 c5]",
  "[a4 g4 a4 bb4] [a4 g4 a4 bb4] [a4 g4 a4 bb4] [a4 g4 a4 bb4]", // 20
  "[g4 f#4 g4 a4] [g4 f#4 g4 d4] [a4 g4 a4 bb4] [a4 g4 a4 c5]",
  "[bb4 a4 bb4 c5] [bb4 a4 bb4 d5] [c5 bb4 c5 d5] [c5 bb4 c5 eb5]",
  "[d5 c5 d5 eb5] [d5 c5 d5 eb5] [d5 c5 d5 eb5] [d5 c5 d5 eb5]",
  "[c5 b4 c5 d5] [c5 b4 c5 d5] [c5 b4 c5 d5] [c5 b4 c5 eb5]",
  "[d5 c5 d5 eb5] [d5 c5 d5 eb5] [c5 b4 c5 d5] [c5 b4 c5 eb5]", // 25
  "[d5 c5 d5 eb5] [d5 c5 d5 f5] [eb5 d5 eb5 f5] [eb5 d5 eb5 g5]",
  "[f5 eb5 f5 g5] [f5 eb5 f5 ab5] [g5 f5 g5 ab5] [g5 f#5 g5 c6]",
  "[f#5 e5 f#5 a5] [c5 bb4 c5 eb5] [a4 g4 a4 bb4] [a4 g4 a4 f#4]",
  "[bb4 a4 bb4 c5] [bb4 a4 bb4 c5] [d5 c#5 d5 g5] [d5 c#5 d5 g5]",
  "[c#5 b4 c#5 d5] [c#5 b4 c#5 d5] [e5 d5 e5 f#5] [e5 d5 e5 f#5]", // 30
  "[d5 c5 d5 eb5] [c5 bb4 c5 d5] [bb4 a4 bb4 c5] [a4 g4 a4 bb4]",
  "[g4 f4 g4 a4] [g4 f4 g4 a4] [bb4 a4 g4 f#4] [e4 d4 e4 g4]",
  "[f#4:0.5 ~] [g4:0.5 ~] [a4:0.5 ~] [bb4:0.5 ~]",
  "[c5 ~] [d5 ~] [eb5 ~] [d5 ~]",
  "[d5 ~] [c5 ~] [d5 ~] [eb5 ~]", // 35
  "[f5 ~] [g5 ~] [ab5 ~] [g5 ~]",
  "[g5@2 eb5@3 f5 eb5 d5] [c5@2 f5@3 g5 f5 eb5]",
  "[d5@2 d5@3 eb5 d5 c5] [bb4@2 eb5@3 f5 eb5 d5]",
  "[c5@2 c5@3 d5 c5 bb4] [a4@2 d5@3 eb5 d5 c5]",
  "[bb4 a4 bb4 c5] [bb4 a4 bb4 c5] [bb4 a4 bb4 c5] [bb4 a4 bb4 c5]", // 40
  "[a4 g4 a4 bb4] [a4 g4 a4 bb4] [a4 g4 a4 bb4] [a4 g4 a4 bb4]",
  "[g4 f#4 g4 a4] [g4 f#4 g4 d4] [a4 g4 a4 bb4] [a4 g4 a4 c5]",
  "[bb4 a4 bb4 c5] [bb4 a4 bb4 d5] [c5 bb4 c5 d5] [c5 bb4 c5 eb5]",
  "[d5 c5 d5 eb5] [d5 c5 d5 eb5] [d5 c5 d5 eb5] [d5 c5 d5 b4]",
  "[g4 f4 g4 ab4] [g4 f4 g4 ab4] [g4 f#4 g4 a4] [g4 f#4 g4 bb4]", // 45
  "[a4 g4 a4 bb4] [a4 g4 a4 bb4] [a4 g4 a4 bb4] [a4 g4 a4 f#4]",
  "[bb4 a4 bb4 c5] [bb4 a4 bb4 c5] [bb4 a4 bb4 a4] [bb4 a4 bb4 d5]",
  "[bb4 a4 bb4 d5] [c#5 b4 c#5 d5] [e5 d5 e5 f5] [e5 d5 e5 f5]",
  "[d5 c5 d5 eb5] [d5 c5 d5 eb5] [d5 c5 d5 eb5] [c5 bb4 c5 eb5]",
  "[d5 c5 d5 eb5] [d5 c5 d5 eb5] [d5 c5 d5 eb5] [d5 c5 d5 eb5]", // 50
  "[d5 c5 d5 eb5] [d5 c5 d5 f5] [g4 f4 g4 a4] [bb4 a4 bb4 d5]",
  "[c5 bb4 c5 d5] [c5 bb4 c5 d5] [c5 bb4 c5 d5] [eb5 f5 eb5 d5]",
  "[c5 bb4 c5 d5] [c5 bb4 c5 eb5] [f4 eb4 f4 g4] [ab4 g4 ab4 c5]",
  "[bb4 ab4 bb4 c5] [bb4 ab4 bb4 c5] [bb4 a4 bb4 c5] [d5 eb5 d5 c5]",
  "[bb4 a4 bb4 c5] [bb4 a4 bb4 c5] [a4 g4 a4 bb4] [a4 g4 a4 c5]", // 55
  "[d5 c5 d5 eb5] [d5 c5 d5 f5] [e5 d5 e5 f#5] [g5 f#5 g5 a5]",
  "[d5 c5 d5 eb5] [d5 c5 d5 eb5] [c5 bb4 c5 d5] [c5 bb4 c5 d5]",
  // bar 58: Fine (2nd time) / B section begins on beat 3
  "bb4 ~ [g4:0.5 ~] [ab4:0.5 ~]",
  "[bb4:0.5 ~] [c5:0.5 ~] [db5 ~] [eb5 ~]",
  "[f5 ~] [eb5 ~] [g5 ~] [c4 ~]", // 60
  "[g4 ~] [ab4 ~] [bb4 ~] [c5 ~]",
  "[db5 ~] [c5 ~] [c5 ~] [bb4 ~]",
  "[c5 ~] [d5 ~] [eb5 ~] [f5 ~]",
  "[g5 ~] [f5 ~] [a5 ~] [d4 ~]",
  "[a4 ~] [bb4 ~] [c5 ~] [d5 ~]", // 65
  "[eb5 ~] [d5 ~] [d5 ~] [g5 ~]",
  "[d5 ~] [bb4 ~] [g4 ~] [bb4 ~]",
  "[eb4 d4 eb4 f4] [eb4 d4 eb4 f4] [eb4 d4 eb4 f4] [d4 c#4 d4 e4]",
  "[c#4 b3 c#4 d4] [c#4 b3 c#4 d4] [c#4 b3 c#4 d4] [c#4 b3 c#4 e4]",
  "[d4 c#4 d4 e4] [d4 c#4 d4 f4] [e4 d4 e4 f4] [e4 d4 e4 g4]", // 70
  "[f4 e4 f4 g4] [f4 e4 f4 a4] [g4 f4 g4 a4] [g4 f4 g4 bb4]",
  "[a4 g4 a4 bb4] [c5 bb4 c5 d5] [eb5 d5 eb5 c5] [f#4 eb5 d5 c5]",
  "[bb4 c5 bb4 a4] [g4 f#4 g4 d4] [a4 g4 a4 bb4] [a4 g4 a4 c5]",
  "[bb4 a4 bb4 c5] [bb4 a4 bb4 d5] [c5 bb4 c5 d5] [c5 bb4 c5 eb5]",
  "[d5 c5 d5 eb5] [d5 c#5 d5 e5] [c#5 b4 c#5 e5] [g4 f4 g4 bb4]", // 75
  "[e4 d4 e4 f4] [e4 d4 e4 c#4] [f4 e4 f4 g4] [f4 e4 f4 g4]",
  "[a4 g#4 a4 b4] [a4 g#4 a4 b4] [g#4 f#4 g#4 a4] [g#4 f#4 g#4 a4]",
  "[b4 a4 b4 c#5] [b4 a4 b4 c#5] [a4 ~] [f5:0.5 ~]",
  "[c#5:0.5 ~] [d5:0.5 ~] [c#5:0.5 ~] [d5:0.5 ~]",
  "[g5 ~] [e5 ~] [f5 ~] [g5 ~]", // 80
  "[a5 ~] [bb5 ~] [c6 ~] [d6 ~]",
  "[eb6 ~] [d6 ~] [d6 ~] [bb5 ~]",
  "[g5 ~] [d5 ~] [a4 ~] [f4 ~]",
  "[d4 c#4 d4 e4] [d4 c#4 d4 e4] [d4 c#4 d4 e4] [d4 c#4 d4 e4]",
  "[d4 c#4 d4 e4] [d4 c#4 d4 e4] [d4 c#4 d4 e4] [d4 f4 e4 d4]", // 85
  "[a4 g4 a4 bb4] [g4 f4 g4 bb4] [a4 bb4 a4 g4] [a4 g4 a4 bb4]",
  "[a4 g4 a4 bb4] [a4 g4 a4 bb4] [a4 bb4 a4 g4] [a4 eb4 d4 c4]",
  "[d4 c4 d4 e4] [f4 e4 f4 a4] [g4 a4 g4 f4] [g4 f4 g4 a4]",
  "[bb4 c5 bb4 a4] [g4 f4 g4 a4] [g4 f4 g4 a4] [g4 a4 g4 f4]",
  "[eb4 d4 c4 d4] [eb4 d4 eb4 g4] [f4 g4 f4 eb4] [f4 eb4 f4 g4]", // 90
  "[a4 g4 a4 bb4] [a4 bb4 a4 g4] [f4 e4 f4 g4] [f4 e4 f4 g4]",
  "[e4 d4 e4 f4] [e4 d4 e4 g4] [a4 g4 a4 bb4] [a4 g4 a4 c5]",
  "[b4 a4 b4 c#5] [b4 a4 b4 c#5] [d5 c#5 d5 e5] [d5 c#5 d5 e5]",
  "[f5 g5 f5 e5] [d5 c#5 d5 e5] [a4 g4 a4 bb4] [g4 f#4 g4 a4]",
  // last bar of B, then da capo
  "f#4 ~@3", // 95
]
const violin1Fine = "bb4:3 ~@3"

// ---- Violino II ----
const violin2 = [
  // A: instrumental ritornello
  "[bb3 a3 bb3 c4] [bb3 a3 bb3 c4] [bb3 a3 bb3 c4] [bb3 a3 bb3 c4]",
  "[a3 g3 a3 bb3] [a3 g3 a3 bb3] [a3 g3 a3 bb3] [a3 g3 a3 bb3]",
  "[g3 a3 g3@3 a3 g3@3 a3 bb3 c4]@3 [bb3 a3 bb3 g3]",
  "[eb4 d4 eb4 f4] [eb4 d4 eb4 f4] [eb4 d4 eb4 f4] [eb4 d4 eb4 f4]",
  "[g4 f4 g4 ab4] [g4 f4 g4 ab4] [g4 f4 g4 ab4] [g4 f4 g4 d4]", // 5
  "[eb4 d4 eb4 f4] [eb4 d4 eb4 f4] [eb4 d4 eb4 f4] [eb4 d4 eb4 f4]",
  "[eb4 d4 eb4 a4] [eb4 d4 eb4 g4] [f#4 e4 f#4 g4] [f#4 e4 f#4 a4]",
  "[g4 f#4 g4 a4] [g4 f#4 g4 a4] [d4 c4 d4 eb4] [d4 c4 d4 bb4]",
  "[e4 d4 e4 f4] [e4 d4 e4 g4] [bb4 a4 bb4 c5] [bb4 a4 bb4 c5]",
  "[a4 g4 a4 bb4] [a4 g4 a4 bb4] [a4 g4 a4 bb4] [a4 g4 a4 bb4]", // 10
  "[a4 g4 a4 bb4] [a4 g4 a4 bb4] [ab4 g4 ab4 bb4] [c5 eb5 d5 c5]",
  "[b4 a4 b4 c5] [b4 a4 g4 f4] [g4 a4 bb4 c5] [d5 c5 d5 bb4]",
  "[g4 f4 g4 a4] [g4 f4 g4 f4] [eb4 g4 a4 bb4] [c5 d5 c5 bb4]",
  "[a4 g4 a4 bb4] [a4 g4 f4 eb4] [f4 g4 ab4 bb4] [c5 bb4 c5 ab4]",
  "[eb4 d4 eb4 f4] [eb4 d4 eb4 c4] [d4 f#4 g4 a4] [bb4 c5 bb4 a4]", // 15
  "[g4 f#4 g4 a4] [g4 f#4 g4 a4] [c4 bb3 c4 d4] [c4 bb3 c4 a4]",
  "[b4 a4 b4 c5] [b4 a4 b4 a4] [g4 f#4 g4 a4] [bb4 a4 bb4 a4]",
  "[g4 e4 f#4 g4] [a4 c5 bb4 c5] [a4 g4 a4 bb4] [a4 g4 a4 bb4]",
  // A: chorus enters, "Herr, unser Herrscher"
  "[g4 f#4 g4 a4] [g4 f#4 g4 a4] [g4 f#4 g4 a4] [g4 f#4 g4 a4]",
  "[f#4 e4 f#4 g4] [f#4 e4 f#4 g4] [f#4 e4 f#4 g4] [f#4 e4 f#4 g4]", // 20
  "[d4 c4 d4 eb4] [d4 c4 d4 g4] [eb4 d4 eb4 f4] [eb4 d4 eb4 c4]",
  "[g4 f#4 g4 a4] [g4 f#4 g4 bb4] [a4 g4 a4 bb4] [a4 g4 a4 f#4]",
  "[bb4 a4 bb4 c5] [bb4 a4 bb4 c5] [b4 a4 b4 c5] [b4 a4 b4 g4]",
  "[eb5 d5 eb5 f5] [eb5 d5 eb5 f5] [eb5 d5 eb5 f5] [eb5 d5 eb5 c5]",
  "[g5 f5 g5 ab5] [b4 a4 b4 c5] [g4 f4 g4 ab4] [g4 f4 g4 c5]", // 25
  "[f4 eb4 f4 g4] [f4 eb4 f4 d4] [g4 f4 g4 ab4] [g4 f4 g4 eb4]",
  "[ab4 g4 ab4 g4] [ab4 g4 ab4 f4] [b4 d5 c5 b4] [c5 d5 c5 d5]",
  "[eb5 bb4 c5 d5] [eb5 d5 eb5 c5] [d5 c5 d5 eb5] [d5 c5 d5 eb5]",
  "[d5 eb5 d5 c5] [d5 eb5 d5 c5] [bb4 a4 bb4 c5] [bb4 a4 bb4 d4]",
  "[e4 d4 e4 f4] [g4 f4 g4 a4] [bb4 a4 bb4 c5] [bb4 a4 bb4 c5]", // 30
  "[a4 g4 a4 bb4] [a4 g4 a4 bb4] [g4 f4 g4 a4] [f4 e4 f4 g4]",
  "[e4 d4 e4 f4] [e4 d4 e4 f4] [g4 f#4 g4 a4] [g4 f#4 g4 e4]",
  "[a4:0.5 ~] [bb4:0.5 ~] [f#4:0.5 ~] [g4:0.5 ~]",
  "[f#4 ~] [bb4 ~] [a4 ~] [f#4 ~]",
  "[bb4 ~] [g4 ~] [b4 ~] [c5 ~]", // 35
  "[b4 ~] [eb5 ~] [d5 ~] [b4 ~]",
  "[c5@2 c5@3 d5 c5 d5] [eb5@2 c5@3 eb5 d5 c5]",
  "[d5@2 bb4@3 c5 bb4 c5] [d5@2 bb4@3 d5 c5 bb4]",
  "[c5@2 a4@3 bb4 a4 bb4] [c5@2 a4@3 c5 bb4 a4]",
  "[g4 f#4 g4 a4] [g4 f#4 g4 a4] [g4 f#4 g4 a4] [g4 f#4 g4 a4]", // 40
  "[f#4 e4 f#4 g4] [f#4 e4 f#4 g4] [f#4 e4 f#4 g4] [f#4 e4 f#4 g4]",
  "[d4 c4 d4 eb4] [d4 c4 d4 g4] [eb4 d4 eb4 f4] [eb4 d4 eb4 c4]",
  "[g4 f#4 g4 a4] [g4 f#4 g4 bb4] [a4 g4 a4 bb4] [a4 g4 a4 f#4]",
  "[bb4 a4 bb4 c5] [bb4 a4 bb4 c5] [b4 a4 b4 c5] [b4 a4 b4 d5]",
  "[eb4 d4 eb4 f4] [eb4 d4 eb4 f4] [eb4 d4 eb4 f4] [eb4 d4 eb4 f4]", // 45
  "[eb4 d4 eb4 f4] [eb4 d4 eb4 g4] [f#4 e4 f#4 g4] [f#4 e4 f#4 a4]",
  "[g4 f#4 g4 a4] [g4 f#4 g4 a4] [d4 c4 d4 eb4] [d4 c4 d4 bb4]",
  "[g4 f4 g4 bb4] [e4 d4 e4 g4] [bb4 a4 bb4 c5] [bb4 a4 bb4 c5]",
  "[a4 g4 a4 bb4] [a4 g4 a4 bb4] [a4 g4 a4 bb4] [a4 g4 a4 bb4]",
  "[a4 g4 a4 bb4] [a4 g4 a4 bb4] [ab4 g4 ab4 g4] [f4 eb5 d5 c5]", // 50
  "[b4 a4 b4 c5] [b4 c5 b4 a4] [g4 a4 bb4 c5] [d5 c5 d5 f5]",
  "[g4 f4 g4 a4] [g4 f4 g4 f4] [eb4 g4 a4 bb4] [c5 d5 c5 bb4]",
  "[a4 g4 a4 bb4] [a4 bb4 a4 g4] [f4 g4 ab4 bb4] [c5 bb4 c5 eb5]",
  "[f4 eb4 f4 g4] [f4 eb4 f4 c4] [d4 f#4 g4 a4] [bb4 c5 bb4 a4]",
  "[g4 f#4 g4 a4] [g4 f#4 g4 a4] [c4 bb3 c4 d4] [c4 bb3 c4 a4]", // 55
  "[b4 a4 b4 c5] [b4 a4 b4 a4] [g4 f#4 g4 a4] [bb4 a4 g4:1.5@2]",
  "[~ e4 f#4 g4] [a4 c5 bb4 c5] [a4 g4 a4 bb4] [a4 g4 a4 bb4]",
  // bar 58: Fine (2nd time) / B section begins on beat 3
  "g4 ~ [bb4:0.5 ~] [c5:0.5 ~]",
  "[g4:0.5 ~] [ab4:0.5 ~] [g4 ~] [c5 ~]",
  "[bb4 ~] [g4 ~] [g4 ~] [g4 ~]", // 60
  "[e4 ~] [f4 ~] [e4 ~] [ab4 ~]",
  "[g4 ~] [e4 ~] [f4 ~] [db5 ~]",
  "[a4 ~] [bb4 ~] [a4 ~] [d5 ~]",
  "[c5 ~] [a4 ~] [a4 ~] [a4 ~]",
  "[f#4 ~] [g4 ~] [f#4 ~] [bb4 ~]", // 65
  "[a4 ~] [f#4 ~] [g4 ~] [d5 ~]",
  "[bb4 ~] [g4 ~] [d4 ~] [g4 ~]",
  "[bb3 ab3 bb3 c4] [bb3 ab3 bb3 c4] [bb3 a3 bb3 c4] [bb3 a3 bb3 c4]",
  "[a3 g3 a3 bb3] [a3 g3 a3 bb3] [a3 g3 a3 bb3] [a3 g3 a3 bb3]",
  "[a3 g3 a3 bb3] [a3 g3 a3 c4] [bb3 a3 bb3 d4] [c#4 b3 c#4 e4]", // 70
  "[d4 c#4 d4 e4] [d4 c#4 d4 f4] [e4 d4 e4 f4] [e4 d4 e4 c#4]",
  "[f4 e4 f4 g4] [a4 g4 a4 bb4] [c5 bb4 c5 eb5] [d5 c5 bb4 a4]",
  "[g4 f#4 g4 a4] [d4 c4 d4 f4] [eb4 d4 eb4 f4] [eb4 d4 eb4 c4]",
  "[d4 c4 d4 eb4] [d4 c4 d4 g4] [eb4 d4 eb4 d4] [eb4 d4 eb4 c4]",
  "[f#4 a4 g4 f#4] [g4 a4 g4 f4] [g4 f4 g4 a4] [bb4 a4 bb4 g4]", // 75
  "[a4 g4 a4 bb4] [a4 g4 a4 bb4] [a4 g4 a4 bb4] [a4 bb4 a4 g4]",
  "[f4 e4 f4 e4] [f4 e4 f4@2] [b3 a3 b3 c4] [d4 c4 d4 e4]",
  "[f4 e4 f4 g4] [f4 e4 f4 g4] [e4:0.5 ~] [d4:0.5 ~]",
  "[e4:0.5 ~] [f4:0.5 ~] [g4:0.5 ~] [a4:0.5 ~]",
  "[bb4 ~] [a4 ~] [a4 ~] [bb4 ~]", // 80
  "[d5 ~] [d5 ~] [a5 ~] [g5 ~]",
  "[c6 ~] [a5 ~] [bb5 ~] [g5 ~]",
  "[d5 ~] [bb4 ~] [d4 ~] [d4 ~]",
  "[bb3 a3 bb3 c4] [bb3 a3 bb3 c4] [bb3 a3 bb3 c4] [bb3 a3 bb3 c4]",
  "[b3 a3 b3 c#4] [b3 a3 b3 c#4] [b3 a3 b3 c#4] [b3 d4 c#4 b3]", // 85
  "[e4 d4 e4 f4] [e4 d4 e4 f4] [e4 f4 e4 d4] [e4 d4 e4 f4]",
  "[eb4 d4 e4 f#4] [g4 bb4 a4 g4] [f#4 e4 f#4 g4] [f#4 g4 f#4 e4]",
  "[d4 e4 f4 g4] [a4 g4 a4 f4] [d4 eb4 d4 c4] [d4 c4 d4 c4]",
  "[bb3 d4 e4 f4] [g4 a4 g4 f4] [e4 d4 e4 f4] [e4 f4 e4 d4]",
  "[c4 d4 eb4 f4] [g4 f4 g4 eb4] [c4 d4 c4 bb3] [c4 bb3 c4 eb4]", // 90
  "[f4 e4 f4 g4] [f4 g4 f4 e4] [d4 c#4 d4 e4] [d4 c#4 d4 e4]",
  "[g3 d4 g4 a4] [g4 f4 g4 bb4] [d5 c#5 d5 e5] [d5 c#5 d5 a4]",
  "[d4 c#4 d4 e4] [d4 c#4 d4 e4] [f4 e4 f4 g4] [f4 e4 f4 e4]",
  "[d4 c#4 d4 e4] [f4 e4 f4 g4] [a4@2 e4 d4] [e4 d4 e4 f#4]",
  // last bar of B, then da capo
  "d4 ~@3", // 95
]
const violin2Fine = "g4:3 ~@3"

// ---- Viola ----
const viola = [
  // A: instrumental ritornello
  "[g3 d3] [g3 d3] [g3 eb3] [g3 eb3]",
  "[eb4 c4] [eb4 c4] [eb4 c4] [eb4 c4]",
  "[g4 d4] [g4 d4] [g4 d4] [g4 d4]",
  "[eb4 c4] [eb4 c4] [ab4 f4] [ab4 f4]",
  "[g3 a3 b3 c4] [b3 a3 b3 c4] [b3 a3 b3 c4] [b3 a3 b3 d4]", // 5
  "[c4 g3] [c4 g3] [c4 g3] [c4 g3]",
  "[c4 bb3 c4 d4] [c4 bb3 c4 d4] [c4 bb3 c4 d4] [eb4 a3]",
  "[d4 c4 d4 eb4] [d4 c4 d4 f#4] [g4 f#4 g4 a4] [g4 f#4 g4 d4]",
  "[g4 f4 g4 a4] [bb4 f4 g4 bb4] [g4 f4 g4 a4] [g4 f4 g4 a4]",
  "[d4 eb4 d4 c4] [d4 eb4 d4 c4] [d4 e4 f#4 g4] [a4 bb4 a4 g4]", // 10
  "[f#4 e4 f#4 g4] [f#4 e4 f#4 g4] [d4 eb4 f4 g4] [f4 eb4 f4 g4]",
  "[ab4 d4] [ab4 d4] [g4 bb3] [g4 bb3]",
  "[c4 d4 e4 f4] [e4 d4 e4 g4] [a4 c4] [c5 eb4]",
  "[f4 c4] [f4 c4] [f4 f3] [f4 eb4]",
  "[d4 c4 d4 eb4] [d4 c4 d4 f#4] [g4 d4] [bb4 d4]", // 15
  "[g4 g3] [bb3 g3] [eb4 d4 eb4 f4] [eb4 d4 eb4 c4]",
  "[g4 d4] [g4 d4] [bb4 a4 bb4 a4] [g4 e4]",
  "[a4 g4 a4 bb4] [a4 d4] [d5 a4] [f#4 d4]",
  // A: chorus enters, "Herr, unser Herrscher"
  "[d4 c4 d4 eb4] [d4 c4 d4 eb4] [d4 c4 d4 eb4] [d4 c4 d4 eb4]",
  "[c4 bb3 c4 d4] [c4 bb3 c4 d4] [c4 bb3 c4 d4] [c4 bb3 c4 d4]", // 20
  "[g3 d4] [g4 bb3] [c4 bb3 c4 d4] [c4 bb3 c4 a3]",
  "[d4 c4 d4 eb4] [d4 c4 d4 bb3] [eb4 c4] [f#4 d4]",
  "[d4@2 g4 f#4] [g4@2 f4 eb4] [f4 eb4 f4 g4] [g3 g4]",
  "[c4 eb4] [ab4 eb4] [f4 c4] [ab4 f4]",
  "[b4 a4 b4 c5] [d5 d4] [g4 d4 eb4 f4] [eb4 d4 eb4 g4]", // 25
  "[ab4 g4 ab4 bb4] [ab4 g4 ab4 f4] [c5 g4] [eb4 c4:2]",
  "[~ b3@2 d4@2 g3]@3 [eb4 d4 eb4 d4]",
  "[c4@2 eb4 d4] [c4 g4] [f#4 e4 f#4 g4] [f#4 e4 f#4 a4]",
  "[d4 f#4 g4 a4] [g4 f#4 g4 a4] [bb4 g4] [g4 d4]",
  "[g4 bb4] [e4 d4 e4 f4] [g4 f#4 g4 a4] [g4 f#4 g4 a4]", // 30
  "[f#4 e4 f#4 g4] [f#4 a3] [d4 c4 d4 eb4] [c4 bb3 c4 d4]",
  "[bb3 a3 bb3 c4] [bb3 a3 bb3 c4] [bb3 bb4] [bb3 g3]",
  "[d4:0.5 ~] [d4:0.5 ~] [d4:0.5 ~] [d4:0.5 ~]",
  "[a4 ~] [g4 ~] [c4 ~] [a3 ~]",
  "[g3 ~] [eb4 ~] [g4 ~] [g4 ~]", // 35
  "[d4 ~] [c4 ~] [f4 ~] [d4 ~]",
  "[eb4 f4 eb4 d4] [c4 g3] [~ g3 a3 c4] f4:1.25",
  "[~ eb4 d4 c4] [bb3 f#3] [~ f#3 g3 bb3] eb4:1.25",
  "[~ d4 c4 bb3] [a3 e3] [~ e3 f#3 a3] d4:1.25",
  "[~ c4 d4 eb4] [d4 c4 d4 eb4] [d4 c4 d4 eb4] [d4 c4 d4 eb4]", // 40
  "[c4 bb3 c4 d4] [c4 bb3 c4 d4] [c4 bb3 c4 d4] [c4 bb3 c4 d4]",
  "[g3 d4] [g4 bb3] [c4 bb3 c4 d4] [c4 bb3 c4 a3]",
  "[d4 c4 d4 eb4] [d4 c4 d4 bb3] [eb4 c4] [f#4 d4:2]",
  "[~@2 g4 f#4] [g4 d4@2 f4]@2 [ab4 b3]",
  "[c4 g3] [c4 g3] [c4 g3] [c4 g3]", // 45
  "[c4 bb3 c4 d4] [c4 bb3 c4 d4] [c4 bb3 c4 d4] [a3 d4]",
  "[d4 c4 d4 eb4] [d4 eb4 d4 c4] [g4 f#4 g4 a4] [g4 f#4 g4 d4]",
  "[g4 g3] [g4 f4 g4 bb4] [g4 f4 g4 a4] [g4 f4 g4 a4]",
  "[d4 eb4 d4 c4] [d4 eb4 d4 c4] [d4 e4 f#4 g4] [a4 bb4 a4 g4]",
  "[f#4 e4 f#4 g4] [f#4@2 d4@3 eb4 f4 eb4]@2 [f4 eb4 f4 g4]", // 50
  "[ab4 d4] [ab4 d4] [g4 bb3] [g4 bb3]",
  "[c4 d4 e4 f4] [e4 d4 e4 g4] [a4 c4] [c5 eb4]",
  "[f4 c4] [f4 c4] [f4 f3] [f4 eb4]",
  "[d4 c4 d4 eb4] [d4 c4 d4 f#4] [g4 d4] [bb4 d4]",
  "[g4 g3] [bb3 g3] [eb4 d4 eb4 f4] [eb4 d4 eb4 c4]", // 55
  "[g4 d4] [g4 d4] [bb4 a4 bb4 a4] [g4 e4]",
  "[a4 g4 a4 bb4] [a4 g4] [d5 a4] [f#4 d4]",
  // bar 58: Fine (2nd time) / B section begins on beat 3
  "d4 ~ [eb4:0.5 ~] [eb4:0.5 ~]",
  "[eb4:0.5 ~] [eb4:0.5 ~] [bb4 ~] [ab4 ~]",
  "[db4 ~] [bb3 ~] [c4 ~] [c4 ~]", // 60
  "[c4 ~] [c4 ~] [g4 ~] [f4 ~]",
  "[bb3 ~] [g3 ~] [ab3 ~] [f4 ~]",
  "[f4 ~] [f4 ~] [c5 ~] [bb4 ~]",
  "[eb4 ~] [c4 ~] [d4 ~] [d4 ~]",
  "[d4 ~] [d4 ~] [a4 ~] [g4 ~]", // 65
  "[c4 ~] [a3 ~] [bb3 ~] [bb4 ~]",
  "[g4 ~] [d4 ~] [bb3 ~] [d4 ~]",
  "[g3 f3 g3 ab3] [g3 f3 g3 ab3] [g3 f3 g3 a3] [f3 e3 f3 g3]",
  "[e3 d3 e3 f3] [e3 d3 e3 f3] [e3 d3 e3 f3] [e3 d3 e3 c#3]",
  "[f3 e3 f3 g3] [f3 e3 f3 a3] [g3 f3 g3 a3] [g3 f3 g3 e3]", // 70
  "[f3 g3 a3 bb3] [a3 g3 a3 f3] [bb3 g4] [c#4 e4]",
  "[a3 d4] [d4 g4] [c4 a4] [a4 f#4]",
  "[d4 eb4 d4 c4] [bb3 a3 bb3 d4] [c4 bb3 c4 d4] [c4 bb3 c4 eb4]",
  "[g3 d4] [bb3 g3@2 f#3@2 a3:2]@3",
  "[~ d3] [bb3 a3 bb3 a3] [g3@2 bb4 a4] [g4 a4 g4 d5]", // 75
  "[c#5 b4 c#5 d5] [c#5 b4 c#5 e5] [d5 c#5 d5 a4] [d4 c#4 d4 e4]",
  "[f4 c#4] [d4 e4 d4 c4] [d4 c4 d4 e4] [f4 a3 b3 c4]",
  "[d4 c#4 d4 e4] [d4 c#4 d4 e4] [c#4:0.5 ~] [a3 ~]",
  "[a3:0.5 ~] [a3:0.5 ~] [e4:0.5 ~] [f4:0.5 ~]",
  "[c#4 ~] [c#4 ~] [d4 ~] [d4 ~]", // 80
  "[f#4 ~] [g4 ~] [f#4 ~] [bb4 ~]",
  "[a4 ~] [f#4 ~] [d4 ~] [d5 ~]",
  "[bb4 ~] [g4 ~] [a4 ~] [a3 ~]",
  "[f3 e3 f3 g3] [f3 e3 f3 g3] [f3 e3 f3 g3] [f3 e3 f3 g3]",
  "[f3 e3 f3 g3] [f3 e3 f3 g3] [f3 e3 f3 g3] [f3 d3 e3 f3]", // 85
  "[e3@2 e4 d4] [e4 f4 e4 d4] [c#4 d4 c#4 b3] [c#4 b3 c#4 d4]",
  "[a3 d4 c4 bb3] [c4 bb3 c4 d4] [eb4 a3] [d4 a3]",
  "[f4 d4] [a3 f3] [g3 b3] [g3 b3]",
  "[e4 g4] [g4 bb3] [c4 g3] [g3 c4]",
  "[eb4 c4] [g3 eb4] [a3 a4] [a4 f4]", // 90
  "[f4 d4] [a3 a4] [b4 d4] [f3 d3]",
  "[d4 a3 bb3 c4] [bb3 a3 bb3 d4] [f#4 e4 f#4 g4] [f#4 e4 d4 e4]",
  "[f4 e4 f4 g4] [f4 e4 f4 e4] [d4 b3] [b3 b3]",
  "[a3 e4 f4 g4] [a4 g4 a4@4 c#4@2]@2 [c#4 a3]",
  // last bar of B, then da capo
  "a3 ~@3", // 95
]
const violaFine = "d4:3 ~@3"

// ---- Soprano ----
const soprano = [
  // A: instrumental ritornello
  "~",
  "~",
  "~",
  "~",
  "~", // 5
  "~",
  "~",
  "~",
  "~",
  "~", // 10
  "~",
  "~",
  "~",
  "~",
  "~", // 15
  "~",
  "~",
  "~",
  // A: chorus enters, "Herr, unser Herrscher"
  "g5 ~ eb5 ~",
  "c5 ~@2 [f#4 f#4]", // 20
  "[g4 f#4 g4 a4] [g4 f#4 g4 bb4] [a4 g4 a4 bb4] [a4 g4 a4 c5]",
  "[bb4 a4 bb4 c5] [bb4 a4 bb4 d5] [c5 bb4 c5 d5] [c5 bb4 c5 eb5]",
  "[d5 g4] ~@2 g5",
  "~ eb5 ~ c5",
  "~ [b4 b4] [c5 b4 c5 d5] [c5 b4 c5 eb5]", // 25
  "[d5 c5 d5 eb5] [d5 c5 d5 f5] [eb5 d5 eb5 f5] [eb5 d5 eb5 g5]",
  "[f5 eb5 f5 g5] [f5 eb5 f5 ab5] [g5 c5] [c5 d5]",
  "eb5 [~ eb5] [d5 c5] [d5 a4]",
  "[bb4 a4 bb4 c5] [bb4 a4 bb4 c5] [d5@2 bb4 g4] [g5 g5]",
  "[c#5 b4 c#5 d5] [c#5 b4 c#5 d5] [e5 g4] [bb4 a4]", // 30
  "f#4 ~@3",
  "~",
  "~",
  "~",
  "g5 [g4 a4] [b4@2 eb5@4 d5 c5]@2", // 35
  "[d5@2 g5@4 f5 eb5]@2 [f5 d5] [b4 g4]",
  "[g5 eb5] ~ [~ a4] [bb4 c5]",
  "[d5 c5 d5 f5] [e5 g5 f#5 a5] [g5 g4] [a4 bb4]",
  "[c5 bb4 c5 eb5] [d5 f#5 e5 g5] [f#5 d5] [a4 d5]",
  "[bb4 g4] g5 ~ eb5", // 40
  "~ c5 ~ [f#4 f#4]",
  "[g4 f#4 g4 a4] [g4 f#4 g4 bb4] [a4 g4 a4 bb4] [a4 g4 a4 c5]",
  "[bb4 a4 bb4 c5] [bb4 a4 bb4 d5] [c5 bb4 c5 d5] [c5 bb4 c5 eb5]",
  "[d5 g4] [d5@2 f5 eb5] f5 [~ f5]",
  "[eb5 d5] [c5 bb4] [a4 g4] [a4 bb4]", // 45
  "[c5 bb4] [a4 g4] f#4 d5",
  "~ [d5 c5 bb4 a4] [bb4 g4] ~",
  "g5 ~ [~ e5] [c#5@3 d5]",
  "[d5 a4] ~@3",
  "~ [a4 a4] [d5 d5] [d5 d5]", // 50
  "[d5 c5 d5 eb5] [d5 eb5 d5 c5] [bb4 a4 bb4 c5] [bb4 c5 bb4 a4]",
  "[g4 g4] [g4 g4] [c5 c5] [c5 c5]",
  "[c5 bb4 c5 d5] [c5 d5 c5 bb4] [ab4 g4 ab4 bb4] [ab4 bb4 ab4 g4]",
  "[f4 f4] [f4 f4] [bb4 bb4] [bb4 bb4]",
  "[bb4 a4 bb4 c5] [bb4 c5 bb4 a4] [g4 g4] [c5 a4]", // 55
  "~ [d5 g4] ~ g5:1.5",
  "[~ f#5] [g5 e5] [f#5@3 g5]@2",
  // bar 58: Fine (2nd time) / B section begins on beat 3
  "g5 ~@3",
  "~",
  "~@2 c5 [c4 d4]", // 60
  "[e4@2 ab4@4 g4 f4] [g4@2 c5@4 bb4 ab4]",
  "[bb4@2 db5@4 c5 bb4]@2 ab4 ~",
  "f5 [f4 g4] [a4@2 d5@4 c5 bb4]@2",
  "[c5@2 eb5@4 d5 c5]@2 d5 ~",
  "~ d5 [d4@2 e4 f#4] [g4 bb4]", // 65
  "[a4 f#4] [d4 a4] [bb4 g4] [bb4 d5]",
  "g5 d5 bb4 g4",
  "eb4 [eb4 f4] [g4 eb4] [d4 c#4]",
  "c#4@2 ~ [~ c#4]",
  "[d4 c#4 d4 e4] [d4 c#4 d4 f4] [e4 d4 e4 f4] [e4 d4 e4 g4]", // 70
  "[f4 e4 f4 g4] [f4 e4 f4 a4] [g4 f4 g4 a4] [g4 f4 g4 bb4]",
  "[a4 d4] [a4 bb4] c5 [~ d5]",
  "[g4 f#4 g4 a4] [g4 f#4 g4 bb4] [a4 g4 a4 bb4] [a4 g4 a4 c5]",
  "[bb4 a4 bb4 c5] [bb4 a4 bb4 d5] [c5 bb4 c5 d5] [c5 bb4 c5 eb5]",
  "[d5 g4] [g4 a4] [bb4@2 g5 f5] [e5 d5]", // 75
  "[c#5 b4] [c#5 a4] [d5 d4] [f4 a4]",
  "[d5@2 a5 g5] [f5@3 e5] [d5@3 c5] [b4@3 a4]",
  "[g#4@3 a4]@2 a4 ~",
  "a5 [a4 b4] [c#5@2 f5@4 e5 d5]@2",
  "[e5@2 g5@4 f5 e5]@2 f5 ~", // 80
  "~@2 d5 [d4 e4]",
  "[f#4@2 a4@4 g4 f#4] [g4@2 c5@4 bb4 a4]",
  "bb4 [~ d4] [f4 a4] d5:2",
  "~ f5 [d5@3 c#5] d5",
  "[d5 b4] [g#4 f4] [d4@3 d4]@2", // 85
  "[c#4 e4] [e5@5 d5 e5 f5]@2 [e5 f5 e5 d5]",
  "[c5 b4 c5 d5] [c5 d5 c5 bb4] [a4 a4] [c5 a4]",
  "[d5 d4] [d5@5 c5 d5 eb5]@2 [d5 eb5 d5 c5]",
  "[bb4 a4 bb4 c5] [bb4 c5 bb4 a4] [g4 g4] [bb4 g4]",
  "[c5 c4] [c5@5 bb4 c5 d5]@2 [c5 d5 c5 bb4]", // 90
  "[a4 g4 a4 bb4] [a4 bb4 a4 g4] [f4 d4] [f4 d4]",
  "[g4 d5] [bb4 g4] ~ [~ a4]",
  "[b4 a4 b4 c#5] [b4 a4 b4 c#5] [d5 c#5 d5 e5] [d5 c#5 d5 e5]",
  "[f5 e5 d5 c#5] [d5 b4] [c#5@3 d5]@2",
  // last bar of B, then da capo
  "d5 ~@3", // 95
]
const sopranoFine = "g5:3 ~@3"

// ---- Alto ----
const alto = [
  // A: instrumental ritornello
  "~",
  "~",
  "~",
  "~",
  "~", // 5
  "~",
  "~",
  "~",
  "~",
  "~", // 10
  "~",
  "~",
  "~",
  "~",
  "~", // 15
  "~",
  "~",
  "~",
  // A: chorus enters, "Herr, unser Herrscher"
  "bb4 ~ bb4 ~",
  "a4 ~@2 [d4 d4]", // 20
  "[d4 c4 d4 eb4] [d4 c4 d4 g4] [eb4 d4 eb4 f4] [eb4 d4 eb4 c4]",
  "[g4 f#4 g4 a4] [g4 f#4 g4 bb4] [a4 g4 a4 bb4] [a4 g4 a4 c5]",
  "[bb4 d4] ~@2 g4",
  "~ g4 ~ f4",
  "~ [d4 g4] [g4 f4 g4 ab4] [g4 f4 g4 eb4]", // 25
  "[ab4 g4 ab4 bb4] [ab4 g4 ab4 f4] [g4 f4 g4 ab4] [g4 f4 g4 eb4]",
  "[ab4 g4] [ab4 d4] [g4 eb4] [g4 g4]",
  "f#4 [~ c5] [a4 f#4] [d4 f#4]",
  "[g4 f#4 g4 a4] [g4 f#4 g4 a4] [bb4@2 g4 g4] [g4 bb4]",
  "[e4 d4 e4 f4] [g4 f4 g4 a4] [bb4 e4] [e4 e4]", // 30
  "a3 ~@3",
  "~",
  "~",
  "d5 [d4 e4] [f#4@2 a4@4 g4 f#4]@2",
  "[g4 d4] ~@3", // 35
  "g4 [g4 a4] [b4@2 d5@4 c5 b4]@2",
  "[c5 g4] ~ f4 ~",
  "f4 ~ eb4 ~",
  "eb4 ~ [~ f#4] [a4 f#4]",
  "[d4 d4] d5 ~ bb4", // 40
  "~ a4 ~ [d4 d4]",
  "[d4 c4 d4 eb4] [d4 c4 d4 g4] [eb4 d4 eb4 f4] [eb4 d4 eb4 c4]",
  "[g4 f#4 g4 a4] [g4 f#4 g4 bb4] [a4 g4 a4 bb4] [a4 g4 a4 c5]",
  "[bb4 d4] [g4 g4] b4 [~ g4]",
  "g4 g4 [c5 bb4] [a4 g4]", // 45
  "[a4 d4] [eb4 d4] d4 ~",
  "d5 ~ [d5 c5 bb4 a4] [bb4 g4]",
  "~ e4 [~ g4] [e4@3 d4]",
  "[d4 d4] [d4 d4] [a4 a4] [a4 a4]",
  "[a4 g4 a4 bb4] [a4 bb4 a4 g4] [f4 eb4 f4 g4] [f4 g4 f4 eb4]", // 50
  "[d4 d4] [d4 d4] [g4 g4] [g4 g4]",
  "[g4 f4 g4 a4] [g4 a4 g4 f4] [eb4 d4 eb4 f4] [eb4 f4 eb4 d4]",
  "[c4 c4] [c4 c4] [f4 f4] [f4 f4]",
  "[f4 eb4 f4 g4] [f4 g4 f4 eb4] [d4 c4 d4 eb4] [d4 eb4 d4 c4]",
  "[bb3 g3] [bb4 g4] ~ [g4 eb4]", // 55
  "~ [g4 d4] ~ [bb4 bb4]",
  "a4 a4",
  // bar 58: Fine (2nd time) / B section begins on beat 3
  "bb4 ~@3",
  "~@2 eb5 [eb4 f4]",
  "[g4 bb4@2 ab4] [g4@2 c5@4 bb4 ab4]", // 60
  "bb4 ~ c5 [c4 d4]",
  "[e4@2 g4@4 f4 e4] [f4@2 db5@4 c5 bb4]",
  "c5 ~ f4 [f4 g4]",
  "[a4 c5@2 bb4] [a4@2 d5@4 c5 bb4]",
  "c5 ~ d5 [d4 e4]", // 65
  "[f#4@2 a4@4 g4 f#4] [g4@2 eb5@4 d5 c5]",
  "bb4 [~ g3] [bb3 d4] [g4 d4]",
  "[bb3 bb3] [bb3 d4] [eb4 bb3] [bb3 a3]",
  "a3@2 ~ [~ a3]",
  "[a3 g3 a3 bb3] [a3 g3 a3 c4] [bb3 a3 bb3 d4] [c#4 b3 c#4 e4]", // 70
  "[d4 c#4 d4 e4] [d4 c#4 d4 f4] [e4 d4 e4 f4] [e4 d4 e4 g4]",
  "[f4@3 g4] [f4 eb4] d4 [~ d4]",
  "[d4 c4 d4 eb4] [d4 c4 d4 f4] [eb4 d4 eb4 f4] [eb4 d4 eb4 c4]",
  "[d4 c4 d4 eb4] [d4 c4 d4 g4] [eb4 d4] [eb4 a3]",
  "[d4 bb3] d4 c#4 [~ g4]", // 75
  "[e4 d4] [a4 a4] [a4 g4 a4 bb4] [a4 g4 a4 bb4]",
  "[a4 g#4 a4 b4] [a4 g#4 a4 b4] [g#4 f#4 g#4 a4] [g#4 f#4 g#4 a4]",
  "[b4 d4] [b3 f4] e4 ~",
  "~",
  "~@2 d5 [d4 e4]", // 80
  "[f#4@2 bb4@4 a4 g4] [a4@2 d5@4 c5 bb4]",
  "[c5 a4] [f#4 d4] g4 [~ d4]",
  "[g4 bb4] d5 a4 f4",
  "d4 bb3@2 bb3",
  "b3@3 b3", // 85
  "[a3 e4] [g4 e4] [a4 a4] [a4 a4]",
  "[a4 g4 a4 bb4] [a4 bb4 a4 g4] [f#4 e4 f#4 g4] [f#4 g4 f#4 e4]",
  "[d4 d4] [f4 d4] [g4 g3] g4:1.25",
  "[~ f4 g4 a4] [g4 a4 g4 f4] [e4 d4 e4 f4] [e4 f4 e4 d4]",
  "[c4 c4] [eb4 c4] [f4 f3] f4:1.25", // 90
  "[~ e4 f4 g4] [f4 g4 f4 e4] [d4 c#4 d4 e4] [d4 e4 d4 c4]",
  "[bb3 g4] [~ d4] [f#4 a4] [~ d4]",
  "[d4 c#4 d4 e4] [d4 c#4 d4 e4] [f4 e4 f4 g4] [f4 e4 f4 e4]",
  "[d4 c#4 d4 e4] [f4 e4 f4 g4] [a4@3 a4]@2",
  // last bar of B, then da capo
  "a4 ~@3", // 95
]
const altoFine = "bb4:3 ~@3"

// ---- Tenore ----
const tenor = [
  // A: instrumental ritornello
  "~",
  "~",
  "~",
  "~",
  "~", // 5
  "~",
  "~",
  "~",
  "~",
  "~", // 10
  "~",
  "~",
  "~",
  "~",
  "~", // 15
  "~",
  "~",
  "~",
  // A: chorus enters, "Herr, unser Herrscher"
  "d4 ~ g4 ~",
  "f#4 ~@2 [a3 a3]", // 20
  "[g3@2 d4 c4] [d4 bb3] [c4 bb3 c4 d4] [c4 bb3 c4 a3]",
  "[d4 c4 d4 eb4] [d4 c4 d4 bb3] [eb4 c4] [a3 f#4]",
  "[d4 bb3] ~@2 d4",
  "~ eb4 ~ ab4",
  "~ [g4 g3] [c4 d4 eb4 f4] [eb4 d4 eb4 c4]", // 25
  "[f4 eb4 f4 g4] [f4 eb4 f4 ab4] [g4 b3] [c4 c4]",
  "[c4 b3] [b3 d4] [d4 g3] [eb4 d4]",
  "c4 [~ g3] [d4 d4] [a3 d4]",
  "[d4 c4 d4 eb4] [d4 c4 d4 eb4] [d4@2 d4 c4] [d4 d4]",
  "[g4@5 a4 g4 f4]@2 [e4 e4] [g3 g3]", // 30
  "d4 ~@3",
  "~",
  "~@2 d4 [d3 e3]",
  "[f#3@2 bb3@4 a3 g3] [a3@2 c4@4 bb3 a3]",
  "[bb3 g3] ~ g4 [g3 a3]", // 35
  "[b3@2 eb4@4 d4 c4] [d4@2 f4@4 eb4 d4]",
  "[eb4 c4] ~ c4 ~",
  "bb3 ~ bb3 ~",
  "a3 ~ [~ a3] [d4 a3]",
  "[bb3 bb3] g3 ~ g4", // 40
  "~ f#4 ~ [a3 a3]",
  "[g3@2 d4 c4] [d4 bb3] [c4 bb3 c4 d4] [c4 bb3 c4 a3]",
  "[d4 c4 d4 eb4] [d4 c4 d4 bb3] [eb4 c4] [a3 f#4]",
  "[d4 bb3] [bb3 bb3] d4 [~ b3]",
  "[c4 g3] [c4 d4] [eb4 d4] [c4 bb3]", // 45
  "[eb4 d4] [c4 d4] a3 ~",
  "~ d4 ~ [d4 c4 bb3 a3]",
  "[bb3 g3] ~ bb3 [g3 bb3]",
  "[a3 a3] ~@2 [a3 a3]",
  "[d4 d4] [d4 d4] [d4 c4 d4 eb4] [d4 eb4 d4 c4]", // 50
  "[b3 a3 b3 c4] [b3 c4 b3 a3] [g3 g3] [g3 g3]",
  "[c4 c4] [c4 c4] [c4 bb3 c4 d4] [c4 d4 c4 bb3]",
  "[a3 g3 a3 bb3] [a3 bb3 a3 g3] [f3 f3] [f3 f3]",
  "[bb3 bb3] [bb3 bb3] [bb3 a3 bb3 c4] [bb3 c4 bb3 a3]",
  "[g3 f#3 g3 a3] [g3 a3 g3 f3] [eb3 eb3] [eb4 c4]", // 55
  "~ [b3 g3] ~ [g3 g3]",
  "d4 d4",
  // bar 58: Fine (2nd time) / B section begins on beat 3
  "d4 ~@3",
  "eb4 [eb3 f3] [g3@2 c4@4 bb3 ab3]@2",
  "[bb3@2 db4@4 c4 bb3]@2 c4 ~", // 60
  "~",
  "~@2 f4 [f3 g3]",
  "[a3@2 d4@4 c4 bb3] [c4@2 f4@4 eb4 d4]",
  "[eb4 c4] [a3 g3] f#3 ~",
  "d4 [d3 e3] [f#3@2 bb3@4 a3 g3]@2", // 65
  "[a3@2 c4@4 bb3 a3]@2 g3 [~ g3]",
  "[bb3 d4] g4 d4 bb3",
  "[g3 g3@2 ab3]@2 [bb3 g3] [f3 e3]",
  "e3@2 ~ [~ e3]",
  "[f3 e3 f3 g3] [f3 e3 f3 a3] [g3 f3 g3 a3] [g3 f3 g3 e3]", // 70
  "[f3 g3 a3 bb3] [a3 g3 a3 f3] [bb3 g4] [c#4 e4]",
  "[a3 d4] [c4 bb3] a3 [~ a3]",
  "[bb3 a3 bb3 c4] [bb3 a3 bb3 d4] [c4 bb3 c4 d4] [c4 bb3 c4 eb4]",
  "[d4 f#3] [g3@3 f#3]@2 [f#3 a3]",
  "[a3 d3] [bb3 a3] g3 [~ bb3]", // 75
  "[a3 f4] [e4 c#4] [f4 e4 f4 g4] [f4 e4 f4 g4]",
  "[f4 e4 f4 e4] [f4 e4 f4@2] [b3 a3 b3 c4] [d4 c4 d4 e4]",
  "[f4 b3] [d4 c#4 d4@2] c#4 ~",
  "~@2 a4 [a3 b3]",
  "[c#4@2 e4@4 d4 c#4] [d4@6 c4 bb3]", // 80
  "a3 d4 [d3 e3] [f#3 bb3]",
  "[a3 f#3] [d3 a3] [bb3 d3] [g3 bb3]",
  "d4 g3 f3 d3",
  "f3 f3 f3:2@2",
  "~ f3", // 85
  "[e3 ~] ~ [~ e3] [g3 e3]",
  "[a3 a3] [a3 a3] [a3 g3 a3 bb3] [a3 bb3 a3 g3]",
  "[f3 e3 f3 g3] [f3 g3 f3 e3] [d3 d3] [f3 d3]",
  "[g3 g3] [g4@5 f4 g4 a4]@2 [g4 a4 g4 f4]",
  "[eb4 d4 eb4 f4] [eb4 f4 eb4 d4] [c4 c4] [eb4 c4]", // 90
  "[f4 f3] [f4@5 e4 f4 g4]@2 [f4 g4 f4 e4]",
  "[d4 d4] [~ d4] [d4 f#3] [~ a3]",
  "[f4 e4 f4 g4] [f4 e4 f4 e4] [d4 e4 d4 c#4] d4:1.25",
  "[~ e4 f4 g4] [a4 d4] [e4@3 e4]@2",
  // last bar of B, then da capo
  "f#4 ~@3", // 95
]
const tenorFine = "d4:3 ~@3"

// ---- Basso ----
const bass = [
  // A: instrumental ritornello
  "~",
  "~",
  "~",
  "~",
  "~", // 5
  "~",
  "~",
  "~",
  "~",
  "~", // 10
  "~",
  "~",
  "~",
  "~",
  "~", // 15
  "~",
  "~",
  "~",
  // A: chorus enters, "Herr, unser Herrscher"
  "g3 ~ bb3 ~",
  "eb4 ~@2 [d4 c4]", // 20
  "[bb3 a3] [bb3 g3] [a3 g3] [a3 f#3]",
  "[g3 a3] [bb3 g3] [c4 a3] [d4 d3]",
  "[g3 g2] ~@2 b3",
  "~ c4 ~ d4",
  "~ [g3 d3] [eb3 g3] [eb3 c3]", // 25
  "[b2 d3] [b2 g2] [c3 d3] [eb3 c3]",
  "[d3 c3 d3 eb3] [d3 c3 d3 f3] [eb3 c3] [c4 bb3]",
  "[a3 bb3] [a3 g3] [f#3 a3] [f#3 d3]",
  "[g3 g2] [bb2 d3] [g3@2 g3 a3] [bb3@2 bb3 a3]",
  "[g3 a3 g3 f3] [e3 f3 e3 d3] [c#3 c#3] [c#3 c#3]", // 30
  "d3 ~@3",
  "~",
  "d4 [d3 e3] [f#3@2 bb3@4 a3 g3]@2",
  "[a3@2 d4@4 c4 bb3]@2 [c4 a3] [f#3 d3]",
  "[g3 g2] ~@3", // 35
  "~",
  "[~ c3] [d3 eb3] [f3 eb3 f3 a3] [g3 bb3 a3 c4]",
  "[bb3 bb2] [c3 d3] [eb3 d3 eb3 g3] [f#3 a3 g3 bb3]",
  "[a3 a2] [bb2 c3] [d3 c3 d3 e3] [f#3 d3]",
  "[g3 g2] bb3 ~ g3", // 40
  "~ eb4 ~ [d4 c4]",
  "[bb3 a3] [bb3 g3] [a3 g3] [a3 f#3]",
  "[g3 a3] [bb3 g3] [c4 a3] [d4 d3]",
  "[g3 g2] [g3 g3] ab3 [~ g3]",
  "[c4 bb3] [a3 bb3] [c4 d4] [eb4 g3]", // 45
  "[f#3 g3] [a3 bb3] [c4 a3] [f#3 d3]",
  "g3 ~ d4 ~",
  "[d4 c4 bb3 a3] [bb3 g3] [~ g3] [bb3 g3]",
  "[d4 d3] ~@3",
  "~@3 [d3 d3]", // 50
  "[g3 g3] [g3 g3] [g3 f3 g3 a3] [g3 a3 g3 f3]",
  "[e3 d3 e3 f3] [e3 f3 e3 d3] [c3 c3] [c3 c3]",
  "[f3 f3] [f3 f3] [f3 eb3 f3 g3] [f3 g3 f3 eb3]",
  "[d3 c3 d3 eb3] [d3 eb3 d3 c3] [bb2 bb2] [d3 bb2]",
  "~ [g3 e3] ~ [c4 eb4]", // 55
  "[d4 c#4] [d4 b3] [c#4@3 c#4]@2",
  "d4 d3",
  // bar 58: Fine (2nd time) / B section begins on beat 3
  "g3 ~ eb4 [eb3 f3]",
  "[g3@2 c4@4 bb3 ab3] [bb3@2 eb4@4 db4 c4]",
  "[db4 bb3] [g3 f3] e3 ~", // 60
  "c4 [c3 d3] [e3@2 ab3@4 g3 f3]@2",
  "[g3@2 bb3@4 ab3 g3]@2 f3 ~",
  "~",
  "~@2 d4 [d3 e3]",
  "[f#3@2 bb3@4 a3 g3] [a3@2 d4@4 c4 bb3]", // 65
  "[c4@2 eb4@4 d4 c4]@2 bb3 ~",
  "[~ g2] [bb2 d3] g3 [~ g3]",
  "[g3 eb3] [bb2 ab2] g2 g2",
  "g2@2 ~ [~ g3]",
  "[f3 e3] [f3 d3] [bb2 g2] [a2 a3]", // 70
  "[d3 e3] [f3 d3] [g3 bb3] [e3 c#3]",
  "[f3 bb3] [a3 g3] f#3 [~ d3]",
  "[d4 a3] [bb3 g3] [f#3@2 a3@4 g3 f#3]@2",
  "[g3 a3] [bb3 g3] [a3 g3 a3 bb3] [a3 g3 a3 c4]",
  "[bb3 d4] [g3 f3] e3 [~ g3]", // 75
  "[g3 f3] [g3@2 a3 e3] [f3 g3 f3 e3] [f3 g3 f3 e3]",
  "[f3 d3] [~ a3] [d4 d4] [d4 d3]",
  "d3 ~ a3 [a2 b2]",
  "[c#3@2 f3@4 e3 d3] [e3@2 a3@4 g3 f3]",
  "[g3 e3] [c#3 a2] d3 ~", // 80
  "d4 [d3 e3] [f#3@2 bb3@4 a3 g3]@2",
  "[a3@2 c4@4 bb3 a3]@2 g3 ~",
  "[~ d3] [g3 bb3] d4 a3",
  "f3 d3 [bb2 a2] [a2 g#2]",
  "g#2@3 g#2", // 85
  "a2 ~@3",
  "[~ a3] [c4 a3] [d4 d4] [d4 d4]",
  "[d4 c4 d4 e4] [d4 e4 d4 c4] [b3 a3 b3 c4] [b3 c4 b3 a3]",
  "[g3 g3] [bb3 g3] [c4 c3] c4:1.25",
  "[~ bb3 c4 d4] [c4 d4 c4 bb3] [a3 g3 a3 bb3] [a3 bb3 a3 g3]", // 90
  "[f3 f3] [a3 f3] [b2 b3] [d4 b3]",
  "[g3 g3] [~ bb3] [a3 d3] [f#3 a3]",
  "[d4@2 d4 c#4] [d4 b3] [g#3@3 g#3]@2",
  "a3 a2",
  // last bar of B, then da capo
  "d3 ~@3", // 95
]
const bassFine = "g3:3 ~@3"

// ---- Violoncelli e Bassoni ----
const cello = [
  // A: instrumental ritornello
  "[g2 g2] [g2 g2] [g2 g2] [g2 g2]",
  "[g2 g2] [g2 g2] [g2 g2] [g2 g2]",
  "[g2 g2] [g2 g2] [g2 g2] [g2 g2]",
  "[g2 g2] [g2 g2] [g2 g2] [g2 g2]",
  "[g2 g2] [g2 g2] [g2 g2] [g2 g2]", // 5
  "[g2 g2] [g2 g2] [g2 g2] [g2 g2]",
  "[g2 g2] [g2 g2] [g2 g2] [g2 g2]",
  "[g2 g2] [g2 g2] [g2 g2] [g2 g2]",
  "[g2 g2] [g2 g2] [g2 g2] [g2 g2]",
  "[d3 d3] [d3 d3] [d3 d3] [d3 d3]", // 10
  "[d2 d2] [d2 d2] [d2 d2] [d2 d2]",
  "[g2 g2] [g2 g2] [g2 g2] [g2 g2]",
  "[c3 c3] [c3 c3] [c3 c3] [c3 c3]",
  "[f2 f2] [f2 f2] [f2 f2] [f2 f2]",
  "[bb2 bb2] [bb2 bb2] [bb2 bb2] [bb2 bb2]", // 15
  "[e2 e2] [e2 e2] [eb2 eb2] [eb2 eb2]",
  "[d2 d2] [d2 d2] [c#2 c#2] [c#2 c#2]",
  "[d2 d2] [d2 d2] [d2 d2] [d2 d2]",
  // A: chorus enters, "Herr, unser Herrscher"
  "[g2 g2] [g2 g2] [g2 g2] [g2 g2]",
  "[g2 g2] [g2 g2] [g2 g2] [g2 g2]", // 20
  "[g2 g2] [g2 g2] [g2 g2] [g2 g2]",
  "[g2 g2] [g2 g2] [g2 g2] [g2 g2]",
  "[g2 g2] [g2 g2] [g2 g2] [g2 g2]",
  "[g2 g2] [g2 g2] [g2 g2] [g2 g2]",
  "[g2 g2] [g2 g2] [g2 g2] [g2 g2]", // 25
  "[g2 g2] [g2 g2] [g2 g2] [g2 g2]",
  "[g2 g2] [g2 g2] [g2 g2] [g2 g2]",
  "[g2 g2] [g2 g2] [g2 g2] [g2 g2]",
  "[g2 g2] [g2 g2] [g2 g2] [g2 g2]",
  "[g2 g2] [g2 g2] [g2 g2] [g2 g2]", // 30
  "[d2 d2] [d2 d2] [d2 d2] [d2 d2]",
  "[d2 d2] [d2 d2] [d2 d2] [d2 d2]",
  "[d2 c2 d2 eb2] [d2 c2 d2 eb2] [d2 c2 d2 eb2] [d2 c2 d2 eb2]",
  "[d2 c2 d2 eb2] [d2 c2 d2 eb2] [d2 c2 d2 e2] [f#2 e2 f#2 d2]",
  "[g2 f#2 g2 a2] [g2 f#2 g2 a2] [g2 f#2 g2 a2] [g2 f#2 g2 a2]", // 35
  "[g2 f#2 g2 a2] [g2 f#2 g2 a2] [g2 f#2 g2 a2] [b2 a2 b2 g2]",
  "[c3 c3] [c3 c3] [f2 f2] [f2 f2]",
  "[bb2 bb2] [bb2 bb2] [eb2 eb2] [eb2 eb2]",
  "[a2 a2] [a2 a2] [d2 d2] [d2 d2]",
  "[g2 g2] [g2 g2] [g2 g2] [g2 g2]", // 40
  "[g2 g2] [g2 g2] [g2 g2] [g2 g2]",
  "[g2 g2] [g2 g2] [g2 g2] [g2 g2]",
  "[g2 g2] [g2 g2] [g2 g2] [g2 g2]",
  "[g2 g2] [g2 g2] [g2 g2] [g2 g2]",
  "[g2 g2] [g2 g2] [g2 g2] [g2 g2]", // 45
  "[g2 g2] [g2 g2] [g2 g2] [g2 g2]",
  "[g2 g2] [g2 g2] [g2 g2] [g2 g2]",
  "[g2 g2] [g2 g2] [g2 g2] [g2 g2]",
  "[d3 d3] [d3 d3] [d3 d3] [d3 d3]",
  "[d2 d2] [d2 d2] [d2 d2] [d2 d2]", // 50
  "[g2 g2] [g2 g2] [g2 g2] [g2 g2]",
  "[c3 c3] [c3 c3] [c3 c3] [c3 c3]",
  "[f2 f2] [f2 f2] [f2 f2] [f2 f2]",
  "[bb2 bb2] [bb2 bb2] [bb2 bb2] [bb2 bb2]",
  "[e2 e2] [e2 e2] [eb2 eb2] [eb2 eb2]", // 55
  "[d2 d2] [d2 d2] [c#2 c#2] [c#2 c#2]",
  "[d2 d2] [d2 d2] [d2 d2] [d2 d2]",
  // bar 58: Fine (2nd time) / B section begins on beat 3
  "g2 ~ [eb2 d2 eb2 f2] [eb2 d2 eb2 f2]",
  "[eb2 d2 eb2 f2] [eb2 d2 eb2 f2] [eb2 d2 eb2 f2] [eb2 d2 eb2 f2]",
  "[eb2 d2 eb2 f2] [eb2 d2 eb2 f2] [e2 d2 e2 f2] [e2 d2 e2 g2]", // 60
  "[c3 bb2 c3 db3] [c3 bb2 c3 db3] [c3 bb2 c3 db3] [c3 bb2 c3 db3]",
  "[c3 bb2 c3 db3] [c3 bb2 ab2 g2] [f2 e2 f2 g2] [f2 e2 f2 g2]",
  "[f2 e2 f2 g2] [f2 e2 f2 g2] [f2 e2 f2 g2] [f2 e2 f2 g2]",
  "[f2 e2 f2 g2] [f2 e2 f2 g2] [f#2 e2 f#2 g2] [f#2 e2 f#2 a2]",
  "[d3 c3 d3 eb3] [d3 c3 d3 eb3] [d3 c3 d3 eb3] [d3 c3 d3 eb3]", // 65
  "[d3 c3 d3 eb3] [d3 c3 bb2 a2] [g2 g2] [g2 g2]",
  "[g2 g2] [g2 g2] [g2 g2] [g2 g2]",
  "[g2 g2] [g2 g2] [g2 g2] [g2 g2]",
  "[g2 g2] [g2 g2] [g2 g2] [g2 g2]",
  "[f2 f2] [d2 d2] [g2 g2] [a2 a2]", // 70
  "[d2 d2] [d2 d2] [d2 d2] [d2 d2]",
  "[d2 d2] [d2 d2] [d2 d2] [d2 d2]",
  "[d2 d2] [d2 d2] [d2 d2] [d2 d2]",
  "[d2 d2] [d2 d2] [d2 d2] [d2 d2]",
  "[d2 d2] [d2 d2] [d2 d2] [d2 d2]", // 75
  "[d2 d2] [d2 d2] [d2 d2] [d2 d2]",
  "[d2 d2] [d2 d2] [d2 d2] [d2 d2]",
  "[d2 d2] [d2 d2] [a2 g#2 a2 b2] [a2 g#2 a2 b2]",
  "[a2 g#2 a2 b2] [a2 g#2 a2 b2] [a2 g#2 a2 b2] [a2 g#2 a2 b2]",
  "[a2 g2 a2 b2] [c#3 a2] [d3 c#3 d3 e3] [d3 c#3 d3 e3]", // 80
  "[d3 c#3 d3 e3] [d3 c#3 d3 e3] [d3 c#3 d3 e3] [d3 c#3 d3 e3]",
  "[d3 c3 d3 eb3] [d3 c3 bb2 a2] [g2 g2] [g2 g2]",
  "[g2 g2] [g2 g2] [f2 f2] [f2 f2]",
  "[bb2 bb2] [bb2 bb2] [a2 a2] [a2 a2]",
  "[g#2 g#2] [g#2 g#2] [g#2 g#2] [g#2 g#2]", // 85
  "[a2 a2] [a2 a2] [a2 a2] [a2 a2]",
  "[a2 a2] [a2 a2] [d3 d3] [d3 d3]",
  "[d3 d3] [d3 d3] [g2 g2] [g2 g2]",
  "[g2 g2] [g2 g2] [c3 c3] [c3 c3]",
  "[c3 c3] [c3 c3] [f3 f3] [f3 f3]", // 90
  "[f3 f3] [f3 f3] [b2 b2] [b2 b2]",
  "[bb2 bb2] [bb2 bb2] [a2 a2] [a2 a2]",
  "[g#2 g#2] [g#2 g#2] [g#2 g#2] [g#2 g#2]",
  "[a2 a2] [a2 a2] [a2 a2] [a2 a2]",
  // last bar of B, then da capo
  "d2 ~@3", // 95
]
const celloFine = "g2:3 ~@3"

// ---- Organo e Violone (doubles the cellos except bars 1-32, 40-50 and 66-69) ----
const organ = [
  // A: instrumental ritornello
  "g2 ~ g2 ~",
  "g2 ~ g2 ~",
  "g2 ~ g2 ~",
  "g2 ~ g2 ~",
  "g2 ~ g2 ~", // 5
  "g2 ~ g2 ~",
  "g2 ~ g2 ~",
  "g2 ~ g2 ~",
  "g2 ~ g2 ~",
  "d3 ~ d3 ~", // 10
  "d2 ~ d2 ~",
  "g2 ~ g2 ~",
  "c3 ~ c3 ~",
  "f2 ~ f2 ~",
  "bb2 ~ bb2 ~", // 15
  "e2 ~ eb2 ~",
  "d2 ~ c#2 ~",
  "d2 ~ d2 ~",
  // A: chorus enters, "Herr, unser Herrscher"
  "g2 ~ g2 ~",
  "g2 ~ g2 ~", // 20
  "g2 ~ g2 ~",
  "g2 ~ g2 ~",
  "g2 ~ g2 ~",
  "g2 ~ g2 ~",
  "g2 ~ g2 ~", // 25
  "g2 ~ g2 ~",
  "g2 ~ g2 ~",
  "g2 ~ g2 ~",
  "g2 ~ g2 ~",
  "g2 ~ g2 ~", // 30
  "d2 ~ d2 ~",
  "d2 ~ d2 [d2 d2]",
  "[d2 c2 d2 eb2] [d2 c2 d2 eb2] [d2 c2 d2 eb2] [d2 c2 d2 eb2]",
  "[d2 c2 d2 eb2] [d2 c2 d2 eb2] [d2 c2 d2 e2] [f#2 e2 f#2 d2]",
  "[g2 f#2 g2 a2] [g2 f#2 g2 a2] [g2 f#2 g2 a2] [g2 f#2 g2 a2]", // 35
  "[g2 f#2 g2 a2] [g2 f#2 g2 a2] [g2 f#2 g2 a2] [b2 a2 b2 g2]",
  "[c3 c3] [c3 c3] [f2 f2] [f2 f2]",
  "[bb2 bb2] [bb2 bb2] [eb2 eb2] [eb2 eb2]",
  "[a2 a2] [a2 a2] [d2 d2] [d2 d2]",
  "g2 ~ g2 ~", // 40
  "g2 ~ g2 ~",
  "g2 ~ g2 ~",
  "g2 ~ g2 ~",
  "g2 ~ g2 ~",
  "g2 ~ g2 ~", // 45
  "g2 ~ g2 ~",
  "g2 ~ g2 ~",
  "g2 ~ g2 ~",
  "d3 ~ d3 ~",
  "d2 ~ d2 [d2 d2]", // 50
  "[g2 g2] [g2 g2] [g2 g2] [g2 g2]",
  "[c3 c3] [c3 c3] [c3 c3] [c3 c3]",
  "[f2 f2] [f2 f2] [f2 f2] [f2 f2]",
  "[bb2 bb2] [bb2 bb2] [bb2 bb2] [bb2 bb2]",
  "[e2 e2] [e2 e2] [eb2 eb2] [eb2 eb2]", // 55
  "[d2 d2] [d2 d2] [c#2 c#2] [c#2 c#2]",
  "[d2 d2] [d2 d2] [d2 d2] [d2 d2]",
  // bar 58: Fine (2nd time) / B section begins on beat 3
  "g2 ~ [eb2 d2 eb2 f2] [eb2 d2 eb2 f2]",
  "[eb2 d2 eb2 f2] [eb2 d2 eb2 f2] [eb2 d2 eb2 f2] [eb2 d2 eb2 f2]",
  "[eb2 d2 eb2 f2] [eb2 d2 eb2 f2] [e2 d2 e2 f2] [e2 d2 e2 g2]", // 60
  "[c3 bb2 c3 db3] [c3 bb2 c3 db3] [c3 bb2 c3 db3] [c3 bb2 c3 db3]",
  "[c3 bb2 c3 db3] [c3 bb2 ab2 g2] [f2 e2 f2 g2] [f2 e2 f2 g2]",
  "[f2 e2 f2 g2] [f2 e2 f2 g2] [f2 e2 f2 g2] [f2 e2 f2 g2]",
  "[f2 e2 f2 g2] [f2 e2 f2 g2] [f#2 e2 f#2 g2] [f#2 e2 f#2 a2]",
  "[d3 c3 d3 eb3] [d3 c3 d3 eb3] [d3 c3 d3 eb3] [d3 c3 d3 eb3]", // 65
  "[d3 c3 d3 eb3] [d3 c3 bb2 a2] g2 ~",
  "g2 ~ g2 ~",
  "g2 ~ g2 ~",
  "g2 ~ g2 [~ g2]",
  "[f2 f2] [d2 d2] [g2 g2] [a2 a2]", // 70
  "[d2 d2] [d2 d2] [d2 d2] [d2 d2]",
  "[d2 d2] [d2 d2] [d2 d2] [d2 d2]",
  "[d2 d2] [d2 d2] [d2 d2] [d2 d2]",
  "[d2 d2] [d2 d2] [d2 d2] [d2 d2]",
  "[d2 d2] [d2 d2] [d2 d2] [d2 d2]", // 75
  "[d2 d2] [d2 d2] [d2 d2] [d2 d2]",
  "[d2 d2] [d2 d2] [d2 d2] [d2 d2]",
  "[d2 d2] [d2 d2] [a2 g#2 a2 b2] [a2 g#2 a2 b2]",
  "[a2 g#2 a2 b2] [a2 g#2 a2 b2] [a2 g#2 a2 b2] [a2 g#2 a2 b2]",
  "[a2 g2 a2 b2] [c#3 a2] [d3 c#3 d3 e3] [d3 c#3 d3 e3]", // 80
  "[d3 c#3 d3 e3] [d3 c#3 d3 e3] [d3 c#3 d3 e3] [d3 c#3 d3 e3]",
  "[d3 c3 d3 eb3] [d3 c3 bb2 a2] [g2 g2] [g2 g2]",
  "[g2 g2] [g2 g2] [f2 f2] [f2 f2]",
  "[bb2 bb2] [bb2 bb2] [a2 a2] [a2 a2]",
  "[g#2 g#2] [g#2 g#2] [g#2 g#2] [g#2 g#2]", // 85
  "[a2 a2] [a2 a2] [a2 a2] [a2 a2]",
  "[a2 a2] [a2 a2] [d3 d3] [d3 d3]",
  "[d3 d3] [d3 d3] [g2 g2] [g2 g2]",
  "[g2 g2] [g2 g2] [c3 c3] [c3 c3]",
  "[c3 c3] [c3 c3] [f3 f3] [f3 f3]", // 90
  "[f3 f3] [f3 f3] [b2 b2] [b2 b2]",
  "[bb2 bb2] [bb2 bb2] [a2 a2] [a2 a2]",
  "[g#2 g#2] [g#2 g#2] [g#2 g#2] [g#2 g#2]",
  "[a2 a2] [a2 a2] [a2 a2] [a2 a2]",
  // last bar of B, then da capo
  "d2 ~@3", // 95
]
const organFine = "g2:3 ~@3"

// ---- Dynamics: [bar, beat, level], from the score unless marked (ed.) ----
const F = 1, P = 0.6
const windDyn   = [[1,1,F], [78,4,P], [85,1,F]]
const stringDyn = [[1,1,F], [58,3,P], [70,1,F], [78,4,P], [86,2,F]]
const choirDyn  = [[1,1,F], [67,1.5,P], [69,4.5,F], [83,1.5,P], [87,1,F]] // f at 69 (ed.)
const bassDyn   = [[1,1,F], [58,3,P], [69,4.5,F], [78,3,P], [86,2,F]]     // f at 86 (ed.)

// ---- Form: 1-95, da capo 1-57, bar 58 with fermata, one bar of silence ----
const form = (bars, last) => {
  const all = [...bars, ...bars.slice(0, 57), last, silence]
  return cat(...all.slice(START - 1), ...all.slice(0, START - 1))
}

// one gain value per eighth note
const dynamics = (marks) => {
  const bars = Array.from({ length: 95 }, (_, b) =>
    sequence(...Array.from({ length: 8 }, (_, i) =>
      marks.filter(([bar, beat]) => bar * 4 + beat - 1 <= (b + 1) * 4 + i / 2).pop()[2])))
  return form(bars, pure(F))
}

const part = (bars, last, dyn, level, position) =>
  form(bars, last).as(['note', 'clip'])
    .gain(dynamics(dyn)).postgain(level).pan(position)
    .room(0.5).roomsize(5)

// ---- Orchestra and choir. Prefix a label with _ to mute it, e.g. _organ: ----
flauto1:  part(winds1, winds1Fine, windDyn, 0.40, 0.40).s('gm_flute')
oboe1:    part(winds1, winds1Fine, windDyn, 0.40, 0.45).s('gm_oboe')
flauto2:  part(flute2, flute2Fine, windDyn, 0.40, 0.60).s('gm_flute')
oboeII:   part(oboe2, oboe2Fine, windDyn, 0.40, 0.55).s('gm_oboe')

violino1: part(violin1, violin1Fine, stringDyn, 0.32, 0.25).s('gm_violin')
violino2: part(violin2, violin2Fine, stringDyn, 0.32, 0.38).s('gm_violin')
violaP:   part(viola, violaFine, stringDyn, 0.32, 0.62).s('gm_viola')

sopranoP: part(soprano, sopranoFine, choirDyn, 0.55, 0.35).s('gm_choir_aahs')
altoP:    part(alto, altoFine, choirDyn, 0.55, 0.45).s('gm_choir_aahs')
tenorP:   part(tenor, tenorFine, choirDyn, 0.55, 0.55).s('gm_choir_aahs')
bassP:    part(bass, bassFine, choirDyn, 0.55, 0.65).s('gm_choir_aahs')

celloP:   part(cello, celloFine, bassDyn, 0.40, 0.60).s('gm_cello')
bassoon:  part(cello, celloFine, bassDyn, 0.25, 0.58).s('gm_bassoon')
organP:   part(organ, organFine, bassDyn, 0.25, 0.50).s('gm_church_organ')
violone:  part(organ, organFine, bassDyn, 0.40, 0.70).sub(note(12)).s('gm_contrabass') // sounds 8ve lower
