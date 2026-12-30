// Enemy types: mites, bats, spinners, rocks and the Cinder Titan boss.
export const ENEMY_TYPES = {
  mite: { hp: 1, r: 14, score: 50, color: '#fbbf24', speed: 95 },
  bat: { hp: 2, r: 16, score: 80, color: '#f472b6', speed: 130 },
  spinner: { hp: 3, r: 18, score: 120, color: '#a78bfa', speed: 95 },
  rock: { hp: 5, r: 22, score: 40, color: '#94a3b8', speed: 55 },
  titan: { hp: 70, r: 62, score: 2000, color: '#fb7185', speed: 42 },
};

export function spawnEnemy(type, x, y, wave, rng) {
  const cfg = ENEMY_TYPES[type];
  const hpScale = 1 + Math.max(0, wave - 4) * 0.12;
  const e = {
    type, x, y, vx: 0, vy: cfg.speed * rng.range(0.9, 1.15),
    hp: Math.round(cfg.hp * hpScale), maxHp: Math.round(cfg.hp * hpScale),
    r: cfg.r, score: cfg.score, color: cfg.color,
    t: rng.range(0, Math.PI * 2), rot: rng.range(0, Math.PI * 2),
    vr: rng.range(-1.5, 1.5), fireTimer: rng.range(1.2, 2.6),
    baseX: x, phase: rng.range(0, Math.PI * 2),
    verts: [], dead: false,
  };
  if (type === 'rock') {
    for (let i = 0; i < 9; i++) e.verts.push(rng.range(0.72, 1.15));
  }
  if (type === 'titan') e.fireTimer = 1.6;
  return e;
}

export function updateEnemy(e, dt, w, h, player, fireEnemyBullet) {
  e.t += dt;
  switch (e.type) {
    case 'mite':
      e.y += e.vy * dt;
      e.x = e.baseX + Math.sin(e.t * 1.6 + e.phase) * 42;
      if (e.y > h * 0.5 && e.fireTimer <= 0 && player.alive) {
        e.fireTimer = 2.8;
        fireEnemyBullet(e, player, 150);
      }
      break;
    case 'bat':
      e.y += e.vy * 0.8 * dt;
      e.x = e.baseX + Math.sin(e.t * 2.6 + e.phase) * 130;
      if (e.fireTimer <= 0 && player.alive && e.y > 40) {
        e.fireTimer = 2.1;
        fireEnemyBullet(e, player, 210);
      }
      break;
    case 'spinner':
      e.y += e.vy * dt;
      e.rot += dt * 3.2;
      e.x = e.baseX + Math.sin(e.t * 1.1 + e.phase) * 70;
      if (e.fireTimer <= 0 && player.alive && e.y > 40) {
        e.fireTimer = 2.4;
        for (const a of [-0.35, 0, 0.35]) {
          const base = Math.atan2(player.y - e.y, player.x - e.x) + a;
          fireEnemyBullet(e, player, 190, base);
        }
      }
      break;
    case 'rock':
      e.y += e.vy * dt;
      e.rot += e.vr * dt;
      e.x += Math.sin(e.t * 0.7 + e.phase) * 18 * dt;
      break;
    case 'titan': {
      e.y = Math.min(e.y + 30 * dt, 120);
      e.x = w / 2 + Math.sin(e.t * 0.55) * (w / 2 - 140);
      e.rot += dt * 0.4;
      if (e.fireTimer <= 0 && player.alive) {
        e.fireTimer = e.hp < e.maxHp * 0.5 ? 1.1 : 1.7;
        const n = 10;
        for (let i = 0; i < n; i++) {
          const a = (i / n) * Math.PI * 2 + e.rot;
          fireEnemyBullet(e, player, 165, a, 46);
        }
      }
      break;
    }
  }
  e.fireTimer -= dt;
  if (e.y > h + 60) e.dead = true;
}

