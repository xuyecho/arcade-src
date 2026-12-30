// EMBER DRIFT — a lone ember-spark ship against the Ashen Swarm.
// Wave shooter: WASD/arrows to fly, mouse to aim and fire. Orbs feed the combo
// multiplier, power-ups change the gun, and every 5th wave wakes the Titan.
import { makeRng } from './rng.js';
import { AudioEngine, audio } from './audio.js';
import { Input } from './input.js';
import { Effects } from './effects.js';
import { createPlayer, resetPlayer, updatePlayer, drawPlayer } from './player.js';
import {
  createBullet, createOrb, createPowerUp, POWERUP_KINDS,
  updateProjectiles, updateOrbs, updatePowerUps,
  drawBullets, drawOrbs, drawPowerUps,
} from './projectiles.js';
import { updateEnemy, drawEnemy } from './enemies.js';
import { WaveDirector } from './levels.js';
import { drawHUD, drawTitle, drawGameOver, drawPaused } from './hud.js';
import { demoParams, setupDemo } from './demo.js';

const BEST_KEY = 'ember-drift-best';

class Game {
  constructor(canvas) {
    this.canvas = canvas;
    this.ctx = canvas.getContext('2d');
    this.w = canvas.width;
    this.h = canvas.height;
    this.input = new Input(canvas);
    this.effects = new Effects(this.w, this.h);
    this.rng = makeRng((Math.random() * 1e9) | 0);
    this.director = new WaveDirector(this.w, this.rng);
    this.player = createPlayer(this.w, this.h);
    this.state = 'title';
    this.frozen = false;
    this.time = 0;
    this.score = 0;
    this.best = this.loadBest();
    this.combo = 0;
    this.multiplier = 1;
    this.kills = 0;
    this.bullets = [];
    this.enemyBullets = [];
    this.enemies = [];
    this.orbs = [];
    this.powerups = [];
    this.bannerText = '';
    this.bannerTimer = 0;
    this.nearMissed = new Set();
    this.audio = audio;
  }

  loadBest() {
    try {
      const v = Number(window.localStorage.getItem(BEST_KEY) || '0');
      return Number.isFinite(v) ? v : 0;
    } catch (e) { return 0; }
  }

  saveBest() {
    try { window.localStorage.setItem(BEST_KEY, String(Math.max(this.best, this.score))); } catch (e) { /* storage unavailable */ }
    this.best = Math.max(this.best, this.score);
  }

  startGame() {
    this.score = 0;
    this.combo = 0;
    this.multiplier = 1;
    this.kills = 0;
    this.bullets = [];
    this.enemyBullets = [];
    this.enemies = [];
    this.orbs = [];
    this.powerups = [];
    this.nearMissed = new Set();
    resetPlayer(this.player, this.w, this.h);
    this.director = new WaveDirector(this.w, this.rng);
    this.director.startWave(1);
    this.bannerText = 'WAVE 1';
    this.bannerTimer = 2;
    this.state = 'playing';
    this.audio.ensure();
  }

  spawnBullet(x, y, vx, vy) {
    this.bullets.push(createBullet(x, y, vx, vy, true));
    this.audio.shoot();
  }

  spawnEnemyBullet(e, player, speed, angle, fromR) {
    const a = angle === undefined ? Math.atan2(player.y - e.y, player.x - e.x) : angle;
    const r = fromR === undefined ? e.r + 6 : fromR;
    this.enemyBullets.push(createBullet(e.x + Math.cos(a) * r, e.y + Math.sin(a) * r, Math.cos(a) * speed, Math.sin(a) * speed, false));
    this.audio.enemyShoot();
  }

  addScore(base, x, y, label) {
    const gained = base * this.multiplier;
    this.score += gained;
    if (x !== undefined) this.effects.addText(x, y, `+${gained}${label ? ' ' + label : ''}`, '#fef3c7', 15);
    return gained;
  }

  bumpCombo() {
    this.combo += 1;
    this.multiplier = Math.min(5, 1 + Math.floor(this.combo / 8));
  }

  damagePlayer(x, y) {
    const p = this.player;
    if (!p.alive || p.invuln > 0 || this.state !== 'playing') return;
    if (p.shield > 0) {
      p.shield = 0;
      p.invuln = 1.2;
      this.effects.spawnExplosion(x, y, '#38bdf8', 18);
      this.effects.shake(0.35);
      this.audio.hit();
      this.effects.addText(p.x, p.y - 30, 'SHIELD DOWN', '#38bdf8', 16);
      return;
    }
    p.lives -= 1;
    this.combo = 0;
    this.multiplier = 1;
    this.effects.spawnExplosion(x, y, '#f97316', 34, 320);
    this.effects.shake(0.8);
    this.audio.hit();
    if (p.lives <= 0) {
      p.alive = false;
      this.effects.spawnExplosion(p.x, p.y, '#fbbf24', 60, 420);
      this.audio.gameOver();
      this.saveBest();
      this.state = 'gameover';
    } else {
      p.invuln = 2;
    }
  }

