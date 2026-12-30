// Wave director: builds each wave's spawn queue and paces the escalation.
import { spawnEnemy } from './enemies.js';

export class WaveDirector {
  constructor(w, rng) {
    this.w = w;
    this.rng = rng;
    this.wave = 0;
    this.queue = [];
    this.spawnTimer = 0;
    this.betweenTimer = 0;
    this.active = false;
    this.boss = null;
  }

  startWave(n) {
    this.wave = n;
    this.queue = [];
    const count = 7 + n * 3;
    const pool = ['mite'];
    if (n >= 2) pool.push('bat', 'bat');
    if (n >= 3) pool.push('spinner');
    if (n >= 4) pool.push('rock', 'rock');
    if (n >= 6) pool.push('bat', 'spinner', 'spinner');
    for (let i = 0; i < count; i++) this.queue.push(this.rng.pick(pool));
    if (n % 5 === 0) this.queue.unshift('titan');
    // Shuffle the non-boss part.
    const head = this.queue[0] === 'titan' ? ['titan'] : [];
    const rest = this.queue.slice(head.length);
    for (let i = rest.length - 1; i > 0; i--) {
      const j = Math.floor(this.rng.next() * (i + 1));
      [rest[i], rest[j]] = [rest[j], rest[i]];
    }
    this.queue = head.concat(rest);
    this.spawnTimer = 0.4;
    this.active = true;
    this.betweenTimer = 0;
  }

  update(dt, enemies) {
    if (!this.active) {
      this.betweenTimer -= dt;
      if (this.betweenTimer <= 0 && enemies.length === 0) {
        this.startWave(this.wave + 1);
        return 'wave-start';
      }
      return null;
    }
    this.spawnTimer -= dt;
    if (this.queue.length > 0 && this.spawnTimer <= 0) {
      const type = this.queue.shift();
      const x = type === 'titan' ? this.w / 2 : this.rng.range(50, this.w - 50);
      enemies.push(spawnEnemy(type, x, type === 'titan' ? -70 : -30, this.wave, this.rng));
      if (type === 'titan') this.boss = enemies[enemies.length - 1];
      const gap = Math.max(0.22, 0.85 - this.wave * 0.05);
      this.spawnTimer = this.rng.range(gap * 0.6, gap * 1.3);
    }
    if (this.queue.length === 0 && enemies.length === 0) {
      this.active = false;
      this.betweenTimer = 2.2;
      return 'wave-clear';
    }
    return null;
  }

  bossAlive() {
    return this.boss && !this.boss.dead;
  }
}
