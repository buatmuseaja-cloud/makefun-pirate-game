// Saltwind — a pirate game. The loop: helm, sail, wind, cannon, waves.
// One file runs the game; the sea, the ships and the HUD live in their own
// modules. Open game/index.html in a desktop browser and play.
import { CANVAS_W, CANVAS_H, WORLD_W, WORLD_H, SHIP, ENEMY, CARGO, WIND, WAVES } from './config.js';
import { clamp, angleDelta, angleLerp } from './random.js';
import { createWorld, spawnEnemy, spawnCargo, windFactor, shipSpeedMax, shipTurnRate, fireBroadside, cameraFor, onIsland } from './world.js';
import { createInput } from './input.js';
import { drawSea, drawIslands, drawCargo, drawShip, drawCannonArc, drawBalls, drawEnemyBars, drawHud, drawTitle, drawGameOver, drawPaused } from './render.js';
import { setupShot } from './shots.js';

const canvas = document.getElementById('game');
const ctx = canvas.getContext('2d');
const params = new URLSearchParams(location.search);
const shotName = params.get('shot');
const seed = Number(params.get('seed') || '1') || 1;

// ?bare=1 hides the page chrome (title, hint) so a screenshot is all game:
// the canvas then fills the browser viewport.
if (params.get('bare') === '1') {
  document.body.style.padding = '0';
  for (const sel of ['h1', '.sub', '.hint']) {
    const el = document.querySelector(sel);
    if (el) el.style.display = 'none';
  }
}

const world = createWorld(seed);
const input = createInput(canvas);
let mode = 'title'; // title | play | over
let paused = false;
let showArc = true;
let last = performance.now();

if (shotName) {
  // A screenshot scene: set the state, draw one frame, hold still.
  mode = setupShot(world, shotName);
  drawFrame(world.time);
} else {
  requestAnimationFrame(frame);
}

function frame(now) {
  const dt = clamp((now - last) / 1000, 0, 0.05);
  last = now;
  step(dt);
  drawFrame(world.time);
  requestAnimationFrame(frame);
}

function step(dt) {
  const edges = input.consumeEdges();
  if (edges.arcToggle) showArc = !showArc;
  if (edges.pause && mode === 'play') paused = !paused;
  if (edges.start && mode === 'title') mode = 'play';
  if (edges.restart && (mode === 'over' || mode === 'title')) restart();
  if (mode === 'title' && edges.click) mode = 'play';
  if (mode === 'over' && edges.click) restart();
  if (paused || mode !== 'play') return;

  world.time += dt;
  const p = world.player;

  // Wind veers on its timer.
  world.windTimer -= dt;
  if (world.windTimer <= 0) {
    world.windTimer = WIND.changeEvery;
    world.windDir += (world.rand() - 0.5) * 1.1;
    world.windStrength = clamp(world.windStrength + (world.rand() - 0.5) * 0.4, WIND.strengthMin, WIND.strengthMax);
  }

  // Helm and sail.
  const turn = shipTurnRate(world, true);
  if (input.left) p.heading -= turn * dt;
  if (input.right) p.heading += turn * dt;
  if (input.up) p.sail = clamp(p.sail + dt * 0.5, 0, 1);
  if (input.down) p.sail = clamp(p.sail - dt * 0.7, 0, 1);
  // Click the sea to sail there: the helm follows the waypoint.
  if (edges.click) {
    const cam = cameraFor(world);
    p.waypoint = { x: edges.click.x + cam.x, y: edges.click.y + cam.y };
  }
  if (p.waypoint) {
    const want = Math.atan2(p.waypoint.y - p.y, p.waypoint.x - p.x);
    const d = angleDelta(p.heading, want);
    p.heading += clamp(d, -turn * dt, turn * dt);
    p.sail = clamp(p.sail + dt * 0.3, 0, 1);
    if (Math.hypot(p.waypoint.x - p.x, p.waypoint.y - p.y) < 40) p.waypoint = null;
  }

  // Speed: sail setting times the wind's favour, eased toward its target.
  const target = shipSpeedMax(world, true) * p.sail * windFactor(world, p.heading);
  p.speed += clamp(target - p.speed, -SHIP.accel * dt * 2, SHIP.accel * dt);
  p.speed = clamp(p.speed, 0, SHIP.maxSpeed);
  p.x += Math.cos(p.heading) * p.speed * dt;
  p.y += Math.sin(p.heading) * p.speed * dt;
  // The world has edges; an island stops the ship.
  p.x = clamp(p.x, 40, WORLD_W - 40);
  p.y = clamp(p.y, 40, WORLD_H - 40);
  const isle = onIsland(world, p.x, p.y, 26);
  if (isle) {
    const a = Math.atan2(p.y - isle.y, p.x - isle.x);
    p.x = isle.x + Math.cos(a) * (isle.r + 26);
    p.y = isle.y + Math.sin(a) * (isle.r + 26);
    p.speed *= 0.4;
  }

  // Cannons.
  p.reload = Math.max(0, p.reload - dt);
  p.flash = Math.max(0, p.flash - dt);
  p.hitFlash = Math.max(0, p.hitFlash - dt);
  const reloadTime = SHIP.reloadBase * (SHIP.crewStart / Math.max(4, world.crew));
  if ((input.fire || edges.firePressed) && p.reload <= 0) {
    fireBroadside(world, p, 'player');
    p.reload = reloadTime;
  }

  updateEnemies(dt);
  updateBalls(dt);
  updateCargo(dt);
  updateWaves(dt);

  // Slow hull repair while the guns are quiet.
  if (world.enemies.length === 0 && world.hull > 0 && world.hull < SHIP.hullMax) {
    world.hull = Math.min(SHIP.hullMax, world.hull + dt * 1.2);
  }
  if (world.hull <= 0) {
    world.hull = 0;
    world.over = true;
    mode = 'over';
  }
}

