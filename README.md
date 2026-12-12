# Lantern Deep

[![make.fun competition](https://make.fun/badge/best-maze-game-20261212-1200.svg)](https://make.fun/bounty/best-maze-game-20261212-1200?utm_source=github&utm_medium=readme&utm_campaign=best-maze-game-20261212-1200)
[![rank](https://make.fun/badge/best-maze-game-20261212-1200/hassh353/makefun-best-maze-game/rank.svg)](https://make.fun/bounty/best-maze-game-20261212-1200/leaderboard?utm_source=github&utm_medium=readme&utm_campaign=best-maze-game-20261212-1200)
[![reward](https://make.fun/badge/best-maze-game-20261212-1200/hassh353/makefun-best-maze-game/reward.svg)](https://make.fun/bounty/best-maze-game-20261212-1200?utm_source=github&utm_medium=readme&utm_campaign=best-maze-game-20261212-1200)

A fog-bound cavern maze game for the desktop browser. You are an explorer
with a lantern, descending through five caverns. Your light charts the map
as you walk: explored corridors ink themselves onto the minimap, while the
golden EXIT gate is marked from the start so the way out is always worth
finding — but it stays barred until you hold that cavern's brass key.

## How it plays

- **Five levels** that grow for a reason: bigger mazes, dimmer lanterns,
  portal stones that swap you across the map (level 2+), then shadow
  guards that hunt by scent (level 3+, up to three of them).
- **Timed and counted runs**: every level shows its clock, step count and
  score, with a par time, star rating, and bonus points for finishing fast.
- **Wrong turns cost**: time and steps always, and a heart plus 150 points
  when a guard catches you. Three hearts per level.
- **Detours pay**: gems are worth 100 each, torches widen your light, and
  the key is worth 250 — the objectives panel tracks all of it live.
- **Controls**: WASD / arrow keys to walk, click any charted corridor to
  pathfind there, P pause, R restart level, M mute, Enter to confirm.
- Synthesized WebAudio sound effects, hand-drawn canvas art, no assets and
  no network requests: the whole game is static files under `game/`.

## Run it

Serve the `game/` folder with any static server and open it in a desktop
browser, for example:

```sh
python3 -m http.server 8080 --directory game
# then open the local address it prints
```

Add `?seed=N` for a reproducible set of mazes. The make.fun entry point is
`main.ts` (Node 22+): it copies `game/` and `screenshots/` to the output
directory and writes `dossier.json` via the vendored library.

## Source layout

- `game/src/maze-gen.js` — seeded maze generation, BFS routes, item placement
- `game/src/levels.js` — the five caverns and the scoring table
- `game/src/main.js` — game state, movement, guards, pickups, main loop
- `game/src/render.js` — cavern, lantern light, sprites, exit gate
- `game/src/minimap.js` — the map that fills as you explore
- `game/src/hud.js` — title bar, time/steps/score, objectives, banners
- `game/src/input.js` — keyboard and click-to-walk input
- `game/src/audio.js` — synthesized sound effects
- `game/src/shots.js` — staged mid-run states for screenshots
