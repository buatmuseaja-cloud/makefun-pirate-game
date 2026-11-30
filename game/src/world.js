// Saltwind — a pirate game. The world: charted islands, drifting cargo,
// enemy ships that close from the horizon, cannonballs, and the wind.
import { CANVAS_W, CANVAS_H, WORLD_W, WORLD_H, SHIP, ENEMY, CARGO, WIND, WAVES } from './config.js';
import { mulberry32, range, pick, clamp, angleDelta } from './random.js';

export function createWorld(seed) {
  const rand = mulberry32(seed);
  const world = {
    seed,
    rand,
    time: 0,
    wave: 1,
    waveSpawned: 0,
    waveTarget: WAVES.firstCount,
    gold: 0,
    cargo: 0,
    crew: SHIP.crewStart,
    hull: SHIP.hullMax,
    windDir: range(rand, 0, Math.PI * 2),
    windStrength: range(rand, WIND.strengthMin, WIND.strengthMax),
    windTimer: WIND.changeEvery,
    islands: [],
    cargoItems: [],
    enemies: [],
    balls: [],
    splashes: [],
    player: {
      x: WORLD_W / 2, y: WORLD_H / 2,
      heading: -Math.PI / 2, speed: 0, sail: 0.7,
      reload: 0, flash: 0, hitFlash: 0,
      waypoint: null,
    },
    over: false,
    sunk: 0,
  };
  // Charted islands: fixed by seed, never under the player's start.
  const names = ['Isle of Gulls', 'Tortuga Minor', 'Dead Man’s Cay', 'Rum Rock', 'Widow’s Reef', 'Salt Cay'];
  for (let i = 0; i < 6; i++) {
    let x, y, tries = 0;
    do {
      x = range(rand, 260, WORLD_W - 260);
      y = range(rand, 260, WORLD_H - 260);
      tries++;
    } while (tries < 40 && Math.hypot(x - world.player.x, y - world.player.y) < 520);
    world.islands.push({
      x, y,
      r: range(rand, 90, 170),
      name: names[i % names.length],
      palms: Math.floor(range(rand, 2, 6)),
    });
  }
  // Drifting cargo barrels, scattered so the sea is worth crossing.
  for (let i = 0; i < 16; i++) {
    world.cargoItems.push(spawnCargo(world, rand));
  }
  return world;
}

export function spawnCargo(world, rand) {
  return {
    x: range(rand, 120, WORLD_W - 120),
    y: range(rand, 120, WORLD_H - 120),
    kind: pick(rand, ['barrel', 'barrel', 'crate', 'repair']),
    bob: range(rand, 0, Math.PI * 2),
  };
}

// An enemy sloop appears just past the horizon, on a bearing from the player.
export function spawnEnemy(world) {
  const rand = world.rand;
  const bearing = range(rand, 0, Math.PI * 2);
  const d = WAVES.spawnDistance + range(rand, 0, 180);
  const x = clamp(world.player.x + Math.cos(bearing) * d, 80, WORLD_W - 80);
  const y = clamp(world.player.y + Math.sin(bearing) * d, 80, WORLD_H - 80);
  const enemy = {
    x, y,
    heading: range(rand, 0, Math.PI * 2),
    speed: range(rand, 40, 80),
    hull: ENEMY.hullMax,
    reload: range(rand, 1.5, 3),
    flash: 0, hitFlash: 0,
    turnBias: pick(rand, [-1, 1]),
  };
  world.enemies.push(enemy);
  return enemy;
}

// Wind veers slowly; sailing with it is fast, into it is slow.
export function windFactor(world, heading) {
  const along = Math.cos(angleDelta(heading, world.windDir));
  // Downwind (along = 1) is fastest; dead into the wind (along = -1) is a crawl.
  const base = 0.45 + 0.55 * ((along + 1) / 2);
  return base * (0.55 + 0.45 * world.windStrength);
}

export function shipSpeedMax(world, isPlayer) {
  if (!isPlayer) return ENEMY.maxSpeed;
  const cargoPenalty = 1 - world.cargo * CARGO.speedPenaltyPerBarrel;
  return SHIP.maxSpeed * cargoPenalty;
}

export function shipTurnRate(world, isPlayer) {
  if (!isPlayer) return ENEMY.turnRate;
  const cargoPenalty = 1 - world.cargo * CARGO.turnPenaltyPerBarrel;
  return SHIP.turnRate * cargoPenalty;
}

// A cannonball: side is 'player' or 'enemy', fired across the broadside.
export function fireBroadside(world, ship, side) {
  const rangePx = side === 'player' ? SHIP.cannonRange : ENEMY.cannonRange;
  const speed = SHIP.ballSpeed;
  const damage = side === 'player' ? SHIP.ballDamage : ENEMY.ballDamage;
  for (const sign of [1, -1]) {
    // A broadside fires perpendicular to the keel, both sides at once.
    const a = ship.heading + (Math.PI / 2) * sign;
    world.balls.push({
      x: ship.x + Math.cos(a) * 26,
      y: ship.y + Math.sin(a) * 26,
      vx: Math.cos(a) * speed + Math.cos(ship.heading) * ship.speed * 0.4,
      vy: Math.sin(a) * speed + Math.sin(ship.heading) * ship.speed * 0.4,
      side, damage, rangeLeft: rangePx, r: 4,
    });
  }
  ship.flash = 0.18;
}

// Keep the camera centred on the player, clamped to the world.
export function cameraFor(world) {
  return {
    x: clamp(world.player.x - CANVAS_W / 2, 0, WORLD_W - CANVAS_W),
    y: clamp(world.player.y - CANVAS_H / 2, 0, WORLD_H - CANVAS_H),
  };
}

// Is a point inside the sea (not on an island)? Used for collisions.
export function onIsland(world, x, y, pad) {
  for (const isle of world.islands) {
    if (Math.hypot(x - isle.x, y - isle.y) < isle.r + (pad || 0)) return isle;
  }
  return null;
}
