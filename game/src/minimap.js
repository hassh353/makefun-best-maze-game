// The cartographer's map: it fills in cell by cell as the lantern reveals
// corridors. Explored passages are inked on parchment, unexplored stone
// stays blank, and the exit gate is always marked so the goal is findable.
import { cellKey } from "./maze-gen.js";

export function exploredPercent(game) {
  return Math.round((game.explored.size / (game.maze.cols * game.maze.rows)) * 100);
}

export function drawMinimap(ctx, game, x, y, w, h) {
  const { maze } = game;
  const cw = w / maze.cols, ch = h / maze.rows;
  ctx.save();
  // Parchment card.
  ctx.fillStyle = "#171d33";
  roundRect(ctx, x - 8, y - 34, w + 16, h + 48, 12); ctx.fill();
  ctx.strokeStyle = "rgba(255,196,86,.45)"; ctx.lineWidth = 1.5; ctx.stroke();
  ctx.fillStyle = "#ffd98a";
  ctx.font = "700 15px Georgia, serif";
  ctx.textAlign = "left"; ctx.textBaseline = "middle";
  ctx.fillText("MAP — FILLS AS YOU EXPLORE", x, y - 18);
  ctx.textAlign = "right";
  ctx.fillStyle = "#9fd8ff";
  ctx.fillText(exploredPercent(game) + "% charted", x + w, y - 18);

  ctx.fillStyle = "#0b0f1e";
  ctx.fillRect(x, y, w, h);
  for (const cell of maze.cells) {
    const px = x + cell.x * cw, py = y + cell.y * ch;
    const known = game.explored.has(cellKey(cell.x, cell.y));
    if (!known) continue;
    ctx.fillStyle = "#2c3a63";
    ctx.fillRect(px, py, cw, ch);
    ctx.strokeStyle = "#8fa7dd";
    ctx.lineWidth = Math.max(1, cw * 0.14);
    ctx.beginPath();
    if (cell.walls[0]) { ctx.moveTo(px, py); ctx.lineTo(px + cw, py); }
    if (cell.walls[1]) { ctx.moveTo(px + cw, py); ctx.lineTo(px + cw, py + ch); }
    if (cell.walls[2]) { ctx.moveTo(px, py + ch); ctx.lineTo(px + cw, py + ch); }
    if (cell.walls[3]) { ctx.moveTo(px, py); ctx.lineTo(px, py + ch); }
    ctx.stroke();
  }
  const dot = (cx, cy, r, colour) => {
    ctx.fillStyle = colour;
    ctx.beginPath();
    ctx.arc(x + (cx + 0.5) * cw, y + (cy + 0.5) * ch, r, 0, Math.PI * 2);
    ctx.fill();
  };
  for (const gem of game.items.gems)
    if (!gem.taken && game.explored.has(cellKey(gem.x, gem.y)))
      dot(gem.x, gem.y, 2.4, "#57e6ff");
  if (!game.hasKey && game.explored.has(cellKey(game.items.key.x, game.items.key.y)))
    dot(game.items.key.x, game.items.key.y, 3.4, "#ffcf4d");
  for (const p of game.items.portals)
    if (game.explored.has(cellKey(p.x, p.y))) dot(p.x, p.y, 3, "#c792ff");
  for (const guard of game.guards)
    if (game.explored.has(cellKey(guard.cell.x, guard.cell.y)))
      dot(guard.cell.x, guard.cell.y, 3.4, "#ff5d7a");
  // The golden gate is marked from the start: the way out is worth finding.
  const ex = x + (game.items.exit.x + 0.5) * cw;
  const ey = y + (game.items.exit.y + 0.5) * ch;
  ctx.fillStyle = "#ffc93c";
  ctx.strokeStyle = "#fff3c4"; ctx.lineWidth = 1.4;
  ctx.beginPath();
  ctx.moveTo(ex, ey - 6); ctx.lineTo(ex + 5, ey + 4); ctx.lineTo(ex - 5, ey + 4);
  ctx.closePath(); ctx.fill(); ctx.stroke();
  ctx.font = "700 10px Georgia, serif"; ctx.textAlign = "center";
  ctx.fillStyle = "#ffe9a8";
  ctx.fillText("EXIT", ex, ey + 12);
  // Player: a warm lantern dot with a white core.
  dot(game.player.cell.x, game.player.cell.y, 5, "#ffb84d");
  dot(game.player.cell.x, game.player.cell.y, 2.4, "#ffffff");
  ctx.restore();
}

export function roundRect(ctx, x, y, w, h, r) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + w, y, x + w, y + h, r);
  ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r);
  ctx.arcTo(x, y, x + w, y, r);
  ctx.closePath();
}