export function drawEnemy(ctx, e, time) {
  ctx.save();
  ctx.translate(e.x, e.y);
  ctx.shadowColor = e.color;
  ctx.shadowBlur = 14;
  switch (e.type) {
    case 'mite': {
      ctx.rotate(Math.sin(e.t * 2) * 0.3);
      ctx.fillStyle = e.color;
      ctx.beginPath();
      ctx.moveTo(0, 14);
      ctx.lineTo(11, -8);
      ctx.lineTo(0, -14);
      ctx.lineTo(-11, -8);
      ctx.closePath();
      ctx.fill();
      ctx.fillStyle = '#451a03';
      ctx.beginPath();
      ctx.arc(0, -2, 4, 0, Math.PI * 2);
      ctx.fill();
      break;
    }
    case 'bat': {
      const flap = Math.sin(e.t * 10) * 0.5;
      ctx.fillStyle = e.color;
      ctx.beginPath();
      ctx.moveTo(0, 10);
      ctx.quadraticCurveTo(-18, -6 - flap * 14, -22, -14 - flap * 10);
      ctx.quadraticCurveTo(-8, -4, 0, -12);
      ctx.quadraticCurveTo(8, -4, 22, -14 - flap * 10);
      ctx.quadraticCurveTo(18, -6 - flap * 14, 0, 10);
      ctx.fill();
      ctx.fillStyle = '#fff';
      ctx.beginPath();
      ctx.arc(-4, -3, 1.8, 0, Math.PI * 2);
      ctx.arc(4, -3, 1.8, 0, Math.PI * 2);
      ctx.fill();
      break;
    }
    case 'spinner': {
      ctx.rotate(e.rot);
      ctx.fillStyle = e.color;
      ctx.beginPath();
      for (let i = 0; i < 8; i++) {
        const a = (i / 8) * Math.PI * 2;
        const r = i % 2 === 0 ? 20 : 8;
        const px = Math.cos(a) * r, py = Math.sin(a) * r;
        if (i === 0) ctx.moveTo(px, py); else ctx.lineTo(px, py);
      }
      ctx.closePath();
      ctx.fill();
      ctx.fillStyle = '#1e1b4b';
      ctx.beginPath();
      ctx.arc(0, 0, 5, 0, Math.PI * 2);
      ctx.fill();
      break;
    }
    case 'rock': {
      ctx.rotate(e.rot);
      ctx.fillStyle = '#64748b';
      ctx.strokeStyle = '#94a3b8';
      ctx.lineWidth = 2;
      ctx.beginPath();
      for (let i = 0; i < e.verts.length; i++) {
        const a = (i / e.verts.length) * Math.PI * 2;
        const r = e.r * e.verts[i];
        const px = Math.cos(a) * r, py = Math.sin(a) * r;
        if (i === 0) ctx.moveTo(px, py); else ctx.lineTo(px, py);
      }
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
      ctx.fillStyle = '#f97316';
      ctx.beginPath();
      ctx.arc(-e.r * 0.25, -e.r * 0.15, 3, 0, Math.PI * 2);
      ctx.fill();
      break;
    }
    case 'titan': {
      ctx.rotate(Math.sin(e.t * 0.8) * 0.12);
      ctx.fillStyle = '#881337';
      ctx.strokeStyle = e.color;
      ctx.lineWidth = 3;
      ctx.beginPath();
      for (let i = 0; i < 6; i++) {
        const a = (i / 6) * Math.PI * 2 + e.rot * 0.2;
        const px = Math.cos(a) * e.r, py = Math.sin(a) * e.r;
        if (i === 0) ctx.moveTo(px, py); else ctx.lineTo(px, py);
      }
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
      const pulse = 1 + 0.15 * Math.sin(time * 5);
      ctx.fillStyle = '#fda4af';
      ctx.beginPath();
      ctx.arc(0, 0, 18 * pulse, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#fff1f2';
      ctx.beginPath();
      ctx.arc(0, 0, 8 * pulse, 0, Math.PI * 2);
      ctx.fill();
      break;
    }
  }
  ctx.restore();
  // Boss / tough-enemy health bar
  if ((e.type === 'titan' || e.maxHp >= 5) && e.hp < e.maxHp) {
    const wBar = e.type === 'titan' ? 110 : 34;
    ctx.fillStyle = 'rgba(0,0,0,0.6)';
    ctx.fillRect(e.x - wBar / 2, e.y - e.r - 12, wBar, 5);
    ctx.fillStyle = e.color;
    ctx.fillRect(e.x - wBar / 2, e.y - e.r - 12, wBar * (e.hp / e.maxHp), 5);
  }
}
