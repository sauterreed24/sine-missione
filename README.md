# Sine Missione

A gladiator fighting game set in AD 79 to 80. One fighter, eight classes, ten arenas.

Serve this folder over HTTP and open `index.html`:

```bash
python3 -m http.server 8000
```

## Layout

| File | What it does |
| --- | --- |
| `src/main.js` | Career flow, scene changes, HUD, rewards |
| `src/ui.js`, `style.css` | Panels and styling |
| `src/match.js` | One bout: intro, camera, referee, verdict |
| `src/fighter.js`, `src/ai.js`, `src/moves.js` | Combat, opponents, key-pose animation |
| `src/figure.js`, `src/body.js`, `src/gear.js` | Bodies, faces, armour |
| `src/arena.js`, `src/ludus.js`, `src/map.js` | Places |
| `src/physics.js`, `src/fx.js` | Cloth, nets, ragdolls, props, blood, dust |
| `src/audio.js` | All sound, synthesised at run time |
| `src/data.js` | Classes, cities, opponents, history notes. Start here to change content or balance |
| `tools/` | Python scripts that built the body, map and font assets |

## Credits

Body mesh: MakeHuman (CC0). Relief: Terrain Tiles on AWS (SRTM, GMTED2010, ETOPO1). Rivers: Natural Earth (public domain). Text: Alegreya Sans (SIL OFL 1.1). Rendering: three.js (MIT, see `vendor/LICENSE`).
