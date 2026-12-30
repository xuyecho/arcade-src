// All screens: HUD, title, wave banner, pause and game over. Canvas-drawn so
// every screenshot shows the complete arcade state.
const FONT = '"Segoe UI", system-ui, sans-serif';

export function drawHUD(ctx, game) {
  const { w, h } = game;
  const p = game.player;
  ctx.save();
  ctx.textBaseline = 'alphabetic';
  // Top bar backdrop
  ctx.fillStyle = 'rgba(2, 4, 16, 0.55)';
  ctx.fillRect(0, 0, w, 58);
  ctx.strokeStyle = 'rgba(251, 191, 36, 0.35)';
  ctx.lineWidth = 1;
  ctx.beginPath();
  ctx.moveTo(0, 58);
  ctx.lineTo(w, 58);
  ctx.stroke();
  // Lives, top-left corner, as little ships
  ctx.textAlign = 'left';
  ctx.font = `bold 15px ${FONT}`;
  ctx.fillStyle = '#fca5a5';
  ctx.fillText('LIVES', 18, 24);
  for (let i = 0; i < Math.max(0, p.lives); i++) {
    const x = 26 + i * 26;
    ctx.fillStyle = '#fbbf24';
    ctx.beginPath();
    ctx.moveTo(x, 34);
    ctx.lineTo(x + 8, 50);
    ctx.lineTo(x, 45);
    ctx.lineTo(x - 8, 50);
    ctx.closePath();
    ctx.fill();
  }
  if (p.shield > 0) {
    ctx.fillStyle = '#38bdf8';
    ctx.font = `bold 13px ${FONT}`;
    ctx.fillText(`SHIELD ${Math.ceil(p.shield)}s`, 18, 68);
  }
  // Score, top center, big
  ctx.textAlign = 'center';
  ctx.fillStyle = '#fef3c7';
  ctx.font = `800 30px ${FONT}`;
  ctx.shadowColor = '#f97316';
  ctx.shadowBlur = 12;
  ctx.fillText(String(game.score).padStart(6, '0'), w / 2, 36);
  ctx.shadowBlur = 0;
  ctx.font = `bold 12px ${FONT}`;
  ctx.fillStyle = '#fbbf24';
  ctx.fillText('S C O R E', w / 2, 52);
  // Combo multiplier under the score
  if (game.multiplier > 1) {
    ctx.font = `800 15px ${FONT}`;
    ctx.fillStyle = '#f472b6';
    ctx.fillText(`COMBO x${game.multiplier}`, w / 2, 76);
    ctx.fillStyle = 'rgba(244, 114, 182, 0.35)';
    ctx.fillRect(w / 2 - 40, 82, 80, 4);
    ctx.fillStyle = '#f472b6';
    ctx.fillRect(w / 2 - 40, 82, 80 * Math.min(1, game.combo / 8), 4);
  }
  // Wave, top-right corner
  ctx.textAlign = 'right';
  ctx.fillStyle = '#a5f3fc';
  ctx.font = `800 24px ${FONT}`;
  ctx.fillText(`WAVE ${game.director.wave}`, w - 18, 34);
  ctx.font = `bold 12px ${FONT}`;
  ctx.fillStyle = '#67e8f9';
  ctx.fillText('EMBER DRIFT', w - 18, 52);
  // Active power-up timers, right edge below wave
  let py = 78;
  ctx.textAlign = 'right';
  ctx.font = `bold 13px ${FONT}`;
  if (p.spread > 0) { ctx.fillStyle = '#f472b6'; ctx.fillText(`TRI-SHOT ${Math.ceil(p.spread)}s`, w - 18, py); py += 18; }
  if (p.rapid > 0) { ctx.fillStyle = '#a78bfa'; ctx.fillText(`OVERDRIVE ${Math.ceil(p.rapid)}s`, w - 18, py); py += 18; }
  // Boss bar
  if (game.director.bossAlive()) {
    const boss = game.director.boss;
    const bw = 420;
    ctx.textAlign = 'center';
    ctx.font = `800 14px ${FONT}`;
    ctx.fillStyle = '#fb7185';
    ctx.fillText('CINDER TITAN', w / 2, 100);
    ctx.fillStyle = 'rgba(0,0,0,0.6)';
    ctx.fillRect(w / 2 - bw / 2, 106, bw, 10);
    ctx.fillStyle = '#fb7185';
    ctx.fillRect(w / 2 - bw / 2, 106, bw * Math.max(0, boss.hp / boss.maxHp), 10);
    ctx.strokeStyle = '#fb7185';
    ctx.strokeRect(w / 2 - bw / 2, 106, bw, 10);
  }
  // Wave banner
  if (game.bannerTimer > 0) {
    const a = Math.min(1, game.bannerTimer);
    ctx.globalAlpha = a;
    ctx.textAlign = 'center';
    ctx.font = `800 54px ${FONT}`;
    ctx.fillStyle = '#fef3c7';
    ctx.shadowColor = '#f97316';
    ctx.shadowBlur = 24;
    ctx.fillText(game.bannerText, w / 2, h / 2 - 60);
    ctx.shadowBlur = 0;
    ctx.globalAlpha = 1;
  }
  ctx.restore();
}