  killEnemy(e) {
    e.dead = true;
    this.kills += 1;
    this.bumpCombo();
    this.addScore(e.score, e.x, e.y);
    this.effects.spawnExplosion(e.x, e.y, e.color, e.type === 'titan' ? 70 : 22, e.type === 'titan' ? 420 : 280);
    this.effects.shake(e.type === 'titan' ? 0.9 : 0.25);
    this.audio.explode(e.type === 'titan');
    const orbCount = e.type === 'titan' ? 6 : e.type === 'rock' ? 2 : 1;
    for (let i = 0; i < orbCount; i++) this.orbs.push(createOrb(e.x, e.y, this.rng));
    if (e.type === 'titan') {
      this.powerups.push(createPowerUp(e.x - 60, e.y, 'spread'));
      this.powerups.push(createPowerUp(e.x, e.y, 'shield'));
      this.powerups.push(createPowerUp(e.x + 60, e.y, 'rapid'));
      this.addScore(0, e.x, e.y - 50, 'TITAN DOWN');
    } else if (this.rng.chance(0.09)) {
      const kinds = ['spread', 'rapid', 'shield'];
      this.powerups.push(createPowerUp(e.x, e.y, this.rng.pick(kinds)));
    } else if (this.rng.chance(0.02) && this.player.lives < 3) {
      this.powerups.push(createPowerUp(e.x, e.y, 'life'));
    }
  }

  applyPowerUp(kind) {
    const p = this.player;
    const def = POWERUP_KINDS[kind];
    if (kind === 'life') {
      p.lives = Math.min(5, p.lives + 1);
    } else if (kind === 'spread') p.spread = def.seconds;
    else if (kind === 'rapid') p.rapid = def.seconds;
    else if (kind === 'shield') p.shield = def.seconds;
    this.effects.addText(p.x, p.y - 34, def.label, def.color, 18);
    this.audio.powerup();
  }

  step(dt, pilot) {
    this.time += dt;
    this.bannerTimer = Math.max(0, this.bannerTimer - dt);
    this.effects.update(dt);
    if (this.state === 'title') {
      if (this.rng.chance(dt * 6)) {
        this.effects.spawnTrail(this.rng.range(60, this.w - 60), this.rng.range(80, this.h - 60), '#fbbf24');
      }
      return;
    }
    if (this.state !== 'playing') return;
    const p = this.player;
    if (!pilot) {
      updatePlayer(p, this.input, dt, this.w, this.h, (x, y, vx, vy) => this.spawnBullet(x, y, vx, vy));
    }
    const waveEvent = this.director.update(dt, this.enemies);
    if (waveEvent === 'wave-start') {
      this.bannerText = `WAVE ${this.director.wave}`;
      this.bannerTimer = 2;
    } else if (waveEvent === 'wave-clear') {
      const bonus = 100 * this.director.wave * this.multiplier;
      this.score += bonus;
      this.effects.addText(this.w / 2, this.h / 2 + 10, `WAVE BONUS +${bonus}`, '#4ade80', 20);
      this.audio.waveClear();
    }
    for (const e of this.enemies) {
      updateEnemy(e, dt, this.w, this.h, p, (en, pl, sp, ang, r) => this.spawnEnemyBullet(en, pl, sp, ang, r));
    }
    this.bullets = updateProjectiles(this.bullets, dt, this.w, this.h);
    this.enemyBullets = updateProjectiles(this.enemyBullets, dt, this.w, this.h);
    this.orbs = updateOrbs(this.orbs, dt, p);
    this.powerups = updatePowerUps(this.powerups, dt, this.h);
    this.collide();
    this.enemies = this.enemies.filter((e) => !e.dead);
    this.audio.update(dt, Math.min(1, this.enemies.length / 12));
  }

