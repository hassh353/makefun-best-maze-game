// The five depths of Lantern Deep. Each level grows the maze, dims the
// lantern a little, and adds a new reason to plan a route: first just the
// key and gate, then portal stones, then shadow guards that hunt by scent,
// then a second guard and a tighter par time.
export const LEVELS = [
  { name: "Ember Entrance", cols: 15, rows: 11, guards: 0, gems: 6,  torches: 1,
    portals: false, light: 4.6, par: 75,  guardSpeed: 0 },
  { name: "Portal Hollow",  cols: 17, rows: 12, guards: 0, gems: 8,  torches: 1,
    portals: true,  light: 4.3, par: 95,  guardSpeed: 0 },
  { name: "First Shadow",   cols: 19, rows: 13, guards: 1, gems: 9,  torches: 2,
    portals: true,  light: 4.0, par: 120, guardSpeed: 0.62 },
  { name: "Twin Wardens",   cols: 21, rows: 14, guards: 2, gems: 11, torches: 2,
    portals: true,  light: 3.8, par: 150, guardSpeed: 0.72 },
  { name: "The Sunken Vault", cols: 23, rows: 15, guards: 3, gems: 13, torches: 3,
    portals: true,  light: 3.6, par: 185, guardSpeed: 0.82 },
];

export const SCORE = { gem: 100, key: 250, torch: 40, portal: 25,
                       caught: -150, finishBase: 500, perSecondUnderPar: 5 };