export function drawTitle(ctx, game, time) {
  const { w, h } = game;
  ctx.save();
  ctx.fillStyle = 'rgba(2, 4, 16, 0.45)';
  ctx.fillRect(0, 0, w, h);
  ctx.textAlign = 'center';
  // Title
  ctx.font = `800 92px ${FONT}`;
  const grad = ctx.createLinearGradient(0, h * 0.22, 0, h * 0.38);
  grad.addColorStop(0, '#fef3c7');
  grad.addColorStop(0.5, '#fbbf24');
  grad.addColorStop(1, '#ea580c');
  ctx.fillStyle = grad;
  ctx.shadowColor = '#f97316';
  ctx.shadowBlur = 34;
  ctx.fillText('EMBER DRIFT', w / 2, h * 0.36);
  ctx.shadowBlur = 0;
  ctx.font = `bold 22px ${FONT}`;
  ctx.fillStyle = '#a5f3fc';
  ctx.fillText('A lone spark against the Ashen Swarm — how long can you burn?', w / 2, h * 0.36 + 44);
  // Decorative hero ship hovering above the controls card.
  ctx.save();
  ctx.translate(w / 2, h * 0.46);
  const bob = Math.sin(time * 2) * 5;
  ctx.translate(0, bob);
  ctx.shadowColor = '#f97316';
  ctx.shadowBlur = 22;
  ctx.fillStyle = '#fb923c';
  ctx.beginPath();
  ctx.moveTo(-7, 16);
  ctx.lineTo(0, 16 + 18 + Math.sin(time * 9) * 4);
  ctx.lineTo(7, 16);
  ctx.closePath();
  ctx.fill();
  const hull = ctx.createLinearGradient(0, -24, 0, 16);
  hull.addColorStop(0, '#fef3c7');
  hull.addColorStop(0.45, '#fbbf24');
  hull.addColorStop(1, '#ea580c');
  ctx.fillStyle = hull;
  ctx.beginPath();
  ctx.moveTo(0, -24);
  ctx.lineTo(13, 12);
  ctx.lineTo(6, 17);
  ctx.lineTo(0, 11);
  ctx.lineTo(-6, 17);
  ctx.lineTo(-13, 12);
  ctx.closePath();
  ctx.fill();
  ctx.shadowBlur = 0;
  ctx.fillStyle = '#7dd3fc';
  ctx.beginPath();
  ctx.arc(0, -7, 4.2, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();
  // Controls card
  const cw = 620, ch = 168, cx = w / 2 - cw / 2, cy = h * 0.52;
  ctx.fillStyle = 'rgba(2, 6, 23, 0.78)';
  ctx.strokeStyle = 'rgba(251, 191, 36, 0.5)';
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.roundRect(cx, cy, cw, ch, 14);
  ctx.fill();
  ctx.stroke();
  ctx.fillStyle = '#e2e8f0';
  ctx.font = `16px ${FONT}`;
  const lines = [
    'MOVE  —  WASD / Arrow keys',
    'AIM + FIRE  —  Mouse (hold to shoot)',
    'Collect ember orbs to raise your COMBO multiplier.',
    'Grab power-ups: TRI-SHOT  •  OVERDRIVE  •  AEGIS SHIELD  •  +1 LIFE',
    'Near misses pay +10. Every 5th wave wakes the CINDER TITAN.',
  ];
  lines.forEach((line, i) => ctx.fillText(line, w / 2, cy + 34 + i * 26));
  // Start prompt, pulsing
  const pulse = 0.65 + 0.35 * Math.sin(time * 4);
  ctx.globalAlpha = pulse;
  ctx.font = `800 30px ${FONT}`;
  ctx.fillStyle = '#fef3c7';
  ctx.fillText('PRESS ENTER OR CLICK TO START', w / 2, cy + ch + 62);
  ctx.globalAlpha = 1;
  // Best score + credits
  ctx.font = `bold 16px ${FONT}`;
  ctx.fillStyle = '#94a3b8';
  const best = game.best > 0 ? `BEST  ${String(game.best).padStart(6, '0')}` : 'NO PILOT HAS FLOWN YET — BE THE FIRST';
  ctx.fillText(best, w / 2, h - 56);
  ctx.fillText('M — mute   •   P — pause   •   R — restart', w / 2, h - 30);
  ctx.restore();
}

export function drawGameOver(ctx, game) {
  const { w, h } = game;
  ctx.save();
  ctx.fillStyle = 'rgba(2, 2, 10, 0.62)';
  ctx.fillRect(0, 0, w, h);
  ctx.textAlign = 'center';
  ctx.font = `800 76px ${FONT}`;
  ctx.fillStyle = '#f87171';
  ctx.shadowColor = '#dc2626';
  ctx.shadowBlur = 28;
  ctx.fillText('GAME OVER', w / 2, h * 0.34);
  ctx.shadowBlur = 0;
  ctx.font = `bold 20px ${FONT}`;
  ctx.fillStyle = '#fca5a5';
  ctx.fillText('THE DRIFT GOES DARK — BUT EMBERS NEVER DIE', w / 2, h * 0.34 + 40);
  // Final score panel
  const pw = 520, ph = 210, px = w / 2 - pw / 2, py = h * 0.44;
  ctx.fillStyle = 'rgba(2, 6, 23, 0.85)';
  ctx.strokeStyle = 'rgba(251, 191, 36, 0.6)';
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.roundRect(px, py, pw, ph, 14);
  ctx.fill();
  ctx.stroke();
  ctx.fillStyle = '#fbbf24';
  ctx.font = `bold 16px ${FONT}`;
  ctx.fillText('FINAL SCORE', w / 2, py + 36);
  ctx.fillStyle = '#fef3c7';
  ctx.font = `800 58px ${FONT}`;
  ctx.fillText(String(game.score).padStart(6, '0'), w / 2, py + 104);
  ctx.fillStyle = '#a5f3fc';
  ctx.font = `bold 18px ${FONT}`;
  ctx.fillText(`WAVE ${game.director.wave}  •  KILLS ${game.kills}  •  BEST ${String(Math.max(game.best, game.score)).padStart(6, '0')}`, w / 2, py + 150);
  if (game.score > 0 && game.score >= game.best) {
    ctx.fillStyle = '#4ade80';
    ctx.font = `800 20px ${FONT}`;
    ctx.fillText('★ NEW BEST SCORE ★', w / 2, py + 184);
  }
  const pulse = 0.65 + 0.35 * Math.sin(game.time * 4);
  ctx.globalAlpha = pulse;
  ctx.fillStyle = '#fef3c7';
  ctx.font = `800 26px ${FONT}`;
  ctx.fillText('PRESS R OR ENTER TO FLY AGAIN', w / 2, py + ph + 58);
  ctx.globalAlpha = 1;
  ctx.restore();
}

export function drawPaused(ctx, game) {
  const { w, h } = game;
  ctx.save();
  ctx.fillStyle = 'rgba(2, 4, 16, 0.6)';
  ctx.fillRect(0, 0, w, h);
  ctx.textAlign = 'center';
  ctx.font = `800 54px ${FONT}`;
  ctx.fillStyle = '#fef3c7';
  ctx.fillText('PAUSED', w / 2, h / 2 - 10);
  ctx.font = `bold 20px ${FONT}`;
  ctx.fillStyle = '#94a3b8';
  ctx.fillText('Press P to resume', w / 2, h / 2 + 34);
  ctx.restore();
}
