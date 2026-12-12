// Screenshot staging: ?shot=cover|play|map|win builds a real mid-run state
// with the game's own systems — the explorer is walked along the true
// solution route, the map fills exactly as it would in play, gems on the
// way are collected, and the clock, steps and score are the run's own.
import { findPath, cellKey } from "./maze-gen.js";

export function stageShot(game, kind, helpers) {
  const { revealAround, collectAt } = helpers;
  const routeToKey = findPath(game.maze, game.items.start.x, game.items.start.y,
    game.items.key.x, game.items.key.y) || [];
  const routeToExit = findPath(game.maze, game.items.key.x, game.items.key.y,
    game.items.exit.x, game.items.exit.y) || [];

  const walk = (route, fraction) => {
    const upto = Math.max(1, Math.floor(route.length * fraction));
    for (let i = 0; i < upto; i++) {
      const cell = route[i];
      game.player.cell = { ...cell };
      game.player.pos = { ...cell };
      game.steps++;
      revealAround(cell.x, cell.y);
      collectAt(cell.x, cell.y, true);
    }
    return upto;
  };

  if (kind === "play") {
    walk(routeToKey, 0.55);
    game.elapsed = 34;
    game.message = "The brass key glints somewhere ahead…";
  } else if (kind === "map") {
    walk(routeToKey, 1);
    walk(routeToExit, 0.3);
    game.elapsed = 88;
    game.message = "Map charted — the golden gate is near!";
  } else if (kind === "win") {
    walk(routeToKey, 1);
    walk(routeToExit, 1);
    game.elapsed = 96;
    game.message = "";
    helpers.finishLevel(true);
  } else {
    // Cover: deep into the level, key in hand, map well filled, guards near.
    walk(routeToKey, 1);
    walk(routeToExit, 0.62);
    game.elapsed = 71;
    game.message = "Key in hand — run for the golden EXIT gate!";
  }
  game.player.moving = false;
  game.path = [];
  game.pathTarget = null;
  // Guards stand where a hunter would be: a few cells behind the explorer.
  game.guards.forEach((guard, i) => {
    const back = routeToExit[Math.max(0, Math.floor(routeToExit.length * 0.62) - 4 - i * 3)]
      || routeToKey[Math.max(0, routeToKey.length - 5 - i * 3)];
    if (back) {
      guard.cell = { ...back };
      guard.pos = { ...back };
      guard.hunting = true;
      game.explored.add(cellKey(back.x, back.y));
    }
  });
  game.particles = [];
  game.floaters = [];
  if (kind !== "win") game.state = "playing";
  game.messageUntil = performance.now() + 60000;
}
