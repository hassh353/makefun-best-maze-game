// Lantern Deep — game state and the main loop.
//
// You are an explorer with a lantern in five fog-bound cavern mazes. The
// map charts itself as your light touches new corridors. Each cavern hides
// one brass key; the golden EXIT gate stays barred until you hold it.
// Gems reward detours, portal stones swap you across the map, torches widen
// your light, and from level 3 shadow guards hunt you by scent — a wrong
// turn costs time and steps, and getting caught costs a heart and points.
import { LEVELS, SCORE } from "./levels.js";
import { makeRng, generateMaze, placeItems, findPath, neighbours, cellKey } from "./maze-gen.js";
import { drawScene, boardGeometry, STAGE } from "./render.js";
import { attachInput } from "./input.js";
import { sfx, setMuted, isMuted } from "./audio.js";
import { stageShot } from "./shots.js";

const canvas = document.getElementById("game");
const ctx = canvas.getContext("2d");
const status = document.getElementById("status");
const params = new URLSearchParams(location.search);
const baseSeed = Number(params.get("seed") || 20261212);

const game = {
  state: "title",
  levelIndex: 0,
  maze: null,
  items: null,
  explored: new Set(),
  player: { cell: { x: 0, y: 0 }, pos: { x: 0, y: 0 }, moving: false, facing: 1 },
  guards: [],
  path: [],
  pathTarget: null,
  hasKey: false,
  gateOpen: false,
  hearts: 3,
  score: 0,
  steps: 0,
  elapsed: 0,
  totalTime: 0,
  totalSteps: 0,
  lightRadius: 4,
  invulnerable: 0,
  portalCooldown: 0,
  particles: [],
  floaters: [],
  message: "",
  messageUntil: 0,
  lastStars: 0,
  scoreAtLevelStart: 0,
};

function say(text, seconds) {
  game.message = text;
  game.messageUntil = performance.now() + (seconds || 3.2) * 1000;
  status.textContent = text;
}

function revealAround(cx, cy) {
  const r = Math.ceil(game.lightRadius);
  for (let y = cy - r; y <= cy + r; y++)
    for (let x = cx - r; x <= cx + r; x++) {
      if (x < 0 || y < 0 || x >= game.maze.cols || y >= game.maze.rows) continue;
      if (Math.hypot(x - cx, y - cy) <= game.lightRadius)
        game.explored.add(cellKey(x, y));
    }
}

function burst(cell, colour, count) {
  const geo = boardGeometry(game);
  const x = geo.ox + (cell.x + 0.5) * geo.size;
  const y = geo.oy + (cell.y + 0.5) * geo.size;
  for (let i = 0; i < (count || 16); i++) {
    const angle = Math.random() * Math.PI * 2;
    const speed = 30 + Math.random() * 90;
    game.particles.push({
      x, y, vx: Math.cos(angle) * speed, vy: Math.sin(angle) * speed - 30,
      r: 2 + Math.random() * 3, colour, life: 0.7, maxLife: 0.7,
    });
  }
}

function floater(cell, text, colour) {
  game.floaters.push({ x: cell.x, y: cell.y, text, colour, rise: 0 });
}

function startLevel(index, keepScore) {
  const spec = LEVELS[index];
  game.levelIndex = index;
  const rng = makeRng(baseSeed + index * 7919);
  game.maze = generateMaze(spec.cols, spec.rows, rng);
  game.items = placeItems(game.maze, spec, rng);
  game.explored = new Set();
  game.player = {
    cell: { ...game.items.start }, pos: { ...game.items.start },
    moving: false, facing: 1,
  };
  game.guards = game.items.guardHomes.map((home, i) => ({
    cell: { ...home }, pos: { ...home }, path: [], moveTimer: i * 0.4,
    hunting: false, facing: -1, phase: i * 2.1,
  }));
  game.path = [];
  game.pathTarget = null;
  game.hasKey = false;
  game.gateOpen = false;
  game.hearts = 3;
  game.steps = 0;
  game.elapsed = 0;
  game.lightRadius = spec.light;
  game.invulnerable = 0;
  game.portalCooldown = 0;
  game.particles = [];
  game.floaters = [];
  if (!keepScore) { game.score = 0; game.totalTime = 0; game.totalSteps = 0; }
  game.scoreAtLevelStart = game.score;
  revealAround(game.player.cell.x, game.player.cell.y);
  game.state = "playing";
  say("Level " + (index + 1) + ": " + spec.name + " — find the brass key!");
}

