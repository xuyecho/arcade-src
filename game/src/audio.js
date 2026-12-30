// All sound is synthesized with WebAudio: no audio files, no network.
export class AudioEngine {
  constructor() {
    this.ctx = null;
    this.master = null;
    this.muted = false;
    this.musicStep = 0;
    this.musicTimer = 0;
  }

  ensure() {
    if (!this.ctx) {
      try {
        const AC = window.AudioContext || window.webkitAudioContext;
        this.ctx = new AC();
        this.master = this.ctx.createGain();
        this.master.gain.value = 0.5;
        this.master.connect(this.ctx.destination);
      } catch (e) { this.ctx = null; }
    }
    if (this.ctx && this.ctx.state === 'suspended') void this.ctx.resume();
  }

  setMuted(m) {
    this.muted = m;
    if (this.master) this.master.gain.value = m ? 0 : 0.5;
  }

  tone(freq, dur, type, vol, slideTo, delay = 0) {
    if (!this.ctx || this.muted) return;
    const t0 = this.ctx.currentTime + delay;
    const osc = this.ctx.createOscillator();
    const gain = this.ctx.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(freq, t0);
    if (slideTo) osc.frequency.exponentialRampToValueAtTime(Math.max(1, slideTo), t0 + dur);
    gain.gain.setValueAtTime(vol, t0);
    gain.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
    osc.connect(gain);
    gain.connect(this.master);
    osc.start(t0);
    osc.stop(t0 + dur + 0.02);
  }

  noise(dur, vol, filterFreq, delay = 0) {
    if (!this.ctx || this.muted) return;
    const t0 = this.ctx.currentTime + delay;
    const len = Math.max(1, Math.floor(this.ctx.sampleRate * dur));
    const buffer = this.ctx.createBuffer(1, len, this.ctx.sampleRate);
    const data = buffer.getChannelData(0);
    for (let i = 0; i < len; i++) data[i] = (Math.random() * 2 - 1) * (1 - i / len);
    const src = this.ctx.createBufferSource();
    src.buffer = buffer;
    const filter = this.ctx.createBiquadFilter();
    filter.type = 'lowpass';
    filter.frequency.value = filterFreq;
    const gain = this.ctx.createGain();
    gain.gain.setValueAtTime(vol, t0);
    gain.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
    src.connect(filter);
    filter.connect(gain);
    gain.connect(this.master);
    src.start(t0);
  }

  shoot() { this.tone(920, 0.09, 'square', 0.06, 240); }
  enemyShoot() { this.tone(340, 0.12, 'sawtooth', 0.04, 140); }
  explode(big) {
    this.noise(big ? 0.55 : 0.3, big ? 0.35 : 0.2, big ? 900 : 1400);
    this.tone(big ? 160 : 220, big ? 0.5 : 0.3, 'sine', 0.25, 40);
  }
  hit() {
    this.noise(0.25, 0.3, 700);
    this.tone(110, 0.35, 'sawtooth', 0.22, 45);
  }
  pickup() { this.tone(660, 0.08, 'sine', 0.12, 990); this.tone(990, 0.1, 'sine', 0.1, 1320, 0.06); }
  powerup() {
    const notes = [523, 659, 784, 1047];
    notes.forEach((f, i) => this.tone(f, 0.14, 'triangle', 0.14, 0, i * 0.07));
  }
  waveClear() {
    [392, 523, 659, 784].forEach((f, i) => this.tone(f, 0.18, 'triangle', 0.12, 0, i * 0.09));
  }
  gameOver() {
    [392, 330, 262, 196].forEach((f, i) => this.tone(f, 0.4, 'sawtooth', 0.12, 0, i * 0.22));
  }
  nearMiss() { this.tone(1568, 0.05, 'sine', 0.05, 2093); }

  // Minimal bassline + sparkle sequencer, driven from the game loop.
  update(dt, intensity) {
    if (!this.ctx || this.muted) return;
    this.musicTimer -= dt;
    if (this.musicTimer > 0) return;
    this.musicTimer = 0.21;
    const bass = [55, 55, 65.41, 49, 55, 55, 82.41, 73.42];
    const note = bass[this.musicStep % bass.length];
    this.tone(note, 0.2, 'triangle', 0.07, 0);
    if (intensity > 0.4 && this.musicStep % 4 === 2) {
      this.tone(note * 4, 0.12, 'sine', 0.03, 0);
    }
    if (this.musicStep % 16 === 14) this.tone(880, 0.3, 'sine', 0.04, 1320);
    this.musicStep++;
  }
}

export const audio = new AudioEngine();