function updateEnemies(dt) {
  const p = world.player;
  for (const e of world.enemies) {
    e.flash = Math.max(0, e.flash - dt);
    e.hitFlash = Math.max(0, e.hitFlash - dt);
    const dx = p.x - e.x;
    const dy = p.y - e.y;
    const dist = Math.hypot(dx, dy);
    // Steer to close, then hold a broadside off the player's beam.
    const chase = Math.atan2(dy, dx);
    let want = chase;
    if (dist < 240) want = chase + (Math.PI / 2) * e.turnBias;
    e.heading = angleLerp(e.heading, want, clamp(dt * 1.4, 0, 1));
    const target = dist > 300 ? ENEMY.maxSpeed : ENEMY.maxSpeed * 0.7;
    e.speed += clamp(target - e.speed, -40 * dt, 40 * dt);
    e.x += Math.cos(e.heading) * e.speed * dt;
    e.y += Math.sin(e.heading) * e.speed * dt;
    e.x = clamp(e.x, 40, WORLD_W - 40);
    e.y = clamp(e.y, 40, WORLD_H - 40);
    const isle = onIsland(world, e.x, e.y, 22);
    if (isle) {
      const a = Math.atan2(e.y - isle.y, e.x - isle.x);
      e.x = isle.x + Math.cos(a) * (isle.r + 22);
      e.y = isle.y + Math.sin(a) * (isle.r + 22);
      e.heading = a + Math.PI / 2;
    }
    // Fire when the player is inside range and roughly on the beam.
    e.reload = Math.max(0, e.reload - dt);
    const toPlayer = Math.atan2(dy, dx);
    const beam = Math.abs(angleDelta(e.heading + Math.PI / 2, toPlayer));
    const beam2 = Math.abs(angleDelta(e.heading - Math.PI / 2, toPlayer));
    if (e.reload <= 0 && dist < ENEMY.cannonRange && Math.min(beam, beam2) < 0.5) {
      fireBroadside(world, e, 'enemy');
      e.reload = ENEMY.reload * (0.9 + world.rand() * 0.3);
    }
  }
}

