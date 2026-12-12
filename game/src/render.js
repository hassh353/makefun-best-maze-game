// Rendering the cavern: stone walls with per-cell tint variation, warm
// lantern light falling off into fog, a golden exit gate that can be found
// at a glance, and hand-drawn vector sprites for the explorer, the shadow
// guards, keys, gems, torches and portal stones. No image files anywhere.
import { cellKey } from "./maze-gen.js";
import { drawTopBar, drawSidePanel, drawBanner, formatTime } from "./hud.js";
import { drawMinimap, roundRect } from "./minimap.js";
import { LEVELS } from "./levels.js";

export const STAGE = { w: 1280, h: 800 };
export const BOARD = { x: 24, y: 92, w: 812, h: 684 };

export function boardGeometry(game) {
  const size = Math.min(BOARD.w / game.maze.cols, BOARD.h / game.maze.rows);
  return {
    size,
    ox: BOARD.x + (BOARD.w - size * game.maze.cols) / 2,
    oy: BOARD.y + (BOARD.h - size * game.maze.rows) / 2,
  };
}

function hash(x, y) {
  let n = (x * 374761393 + y * 668265263) ^ 0x5bf03635;
  n = (n ^ (n >> 13)) * 1274126177;
  return ((n ^ (n >> 16)) >>> 0) / 4294967296;
}

function drawBackdrop(ctx) {
  const grad = ctx.createLinearGradient(0, 0, 0, STAGE.h);
  grad.addColorStop(0, "#101736");
  grad.addColorStop(0.55, "#0a1024");
  grad.addColorStop(1, "#060913");
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, STAGE.w, STAGE.h);
  // Distant cavern sparkles, fixed so the scene never shimmers randomly.
  ctx.fillStyle = "rgba(159,216,255,.5)";
  for (let i = 0; i < 70; i++) {
    const x = hash(i, 7) * STAGE.w, y = hash(i, 13) * STAGE.h;
    ctx.globalAlpha = 0.12 + hash(i, 21) * 0.4;
    ctx.fillRect(x, y, 2, 2);
  }
  ctx.globalAlpha = 1;
}

