// Saltwind — a pirate game. Canvas and world constants, one place.
// The sea is a charted expanse; the camera follows the player's sloop.
export const CANVAS_W = 1280;
export const CANVAS_H = 720;
export const WORLD_W = 4200;
export const WORLD_H = 3000;

// Sailing: speed in pixels per second, turn in radians per second.
export const SHIP = {
  length: 54,
  beam: 20,
  maxSpeed: 165,
  minSpeed: 22,
  turnRate: 1.15,
  accel: 46,
  drag: 0.55,
  hullMax: 100,
  crewStart: 12,
  cannonRange: 300,
  cannonArcHalf: 0.62, // radians either side of the broadside line
  reloadBase: 2.6, // seconds at full crew
  ballSpeed: 430,
  ballDamage: 12,
};

export const ENEMY = {
  length: 48,
  beam: 18,
  maxSpeed: 132,
  turnRate: 0.9,
  hullMax: 36,
  cannonRange: 270,
  reload: 3.4,
  ballDamage: 9,
  scoreGold: 45,
};

// Cargo: a barrel is worth gold but weighs the ship down.
export const CARGO = {
  goldEach: 12,
  maxCarry: 14,
  speedPenaltyPerBarrel: 0.028, // fraction of max speed lost per barrel
  turnPenaltyPerBarrel: 0.02,
};

// Wind: direction in radians, strength 0..1; it veers on a slow timer.
export const WIND = {
  changeEvery: 26, // seconds between veers
  strengthMin: 0.35,
  strengthMax: 1,
};

// Waves: a new wave after the last one is cleared, plus a slow trickle.
export const WAVES = {
  firstCount: 2,
  addPerWave: 1,
  maxAlive: 6,
  spawnDistance: 620, // enemies appear just past the horizon
};

export const COLORS = {
  seaDeep: '#0d4d6e',
  sea: '#14688c',
  seaLight: '#1d7ba6',
  chartInk: 'rgba(20, 42, 60, 0.55)',
  parchment: '#e8d9a8',
  parchmentDark: '#c9b078',
  hull: '#5a3a22',
  hullTrim: '#8a5a2e',
  sailPlayer: '#f3ead2',
  sailPlayerShade: '#d9c9a3',
  sailEnemy: '#3a2a2a',
  sailEnemyShade: '#241a1a',
  sailEnemyAccent: '#a33327',
  gold: '#f2c14e',
  hullBar: '#7fd08a',
  danger: '#e4572e',
  arc: 'rgba(242, 193, 78, 0.30)',
  arcLine: 'rgba(242, 193, 78, 0.85)',
};
