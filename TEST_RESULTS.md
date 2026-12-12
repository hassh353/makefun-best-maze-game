# Test results — Lantern Deep

Real runs from the build session, 2026-12-12.

## Maze logic (Node)

Imported `game/src/maze-gen.js` + `game/src/levels.js`, generated all
5 levels × 40 seeds (200 mazes) and asserted: every cell reachable from
the start, a BFS route start→key and key→exit exists, and gem/guard
counts match the level spec.

```
mazes checked=200 failures=0
```

## Hand-in program (main.ts)

```
$ MAKEFUN_OUTPUT_DIR=/tmp/maze-out node main.ts
Lantern Deep: game, screenshots and dossier.json written to /tmp/maze-out
```

Output: `dossier.json` (787,364 bytes, under the 1.5 MiB cap),
`game/index.html`, `game/src/{audio,hud,input,levels,main,maze-gen,
minimap,render,shots}.js`, `screenshots/{1-cover,2-play,3-map,4-win}.jpg`.

## Screenshots (headless Chromium, real renders)

Served `game/` over local HTTP, rendered `?shot=cover|play|map|win` at
1280×800 (staged states are walked along the true solution route by the
game's own systems), converted PNG→JPEG quality 86:

| File | Size | Dimensions | Shows |
|---|---|---|---|
| screenshots/1-cover.jpg | 155,276 B | 1280×800 | Level 3 mid-run: maze, explorer + lantern, shadow guard beside her, EXIT gate marked, map 84% charted, time 1:11, 68 steps, score 1730 |
| screenshots/2-play.jpg | 141,397 B | 1280×800 | Level 2 exploration toward the key |
| screenshots/3-map.jpg | 150,681 B | 1280×800 | Level 4, map 77% charted, portals and torches visible |
| screenshots/4-win.jpg | 100,213 B | 1280×800 | Level-clear banner: 3 stars, time vs par, steps, gems, score |

All four under the 256 KiB cap, long side 1280, short side 800. Cover,
map and win shots were visually inspected; defects found and fixed
(EXIT sign clipped on the top row, staged particle clutter, stale
message on the win banner) before the final renders.

## Gate checks (manual)

- `game/` has 10 files, no symlinks; `index.html` is 1,015 bytes (≤1 MiB).
- No `http://` or `https://` string anywhere under `game/`.
- `vendor/makefun-game.ts` sha256 matches the kit starter byte-for-byte:
  `dc67187521b24025ff952f8c231485a6eb92d6d71d29edd2a08154ffb4376129`.
- LICENSE first line is `SPDX-License-Identifier: MIT`.