function drawMaze(ctx, game, geo, now) {
  const { maze } = game;
  const s = geo.size;
  // Board frame.
  ctx.fillStyle = "#0d1330";
  roundRect(ctx, BOARD.x - 6, BOARD.y - 6, BOARD.w + 12, BOARD.h + 12, 16);
  ctx.fill();
  ctx.strokeStyle = "rgba(255,196,86,.4)"; ctx.lineWidth = 2; ctx.stroke();

  const px = geo.ox + (game.player.pos.x + 0.5) * s;
  const py = geo.oy + (game.player.pos.y + 0.5) * s;

  for (const cell of maze.cells) {
    const x = geo.ox + cell.x * s, y = geo.oy + cell.y * s;
    const known = game.explored.has(cellKey(cell.x, cell.y));
    const dist = Math.hypot(cell.x - game.player.pos.x, cell.y - game.player.pos.y);
    const lit = Math.max(0, 1 - dist / (game.lightRadius + 1.2));
    // Floor: deep slate, warmer where the lantern reaches.
    const warm = known ? 0.25 + lit * 0.75 : 0.08;
    ctx.fillStyle = "rgb(" + Math.round(26 + 58 * warm) + "," +
      Math.round(34 + 44 * warm) + "," + Math.round(64 + 30 * warm) + ")";
    ctx.fillRect(x, y, s + 0.5, s + 0.5);
    // Flagstone seams.
    ctx.strokeStyle = "rgba(10,14,30,.35)";
    ctx.lineWidth = 1;
    ctx.strokeRect(x + 1.5, y + 1.5, s - 3, s - 3);
    if (hash(cell.x, cell.y) > 0.72) {
      ctx.fillStyle = "rgba(255,220,150," + (0.05 + lit * 0.12) + ")";
      ctx.beginPath();
      ctx.arc(x + s * (0.25 + hash(cell.y, cell.x) * 0.5),
              y + s * (0.3 + hash(cell.x, cell.x) * 0.4), s * 0.07, 0, Math.PI * 2);
      ctx.fill();
    }
  }

  drawItems(ctx, game, geo, now);

  // Walls as chunky stone blocks with a lit top edge.
  const wallT = Math.max(4, s * 0.2);
  for (const cell of maze.cells) {
    const x = geo.ox + cell.x * s, y = geo.oy + cell.y * s;
    const known = game.explored.has(cellKey(cell.x, cell.y));
    const dist = Math.hypot(cell.x - game.player.pos.x, cell.y - game.player.pos.y);
    const lit = Math.max(0, 1 - dist / (game.lightRadius + 1.2));
    const tone = known ? 0.35 + lit * 0.65 : 0.16;
    const base = "rgb(" + Math.round(52 + 96 * tone) + "," +
      Math.round(64 + 88 * tone) + "," + Math.round(112 + 92 * tone) + ")";
    const cap = "rgb(" + Math.round(96 + 130 * tone) + "," +
      Math.round(112 + 118 * tone) + "," + Math.round(168 + 80 * tone) + ")";
    const segments = [];
    if (cell.walls[0]) segments.push([x - wallT / 2, y - wallT / 2, s + wallT, wallT]);
    if (cell.walls[3]) segments.push([x - wallT / 2, y - wallT / 2, wallT, s + wallT]);
    if (cell.y === maze.rows - 1 && cell.walls[2])
      segments.push([x - wallT / 2, y + s - wallT / 2, s + wallT, wallT]);
    if (cell.x === maze.cols - 1 && cell.walls[1])
      segments.push([x + s - wallT / 2, y - wallT / 2, wallT, s + wallT]);
    for (const [sx, sy, sw, sh] of segments) {
      ctx.fillStyle = base;
      roundRect(ctx, sx, sy, sw, sh, wallT * 0.42); ctx.fill();
      ctx.fillStyle = cap;
      roundRect(ctx, sx, sy, sw, Math.min(sh, wallT * 0.45), wallT * 0.4); ctx.fill();
    }
  }

  // Lantern glow over everything nearby.
  const glowR = s * (game.lightRadius + 0.8);
  const glow = ctx.createRadialGradient(px, py, s * 0.2, px, py, glowR);
  glow.addColorStop(0, "rgba(255,196,86,.34)");
  glow.addColorStop(0.55, "rgba(255,170,60,.13)");
  glow.addColorStop(1, "rgba(255,160,40,0)");
  ctx.fillStyle = glow;
  ctx.fillRect(px - glowR, py - glowR, glowR * 2, glowR * 2);

  // Click-to-walk destination marker.
  if (game.pathTarget) {
    const tx = geo.ox + (game.pathTarget.x + 0.5) * s;
    const ty = geo.oy + (game.pathTarget.y + 0.5) * s;
    ctx.strokeStyle = "#57e6ff"; ctx.lineWidth = 2.5;
    ctx.beginPath();
    ctx.arc(tx, ty, s * (0.3 + 0.06 * Math.sin(now / 160)), 0, Math.PI * 2);
    ctx.stroke();
  }

  for (const guard of game.guards) drawGuard(ctx, guard, geo, now);
  drawExplorer(ctx, game, geo, now);
  drawParticles(ctx, game);
  drawFloaters(ctx, game, geo);
}

