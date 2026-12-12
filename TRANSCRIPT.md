# Build transcript summary — Lantern Deep

Built in one agent session after the competition opened
(2026-12-12, opening 12:00 UTC). The builder read the kit's
`competition.yaml`, starter `main.ts`/`shots.json`, then wrote the whole
game from scratch: seeded braided-maze generation with BFS pathfinding,
five progressive levels, fog-of-war with a self-charting minimap, brass
key + golden exit gate, gems, portal stones, light-widening torches,
scent-hunting shadow guards, timed/stepped/scored runs with par times
and stars, synthesized WebAudio effects, and hand-drawn canvas art.
Screenshots are real headless-Chromium renders of staged mid-run states
walked along the true solution route. Tests: 200 generated mazes all
solvable, `node main.ts` produced a valid dossier, gate limits checked
manually (see TEST_RESULTS.md).

Note: a second builder was concurrently writing a different maze game
("The Lantern Cartographer") into the same project folder; that entry is
preserved separately under `projects/best-maze-game-cartographer/`, and
this entry was completed in `projects/best-maze-game-lantern-deep/`
before being installed into `projects/best-maze-game/`.
