// Saltwind — a pirate game. Every pixel the game draws: the charted sea,
// the ships, the cannon arc on the water, and the crew/cargo panel.
import { CANVAS_W, CANVAS_H, SHIP, ENEMY, CARGO, COLORS } from './config.js';
import { clamp } from './random.js';

function roundRect(ctx, x, y, w, h, r) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + w, y, x + w, y + h, r);
  ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r);
  ctx.arcTo(x, y, x + w, y, r);
  ctx.closePath();
}

export function drawSea(ctx, world, cam, t) {
  // Layered sea: deep base, then slow swell bands drifting with the wind.
  const g = ctx.createLinearGradient(0, 0, CANVAS_W, CANVAS_H);
  g.addColorStop(0, COLORS.sea);
  g.addColorStop(1, COLORS.seaDeep);
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, CANVAS_W, CANVAS_H);
  ctx.strokeStyle = 'rgba(255,255,255,0.10)';
  ctx.lineWidth = 2;
  for (let row = 0; row < 9; row++) {
    const yBase = ((row * 97 + t * 14) % (CANVAS_H + 120)) - 60;
    ctx.beginPath();
    for (let x = -20; x <= CANVAS_W + 20; x += 40) {
      const y = yBase + Math.sin(x * 0.012 + row * 1.7 + t * 0.9) * 7;
      if (x === -20) ctx.moveTo(x, y); else ctx.lineTo(x, y);
    }
    ctx.stroke();
  }
  drawChart(ctx, world, cam);
}

function drawChart(ctx, world, cam) {
  // The chart: faint rhumb lines, depth soundings, a compass rose, labels.
  ctx.save();
  ctx.strokeStyle = COLORS.chartInk;
  ctx.fillStyle = COLORS.chartInk;
  ctx.lineWidth = 1;
  // Rhumb lines from the chart's centre rose (kept away from the player's
  // usual waters, so no ship sits on the rose itself).
  const roseX = 2900 - cam.x;
  const roseY = 2100 - cam.y;
  for (let k = 0; k < 8; k++) {
    const a = (k * Math.PI) / 8;
    ctx.beginPath();
    ctx.moveTo(roseX - Math.cos(a) * 1400, roseY - Math.sin(a) * 1400);
    ctx.lineTo(roseX + Math.cos(a) * 1400, roseY + Math.sin(a) * 1400);
    ctx.stroke();
  }
  // Depth soundings, fixed in world space.
  ctx.font = 'italic 13px Georgia, serif';
  ctx.textAlign = 'center';
  for (let i = 0; i < 24; i++) {
    const x = ((i * 733) % 4200) - cam.x;
    const y = ((i * 389) % 3000) - cam.y;
    if (x < -20 || x > CANVAS_W + 20 || y < -20 || y > CANVAS_H + 20) continue;
    ctx.fillText(String(12 + ((i * 7) % 26)), x, y);
  }
  // Compass rose.
  ctx.save();
  ctx.translate(roseX, roseY);
  ctx.strokeStyle = COLORS.chartInk;
  ctx.lineWidth = 1.5;
  ctx.beginPath();
  ctx.arc(0, 0, 46, 0, Math.PI * 2);
  ctx.stroke();
  ctx.beginPath();
  ctx.arc(0, 0, 30, 0, Math.PI * 2);
  ctx.stroke();
  for (let k = 0; k < 8; k++) {
    const a = (k * Math.PI) / 4;
    const len = k % 2 === 0 ? 46 : 30;
    ctx.beginPath();
    ctx.moveTo(0, 0);
    ctx.lineTo(Math.cos(a) * len, Math.sin(a) * len);
    ctx.stroke();
  }
  ctx.font = 'bold 15px Georgia, serif';
  ctx.fillText('N', 0, -54);
  ctx.restore();
  // "Here be monsters" — a sea-serpent doodle, part of the chart.
  ctx.save();
  ctx.translate(3300 - cam.x, 620 - cam.y);
  ctx.strokeStyle = COLORS.chartInk;
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.moveTo(-40, 0);
  ctx.bezierCurveTo(-20, -26, 0, 20, 20, -12);
  ctx.bezierCurveTo(30, -28, 44, -6, 58, -14);
  ctx.stroke();
  ctx.font = 'italic 14px Georgia, serif';
  ctx.fillText('here be monsters', 10, 26);
  ctx.restore();
  ctx.restore();
}