function collectAt(x, y, silent) {
  for (const gem of game.items.gems) {
    if (!gem.taken && gem.x === x && gem.y === y) {
      gem.taken = true;
      game.score += SCORE.gem;
      floater({ x, y }, "+" + SCORE.gem, "#7df0ff");
      burst({ x, y }, "#57e6ff", 12);
      if (!silent) sfx.gem();
    }
  }
  for (const torch of game.items.torches) {
    if (!torch.taken && torch.x === x && torch.y === y) {
      torch.taken = true;
      game.lightRadius = Math.min(6.2, game.lightRadius + 0.9);
      game.score += SCORE.torch;
      floater({ x, y }, "LIGHT UP!", "#ffb84d");
      revealAround(x, y);
      if (!silent) { sfx.torch(); say("Torch taken — your lantern light widens."); }
    }
  }
  if (!game.hasKey && game.items.key.x === x && game.items.key.y === y) {
    game.hasKey = true;
    game.gateOpen = true;
    game.score += SCORE.key;
    floater({ x, y }, "KEY! +" + SCORE.key, "#ffcf4d");
    burst({ x, y }, "#ffcf4d", 26);
    if (!silent) {
      sfx.key();
      setTimeout(() => sfx.gate(), 220);
      say("Brass key taken — the golden EXIT gate grinds open!");
    }
  }
}

function finishLevel(staged) {
  const spec = LEVELS[game.levelIndex];
  const underPar = Math.max(0, Math.round(spec.par - game.elapsed));
  game.score += SCORE.finishBase + underPar * SCORE.perSecondUnderPar;
  game.lastStars = game.elapsed <= spec.par ? 3
    : game.elapsed <= spec.par * 1.6 ? 2 : 1;
  game.totalTime += game.elapsed;
  game.totalSteps += game.steps;
  game.state = "levelWon";
  burst(game.items.exit, "#ffc93c", 42);
  if (!staged) sfx.win();
  status.textContent = "Level cleared. Score " + game.score;
}

function tryStep(dir) {
  if (game.state !== "playing" || game.player.moving) return false;
  const { cell } = game.player;
  const wallIndex = dir.dy === -1 ? 0 : dir.dx === 1 ? 1 : dir.dy === 1 ? 2 : 3;
  if (game.maze.at(cell.x, cell.y).walls[wallIndex]) {
    sfx.bump();
    return false;
  }
  const next = { x: cell.x + dir.dx, y: cell.y + dir.dy };
  if (next.x === game.items.exit.x && next.y === game.items.exit.y && !game.hasKey) {
    say("The golden gate is barred — you need the brass key first.");
    sfx.bump();
    return false;
  }
  game.player.from = { ...cell };
  game.player.cell = next;
  game.player.moving = true;
  game.player.moveT = 0;
  if (dir.dx !== 0) game.player.facing = dir.dx;
  game.steps++;
  sfx.step();
  return true;
}

