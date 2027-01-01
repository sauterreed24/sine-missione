# How the sound is made

Nothing here runs in the game. These scripts write the files in `assets/audio` and `src/sounds.js`.

| File | What it does |
| --- | --- |
| `index.py` | Lists every note recording in the orchestra library: instrument, pitch, loudness, start |
| `kit.py` | The sampler and the mixing desk: picks recordings for each note, humanises timing, places players in a hall, balances sections, masters |
| `score.py` | The score. `python3 score.py harena out` writes one piece |
| `sfx.py` | The effects. `make <group> <work>` builds takes, `pack` joins them into two sheets and writes the table in `src/sounds.js` |

They need Python 3 with numpy and scipy, `ffmpeg`, and the recordings named in `CREDITS.md`. Folders come from the environment:

| Variable | Folder or file |
| --- | --- |
| `LIB` | Holds `vsco-2-ce` and `vcsl` |
| `IDX` | The list written by `index.py` |
| `CHO` | Choir notes, `A2.mp3` to `C5.mp3` |
| `SHO` | Short shouts of single men, used for the ranks shouting in the battle music |
| `REC` | The effect recordings |

## Pieces

| Piece | Where it plays |
| --- | --- |
| `sine` | Title |
| `ludus`, `via` | School, map |
| `harena`, `ferrum` | Fights, by city |
| `imperator` | Rome, and before a champion walks in |
| `oceanus`, `celadus`, `invictus`, `epona`, `mordax`, `ferox`, `mavortius`, `ptolemaeus`, `euxenius`, `priscus`, `verus` | One theme for each champion, in three layers |
| `rivalis`, `audax` | The strong man of each city: a slow heavy theme and a quick one. The game plays it in a different key for each man |
| `minae` | The face-off, while the two men talk. The game plays it in the key of the fight that follows |
| `caligo` | The face-off with a champion or a legend: low brass and big drums coming out of a fog |
| `murus` | The legend who fights behind a wall of guards |
| `spartacus`, `commodus`, `crixus`, `flamma`, `nemesis` | The legends. Nemesis covers the night bouts of the others |
| `bestiae` | Animal hunts |
| `judicium` | The verdict |
| `pompa`, `signum`, `mors`, `victoria`, `clades`, `libertas` | Entrance, first blow, killing blow, win, loss, the wooden sword |

The sheet `men.mp3` holds five more men's voices (numbered 1 to 5) and a few words of Latin (`vow6`). `sfx.py make men` builds it. `sfx.py make men2` builds two more (6 and 7) in `men2.mp3`, kept apart because their licence is different. The kinds: `hah` a short breath on a quick cut, `grunt`, `yell` on a heavy blow, `strain` in a blade lock, `wind` when kicked in the belly, `hurt`, `roar`, `cry` a champion's own battle cry (`src/voices.js` says whose take is whose), `die`, `laugh`; `pant` is shared. Each voice is one man: whole takes, at the pitch he made them, evened in loudness. Do not mix two men in one voice, and do not shift one by more than a few hundredths: both sound false at once.

Fight pieces come in three layers (`-a`, `-b`, `-c`) that start together. The game fades the upper two in as the fight heats up. Loops carry a quarter of a second of themselves at both ends, so the padding MP3 adds never reaches the loop point.

## The spoken lines

`speech.mjs` writes down who says what, and how: talking, threatening, snarling, in pain, hard, shouting or roaring. `speech.py` records it. Its first lines explain each step and which models it needs.

```bash
node tools/audio/speech.mjs > lines.json
```

```bash
python3 tools/audio/speech.py lines.json models work assets/audio/say 0/3
```

`0/3` is the first of three parts, so three can run side by side. Finished lines stay in `work`, so a run that stops picks up where it was, and changing one man's voice or one line only records that again.
