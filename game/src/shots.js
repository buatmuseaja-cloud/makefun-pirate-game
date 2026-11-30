// Saltwind — a pirate game. Deterministic screenshot scenes, picked by the
// page's query: ?shot=start|play|battle|end&seed=N. Each scene puts the
// player, the wind, an enemy sail and cargo where the frame shows them, so a
// screenshot is the same render every time it is taken.
import { SHIP, ENEMY, WORLD_W, WORLD_H } from './config.js';
import { spawnCargo } from './world.js';

function placeEnemy(world, dx, dy, hull) {
  const e = {
    x: world.player.x + dx, y: world.player.y + dy,
    heading: Math.atan2(-dy, -dx) + 0.4,
    speed: 70, hull: hull ?? ENEMY.hullMax,
    reload: 1.2, flash: 0, hitFlash: 0, turnBias: 1,
  };
  world.enemies.push(e);
  return e;
}

function placeCargo(world, dx, dy, kind) {
  world.cargoItems.push({
    x: world.player.x + dx, y: world.player.y + dy,
    kind: kind || 'barrel', bob: 0.5,
  });
}

export function setupShot(world, name) {
  const p = world.player;
  // A fixed, pleasant wind for every scene.
  world.windDir = -Math.PI * 0.78;
  world.windStrength = 0.8;
  world.time = 12;
  world.cargoItems = [];
  world.enemies = [];
  world.balls = [];
  world.splashes = [];
  if (name === 'start') {
    // Title over the open sea: the sloop under sail, cargo adrift nearby.
    p.x = WORLD_W / 2; p.y = WORLD_H / 2;
    p.heading = -Math.PI / 2.4; p.speed = 90; p.sail = 0.8;
    world.gold = 0; world.cargo = 0; world.crew = SHIP.crewStart; world.hull = SHIP.hullMax;
    placeCargo(world, -260, 150, 'barrel');
    placeCargo(world, 300, -120, 'crate');
    placeEnemy(world, 480, -100, ENEMY.hullMax); // a sail on the horizon, right
    return 'title';
  }
  if (name === 'play') {
    // Mid-voyage: sailing with the wind, crew/cargo panel full, an enemy
    // sail on the horizon, the cannon arc drawn on the water.
    p.x = WORLD_W / 2; p.y = WORLD_H / 2;
    p.heading = -Math.PI / 2.1; p.speed = 120; p.sail = 0.9; p.reload = 0;
    world.gold = 86; world.cargo = 5; world.crew = 11; world.hull = 82;
    world.wave = 2; world.sunk = 1;
    placeCargo(world, -180, 190, 'barrel');
    placeCargo(world, 210, 160, 'crate');
    placeCargo(world, -320, -60, 'repair');
    placeEnemy(world, 480, -240, ENEMY.hullMax);
    placeEnemy(world, -560, 300, 24);
    return 'play';
  }
  if (name === 'battle') {
    // Broadside: the guns have just fired, balls in the air, the arc bright,
    // the enemy close and hurt, a splash where a shot fell short.
    p.x = WORLD_W / 2; p.y = WORLD_H / 2;
    p.heading = -Math.PI / 2; p.speed = 95; p.sail = 0.8; p.reload = 0.4; p.flash = 0.14;
    world.gold = 142; world.cargo = 7; world.crew = 10; world.hull = 64;
    world.wave = 3; world.sunk = 2;
    const e = placeEnemy(world, 250, -60, 14);
    e.flash = 0.1; e.hitFlash = 0.3;
    placeEnemy(world, -520, -280, ENEMY.hullMax);
    placeCargo(world, 320, 180, 'barrel');
    for (const s of [1, -1]) {
      const a = p.heading + (Math.PI / 2) * s;
      world.balls.push({
        x: p.x + Math.cos(a) * 130, y: p.y + Math.sin(a) * 130,
        vx: Math.cos(a) * 430, vy: Math.sin(a) * 430,
        side: 'player', damage: SHIP.ballDamage, rangeLeft: 170, r: 4,
      });
    }
    world.splashes.push({ x: p.x + 190, y: p.y - 150, life: 0.5, max: 0.7 });
    return 'play';
  }
  if (name === 'end') {
    // The voyage ends: the sloop is down, the ledger is shown.
    p.x = WORLD_W / 2; p.y = WORLD_H / 2;
    p.heading = -Math.PI / 2; p.speed = 0; p.sail = 0.3; p.hitFlash = 0.5;
    world.gold = 214; world.cargo = 3; world.crew = 4; world.hull = 0;
    world.wave = 4; world.sunk = 3;
    world.over = true;
    placeEnemy(world, 420, -220, 20);
    placeCargo(world, -240, 170, 'barrel');
    return 'over';
  }
  return 'play';
}

// The shot list the screenshots are taken from (shots.json mirrors this).
export const SHOTS = [
  { name: '1-start.jpg', query: '?shot=start&seed=1' },
  { name: '2-play.jpg', query: '?shot=play&seed=1' },
  { name: '3-battle.jpg', query: '?shot=battle&seed=1' },
  { name: '4-end.jpg', query: '?shot=end&seed=1' },
];