function onArrive() {
  const { x, y } = game.player.cell;
  revealAround(x, y);
  collectAt(x, y, false);
  // Portal stones swap the explorer across the cavern.
  if (game.portalCooldown <= 0 && game.items.portals.length === 2) {
    const [a, b] = game.items.portals;
    const other = (x === a.x && y === a.y) ? b : (x === b.x && y === b.y) ? a : null;
    if (other) {
      burst({ x, y }, "#c792ff", 22);
      game.player.cell = { ...other };
      game.player.pos = { ...other };
      game.path = [];
      game.pathTarget = null;
      game.portalCooldown = 1.2;
      game.score += SCORE.portal;
      floater(other, "PORTAL +" + SCORE.portal, "#c792ff");
      burst(other, "#c792ff", 22);
      revealAround(other.x, other.y);
      collectAt(other.x, other.y, false);
      sfx.portal();
      say("The portal stone swaps you across the cavern.");
      return;
    }
  }
  if (x === game.items.exit.x && y === game.items.exit.y && game.hasKey) {
    finishLevel(false);
  }
}

function caughtByGuard() {
  game.hearts--;
  game.score = Math.max(game.scoreAtLevelStart, game.score + SCORE.caught);
  sfx.caught();
  burst(game.player.cell, "#ff5d7a", 30);
  if (game.hearts <= 0) {
    game.state = "lost";
    sfx.lose();
    status.textContent = "Caught. The shadows win this level.";
    return;
  }
  game.player.cell = { ...game.items.start };
  game.player.pos = { ...game.items.start };
  game.player.moving = false;
  game.path = [];
  game.pathTarget = null;
  game.invulnerable = 2.5;
  revealAround(game.player.cell.x, game.player.cell.y);
  say("Caught! A shadow guard sends you back to the entrance. " +
      game.hearts + (game.hearts === 1 ? " heart" : " hearts") + " left.");
}

function updateGuards(dt) {
  const spec = LEVELS[game.levelIndex];
  for (const guard of game.guards) {
    // Smooth glide toward the guard's current cell.
    const speed = 3.2;
    guard.pos.x += Math.max(-speed * dt, Math.min(speed * dt, guard.cell.x - guard.pos.x));
    guard.pos.y += Math.max(-speed * dt, Math.min(speed * dt, guard.cell.y - guard.pos.y));
    guard.moveTimer -= dt;
    if (guard.moveTimer > 0) continue;
    guard.moveTimer = 1 / Math.max(0.1, spec.guardSpeed * 2.2);
    const scent = findPath(game.maze, guard.cell.x, guard.cell.y,
      game.player.cell.x, game.player.cell.y);
    guard.hunting = !!scent && scent.length <= 9;
    let next = null;
    if (guard.hunting && scent.length) next = scent[0];
    else {
      const options = neighbours(game.maze, guard.cell.x, guard.cell.y);
      if (options.length) next = options[Math.floor(Math.random() * options.length)];
    }
    if (next) {
      if (next.x !== guard.cell.x) guard.facing = Math.sign(next.x - guard.cell.x);
      guard.cell = next;
    }
    if (guard.cell.x === game.player.cell.x && guard.cell.y === game.player.cell.y &&
        game.invulnerable <= 0 && game.state === "playing") {
      caughtByGuard();
    }
  }
}

let heldDirections = () => [];
function update(dt) {
  for (const p of game.particles) {
    p.life -= dt;
    p.x += p.vx * dt; p.y += p.vy * dt; p.vy += 160 * dt;
  }
  game.particles = game.particles.filter((p) => p.life > 0);
  for (const f of game.floaters) f.rise += dt * 42;
  game.floaters = game.floaters.filter((f) => f.rise < 64);
  if (game.state !== "playing") return;

  game.elapsed += dt;
  game.invulnerable = Math.max(0, game.invulnerable - dt);
  game.portalCooldown = Math.max(0, game.portalCooldown - dt);

  if (game.player.moving) {
    game.player.moveT += dt * 6.5;
    const t = Math.min(1, game.player.moveT);
    const ease = t * t * (3 - 2 * t);
    game.player.pos.x = game.player.from.x + (game.player.cell.x - game.player.from.x) * ease;
    game.player.pos.y = game.player.from.y + (game.player.cell.y - game.player.from.y) * ease;
    if (t >= 1) {
      game.player.moving = false;
      game.player.pos = { ...game.player.cell };
      onArrive();
    }
  } else if (game.path.length) {
    const next = game.path[0];
    const dir = { dx: next.x - game.player.cell.x, dy: next.y - game.player.cell.y };
    if (tryStep(dir)) game.path.shift();
    else { game.path = []; game.pathTarget = null; }
    if (!game.path.length) game.pathTarget = null;
  } else {
    const held = heldDirections();
    if (held.length) tryStep(held[held.length - 1]);
  }
  updateGuards(dt);
}

