// Race state machine: title -> countdown -> race -> finish/podium.
// Owns progress/lap/rank bookkeeping, item-box respawns, boost pads,
// and the effects bridge between items, particles and sound.

import { SAMPLES, N, START_IDX, ROAD_HALF, nearestSample, onShortcut, itemBoxSpots, BOOST_PADS, makeDecor } from './track-layout.js';
import { makeKart, stepKart, bumpKarts, speedOf } from './kart-physics.js';
import { rollItem, useItem, stepWorldItems } from './items.js';
import { driveRival } from './rival-ai.js';
import { Particles } from './render-karts.js';

export const TOTAL_LAPS = 3;   // a full Grand Prix distance

export function gridPose(slot) {
  // Two columns of four behind the start line, player on the front row.
  const s = SAMPLES[START_IDX];
  const fx = Math.cos(s.angle), fy = Math.sin(s.angle);
  const nx = Math.cos(s.angle + Math.PI / 2), ny = Math.sin(s.angle + Math.PI / 2);
  const col = slot % 2, row = Math.floor(slot / 2);
  const back = 128 + row * 118;
  const lat = col === 0 ? -76 : 76;
  return { x: s.x - fx * back + nx * lat, y: s.y - fy * back + ny * lat, angle: s.angle };
}

export class Race {
  constructor(seed, audio) {
    this.seed = seed;
    this.audio = audio;
    this.rndState = seed >>> 0 || 1;
    this.decor = makeDecor(seed);
    this.particles = new Particles();
    this.reset('title');
  }
  rnd() {
    this.rndState = (this.rndState * 1664525 + 1013904223) >>> 0;
    return this.rndState / 4294967296;
  }
  reset(phase) {
    this.phase = phase;
    this.time = 0; this.raceTime = 0; this.countT = 0; this.countStep = -1;
    this.banner = ''; this.bannerUntil = -1; this.bannerColor = null;
    this.finishText = ''; this.itemRolling = 0; this.pendingItem = null;
    this.peels = []; this.bees = [];
    this.boxes = itemBoxSpots().map(b => ({ ...b, active: true, respawn: 0 }));
    this.startIdx = START_IDX;
    this.karts = [];
    for (let i = 0; i < 8; i++) {
      const pose = gridPose(i);
      const k = makeKart(i, pose.x, pose.y, pose.angle);
      const near = nearestSample(k.x, k.y);
      k.lastIdx = near.idx;
      let behind = (START_IDX - near.idx + N) % N;
      if (behind > N / 2) behind -= N;
      k.progress = -behind;
      k.item = i === 0 ? null : null;
      this.karts.push(k);
    }
    this.updateRanks();
    this.fireItem = (k) => this.fireItemInner(k);
  }
  startCountdown() {
    this.reset('countdown');
    this.showBanner('🏁 3 LAPS — GOOD LUCK!', 2.6);
  }
  showBanner(text, secs = 2, color = null) {
    this.banner = text; this.bannerUntil = this.time + secs; this.bannerColor = color;
  }
  fx() {
    const P = this.particles, A = this.audio;
    return {
      boost: (k) => { if (k.id === 0) A.boost(); },
      shield: (k) => { P.burst(k.x, k.y, ['#4cc9f0', '#ffffff'], 16, 190); if (k.id === 0) A.shield(); },
      shieldPop: (k) => { P.burst(k.x, k.y, ['#4cc9f0', '#ffffff'], 26, 280); if (k.id === 0) A.shieldPop(); },
      surge: (k) => { P.burst(k.x, k.y, ['#ffe45e', '#ffd23f', '#ffffff'], 34, 340); if (k.id === 0) A.boost(); },
      drop: (k) => { if (k.id === 0) A.drop(); },
      bee: (k) => { if (k.id === 0) A.bee(); },
      spin: (k) => this.spinKart(k),
    };
  }
  spinKart(k) {
    if (k.spinTime > 0) return;
    k.spinTime = 1.15;                       // one full 360° spin-out
    k.spinDir = this.rnd() < 0.5 ? -1 : 1;
    k.boostTime = 0; k.drifting = false; k.driftTier = 0; k.driftTime = 0;
    this.particles.burst(k.x, k.y, ['#ffd23f', '#ffffff', '#ff5d8f'], 22, 260);
    if (k.id === 0) { this.audio.spin(); this.showBanner('💫 SPUN OUT!', 1.6, 'rgba(214,40,57,0.92)'); }
  }
  fireItemInner(k) {
    const used = useItem(this, k, this.fx());
    if (used && k.id === 0) {
      const names = { burst: '🍋 LEMON BURST!', bubble: '🫧 SODA BUBBLE!', peel: '🍊 PEEL DROPPED!', bee: '🐝 BEE AWAY!', surge: '⭐ STARFRUIT SURGE!' };
      this.showBanner(names[used], 1.5, 'rgba(255,140,0,0.92)');
    }
    return used;
  }
  surfaceAt(k) {
    if (onShortcut(k.x, k.y)) return 'shortcut';
    const near = nearestSample(k.x, k.y);
    return near.dist <= ROAD_HALF ? 'road' : 'grass';
  }
  updateProgress(k, dt) {
    const near = nearestSample(k.x, k.y);
    let delta = near.idx - k.lastIdx;
    if (delta > N / 2) delta -= N;
    if (delta < -N / 2) delta += N;
    k.progress += delta;
    k.lastIdx = near.idx;
    const newLap = Math.max(1, Math.floor(k.progress / N) + 1);
    if (newLap > k.lap && this.phase === 'race') {
      k.lap = newLap;
      if (k.id === 0) {
        if (newLap === TOTAL_LAPS) { this.showBanner('🔔 FINAL LAP!', 2.2, 'rgba(255,140,0,0.94)'); this.audio.lap(); }
        else if (newLap <= TOTAL_LAPS) { this.showBanner(`LAP ${newLap}/${TOTAL_LAPS}`, 1.8); this.audio.lap(); }
      }
    } else k.lap = Math.max(k.lap, Math.min(newLap, TOTAL_LAPS + 1));
    if (!k.finished && k.progress >= TOTAL_LAPS * N && this.phase === 'race') {
      k.finished = true; k.finishTime = this.raceTime;
      if (k.id === 0) this.playerFinished();
    }
    // Wrong-way: heading against the road direction at speed.
    const roadAngle = SAMPLES[near.idx].angle;
    let d = k.angle - roadAngle;
    while (d > Math.PI) d -= Math.PI * 2;
    while (d < -Math.PI) d += Math.PI * 2;
    k.wrongWay = Math.abs(d) > 2.35 && speedOf(k) > 130 && near.dist < ROAD_HALF + 40;
  }
  playerFinished() {
    this.phase = 'finish';
    const rank = this.karts[0].rank;
    const ord = rank + (['th', 'st', 'nd', 'rd'][rank] || 'th');
    this.finishText = rank === 1 ? '🏆 YOU WIN! 1st!' : `🏁 FINISH — ${ord}!`;
    this.audio.fanfare();
    // Fill in rival finish times by projected pace for the results panel.
    for (const k of this.karts) {
      if (!k.finished) {
        const remain = Math.max(0, TOTAL_LAPS * N - k.progress);
        k.finishTime = this.raceTime + remain * 0.055 + k.id * 0.37;
        k.finished = true;
      }
    }
    this.updateRanks(true);
  }
  updateRanks(final = false) {
    const sorted = [...this.karts].sort((a, b) =>
      (b.progress - a.progress) || (a.id - b.id));
    if (final) sorted.sort((a, b) => (a.finishTime || 1e9) - (b.finishTime || 1e9));
    sorted.forEach((k, i) => { k.rank = i + 1; });
  }
  step(dt, drive, events) {
    this.time += dt;
    const player = this.karts[0];

    if (this.phase === 'countdown') {
      this.countT += dt;
      const stepIdx = Math.floor(this.countT);
      if (stepIdx !== this.countStep && stepIdx < 3) { this.countStep = stepIdx; this.audio.count(false); }
      if (this.countT >= 3) {
        this.phase = 'race';
        this.audio.count(true);
        this.showBanner('🟢 GO! GO! GO!', 1.6, 'rgba(18,183,106,0.94)');
        // Perfect-start bonus for holding throttle on green.
        if (drive.throttle) { player.boostTime = 0.8; player.boostPower = 0.6; }
      }
    }

    const racing = this.phase === 'race' || this.phase === 'finish';
    if (racing) this.raceTime += dt;

    // Player controls (locked during countdown, autopilot after finish).
    if (this.phase === 'race') {
      player.steer = drive.steer; player.throttle = drive.throttle;
      player.braking = drive.braking; player.driftKey = drive.driftKey;
      if (events.includes('item') || events.includes('click')) {
        if (player.item) this.fireItem(player);
      }
    } else if (this.phase === 'finish') {
      driveRival(this, player, dt, () => this.rnd());
      player.driftKey = false;
    } else {
      player.steer = 0; player.throttle = 0; player.braking = true; player.driftKey = false;
    }

    for (const k of this.karts) {
      if (k.id !== 0 && racing) driveRival(this, k, dt, () => this.rnd());
      if (!racing) { k.throttle = 0; k.braking = true; }
      const wasDrifting = k.drifting, wasTier = k.driftTier;
      stepKart(k, dt, this.surfaceAt(k));
      if (wasDrifting && !k.drifting && wasTier > 0 && k.id === 0) this.audio.boost();
      this.emitKartParticles(k, dt);
      if (racing) this.updateProgress(k, dt);
    }
    bumpKarts(this.karts, (victim) => this.spinKart(victim));
    if (racing) {
      this.stepPickups(dt);
      stepWorldItems(this, dt, this.fx());
      this.updateRanks(this.phase === 'finish');
    }
    if (this.itemRolling > 0) {
      this.itemRolling -= dt;
      if (this.itemRolling <= 0 && this.pendingItem) {
        player.item = this.pendingItem; this.pendingItem = null;
        this.audio.pickup();
      }
    }
    if (this.phase === 'finish' && Math.random() < dt * 2.2) {
      this.particles.confetti(player.x, player.y, 26);
    }
    this.particles.step(dt);
    this.audio.update(Math.min(1, speedOf(player) / 560), player.drifting, racing);
  }
  stepPickups(dt) {
    for (const box of this.boxes) {
      if (!box.active) {
        box.respawn -= dt;
        if (box.respawn <= 0) box.active = true;
        continue;
      }
      for (const k of this.karts) {
        if (k.item || (k.id === 0 && this.itemRolling > 0)) continue;
        if (Math.hypot(k.x - box.x, k.y - box.y) < 52) {
          box.active = false; box.respawn = 5.5;
          const item = rollItem(k.rank, () => this.rnd());
          this.particles.burst(box.x, box.y, ['#ffd23f', '#ff9f1c', '#ffffff'], 18, 240);
          if (k.id === 0) { this.itemRolling = 0.85; this.pendingItem = item; }
          else { k.item = item; k.itemTimer = 1.2 + this.rnd() * 2.6; }
          break;
        }
      }
    }
    for (const pad of BOOST_PADS) {
      for (const k of this.karts) {
        if (Math.hypot(k.x - pad.x, k.y - pad.y) < 78) {
          if (k.boostTime < 0.55) {
            k.boostTime = 0.85; k.boostPower = 0.8;
            if (k.id === 0) this.audio.boost();
            this.particles.burst(k.x, k.y, ['#ffd23f', '#ff9f1c'], 10, 200);
          }
        }
      }
    }
  }
  emitKartParticles(k, dt) {
    const P = this.particles;
    const bx = k.x - Math.cos(k.angle) * 34, by = k.y - Math.sin(k.angle) * 34;
    if (k.drifting && speedOf(k) > 200) {
      const colors = k.driftTier === 2 ? ['#ff7a1a', '#ffd23f', '#ffffff']
        : k.driftTier === 1 ? ['#4cc9f0', '#ffffff'] : ['#ffffff', '#ffe9b8'];
      for (let i = 0; i < 3; i++) {
        P.spawn(bx + (Math.random() - 0.5) * 30, by + (Math.random() - 0.5) * 30,
          -k.vx * 0.25 + (Math.random() - 0.5) * 160, -k.vy * 0.25 + (Math.random() - 0.5) * 160,
          0.42, 6.5, colors[i % colors.length]);
      }
    }
    if ((k.boostTime > 0 || k.surgeTime > 0) && Math.random() < dt * 60) {
      P.spawn(bx, by, -k.vx * 0.4, -k.vy * 0.4, 0.4, 9, k.surgeTime > 0 ? '#ffe45e' : '#ff9f1c');
    }
    if (k.offroad && speedOf(k) > 160 && Math.random() < dt * 40) {
      P.spawn(k.x, k.y + 14, (Math.random() - 0.5) * 120, -40 - Math.random() * 70,
        0.7, 11, '#a8d97c');
    }
  }
}
