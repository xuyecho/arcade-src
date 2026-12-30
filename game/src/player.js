// The player's ember-spark ship: movement, firing, lives, power-up timers.
export function createPlayer(w, h) {
  return {
    x: w / 2, y: h - 110, vx: 0, vy: 0, r: 14,
    speed: 380, lives: 3, alive: true,
    invuln: 0, shield: 0, spread: 0, rapid: 0,
    fireCooldown: 0, tilt: 0, aimX: w / 2, aimY: h / 2,
    thrust: 0,
  };
}

export function resetPlayer(p, w, h) {
  p.x = w / 2; p.y = h - 110; p.vx = 0; p.vy = 0;
  p.lives = 3; p.alive = true; p.invuln = 2; p.shield = 0;
  p.spread = 0; p.rapid = 0; p.fireCooldown = 0; p.tilt = 0;
}

export function updatePlayer(p, input, dt, w, h, fireBullet) {
  if (!p.alive) return;
  let ax = 0, ay = 0;
  if (input.down('ArrowLeft', 'KeyA')) ax -= 1;
  if (input.down('ArrowRight', 'KeyD')) ax += 1;
  if (input.down('ArrowUp', 'KeyW')) ay -= 1;
  if (input.down('ArrowDown', 'KeyS')) ay += 1;
  const len = Math.hypot(ax, ay) || 1;
  ax /= len; ay /= len;
  p.vx = ax * p.speed;
  p.vy = ay * p.speed;
  p.x = Math.max(24, Math.min(w - 24, p.x + p.vx * dt));
  p.y = Math.max(h * 0.35, Math.min(h - 28, p.y + p.vy * dt));
  p.tilt += ((ax * 0.35) - p.tilt) * Math.min(1, dt * 10);
  p.thrust = Math.max(0, p.thrust - dt * 3) + (ay < 0 ? dt * 6 : 0);
  p.aimX = input.mouse.x;
  p.aimY = input.mouse.y;
  p.invuln = Math.max(0, p.invuln - dt);
  p.shield = Math.max(0, p.shield - dt);
  p.spread = Math.max(0, p.spread - dt);
  p.rapid = Math.max(0, p.rapid - dt);
  p.fireCooldown -= dt;
  const firing = input.mouse.down || input.down('Space');
  if (firing && p.fireCooldown <= 0) {
    p.fireCooldown = p.rapid > 0 ? 0.11 : 0.19;
    const baseAngle = Math.atan2(p.aimY - p.y, p.aimX - p.x);
    const shots = p.spread > 0 ? [-0.22, 0, 0.22] : [0];
    for (const off of shots) {
      const a = baseAngle + off;
      fireBullet(p.x + Math.cos(a) * 20, p.y + Math.sin(a) * 20, Math.cos(a) * 720, Math.sin(a) * 720);
    }
  }
}

export function drawPlayer(ctx, p, time) {
  if (!p.alive) return;
  if (p.invuln > 0 && Math.floor(time * 14) % 2 === 0) return; // blink while invulnerable
  ctx.save();
  ctx.translate(p.x, p.y);
  const angle = Math.atan2(p.aimY - p.y, p.aimX - p.x);
  ctx.rotate(angle + Math.PI / 2);
  // Engine flame
  const flame = 16 + Math.sin(time * 30) * 4 + p.thrust * 8;
  ctx.globalAlpha = 0.9;
  ctx.fillStyle = '#fb923c';
  ctx.beginPath();
  ctx.moveTo(-6, 12);
  ctx.lineTo(0, 12 + flame);
  ctx.lineTo(6, 12);
  ctx.closePath();
  ctx.fill();
  ctx.globalAlpha = 1;
  // Hull: sleek ember dart
  ctx.shadowColor = '#f97316';
  ctx.shadowBlur = 18;
  const body = ctx.createLinearGradient(0, -20, 0, 14);
  body.addColorStop(0, '#fef3c7');
  body.addColorStop(0.45, '#fbbf24');
  body.addColorStop(1, '#ea580c');
  ctx.fillStyle = body;
  ctx.beginPath();
  ctx.moveTo(0, -20);
  ctx.lineTo(11, 10);
  ctx.lineTo(5, 14);
  ctx.lineTo(0, 9);
  ctx.lineTo(-5, 14);
  ctx.lineTo(-11, 10);
  ctx.closePath();
  ctx.fill();
  ctx.shadowBlur = 0;
  // Cockpit
  ctx.fillStyle = '#7dd3fc';
  ctx.beginPath();
  ctx.arc(0, -6, 3.6, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();
  // Shield ring
  if (p.shield > 0) {
    ctx.save();
    ctx.globalAlpha = 0.55 + 0.25 * Math.sin(time * 8);
    ctx.strokeStyle = '#38bdf8';
    ctx.lineWidth = 2.5;
    ctx.beginPath();
    ctx.arc(p.x, p.y, 26, 0, Math.PI * 2);
    ctx.stroke();
    ctx.restore();
  }
}
