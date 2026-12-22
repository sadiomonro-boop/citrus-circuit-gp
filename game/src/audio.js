// WebAudio sound: engine hum tied to speed, drift squeal, item pickup,
// boost whoosh, spin wobble and a finish fanfare. All synthesised —
// no audio files, no network. Starts on the first user gesture.

export class GameAudio {
  constructor() {
    this.ctx = null; this.muted = false;
    this.engineOsc = null; this.engineGain = null;
    this.driftOsc = null; this.driftGain = null;
  }
  ensure() {
    if (this.ctx) { if (this.ctx.state === 'suspended') this.ctx.resume(); return; }
    const AC = window.AudioContext || window.webkitAudioContext;
    if (!AC) return;
    this.ctx = new AC();
    const c = this.ctx;
    this.master = c.createGain(); this.master.gain.value = 0.48;
    this.master.connect(c.destination);
    // Engine: sawtooth through a lowpass, pitch follows speed.
    this.engineOsc = c.createOscillator(); this.engineOsc.type = 'sawtooth';
    this.engineOsc.frequency.value = 70;
    const filt = c.createBiquadFilter(); filt.type = 'lowpass'; filt.frequency.value = 620;
    this.engineGain = c.createGain(); this.engineGain.gain.value = 0;
    this.engineOsc.connect(filt).connect(this.engineGain).connect(this.master);
    this.engineOsc.start();
    // Drift: filtered noise-ish squeal (high sine, gain gated by drifting).
    this.driftOsc = c.createOscillator(); this.driftOsc.type = 'sine';
    this.driftOsc.frequency.value = 1150;
    this.driftGain = c.createGain(); this.driftGain.gain.value = 0;
    this.driftOsc.connect(this.driftGain).connect(this.master);
    this.driftOsc.start();
  }
  toggleMute() {
    this.muted = !this.muted;
    if (this.master) this.master.gain.value = this.muted ? 0 : 0.48;
    return this.muted;
  }
  update(speedFrac, drifting, racing) {
    if (!this.ctx) return;
    const t = this.ctx.currentTime;
    this.engineOsc.frequency.setTargetAtTime(65 + speedFrac * 210, t, 0.06);
    this.engineGain.gain.setTargetAtTime(racing ? 0.055 + speedFrac * 0.05 : 0, t, 0.1);
    this.driftGain.gain.setTargetAtTime(drifting ? 0.028 : 0, t, 0.05);
    if (drifting) this.driftOsc.frequency.setTargetAtTime(1050 + Math.sin(t * 22) * 160, t, 0.03);
  }
  tone(freq, dur, type = 'sine', vol = 0.16, slideTo = null, delay = 0) {
    if (!this.ctx) return;
    const c = this.ctx, t0 = c.currentTime + delay;
    const o = c.createOscillator(), g = c.createGain();
    o.type = type; o.frequency.setValueAtTime(freq, t0);
    if (slideTo) o.frequency.exponentialRampToValueAtTime(slideTo, t0 + dur);
    g.gain.setValueAtTime(vol, t0);
    g.gain.exponentialRampToValueAtTime(0.001, t0 + dur);
    o.connect(g).connect(this.master);
    o.start(t0); o.stop(t0 + dur + 0.02);
  }
  pickup() { this.tone(880, 0.12, 'sine', 0.18); this.tone(1318, 0.18, 'sine', 0.18, null, 0.09); }
  boost() { this.tone(320, 0.45, 'sawtooth', 0.10, 980); }
  shield() { this.tone(620, 0.3, 'sine', 0.14, 930); }
  shieldPop() { this.tone(980, 0.22, 'triangle', 0.18, 240); }
  drop() { this.tone(420, 0.16, 'triangle', 0.14, 210); }
  bee() { this.tone(740, 0.5, 'square', 0.05, 1180); }
  spin() { this.tone(900, 0.55, 'triangle', 0.18, 180); }
  bump() { this.tone(130, 0.12, 'sine', 0.22, 70); }
  count(final) { this.tone(final ? 1046 : 523, final ? 0.5 : 0.22, 'square', 0.14); }
  lap() { this.tone(784, 0.14, 'sine', 0.16); this.tone(1046, 0.22, 'sine', 0.16, null, 0.12); }
  fanfare() {
    [523, 659, 784, 1046, 784, 1046].forEach((f, i) =>
      this.tone(f, 0.34, 'triangle', 0.2, null, i * 0.16));
  }
}
