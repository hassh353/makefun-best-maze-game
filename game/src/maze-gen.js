// Seeded maze generation: a recursive-backtracker perfect maze, then a few
// walls knocked through ("braiding") so loops exist and a guard can be
// dodged. Also owns pathfinding (BFS) and item placement, so every other
// module can ask "how do I get there?" without knowing the wall layout.
export const DIRS = [
  { dx: 0, dy: -1, wall: 0, opposite: 2 },
  { dx: 1, dy: 0, wall: 1, opposite: 3 },
  { dx: 0, dy: 1, wall: 2, opposite: 0 },
  { dx: -1, dy: 0, wall: 3, opposite: 1 },
];

export function makeRng(seed) {
  let state = (seed >>> 0) || 1;
  return function next() {
    state = (state * 1664525 + 1013904223) >>> 0;
    return state / 4294967296;
  };
}

export function cellKey(x, y) { return x + "," + y; }

export function generateMaze(cols, rows, rng) {
  const cells = [];
  for (let y = 0; y < rows; y++)
    for (let x = 0; x < cols; x++)
      cells.push({ x, y, walls: [true, true, true, true], seen: false });
  const at = (x, y) => cells[y * cols + x];
  const stack = [at(0, rows - 1)];
  stack[0].seen = true;
  while (stack.length) {
    const cur = stack[stack.length - 1];
    const options = DIRS.filter((d) => {
      const nx = cur.x + d.dx, ny = cur.y + d.dy;
      return nx >= 0 && ny >= 0 && nx < cols && ny < rows && !at(nx, ny).seen;
    });
    if (!options.length) { stack.pop(); continue; }
    const dir = options[Math.floor(rng() * options.length)];
    const nxt = at(cur.x + dir.dx, cur.y + dir.dy);
    cur.walls[dir.wall] = false;
    nxt.walls[dir.opposite] = false;
    nxt.seen = true;
    stack.push(nxt);
  }
  // Braid: open extra walls so there is more than one route home.
  let knocked = 0;
  const wanted = Math.floor(cols * rows * 0.07);
  for (let tries = 0; tries < cols * rows * 4 && knocked < wanted; tries++) {
    const c = cells[Math.floor(rng() * cells.length)];
    const dir = DIRS[Math.floor(rng() * 4)];
    const nx = c.x + dir.dx, ny = c.y + dir.dy;
    if (nx < 0 || ny < 0 || nx >= cols || ny >= rows) continue;
    if (!c.walls[dir.wall]) continue;
    c.walls[dir.wall] = false;
    at(nx, ny).walls[dir.opposite] = false;
    knocked++;
  }
  for (const c of cells) delete c.seen;
  return { cols, rows, cells, at };
}

export function neighbours(maze, x, y) {
  const cell = maze.at(x, y);
  const out = [];
  for (const d of DIRS)
    if (!cell.walls[d.wall]) out.push({ x: x + d.dx, y: y + d.dy });
  return out;
}

// Breadth-first distances from one cell to everywhere reachable.
export function distanceMap(maze, sx, sy) {
  const dist = new Map([[cellKey(sx, sy), 0]]);
  const queue = [{ x: sx, y: sy }];
  while (queue.length) {
    const cur = queue.shift();
    const d = dist.get(cellKey(cur.x, cur.y));
    for (const n of neighbours(maze, cur.x, cur.y)) {
      if (!dist.has(cellKey(n.x, n.y))) {
        dist.set(cellKey(n.x, n.y), d + 1);
        queue.push(n);
      }
    }
  }
  return dist;
}

// Shortest route as a list of cells (excluding the start), or null.
export function findPath(maze, sx, sy, tx, ty) {
  if (sx === tx && sy === ty) return [];
  const cameFrom = new Map([[cellKey(sx, sy), null]]);
  const queue = [{ x: sx, y: sy }];
  while (queue.length) {
    const cur = queue.shift();
    for (const n of neighbours(maze, cur.x, cur.y)) {
      const k = cellKey(n.x, n.y);
      if (cameFrom.has(k)) continue;
      cameFrom.set(k, cur);
      if (n.x === tx && n.y === ty) {
        const path = [];
        let step = n;
        while (step && !(step.x === sx && step.y === sy)) {
          path.unshift(step);
          step = cameFrom.get(cellKey(step.x, step.y));
        }
        return path;
      }
      queue.push(n);
    }
  }
  return null;
}

// Scatter the level's furniture: exit in the far corner, the brass key in a
// distant dead-ish branch (so the route bends), gems and torches spread by
// distance, portal stones facing each other across the map, guards far away.
export function placeItems(maze, spec, rng) {
  const start = { x: 0, y: maze.rows - 1 };
  const exit = { x: maze.cols - 1, y: 0 };
  const fromStart = distanceMap(maze, start.x, start.y);
  const taken = new Set([cellKey(start.x, start.y), cellKey(exit.x, exit.y)]);
  const shuffled = [...maze.cells].sort(() => rng() - 0.5);
  const pick = (test) => {
    for (const c of shuffled) {
      const k = cellKey(c.x, c.y);
      if (!taken.has(k) && test(c, fromStart.get(k) ?? 0)) {
        taken.add(k);
        return { x: c.x, y: c.y };
      }
    }
    return null;
  };
  const far = Math.max(...fromStart.values());
  const key = pick((c, d) => d > far * 0.45 && d < far * 0.9 &&
    c.walls.filter(Boolean).length >= 2) || pick((c, d) => d > far * 0.4);
  const gems = [];
  for (let i = 0; i < spec.gems; i++) {
    const g = pick((c, d) => d > 4);
    if (g) gems.push({ ...g, taken: false, hue: [186, 318, 46][i % 3] });
  }
  const torches = [];
  for (let i = 0; i < spec.torches; i++) {
    const t = pick((c, d) => d > 6);
    if (t) torches.push({ ...t, taken: false });
  }
  let portals = [];
  if (spec.portals) {
    const a = pick((c, d) => d > far * 0.25 && d < far * 0.55);
    const b = pick((c, d) => d > far * 0.6);
    if (a && b) portals = [a, b];
  }
  const guardHomes = [];
  for (let i = 0; i < spec.guards; i++) {
    const g = pick((c, d) => d > far * 0.55);
    if (g) guardHomes.push(g);
  }
  return { start, exit, key, gems, torches, portals, guardHomes };
}
