# How the scanned graphics are made

Run these from this folder with Python (numpy, scipy, Pillow). Put the downloads named in `CREDITS.md` in `sources/`.

| Script | Makes |
| --- | --- |
| `sculpt.py`, then `run1.py` | Muscle relief, sculpted over the body mesh |
| `lps.py`, `face.py` | Fine facial relief from the head scan, laid onto this face |
| `skin.py` | `skinA–D.webp`, `skinN.jpg`, `faceN.jpg`, `poreN.jpg` |
| `facehair.py`, `strands.py` | Brows and lashes, hair strands |
| `bake_fur.py` | `fur.webp`: the strands of the animals' coats, drawn by the script itself |
| `mats.py <in> <out>` | `m0–m7.jpg`: sand, grit, metal, leather, linen, wood, stone, plaster |

`body.py` reads the packed body, `prev.py` draws previews.