function confirm() {
  if (game.state === "title") startLevel(0, false);
  else if (game.state === "paused") game.state = "playing";
  else if (game.state === "levelWon") {
    if (game.levelIndex + 1 < LEVELS.length) startLevel(game.levelIndex + 1, true);
    else game.state = "campaignWon";
  } else if (game.state === "campaignWon") startLevel(0, false);
  else if (game.state === "lost") {
    game.score = game.scoreAtLevelStart;
    startLevel(game.levelIndex, true);
  }
}

const input = attachInput(canvas, {
  onDirection(dir) {
    if (game.state === "title") { startLevel(0, false); return; }
    game.path = [];
    game.pathTarget = null;
    tryStep(dir);
  },
  onConfirm: confirm,
  onPause() {
    if (game.state === "playing") game.state = "paused";
    else if (game.state === "paused") game.state = "playing";
  },
  onRestart() {
    if (game.state === "playing" || game.state === "paused" || game.state === "lost") {
      game.score = game.scoreAtLevelStart;
      startLevel(game.levelIndex, true);
    }
  },
  onMute() {
    setMuted(!isMuted());
    say(isMuted() ? "Sound muted." : "Sound on.");
  },
  onClick(x, y) {
    if (game.state !== "playing") { confirm(); return; }
    const geo = boardGeometry(game);
    const cx = Math.floor((x - geo.ox) / geo.size);
    const cy = Math.floor((y - geo.oy) / geo.size);
    if (cx < 0 || cy < 0 || cx >= game.maze.cols || cy >= game.maze.rows) return;
    if (!game.explored.has(cellKey(cx, cy))) {
      say("That corridor is still uncharted — walk closer first.");
      return;
    }
    if (cx === game.items.exit.x && cy === game.items.exit.y && !game.hasKey) {
      say("The golden gate is barred — find the brass key first.");
      return;
    }
    const route = findPath(game.maze, game.player.cell.x, game.player.cell.y, cx, cy);
    if (route && route.length) {
      game.path = route;
      game.pathTarget = { x: cx, y: cy };
    }
  },
});
heldDirections = input.heldDirections;

function fitStage() {
  const scale = Math.min(window.innerWidth / STAGE.w, window.innerHeight / STAGE.h);
  canvas.style.width = Math.floor(STAGE.w * scale) + "px";
  canvas.style.height = Math.floor(STAGE.h * scale) + "px";
}
window.addEventListener("resize", fitStage);
fitStage();

// Boot: title over a live level-1 cavern, or a staged screenshot state.
startLevel(0, false);
const shot = params.get("shot");
if (shot) {
  const levelForShot = { cover: 2, play: 1, map: 3, win: 2 }[shot] ?? 0;
  startLevel(levelForShot, false);
  game.score = levelForShot * 640;
  game.scoreAtLevelStart = game.score;
  stageShot(game, shot, { revealAround, collectAt, finishLevel });
} else {
  game.state = "title";
}
canvas.focus();

let last = performance.now();
function frame(now) {
  const dt = Math.min(0.05, (now - last) / 1000);
  last = now;
  update(dt);
  drawScene(ctx, game, now);
  requestAnimationFrame(frame);
}
requestAnimationFrame(frame);
