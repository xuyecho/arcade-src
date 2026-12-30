// Bullets, ember orbs (score pickups) and power-ups.
export function createBullet(x, y, vx, vy, friendly) {
  return { x, y, vx, vy, r: friendly ? 4 : 5, friendly, life: 0, dead: false };
}

export function createOrb(x, y, rng) {
  return {
    x, y, vx: rng.range(-40, 40), vy: rng.range(30, 90),
    r: 7, value: 25, life: 0, maxLife: 9, dead: false,
  };
}

export const POWERUP_KINDS = {
  spread: { color: '#f472b6', label: 'TRI-SHOT', seconds: 12 },
  rapid: { color: '#a78bfa', label: 'OVERDRIVE', seconds: 10 },
  shield: { color: '#38bdf8', label: 'AEGIS SHIELD', seconds: 14 },
  life: { color: '#4ade80', label: '+1 LIFE', seconds: 0 },
};

export function createPowerUp(x, y, kind) {
  return { x, y, vy: 55, kind, r: 13, life: 0, maxLife: 11, dead: false };
}

export function updateProjectiles(list, dt, w, h) {
  for (const b of list) {
    b.life += dt;
    b.x += b.vx * dt;
    b.y += b.vy * dt;
    if (b.x < -20 || b.x > w + 20 || b.y < -20 || b.y > h + 20 || b.life > 4) b.dead = true;
  }
  return list.filter((b) => !b.dead);
}

export function updateOrbs(orbs, dt, player, magnetR = 130) {
  for (const o of orbs) {
    o.life += dt;
    if (player.alive) {
      const dx = player.x - o.x, dy = player.y - o.y;
      const d = Math.hypot(dx, dy);
      if (d < magnetR && d > 1) {
        const pull = 620 * (1 - d / magnetR) + 120;
        o.vx += (dx / d) * pull * dt;
        o.vy += (dy / d) * pull * dt;
      }
    }
    o.x += o.vx * dt;
    o.y += o.vy * dt;
    o.vx *= 0.985; o.vy *= 0.985;
    if (o.life > o.maxLife) o.dead = true;
  }
  return orbs.filter((o) => !o.dead);
}

export function updatePowerUps(list, dt, h) {
  for (const p of list) {
    p.life += dt;
    p.y += p.vy * dt;
    if (p.y > h + 20 || p.life > p.maxLife) p.dead = true;
  }
  return list.filter((p) => !p.dead);
}

export function drawBullets(ctx, bullets) {
  for (const b of bullets) {
    ctx.save();
    if (b.friendly) {
      // Bright tracer streak along the bullet's travel direction.
      const tx = b.x - b.vx * 0.028, ty = b.y - b.vy * 0.028;
      ctx.shadowColor = '#fde68a';
      ctx.shadowBlur = 12;
      ctx.strokeStyle = '#fef08a';
      ctx.lineWidth = 4;
      ctx.lineCap = 'round';
      ctx.beginPath();
      ctx.moveTo(tx, ty);
      ctx.lineTo(b.x, b.y);
      ctx.stroke();
      ctx.fillStyle = '#fff';
      ctx.beginPath();
      ctx.arc(b.x, b.y, 2.4, 0, Math.PI * 2);
      ctx.fill();
    } else {
      ctx.shadowColor = '#f43f5e';
      ctx.shadowBlur = 10;
      ctx.fillStyle = '#fb7185';
      ctx.beginPath();
      ctx.arc(b.x, b.y, b.r, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#fecdd3';
      ctx.beginPath();
      ctx.arc(b.x, b.y, 2, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.restore();
  }
}

export function drawOrbs(ctx, orbs, time) {
  for (const o of orbs) {
    const pulse = 1 + 0.2 * Math.sin(time * 6 + o.x);
    ctx.save();
    ctx.shadowColor = '#fbbf24';
    ctx.shadowBlur = 12;
    ctx.fillStyle = '#fbbf24';
    ctx.beginPath();
    ctx.arc(o.x, o.y, o.r * pulse, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#fffbeb';
    ctx.beginPath();
    ctx.arc(o.x, o.y, o.r * 0.45, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  }
}

export function drawPowerUps(ctx, powerups, time) {
  for (const p of powerups) {
    const kind = POWERUP_KINDS[p.kind];
    const bob = Math.sin(time * 4 + p.x) * 3;
    ctx.save();
    ctx.translate(p.x, p.y + bob);
    ctx.shadowColor = kind.color;
    ctx.shadowBlur = 14;
    ctx.fillStyle = 'rgba(4, 6, 20, 0.85)';
    ctx.strokeStyle = kind.color;
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.arc(0, 0, p.r + 2, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
    ctx.shadowBlur = 0;
    ctx.fillStyle = kind.color;
    ctx.font = 'bold 15px "Segoe UI", system-ui, sans-serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    const glyph = { spread: '✦', rapid: '≫', shield: '◈', life: '♥' }[p.kind];
    ctx.fillText(glyph, 0, 1);
    ctx.restore();
  }
}