function drawItems(ctx, game, geo, now) {
  const s = geo.size;
  const centre = (c) => [geo.ox + (c.x + 0.5) * s, geo.oy + (c.y + 0.5) * s];
  const visible = (c) => game.explored.has(cellKey(c.x, c.y));

  // Portal stones: violet rings that breathe.
  for (const portal of game.items.portals) {
    if (!visible(portal)) continue;
    const [x, y] = centre(portal);
    const pulse = 0.32 + 0.05 * Math.sin(now / 280 + portal.x);
    ctx.strokeStyle = "#c792ff"; ctx.lineWidth = 3;
    ctx.beginPath(); ctx.arc(x, y, s * pulse, 0, Math.PI * 2); ctx.stroke();
    ctx.strokeStyle = "rgba(199,146,255,.45)"; ctx.lineWidth = 2;
    ctx.beginPath(); ctx.arc(x, y, s * pulse * 0.62, now / 500, now / 500 + 4.4); ctx.stroke();
    ctx.fillStyle = "#e6d4ff";
    ctx.font = "700 " + Math.round(s * 0.34) + "px Georgia, serif";
    ctx.textAlign = "center"; ctx.textBaseline = "middle";
    ctx.fillText("✦", x, y + 1);
  }

  // Gems: faceted diamonds, gently bobbing.
  for (const gem of game.items.gems) {
    if (gem.taken || !visible(gem)) continue;
    const [x, y0] = centre(gem);
    const y = y0 + Math.sin(now / 320 + gem.x * 1.7 + gem.y) * s * 0.05;
    const r = s * 0.26;
    ctx.fillStyle = "hsl(" + gem.hue + " 95% 64%)";
    ctx.strokeStyle = "hsl(" + gem.hue + " 100% 86%)"; ctx.lineWidth = 1.6;
    ctx.beginPath();
    ctx.moveTo(x, y - r); ctx.lineTo(x + r * 0.72, y - r * 0.15);
    ctx.lineTo(x, y + r); ctx.lineTo(x - r * 0.72, y - r * 0.15);
    ctx.closePath(); ctx.fill(); ctx.stroke();
    ctx.fillStyle = "rgba(255,255,255,.85)";
    ctx.beginPath(); ctx.arc(x - r * 0.22, y - r * 0.34, r * 0.16, 0, Math.PI * 2); ctx.fill();
  }

  // Torches widen the light when taken.
  for (const torch of game.items.torches) {
    if (torch.taken || !visible(torch)) continue;
    const [x, y] = centre(torch);
    ctx.strokeStyle = "#a06a2c"; ctx.lineWidth = Math.max(3, s * 0.1);
    ctx.beginPath(); ctx.moveTo(x, y + s * 0.3); ctx.lineTo(x, y - s * 0.05); ctx.stroke();
    const flame = ctx.createRadialGradient(x, y - s * 0.18, 1, x, y - s * 0.18, s * 0.34);
    flame.addColorStop(0, "rgba(255,236,170,.95)");
    flame.addColorStop(0.5, "rgba(255,150,50,.75)");
    flame.addColorStop(1, "rgba(255,110,30,0)");
    ctx.fillStyle = flame;
    ctx.beginPath(); ctx.arc(x, y - s * 0.18, s * 0.34, 0, Math.PI * 2); ctx.fill();
  }

  // The brass key, big and unmistakable.
  if (!game.hasKey && visible(game.items.key)) {
    const [x, y0] = centre(game.items.key);
    const y = y0 + Math.sin(now / 260) * s * 0.05;
    const halo = ctx.createRadialGradient(x, y, 2, x, y, s * 0.55);
    halo.addColorStop(0, "rgba(255,207,77,.55)");
    halo.addColorStop(1, "rgba(255,207,77,0)");
    ctx.fillStyle = halo;
    ctx.beginPath(); ctx.arc(x, y, s * 0.55, 0, Math.PI * 2); ctx.fill();
    ctx.strokeStyle = "#ffcf4d"; ctx.lineWidth = Math.max(3, s * 0.11);
    ctx.beginPath(); ctx.arc(x - s * 0.14, y, s * 0.17, 0, Math.PI * 2); ctx.stroke();
    ctx.beginPath();
    ctx.moveTo(x, y); ctx.lineTo(x + s * 0.34, y);
    ctx.moveTo(x + s * 0.24, y); ctx.lineTo(x + s * 0.24, y + s * 0.16);
    ctx.moveTo(x + s * 0.34, y); ctx.lineTo(x + s * 0.34, y + s * 0.2);
    ctx.stroke();
  }

  drawExitGate(ctx, game, geo, now);
}