export function drawIslands(ctx, world, cam, t) {
  for (const isle of world.islands) {
    const x = isle.x - cam.x;
    const y = isle.y - cam.y;
    if (x < -isle.r - 40 || x > CANVAS_W + isle.r + 40 || y < -isle.r - 40 || y > CANVAS_H + isle.r + 40) continue;
    // Sand ring, then green heart, then palms.
    ctx.fillStyle = COLORS.parchment;
    ctx.beginPath();
    ctx.arc(x, y, isle.r, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#4d7a3d';
    ctx.beginPath();
    ctx.arc(x, y, isle.r * 0.72, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#3c6132';
    ctx.beginPath();
    ctx.arc(x - isle.r * 0.2, y + isle.r * 0.1, isle.r * 0.34, 0, Math.PI * 2);
    ctx.fill();
    for (let p = 0; p < isle.palms; p++) {
      const a = (p / isle.palms) * Math.PI * 2 + 0.6;
      const px = x + Math.cos(a) * isle.r * 0.45;
      const py = y + Math.sin(a) * isle.r * 0.45;
      drawPalm(ctx, px, py, t + p);
    }
    ctx.fillStyle = COLORS.chartInk;
    ctx.font = 'italic 15px Georgia, serif';
    ctx.textAlign = 'center';
    ctx.fillText(isle.name, x, y + isle.r + 20);
  }
}

function drawPalm(ctx, x, y, t) {
  ctx.strokeStyle = '#5a3a22';
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.moveTo(x, y);
  ctx.quadraticCurveTo(x + 3, y - 14, x + 6, y - 22);
  ctx.stroke();
  ctx.strokeStyle = '#2f5a26';
  ctx.lineWidth = 2;
  for (let f = 0; f < 5; f++) {
    const a = -Math.PI / 2 + (f - 2) * 0.5 + Math.sin(t * 0.8 + f) * 0.08;
    ctx.beginPath();
    ctx.moveTo(x + 6, y - 22);
    ctx.quadraticCurveTo(x + 6 + Math.cos(a) * 12, y - 22 + Math.sin(a) * 12, x + 6 + Math.cos(a) * 20, y - 22 + Math.sin(a) * 20 + 6);
    ctx.stroke();
  }
}

export function drawCargo(ctx, world, cam, t) {
  for (const item of world.cargoItems) {
    const x = item.x - cam.x;
    const y = item.y - cam.y + Math.sin(t * 1.6 + item.bob) * 3;
    if (x < -30 || x > CANVAS_W + 30 || y < -30 || y > CANVAS_H + 30) continue;
    if (item.kind === 'repair') {
      ctx.fillStyle = '#e8e4d8';
      ctx.fillRect(x - 11, y - 9, 22, 18);
      ctx.strokeStyle = '#8a5a2e';
      ctx.lineWidth = 2;
      ctx.strokeRect(x - 11, y - 9, 22, 18);
      ctx.strokeStyle = '#c0392b';
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.moveTo(x - 5, y);
      ctx.lineTo(x + 5, y);
      ctx.moveTo(x, y - 5);
      ctx.lineTo(x, y + 5);
      ctx.stroke();
    } else if (item.kind === 'crate') {
      ctx.fillStyle = '#8a5a2e';
      ctx.fillRect(x - 11, y - 11, 22, 22);
      ctx.strokeStyle = '#5a3a22';
      ctx.lineWidth = 2;
      ctx.strokeRect(x - 11, y - 11, 22, 22);
      ctx.beginPath();
      ctx.moveTo(x - 11, y - 11);
      ctx.lineTo(x + 11, y + 11);
      ctx.moveTo(x + 11, y - 11);
      ctx.lineTo(x - 11, y + 11);
      ctx.stroke();
    } else {
      ctx.fillStyle = '#6e4a26';
      ctx.beginPath();
      ctx.ellipse(x, y, 11, 13, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.strokeStyle = '#3c2a12';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.ellipse(x, y, 11, 13, 0, 0, Math.PI * 2);
      ctx.stroke();
      ctx.beginPath();
      ctx.moveTo(x - 10, y - 4);
      ctx.lineTo(x + 10, y - 4);
      ctx.moveTo(x - 10, y + 4);
      ctx.lineTo(x + 10, y + 4);
      ctx.stroke();
    }
  }
}

// A ship: hull, bowsprit, two masts with billowing sails. The player's
// sails are cream, the enemy's are dark with a red mark — tell them apart
// by silhouette and sail at a glance.
export function drawShip(ctx, ship, isPlayer, t) {
  ctx.save();
  ctx.translate(ship.x, ship.y);
  ctx.rotate(ship.heading);
  const L = isPlayer ? SHIP.length : ENEMY.length;
  const B = isPlayer ? SHIP.beam : ENEMY.beam;
  const heel = Math.sin(t * 1.1 + ship.x * 0.01) * 0.02;
  ctx.rotate(heel);
  if (ship.hitFlash > 0) {
    ctx.shadowColor = '#ff5a3c';
    ctx.shadowBlur = 18;
  }
  // Hull.
  ctx.fillStyle = COLORS.hull;
  ctx.beginPath();
  ctx.moveTo(L / 2, 0);
  ctx.quadraticCurveTo(L * 0.28, -B / 2 - 4, -L / 2, -B / 2 + 2);
  ctx.quadraticCurveTo(-L * 0.55, 0, -L / 2, B / 2 - 2);
  ctx.quadraticCurveTo(L * 0.28, B / 2 + 4, L / 2, 0);
  ctx.fill();
  ctx.fillStyle = COLORS.hullTrim;
  ctx.fillRect(-L * 0.42, -B / 2 - 1, L * 0.8, 3);
  ctx.fillRect(-L * 0.42, B / 2 - 2, L * 0.8, 3);
  // Bowsprit.
  ctx.strokeStyle = COLORS.hullTrim;
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.moveTo(L / 2 - 2, 0);
  ctx.lineTo(L / 2 + 14, 0);
  ctx.stroke();
  // Masts and sails.
  const sailFill = isPlayer ? COLORS.sailPlayer : COLORS.sailEnemy;
  const sailShade = isPlayer ? COLORS.sailPlayerShade : COLORS.sailEnemyShade;
  for (const mx of [L * 0.18, -L * 0.22]) {
    const billow = Math.sin(t * 2 + mx) * 3;
    ctx.fillStyle = sailFill;
    ctx.beginPath();
    ctx.moveTo(mx - 2, -B / 2 - 16);
    ctx.quadraticCurveTo(mx + billow, -B / 2 - 30, mx + 2, -B / 2 - 16);
    ctx.closePath();
    ctx.fill();
    ctx.beginPath();
    ctx.moveTo(mx - 2, B / 2 + 16);
    ctx.quadraticCurveTo(mx + billow, B / 2 + 30, mx + 2, B / 2 + 16);
    ctx.closePath();
    ctx.fill();
    ctx.fillStyle = sailShade;
    ctx.beginPath();
    ctx.moveTo(mx - 1, -B / 2 - 16);
    ctx.lineTo(mx + 1, -B / 2 - 16);
    ctx.lineTo(mx + 1, -B / 2 - 28);
    ctx.lineTo(mx - 1, -B / 2 - 28);
    ctx.closePath();
    ctx.fill();
    ctx.strokeStyle = '#3a2a18';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(mx, -B / 2 - 18);
    ctx.lineTo(mx, B / 2 + 18);
    ctx.stroke();
  }
  // Enemy mark: a red pennant at the stern mast.
  if (!isPlayer) {
    ctx.fillStyle = COLORS.sailEnemyAccent;
    ctx.beginPath();
    ctx.moveTo(-L * 0.22, -B / 2 - 30);
    ctx.lineTo(-L * 0.22 + 16, -B / 2 - 26);
    ctx.lineTo(-L * 0.22, -B / 2 - 22);
    ctx.closePath();
    ctx.fill();
  } else {
    // Player pennant: gold.
    ctx.fillStyle = COLORS.gold;
    ctx.beginPath();
    ctx.moveTo(-L * 0.22, -B / 2 - 30);
    ctx.lineTo(-L * 0.22 + 16, -B / 2 - 26);
    ctx.lineTo(-L * 0.22, -B / 2 - 22);
    ctx.closePath();
    ctx.fill();
  }
  ctx.restore();
  // Muzzle flash, drawn in world space on the broadsides (the ship's sides,
  // its local y-axis after the heading rotation), not at bow and stern.
  if (ship.flash > 0) {
    ctx.save();
    ctx.translate(ship.x, ship.y);
    ctx.rotate(ship.heading);
    ctx.fillStyle = 'rgba(255, 214, 90, 0.9)';
    for (const s of [1, -1]) {
      ctx.beginPath();
      ctx.arc(0, s * (SHIP.beam / 2 + 14), 9 + ship.flash * 30, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.restore();
  }
}

// The cannon arc: a sector on the water either side of the ship, showing
// the broadside's reach. Bright when the guns are ready, faint while reloading.
export function drawCannonArc(ctx, world, showArc) {
  if (!showArc) return;
  const p = world.player;
  const ready = p.reload <= 0;
  const cx = p.x;
  const cy = p.y;
  ctx.save();
  ctx.translate(cx, cy);
  ctx.rotate(p.heading);
  ctx.fillStyle = ready ? COLORS.arc : 'rgba(242, 193, 78, 0.14)';
  ctx.strokeStyle = ready ? COLORS.arcLine : 'rgba(242, 193, 78, 0.4)';
  ctx.lineWidth = 2;
  ctx.setLineDash([8, 7]);
  for (const s of [1, -1]) {
    const a0 = s * (Math.PI / 2) - SHIP.cannonArcHalf;
    const a1 = s * (Math.PI / 2) + SHIP.cannonArcHalf;
    ctx.beginPath();
    ctx.moveTo(0, 0);
    ctx.arc(0, 0, SHIP.cannonRange, a0, a1);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
  }
  ctx.setLineDash([]);
  ctx.restore();
  // Range tick marks along the arc's edge.
  ctx.save();
  ctx.translate(cx, cy);
  ctx.rotate(p.heading);
  ctx.fillStyle = COLORS.arcLine;
  ctx.font = '11px Georgia, serif';
  ctx.textAlign = 'center';
  for (const s of [1, -1]) {
    const a = s * (Math.PI / 2);
    ctx.fillText('cannon range', Math.cos(a) * (SHIP.cannonRange - 34), Math.sin(a) * (SHIP.cannonRange - 34));
  }
  ctx.restore();
}

export function drawBalls(ctx, world, cam) {
  for (const b of world.balls) {
    const x = b.x - cam.x;
    const y = b.y - cam.y;
    ctx.fillStyle = '#1c1c1c';
    ctx.beginPath();
    ctx.arc(x, y, b.r, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = 'rgba(255,255,255,0.35)';
    ctx.beginPath();
    ctx.arc(x - 1.5, y - 1.5, 1.4, 0, Math.PI * 2);
    ctx.fill();
  }
  for (const s of world.splashes) {
    const x = s.x - cam.x;
    const y = s.y - cam.y;
    ctx.strokeStyle = `rgba(255,255,255,${0.7 * (s.life / s.max)})`;
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.arc(x, y, (1 - s.life / s.max) * 18 + 4, 0, Math.PI * 2);
    ctx.stroke();
  }
}

export function drawEnemyBars(ctx, world, cam) {
  for (const e of world.enemies) {
    const x = e.x - cam.x;
    const y = e.y - cam.y - 44;
    ctx.fillStyle = 'rgba(0,0,0,0.5)';
    ctx.fillRect(x - 22, y, 44, 6);
    ctx.fillStyle = '#e4572e';
    ctx.fillRect(x - 22, y, 44 * clamp(e.hull / ENEMY.hullMax, 0, 1), 6);
  }
}

// The crew/cargo panel and the rest of the HUD: drawn on the canvas so it
// is part of every screenshot.
export function drawHud(ctx, world, showArc) {
  const p = world.player;
  // Left panel: parchment, crew and cargo.
  ctx.save();
  ctx.fillStyle = 'rgba(232, 217, 168, 0.94)';
  roundRect(ctx, 14, 14, 236, 196, 10);
  ctx.fill();
  ctx.strokeStyle = COLORS.parchmentDark;
  ctx.lineWidth = 2;
  roundRect(ctx, 14, 14, 236, 196, 10);
  ctx.stroke();
  ctx.fillStyle = '#2c2113';
  ctx.textAlign = 'left';
  ctx.font = 'bold 17px Georgia, serif';
  ctx.fillText('⚓  CREW & CARGO', 28, 40);
  ctx.font = '15px Georgia, serif';
  // Hull bar.
  ctx.fillText('Hull', 28, 66);
  ctx.fillStyle = 'rgba(0,0,0,0.25)';
  roundRect(ctx, 84, 54, 150, 14, 7);
  ctx.fill();
  ctx.fillStyle = world.hull > 35 ? COLORS.hullBar : COLORS.danger;
  roundRect(ctx, 84, 54, 150 * clamp(world.hull / SHIP.hullMax, 0, 1), 14, 7);
  ctx.fill();
  ctx.fillStyle = '#2c2113';
  ctx.fillText(`${Math.max(0, Math.ceil(world.hull))} / ${SHIP.hullMax}`, 88, 66);
  // Crew.
  ctx.fillText(`Crew  ${'●'.repeat(Math.max(0, world.crew))}${'○'.repeat(Math.max(0, SHIP.crewStart - world.crew))}`, 28, 92);
  ctx.font = '13px Georgia, serif';
  ctx.fillStyle = '#5a4a2a';
  ctx.fillText('more crew — faster reload', 28, 110);
  // Cargo: drawn pips (filled for carried, outline for free) — no font glyphs.
  ctx.fillStyle = '#2c2113';
  ctx.font = '15px Georgia, serif';
  ctx.fillText('Cargo', 28, 136);
  for (let i = 0; i < CARGO.maxCarry; i++) {
    const px = 84 + i * 11;
    if (i < world.cargo) {
      ctx.fillStyle = '#8a5a2e';
      ctx.fillRect(px, 126, 8, 10);
    } else {
      ctx.strokeStyle = '#8a6a3e';
      ctx.lineWidth = 1;
      ctx.strokeRect(px + 0.5, 126.5, 8, 10);
    }
  }
  ctx.font = '13px Georgia, serif';
  ctx.fillStyle = '#5a4a2a';
  ctx.fillText(`cargo slows the ship — ${world.cargo} × ${CARGO.goldEach} gold`, 28, 154);
  // Gold and wave.
  ctx.fillStyle = '#2c2113';
  ctx.font = 'bold 16px Georgia, serif';
  ctx.fillText(`Gold  ${world.gold}  •  Wave ${world.wave}`, 28, 186);
  ctx.fillStyle = '#5a4a2a';
  ctx.font = '13px Georgia, serif';
  ctx.fillText(`sunk: ${world.sunk} ships`, 28, 204);
  ctx.restore();

  // Wind compass, top right.
  ctx.save();
  ctx.translate(CANVAS_W - 74, 74);
  ctx.fillStyle = 'rgba(232, 217, 168, 0.94)';
  ctx.beginPath();
  ctx.arc(0, 0, 56, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = COLORS.parchmentDark;
  ctx.lineWidth = 2;
  ctx.stroke();
  ctx.rotate(world.windDir);
  ctx.fillStyle = '#2c2113';
  ctx.beginPath();
  ctx.moveTo(34, 0);
  ctx.lineTo(-14, -10);
  ctx.lineTo(-6, 0);
  ctx.lineTo(-14, 10);
  ctx.closePath();
  ctx.fill();
  ctx.rotate(-world.windDir);
  ctx.font = 'bold 13px Georgia, serif';
  ctx.textAlign = 'center';
  ctx.fillStyle = '#2c2113';
  ctx.fillText('WIND', 0, -64);
  ctx.font = '12px Georgia, serif';
  ctx.fillStyle = '#5a4a2a';
  ctx.fillText(world.windStrength > 0.75 ? 'strong' : world.windStrength > 0.5 ? 'steady' : 'light', 0, 72);
  ctx.restore();

  // Controls hint, bottom.
  ctx.save();
  ctx.fillStyle = 'rgba(10, 30, 44, 0.72)';
  roundRect(ctx, 14, CANVAS_H - 40, 560, 28, 8);
  ctx.fill();
  ctx.fillStyle = '#dceef7';
  ctx.font = '13px system-ui, sans-serif';
  ctx.textAlign = 'left';
  ctx.fillText('← → helm   •   ↑ ↓ sail   •   Space fire broadside   •   click sea to sail there   •   M arc   •   P pause', 26, CANVAS_H - 21);
  ctx.restore();

  // Cannon status, bottom right.
  ctx.save();
  const ready = p.reload <= 0;
  ctx.fillStyle = ready ? 'rgba(127, 208, 138, 0.9)' : 'rgba(232, 217, 168, 0.9)';
  roundRect(ctx, CANVAS_W - 214, CANVAS_H - 40, 200, 28, 8);
  ctx.fill();
  ctx.fillStyle = '#1d2b12';
  ctx.font = 'bold 13px system-ui, sans-serif';
  ctx.textAlign = 'center';
  ctx.fillText(ready ? 'CANNONS READY — Space' : `reloading… ${p.reload.toFixed(1)}s`, CANVAS_W - 114, CANVAS_H - 21);
  ctx.restore();
  void showArc;
}

export function drawTitle(ctx, world, t) {
  ctx.save();
  ctx.fillStyle = 'rgba(8, 26, 40, 0.42)';
  ctx.fillRect(0, 0, CANVAS_W, CANVAS_H);
  ctx.textAlign = 'center';
  ctx.fillStyle = COLORS.parchment;
  ctx.font = 'bold 76px Georgia, serif';
  ctx.shadowColor = 'rgba(0,0,0,0.6)';
  ctx.shadowBlur = 18;
  ctx.fillText('SALTWIND', CANVAS_W / 2, 180);
  ctx.shadowBlur = 0;
  ctx.font = 'italic 24px Georgia, serif';
  ctx.fillText('a pirate game of wind, cargo and cannon', CANVAS_W / 2, 222);
  ctx.font = '17px Georgia, serif';
  ctx.fillStyle = '#dceef7';
  ctx.fillText('Sail the charted sea. Gather cargo — it pays, but it slows you.', CANVAS_W / 2, 272);
  ctx.fillText('Mind the wind: with it you fly, against it you crawl.', CANVAS_W / 2, 300);
  ctx.fillText('Enemy sails close from the horizon. Sink them for gold.', CANVAS_W / 2, 328);
  const pulse = 0.65 + Math.sin(t * 3) * 0.35;
  ctx.fillStyle = `rgba(242, 193, 78, ${pulse})`;
  ctx.font = 'bold 22px Georgia, serif';
  ctx.fillText('— press Enter or click to set sail —', CANVAS_W / 2, 388);
  ctx.font = '15px system-ui, sans-serif';
  ctx.fillStyle = '#9db8c6';
  ctx.fillText('← → helm • ↑ ↓ sail • Space fire • click sea to sail there', CANVAS_W / 2, 424);
  ctx.restore();
}

export function drawGameOver(ctx, world) {
  ctx.save();
  ctx.fillStyle = 'rgba(8, 26, 40, 0.62)';
  ctx.fillRect(0, 0, CANVAS_W, CANVAS_H);
  ctx.textAlign = 'center';
  ctx.fillStyle = COLORS.parchment;
  ctx.font = 'bold 64px Georgia, serif';
  ctx.fillText('THE VOYAGE ENDS', CANVAS_W / 2, 290);
  ctx.font = 'italic 24px Georgia, serif';
  ctx.fillText('your sloop goes down with her colours flying', CANVAS_W / 2, 336);
  ctx.font = '20px Georgia, serif';
  ctx.fillStyle = '#dceef7';
  ctx.fillText(`Gold gathered: ${world.gold}   •   Ships sunk: ${world.sunk}   •   Reached wave ${world.wave}`, CANVAS_W / 2, 396);
  ctx.fillStyle = COLORS.gold;
  ctx.font = 'bold 20px Georgia, serif';
  ctx.fillText('— press R to sail again —', CANVAS_W / 2, 452);
  ctx.restore();
}

export function drawPaused(ctx) {
  ctx.save();
  ctx.fillStyle = 'rgba(8, 26, 40, 0.5)';
  ctx.fillRect(0, 0, CANVAS_W, CANVAS_H);
  ctx.textAlign = 'center';
  ctx.fillStyle = COLORS.parchment;
  ctx.font = 'bold 48px Georgia, serif';
  ctx.fillText('BECALMED', CANVAS_W / 2, CANVAS_H / 2);
  ctx.font = '18px Georgia, serif';
  ctx.fillText('paused — press P to catch the wind again', CANVAS_W / 2, CANVAS_H / 2 + 40);
  ctx.restore();
}
