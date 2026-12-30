// Starfield, nebula backdrop, particles, floating score text, screen shake.
import { makeRng } from './rng.js';

export class Effects {
  constructor(w, h) {
    this.w = w;
    this.h = h;
    const rng = makeRng(1337);
    this.stars = [];
    for (let i = 0; i < 150; i++) {
      this.stars.push({ x: rng.range(0, w), y: rng.range(0, h), z: rng.range(0.3, 1), tw: rng.range(0, Math.PI * 2) });
    }
    this.particles = [];
    this.texts = [];
    this.trauma = 0;
    this.nebula = this.buildNebula(w, h);
    this.time = 0;
  }

  buildNebula(w, h) {
    const c = document.createElement('canvas');
    c.width = w;
    c.height = h;
    const g = c.getContext('2d');
    const blobs = [
      [0.22, 0.25, 420, 'rgba(124, 58, 237, 0.20)'],
      [0.82, 0.18, 380, 'rgba(8, 145, 178, 0.18)'],
      [0.65, 0.85, 460, 'rgba(234, 88, 12, 0.13)'],
      [0.15, 0.85, 300, 'rgba(190, 24, 93, 0.14)'],
      [0.5, 0.5, 520, 'rgba(30, 58, 138, 0.16)'],
    ];
    for (const [fx, fy, r, color] of blobs) {
      const grad = g.createRadialGradient(fx * w, fy * h, 0, fx * w, fy * h, r);
      grad.addColorStop(0, color);
      grad.addColorStop(1, 'rgba(0,0,0,0)');
      g.fillStyle = grad;
      g.fillRect(0, 0, w, h);
    }
    return c;
  }

  shake(amount) { this.trauma = Math.min(1, this.trauma + amount); }

  spawnExplosion(x, y, color, n, speed = 260) {
    for (let i = 0; i < n; i++) {
      const a = Math.random() * Math.PI * 2;
      const s = speed * (0.3 + Math.random() * 0.9);
      this.particles.push({
        x, y, vx: Math.cos(a) * s, vy: Math.sin(a) * s,
        life: 0, maxLife: 0.4 + Math.random() * 0.5,
        size: 2 + Math.random() * 4, color, drag: 0.92,
      });
    }
  }

  spawnTrail(x, y, color) {
    this.particles.push({
      x: x + (Math.random() - 0.5) * 6, y: y + (Math.random() - 0.5) * 6,
      vx: (Math.random() - 0.5) * 30, vy: 60 + Math.random() * 60,
      life: 0, maxLife: 0.35, size: 2 + Math.random() * 3, color, drag: 0.98,
    });
  }

  addText(x, y, text, color, size = 16) {
    this.texts.push({ x, y, text, color, size, life: 0, maxLife: 1.1 });
  }

  update(dt) {
    this.time += dt;
    this.trauma = Math.max(0, this.trauma - dt * 1.6);
    for (const s of this.stars) {
      s.y += 12 * s.z * dt;
      s.tw += dt * 2;
      if (s.y > this.h) { s.y = -2; s.x = Math.random() * this.w; }
    }
    for (const p of this.particles) {
      p.life += dt;
      p.x += p.vx * dt;
      p.y += p.vy * dt;
      p.vx *= p.drag;
      p.vy *= p.drag;
    }
    this.particles = this.particles.filter((p) => p.life < p.maxLife);
    for (const t of this.texts) { t.life += dt; t.y -= 34 * dt; }
    this.texts = this.texts.filter((t) => t.life < t.maxLife);
  }

  shakeOffset() {
    const s = this.trauma * this.trauma * 14;
    return { x: (Math.random() - 0.5) * s, y: (Math.random() - 0.5) * s };
  }

  drawBackground(ctx) {
    const grad = ctx.createLinearGradient(0, 0, 0, this.h);
    grad.addColorStop(0, '#070818');
    grad.addColorStop(0.55, '#0a0618');
    grad.addColorStop(1, '#12060d');
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, this.w, this.h);
    ctx.drawImage(this.nebula, 0, 0);
    for (const s of this.stars) {
      const a = 0.35 + 0.65 * Math.abs(Math.sin(s.tw));
      ctx.globalAlpha = a * s.z;
      ctx.fillStyle = s.z > 0.8 ? '#fff7cc' : '#c7d2fe';
      ctx.fillRect(s.x, s.y, s.z > 0.8 ? 2.5 : 1.6, s.z > 0.8 ? 2.5 : 1.6);
    }
    ctx.globalAlpha = 1;
  }

  draw(ctx) {
    for (const p of this.particles) {
      const a = 1 - p.life / p.maxLife;
      ctx.globalAlpha = a;
      ctx.fillStyle = p.color;
      ctx.beginPath();
      ctx.arc(p.x, p.y, p.size * a + 0.5, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.globalAlpha = 1;
    for (const t of this.texts) {
      const a = t.life < 0.7 ? 1 : 1 - (t.life - 0.7) / 0.4;
      ctx.globalAlpha = Math.max(0, a);
      ctx.font = `bold ${t.size}px "Segoe UI", system-ui, sans-serif`;
      ctx.textAlign = 'center';
      ctx.fillStyle = t.color;
      ctx.fillText(t.text, t.x, t.y);
    }
    ctx.globalAlpha = 1;
  }
}