function updateBalls(dt) {
  const p = world.player;
  for (let i = world.balls.length - 1; i >= 0; i--) {
    const b = world.balls[i];
    b.x += b.vx * dt;
    b.y += b.vy * dt;
    b.rangeLeft -= Math.hypot(b.vx, b.vy) * dt;
    let spent = b.rangeLeft <= 0;
    if (!spent && b.side === 'player') {
      for (let j = world.enemies.length - 1; j >= 0; j--) {
        const e = world.enemies[j];
        if (Math.hypot(b.x - e.x, b.y - e.y) < 30) {
          e.hull -= b.damage;
          e.hitFlash = 0.25;
          if (e.hull <= 0) {
            world.enemies.splice(j, 1);
            world.gold += ENEMY.scoreGold;
            world.sunk += 1;
            dropLoot(e);
          }
          spent = true;
          break;
        }
      }
    }
    if (!spent && b.side === 'enemy') {
      if (Math.hypot(b.x - p.x, b.y - p.y) < 30) {
        world.hull -= b.damage;
        p.hitFlash = 0.3;
        // A hard hit costs a hand as well as hull.
        if (world.crew > 4 && world.rand() < 0.25) world.crew -= 1;
        if (world.cargo > 0 && world.rand() < 0.2) {
          world.cargo -= 1;
          world.cargoItems.push(spawnCargo(world, world.rand()));
        }
        spent = true;
      }
    }
    if (!spent && onIsland(world, b.x, b.y, 0)) spent = true;
    if (spent) {
      world.splashes.push({ x: b.x, y: b.y, life: 0.7, max: 0.7 });
      world.balls.splice(i, 1);
    }
  }
  for (let i = world.splashes.length - 1; i >= 0; i--) {
    world.splashes[i].life -= dt;
    if (world.splashes[i].life <= 0) world.splashes.splice(i, 1);
  }
}

function dropLoot(e) {
  // A sunk ship spills a barrel or two for the taking.
  for (let k = 0; k < 2; k++) {
    world.cargoItems.push({
      x: clamp(e.x + (world.rand() - 0.5) * 90, 60, WORLD_W - 60),
      y: clamp(e.y + (world.rand() - 0.5) * 90, 60, WORLD_H - 60),
      kind: world.rand() < 0.3 ? 'repair' : 'barrel',
      bob: world.rand() * 6,
    });
  }
}

function updateCargo(dt) {
  void dt;
  const p = world.player;
  for (let i = world.cargoItems.length - 1; i >= 0; i--) {
    const item = world.cargoItems[i];
    if (Math.hypot(item.x - p.x, item.y - p.y) < 40) {
      if (item.kind === 'repair') {
        world.hull = Math.min(SHIP.hullMax, world.hull + 25);
        world.crew = Math.min(SHIP.crewStart, world.crew + 1);
      } else if (world.cargo < CARGO.maxCarry) {
        world.cargo += 1;
        world.gold += CARGO.goldEach;
      } else {
        world.gold += CARGO.goldEach; // hold full: sell it on the spot
      }
      world.cargoItems.splice(i, 1);
    }
  }
  // The sea keeps offering: hold a scatter of cargo adrift.
  if (world.cargoItems.length < 10 && world.rand() < 0.02) {
    world.cargoItems.push(spawnCargo(world, world.rand()));
  }
}

function updateWaves(dt) {
  void dt;
  if (world.waveSpawned < world.waveTarget && world.enemies.length < WAVES.maxAlive) {
    spawnEnemy(world);
    world.waveSpawned += 1;
  }
  if (world.waveSpawned >= world.waveTarget && world.enemies.length === 0) {
    world.wave += 1;
    world.waveTarget = WAVES.firstCount + (world.wave - 1) * WAVES.addPerWave;
    world.waveSpawned = 0;
  }
}

function restart() {
  const fresh = createWorld(seed);
  Object.assign(world, fresh);
  world.player.sail = 0.7;
  mode = 'play';
  paused = false;
}

function drawFrame(t) {
  const cam = cameraFor(world);
  // On the title screen the ship sits below the title text, not behind it:
  // a smaller camera y puts the world lower on the screen.
  if (mode === 'title') cam.y -= 150;
  ctx.clearRect(0, 0, CANVAS_W, CANVAS_H);
  ctx.save();
  drawSea(ctx, world, cam, t);
  drawIslands(ctx, world, cam, t);
  drawCargo(ctx, world, cam, t);
  ctx.save();
  ctx.translate(-cam.x, -cam.y);
  drawCannonArc(ctx, world, showArc && mode === 'play');
  drawShip(ctx, world.player, true, t);
  for (const e of world.enemies) drawShip(ctx, e, false, t);
  drawBalls(ctx, world, cam);
  ctx.restore();
  drawEnemyBars(ctx, world, cam);
  drawHud(ctx, world, showArc);
  if (mode === 'title') drawTitle(ctx, world, t);
  if (mode === 'over') drawGameOver(ctx, world);
  if (paused) drawPaused(ctx);
  ctx.restore();
}
