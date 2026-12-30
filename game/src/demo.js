// Deterministic demo states for screenshots: ?shot=title|play|intense|over&seed=N
// Each state pre-simulates fixed 60 Hz steps with a seeded RNG, then freezes
// updates so a headless screenshot always captures the same frame.
import { makeRng } from './rng.js';

export function demoParams() {
  const q = new URLSearchParams(window.location.search);
  const shot = q.get('shot');
  if (!shot) return null;
  return { shot, seed: Number(q.get('seed') || '7') };
}

function autopilot(game, dt) {
  const p = game.player;
  if (!p.alive) return;
  // Pilot mode skips updatePlayer, so tick the player's own timers here.
  p.fireCooldown -= dt;
  p.invuln = Math.max(0, p.invuln - dt);
  p.shield = Math.max(0, p.shield - dt);
  p.spread = Math.max(0, p.spread - dt);
  p.rapid = Math.max(0, p.rapid - dt);
  // Weave across the lower third, always firing at the nearest enemy.
  const t = game.time;
  let targetX = game.w / 2 + Math.sin(t * 1.3) * (game.w / 2 - 140);
  const targetY = game.h - 110 + Math.sin(t * 2.1) * 40;
  // Dodge: if an enemy bullet is close, sidestep away from it.
  for (const b of game.enemyBullets) {
    const dx = b.x - p.x, dy = b.y - p.y;
    if (dx * dx + dy * dy < 90 * 90) {
      targetX += dx > 0 ? -170 : 170;
      break;
    }
  }
  targetX = Math.max(30, Math.min(game.w - 30, targetX));
  p.x += Math.max(-p.speed * dt, Math.min(p.speed * dt, targetX - p.x));
  p.y += Math.max(-p.speed * dt, Math.min(p.speed * dt, targetY - p.y));
  let nearest = null, nd = Infinity;
  for (const e of game.enemies) {
    const d = Math.hypot(e.x - p.x, e.y - p.y);
    if (d < nd) { nd = d; nearest = e; }
  }
  if (nearest) {
    // Lead the target: aim where it will be when the bullet arrives.
    const flight = nd / 720;
    p.aimX = nearest.x + nearest.vx * flight;
    p.aimY = nearest.y + nearest.vy * flight;
  }
  if (p.fireCooldown <= 0) {
    p.fireCooldown = p.rapid > 0 ? 0.11 : 0.13;
    const baseAngle = Math.atan2(p.aimY - p.y, p.aimX - p.x);
    const shots = p.spread > 0 ? [-0.22, 0, 0.22] : [0];
    for (const off of shots) {
      const a = baseAngle + off;
      game.spawnBullet(p.x + Math.cos(a) * 20, p.y + Math.sin(a) * 20, Math.cos(a) * 720, Math.sin(a) * 720);
    }
  }
}

export function setupDemo(game, params) {
  const { shot, seed } = params;
  game.rng = makeRng(seed);
  game.director.rng = game.rng;
  const step = (n, pilot) => {
    for (let i = 0; i < n; i++) {
      if (pilot) autopilot(game, 1 / 60);
      game.step(1 / 60, pilot);
      if (game.state !== 'playing') break;
    }
  };
  if (shot === 'title') {
    game.state = 'title';
    for (let i = 0; i < 40; i++) {
      game.effects.spawnTrail(game.rng.range(80, game.w - 80), game.rng.range(120, game.h - 80), '#fbbf24');
    }
    game.effects.update(0.4);
  } else if (shot === 'play') {
    game.startGame();
    game.director.startWave(3);
    step(420, true);
  } else if (shot === 'intense') {
    game.startGame();
    game.director.startWave(5); // wave 5 wakes the Cinder Titan
    step(780, true);
  } else if (shot === 'over') {
    game.startGame();
    game.director.startWave(2);
    step(480, true);
    // Force the end honestly through the damage path: three lethal hits.
    for (let i = 0; i < 3 && game.state === 'playing'; i++) {
      game.player.invuln = 0;
      game.player.shield = 0;
      game.damagePlayer(game.player.x, game.player.y);
      game.step(1 / 60, false);
      game.player.invuln = 0;
    }
    game.step(1 / 60, false);
  }
  game.frozen = true; // freeze updates: the screenshot frame stays put
  game.render();
}