function drawExitGate(ctx, game, geo, now) {
  const s = geo.size;
  const x = geo.ox + game.items.exit.x * s, y = geo.oy + game.items.exit.y * s;
  const cx = x + s / 2, cy = y + s / 2;
  // Beacon of light so the way out is always findable.
  const beam = ctx.createLinearGradient(cx, y - s * 1.6, cx, y + s);
  beam.addColorStop(0, "rgba(255,201,60,0)");
  beam.addColorStop(1, "rgba(255,201,60,.4)");
  ctx.fillStyle = beam;
  ctx.fillRect(cx - s * 0.34, y - s * 1.6, s * 0.68, s * 2.6);
  const halo = ctx.createRadialGradient(cx, cy, 2, cx, cy, s * 0.85);
  halo.addColorStop(0, "rgba(255,214,90,.75)");
  halo.addColorStop(1, "rgba(255,190,50,0)");
  ctx.fillStyle = halo;
  ctx.beginPath(); ctx.arc(cx, cy, s * 0.85, 0, Math.PI * 2); ctx.fill();
  // Arch and door.
  ctx.fillStyle = game.gateOpen ? "#ffe9a8" : "#8a5a1d";
  roundRect(ctx, x + s * 0.16, y + s * 0.1, s * 0.68, s * 0.84, s * 0.3); ctx.fill();
  ctx.fillStyle = game.gateOpen ? "#fff7dd" : "#5c3d12";
  roundRect(ctx, x + s * 0.26, y + s * 0.2, s * 0.48, s * 0.74, s * 0.22); ctx.fill();
  if (!game.gateOpen) {
    ctx.strokeStyle = "#ffcf4d"; ctx.lineWidth = Math.max(2, s * 0.07);
    for (let i = 0; i < 3; i++) {
      const bx = x + s * (0.36 + i * 0.14);
      ctx.beginPath(); ctx.moveTo(bx, y + s * 0.24); ctx.lineTo(bx, y + s * 0.9); ctx.stroke();
    }
  }
  // EXIT sign — above the gate, or below it when the gate is on the top row.
  const signY = game.items.exit.y === 0 ? y + s * 1.04 : y - s * 0.34;
  ctx.fillStyle = "#1d1405";
  roundRect(ctx, cx - s * 0.52, signY, s * 1.04, s * 0.4, 6); ctx.fill();
  ctx.strokeStyle = "#ffc93c"; ctx.lineWidth = 2; ctx.stroke();
  ctx.fillStyle = "#ffc93c";
  ctx.font = "800 " + Math.max(11, Math.round(s * 0.3)) + "px Georgia, serif";
  ctx.textAlign = "center"; ctx.textBaseline = "middle";
  ctx.fillText("EXIT →", cx, signY + s * 0.21);
  void now;
}