  collide() {
    const p = this.player;
    // Player bullets vs enemies
    for (const b of this.bullets) {
      if (b.dead) continue;
      for (const e of this.enemies) {
        if (e.dead) continue;
        const dx = b.x - e.x, dy = b.y - e.y;
        const rr = b.r + e.r;
        if (dx * dx + dy * dy < rr * rr) {
          b.dead = true;
          e.hp -= 1;
          this.effects.spawnExplosion(b.x, b.y, '#fde68a', 3, 120);
          if (e.hp <= 0) this.killEnemy(e);
          break;
        }
      }
    }
    this.bullets = this.bullets.filter((b) => !b.dead);
    // Enemy bullets vs player + near-miss bonus (risk pays)
    if (p.alive) {
      for (const b of this.enemyBullets) {
        if (b.dead) continue;
        const dx = b.x - p.x, dy = b.y - p.y;
        const d2 = dx * dx + dy * dy;
        if (d2 < (b.r + p.r) * (b.r + p.r)) {
          b.dead = true;
          this.damagePlayer(b.x, b.y);
        } else if (d2 < 26 * 26 && !this.nearMissed.has(b)) {
          this.nearMissed.add(b);
          this.score += 10;
          this.effects.addText(p.x, p.y - 28, 'NEAR MISS +10', '#67e8f9', 13);
          this.audio.nearMiss();
        }
      }
      this.enemyBullets = this.enemyBullets.filter((b) => !b.dead);
    }
    // Enemies vs player (ramming)
    if (p.alive) {
      for (const e of this.enemies) {
        if (e.dead) continue;
        const dx = e.x - p.x, dy = e.y - p.y;
        const rr = e.r * 0.85 + p.r;
        if (dx * dx + dy * dy < rr * rr) {
          this.killEnemy(e);
          this.damagePlayer(e.x, e.y);
        }
      }
    }
    // Orbs vs player
    for (const o of this.orbs) {
      if (o.dead || !p.alive) continue;
      const dx = o.x - p.x, dy = o.y - p.y;
      if (dx * dx + dy * dy < (o.r + p.r + 6) * (o.r + p.r + 6)) {
        o.dead = true;
        this.addScore(o.value, o.x, o.y, 'EMBER');
        this.audio.pickup();
      }
    }
    this.orbs = this.orbs.filter((o) => !o.dead);
    // Power-ups vs player
    for (const pu of this.powerups) {
      if (pu.dead || !p.alive) continue;
      const dx = pu.x - p.x, dy = pu.y - p.y;
      if (dx * dx + dy * dy < (pu.r + p.r + 4) * (pu.r + p.r + 4)) {
        pu.dead = true;
        this.applyPowerUp(pu.kind);
      }
    }
    this.powerups = this.powerups.filter((pu) => !pu.dead);
  }

  render() {
    const ctx = this.ctx;
    ctx.save();
    const off = this.effects.shakeOffset();
    ctx.translate(off.x, off.y);
    this.effects.drawBackground(ctx);
    if (this.state === 'title') {
      this.effects.draw(ctx);
      drawTitle(ctx, this, this.time);
    } else {
      for (const e of this.enemies) drawEnemy(ctx, e, this.time);
      drawOrbs(ctx, this.orbs, this.time);
      drawPowerUps(ctx, this.powerups, this.time);
      drawPlayer(ctx, this.player, this.time);
      drawBullets(ctx, this.bullets);
      drawBullets(ctx, this.enemyBullets);
      this.effects.draw(ctx);
      drawHUD(ctx, this);
      if (this.state === 'gameover') drawGameOver(ctx, this);
      else if (this.state === 'paused') drawPaused(ctx, this);
    }
    ctx.restore();
  }

  handleMenuKeys() {
    const input = this.input;
    if (input.pressed('KeyM')) {
      this.audio.ensure();
      this.audio.setMuted(!this.audio.muted);
    }
    if (this.state === 'title') {
      if (input.pressed('Enter', 'Space') || input.consumeClick()) {
        this.audio.ensure();
        this.startGame();
      }
    } else if (this.state === 'playing') {
      if (input.pressed('KeyP')) this.state = 'paused';
    } else if (this.state === 'paused') {
      if (input.pressed('KeyP', 'Enter')) this.state = 'playing';
    } else if (this.state === 'gameover') {
      if (input.pressed('KeyR', 'Enter', 'Space') || input.consumeClick()) this.startGame();
    }
    if (input.pressed('KeyR') && (this.state === 'playing' || this.state === 'paused')) this.startGame();
  }

  frame(now) {
    const dt = Math.min(0.05, (now - (this.lastNow || now)) / 1000 || 0.016);
    this.lastNow = now;
    if (!this.frozen) {
      this.handleMenuKeys();
      this.step(dt, false);
      this.render();
    } else {
      this.render();
    }
    this.input.endFrame();
    requestAnimationFrame((t) => this.frame(t));
  }

  boot() {
    const demo = demoParams();
    if (demo) {
      setupDemo(this, demo);
      requestAnimationFrame((t) => this.frame(t));
      return;
    }
    requestAnimationFrame((t) => this.frame(t));
  }
}

const canvas = document.getElementById('game');
const game = new Game(canvas);
window.__emberDrift = game; // handy for play-testing in devtools
game.boot();
