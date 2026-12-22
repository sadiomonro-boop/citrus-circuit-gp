// Deterministic screenshot poses (?shot=grid|drift|item|finish&seed=N).
// Each pose stages the real game state — grid, drift boost, item hit,
// finish — so screenshots are honest renders of the game's own code.

import { SAMPLES, N, START_IDX, sampleAt, nearestSample } from './track-layout.js';

function place(state, k, idx, lat, speed, progress) {
  const s = sampleAt(idx);
  const nx = Math.cos(s.angle + Math.PI / 2), ny = Math.sin(s.angle + Math.PI / 2);
  k.x = s.x + nx * lat; k.y = s.y + ny * lat; k.angle = s.angle;
  k.vx = Math.cos(s.angle) * speed; k.vy = Math.sin(s.angle) * speed;
  k.lastIdx = ((Math.round(idx) % N) + N) % N;
  if (progress !== undefined) k.progress = progress;
  k.lap = Math.max(1, Math.min(3, Math.floor(Math.max(0, k.progress) / N) + 1));
}

export function applyShot(state, shot) {
  const P = state.karts[0];
  if (shot === 'grid') {
    state.phase = 'countdown';
    state.countT = 1.4; state.countStep = 1;
    state.raceTime = 0;
    P.item = 'burst';
    state.banner = '🏁 3 LAPS — GOOD LUCK!';   // cover: grid + lights + item row
    state.bannerUntil = state.time + 99;
    return { x: 1010, y: 1312, zoom: 0.80 };
  }
  if (shot === 'drift') {
    // Player mid-drift through the south-east sweeper, tier-2 sparks and
    // boost flames lit, rivals close behind, shortcut mouth in frame.
    state.phase = 'race'; state.raceTime = 21.3;
    const base = START_IDX + Math.floor(N * 0.115);
    place(state, P, base, -30, 470, Math.floor(N * 1.115));
    P.angle += 0.52; P.drifting = true; P.driftDir = 1;
    P.driftTime = 1.85; P.driftTier = 2; P.boostTime = 0.9;
    P.item = 'bee'; P.lap = 2;
    const lats = [70, -85, 30, -40, 95, -95, 55];
    state.karts.slice(1).forEach((k, i) => {
      place(state, k, base - 7 - i * 6, lats[i], 430 - i * 12,
        Math.floor(N * 1.115) - 8 - i * 7);
      if (i === 0) { k.boostTime = 0.7; }
      if (i === 2) { k.drifting = true; k.driftTier = 1; k.driftTime = 1.0; k.angle += 0.4; }
    });
    state.banner = '🔥 DRIFT BOOST MAX!';
    state.bannerUntil = state.time + 99;
    state.bannerColor = 'rgba(255,122,26,0.94)';
    for (let i = 0; i < 46; i++) {
      const bx = P.x - Math.cos(P.angle) * 36, by = P.y - Math.sin(P.angle) * 36;
      state.particles.spawn(bx + (i % 7 - 3) * 9, by + (i % 5 - 2) * 11,
        -P.vx * 0.3 + (i % 5 - 2) * 55, -P.vy * 0.3 + (i % 3 - 1) * 70,
        0.5 + (i % 4) * 0.12, 7.5, ['#ff7a1a', '#ffd23f', '#ffffff'][i % 3]);
    }
    state.updateRanks();
    return { x: P.x + 150, y: P.y - 40, zoom: 1.02 };
  }
  if (shot === 'item') {
    // Shield up on the player, the rival ahead mid-spin with stars,
    // a homing bee in flight and a peel on the road behind.
    state.phase = 'race'; state.raceTime = 38.6;
    const base = START_IDX + Math.floor(N * 0.47);
    place(state, P, base, -25, 445, Math.floor(N * 2.47));
    P.shieldTime = 6; P.item = 'burst'; P.lap = 3; P.boostTime = 0.55;
    const rival = state.karts[1];
    place(state, rival, base + 11, 42, 120, Math.floor(N * 2.47) + 12);
    rival.spinTime = 0.8; rival.spinDir = 1; rival.angle += 2.4;
    state.karts.slice(2).forEach((k, i) => {
      place(state, k, base - 9 - i * 8, [80, -88, 40, -45, 95, -70][i], 420 - i * 14,
        Math.floor(N * 2.47) - 10 - i * 9);
    });
    const s = sampleAt(base + 6);
    state.bees.push({ x: s.x - 30, y: s.y - 66, angle: s.angle, speed: 520, target: 1, owner: 0, life: 5 });
    const behind = sampleAt(base - 7);
    state.peels.push({ x: behind.x + 40, y: behind.y + 58, born: state.time - 4, owner: 3, rot: 0.6 });
    state.banner = '🫧 SHIELD UP — POS 2/8 ↑';
    state.bannerUntil = state.time + 99;
    state.bannerColor = 'rgba(29,111,224,0.94)';
    state.updateRanks();
    return { x: P.x - 70, y: P.y + 26, zoom: 1.04 };
  }
  if (shot === 'finish') {
    // Crossing the line first: banner, confetti, full results panel.
    state.phase = 'finish'; state.raceTime = 52.4;
    place(state, P, START_IDX + 3, -18, 480, TOTAL_PROGRESS());
    P.boostTime = 0.8; P.lap = 3; P.finished = true; P.finishTime = 52.4;
    const gaps = [0.9, 1.7, 2.6, 3.8, 5.2, 7.1, 9.6];
    state.karts.slice(1).forEach((k, i) => {
      place(state, k, START_IDX - 6 - i * 7, [72, -80, 38, -42, 92, -95, 58][i],
        450 - i * 16, TOTAL_PROGRESS() - 9 - i * 8);
      k.finished = true; k.finishTime = 52.4 + gaps[i]; k.lap = 3;
    });
    state.finishText = '🏆 YOU WIN! 1st!';
    state.banner = ''; state.bannerUntil = -1;
    state.particles.confetti(P.x, P.y, 130);
    state.updateRanks(true);
    return { x: 1085, y: 1330, zoom: 0.86 };
  }
  return null;
}

function TOTAL_PROGRESS() { return 3 * N; }
export { nearestSample };