function drawExplorer(ctx, game, geo, now) {
  const s = geo.size;
  const x = geo.ox + (game.player.pos.x + 0.5) * s;
  const bob = game.player.moving ? Math.abs(Math.sin(now / 90)) * s * 0.06 : 0;
  const y = geo.oy + (game.player.pos.y + 0.5) * s - bob;
  const blink = game.invulnerable > 0 && Math.floor(now / 120) % 2 === 0;
  ctx.save();
  if (blink) ctx.globalAlpha = 0.45;
  // Shadow.
  ctx.fillStyle = "rgba(0,0,0,.4)";
  ctx.beginPath(); ctx.ellipse(x, y + s * 0.36, s * 0.3, s * 0.11, 0, 0, Math.PI * 2); ctx.fill();
  // Cloak.
  ctx.fillStyle = "#e4572e";
  ctx.beginPath();
  ctx.moveTo(x, y - s * 0.42);
  ctx.quadraticCurveTo(x + s * 0.36, y - s * 0.1, x + s * 0.3, y + s * 0.36);
  ctx.lineTo(x - s * 0.3, y + s * 0.36);
  ctx.quadraticCurveTo(x - s * 0.36, y - s * 0.1, x, y - s * 0.42);
  ctx.fill();
  ctx.fillStyle = "#c7431f";
  ctx.beginPath();
  ctx.moveTo(x, y - s * 0.42);
  ctx.quadraticCurveTo(x + s * 0.2, y, x + s * 0.16, y + s * 0.36);
  ctx.lineTo(x - s * 0.16, y + s * 0.36);
  ctx.quadraticCurveTo(x - s * 0.2, y, x, y - s * 0.42);
  ctx.fill();
  // Face and hood rim.
  ctx.fillStyle = "#ffd9b3";
  ctx.beginPath(); ctx.arc(x, y - s * 0.2, s * 0.19, 0, Math.PI * 2); ctx.fill();
  ctx.strokeStyle = "#8a2f14"; ctx.lineWidth = Math.max(2, s * 0.07);
  ctx.beginPath(); ctx.arc(x, y - s * 0.2, s * 0.23, Math.PI * 0.95, Math.PI * 2.05); ctx.stroke();
  ctx.fillStyle = "#2b1a10";
  const look = game.player.facing * s * 0.05;
  ctx.beginPath(); ctx.arc(x - s * 0.07 + look, y - s * 0.2, s * 0.028, 0, Math.PI * 2); ctx.fill();
  ctx.beginPath(); ctx.arc(x + s * 0.07 + look, y - s * 0.2, s * 0.028, 0, Math.PI * 2); ctx.fill();
  // Lantern in hand.
  const lx = x + game.player.facing * s * 0.38;
  const ly = y + s * 0.12 + Math.sin(now / 200) * s * 0.02;
  const halo = ctx.createRadialGradient(lx, ly, 1, lx, ly, s * 0.5);
  halo.addColorStop(0, "rgba(255,220,130,.9)");
  halo.addColorStop(1, "rgba(255,180,60,0)");
  ctx.fillStyle = halo;
  ctx.beginPath(); ctx.arc(lx, ly, s * 0.5, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = "#ffcf5c";
  roundRect(ctx, lx - s * 0.09, ly - s * 0.13, s * 0.18, s * 0.26, 3); ctx.fill();
  ctx.strokeStyle = "#8a5a1d"; ctx.lineWidth = 2; ctx.stroke();
  ctx.restore();
}

function drawGuard(ctx, guard, geo, now) {
  const s = geo.size;
  const x = geo.ox + (guard.pos.x + 0.5) * s;
  const y = geo.oy + (guard.pos.y + 0.5) * s + Math.sin(now / 240 + guard.phase) * s * 0.05;
  ctx.save();
  ctx.fillStyle = "rgba(0,0,0,.45)";
  ctx.beginPath(); ctx.ellipse(x, y + s * 0.38, s * 0.3, s * 0.1, 0, 0, Math.PI * 2); ctx.fill();
  // Tattered shadow body.
  const body = ctx.createLinearGradient(x, y - s * 0.45, x, y + s * 0.4);
  body.addColorStop(0, "#3b2a63");
  body.addColorStop(1, "#150f2b");
  ctx.fillStyle = body;
  ctx.beginPath();
  ctx.moveTo(x, y - s * 0.46);
  ctx.quadraticCurveTo(x + s * 0.38, y - s * 0.3, x + s * 0.32, y + s * 0.18);
  for (let i = 0; i < 4; i++) {
    const fx = x + s * (0.32 - i * 0.21);
    ctx.lineTo(fx - s * 0.1, y + s * (0.38 + (i % 2) * 0.08));
    ctx.lineTo(fx - s * 0.21, y + s * 0.18);
  }
  ctx.quadraticCurveTo(x - s * 0.38, y - s * 0.3, x, y - s * 0.46);
  ctx.fill();
  ctx.strokeStyle = "rgba(160,120,255,.55)"; ctx.lineWidth = 1.6; ctx.stroke();
  // Burning eyes — redder when it has your scent.
  ctx.fillStyle = guard.hunting ? "#ff3b57" : "#ffb84d";
  const look = guard.facing * s * 0.05;
  ctx.beginPath(); ctx.ellipse(x - s * 0.12 + look, y - s * 0.16, s * 0.055, s * 0.085, 0, 0, Math.PI * 2); ctx.fill();
  ctx.beginPath(); ctx.ellipse(x + s * 0.12 + look, y - s * 0.16, s * 0.055, s * 0.085, 0, 0, Math.PI * 2); ctx.fill();
  ctx.restore();
}

function drawParticles(ctx, game) {
  for (const p of game.particles) {
    ctx.globalAlpha = Math.max(0, p.life / p.maxLife);
    ctx.fillStyle = p.colour;
    ctx.beginPath(); ctx.arc(p.x, p.y, p.r, 0, Math.PI * 2); ctx.fill();
  }
  ctx.globalAlpha = 1;
}

function drawFloaters(ctx, game, geo) {
  ctx.save();
  ctx.textAlign = "center"; ctx.textBaseline = "middle";
  ctx.font = "800 19px Georgia, serif";
  for (const f of game.floaters) {
    const x = geo.ox + (f.x + 0.5) * geo.size;
    const y = geo.oy + (f.y + 0.5) * geo.size - f.rise;
    ctx.globalAlpha = Math.max(0, 1 - f.rise / 64);
    ctx.fillStyle = f.colour;
    ctx.strokeStyle = "rgba(5,8,18,.8)"; ctx.lineWidth = 4;
    ctx.strokeText(f.text, x, y);
    ctx.fillText(f.text, x, y);
  }
  ctx.restore();
}

export function drawScene(ctx, game, now) {
  drawBackdrop(ctx);
  drawTopBar(ctx, game);
  const geo = boardGeometry(game);
  drawMaze(ctx, game, geo, now);
  drawMinimap(ctx, game, 864, 132, 384, 252);
  drawSidePanel(ctx, game);

  if (game.message && game.messageUntil > now) {
    ctx.save();
    ctx.font = "700 19px Georgia, serif";
    const w = ctx.measureText(game.message).width + 44;
    ctx.fillStyle = "rgba(10,14,32,.92)";
    roundRect(ctx, (STAGE.w - w) / 2, 742, w, 40, 20); ctx.fill();
    ctx.strokeStyle = "rgba(255,201,60,.7)"; ctx.lineWidth = 1.6; ctx.stroke();
    ctx.fillStyle = "#ffe9a8";
    ctx.textAlign = "center"; ctx.textBaseline = "middle";
    ctx.fillText(game.message, STAGE.w / 2, 763);
    ctx.restore();
  }

  if (game.state === "title") {
    drawBanner(ctx, "LANTERN DEEP", [
      "Five caverns. One brass key each. A golden gate to escape.",
      "Your lantern charts the map as you walk — wrong turns cost",
      "time, steps, and sometimes a heart to the shadow guards.",
      "",
      "WASD / arrows or click to walk · P pause · M mute",
      "Press ENTER to descend",
    ]);
  } else if (game.state === "paused") {
    drawBanner(ctx, "PAUSED", [
      "The lantern waits, patient as stone.",
      "Time " + formatTime(game.elapsed) + " · Steps " + game.steps + " · Score " + game.score,
      "",
      "Press P or ENTER to keep exploring",
    ], "#9fd8ff");
  } else if (game.state === "levelWon") {
    const stars = "★".repeat(game.lastStars) + "☆".repeat(3 - game.lastStars);
    drawBanner(ctx, "GATE OPEN — ESCAPED!", [
      LEVELS[game.levelIndex].name + " cleared   " + stars,
      "Time " + formatTime(game.elapsed) + " (par " +
        formatTime(LEVELS[game.levelIndex].par) + ") · Steps " + game.steps,
      "Gems " + game.items.gems.filter((g) => g.taken).length + "/" +
        game.items.gems.length + " · Score " + game.score,
      "",
      game.levelIndex + 1 < LEVELS.length
        ? "Press ENTER for level " + (game.levelIndex + 2) + ": " + LEVELS[game.levelIndex + 1].name
        : "Press ENTER to finish the descent",
    ], "#57e6a9");
  } else if (game.state === "campaignWon") {
    drawBanner(ctx, "THE VAULT IS YOURS!", [
      "All five caverns charted and escaped.",
      "Final score " + game.score + " · Total time " + formatTime(game.totalTime),
      "Total steps " + game.totalSteps + " · Hearts left " + game.hearts,
      "",
      "Press ENTER to play again",
    ], "#57e6a9");
  } else if (game.state === "lost") {
    drawBanner(ctx, "THE SHADOWS WIN", [
      "Your lantern gutters out in " + LEVELS[game.levelIndex].name + ".",
      "Score " + game.score + " · Time " + formatTime(game.elapsed) +
        " · Steps " + game.steps,
      "",
      "Press ENTER to try this level again",
    ], "#ff5d7a");
  }
}
