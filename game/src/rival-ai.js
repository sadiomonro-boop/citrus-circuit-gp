// Rival drivers: follow the centreline with a personal lane, brake for
// sharp bends, drift the long corners, use items, and rubber-band gently
// so the pack stays a race instead of a parade.

import { sampleAt, N } from './track-layout.js';
import { speedOf } from './kart-physics.js';

function angleDelta(a, b) {
  let d = a - b;
  while (d > Math.PI) d -= Math.PI * 2;
  while (d < -Math.PI) d += Math.PI * 2;
  return d;
}

export function driveRival(state, k, dt, rnd) {
  const player = state.karts[0];
  // Rubber-banding: a rival far behind the player finds pace, a runaway
  // leader eases off a touch. Capped so skill still decides.
  const gap = (player.progress - k.progress) / N;      // laps behind player
  const band = Math.max(-0.05, Math.min(0.08, gap * 0.16));
  const pace = k.skill + band;

  const look = 14 + Math.floor(speedOf(k) / 46);
  const target = sampleAt(k.lastIdx + look);
  const laneWobble = Math.sin(state.time * 0.35 + k.wobble) * 26;
  const nx = Math.cos(target.angle + Math.PI / 2), ny = Math.sin(target.angle + Math.PI / 2);
  const tx = target.x + nx * (k.lane + laneWobble);
  const ty = target.y + ny * (k.lane + laneWobble);
  const want = Math.atan2(ty - k.y, tx - k.x);
  const diff = angleDelta(want, k.angle);

  k.steer = Math.max(-1, Math.min(1, diff * 2.1));
  // Corner speed from how much the road bends ahead.
  const bend = Math.abs(angleDelta(sampleAt(k.lastIdx + 26).angle, sampleAt(k.lastIdx + 4).angle));
  const cornerCap = 480 - Math.min(240, bend * 300);
  k.throttle = speedOf(k) < cornerCap * pace ? 1 : 0.25;
  k.braking = speedOf(k) > cornerCap * pace + 70;
  // Drift long bends for the boost, like a player would.
  k.driftKey = bend > 0.52 && speedOf(k) > 300 && Math.abs(diff) > 0.28;

  // Item use: hold briefly, then fire with intent.
  if (k.item) {
    k.itemTimer -= dt;
    if (k.itemTimer <= 0) {
      const useful =
        k.item === 'burst' || k.item === 'bubble' || k.item === 'surge' ||
        (k.item === 'peel' && state.karts.some(o => o.id !== k.id && k.progress - o.progress > 0 && k.progress - o.progress < 60)) ||
        (k.item === 'bee' && state.karts.some(o => o.id !== k.id && o.progress > k.progress));
      if (useful) state.fireItem(k);
      else k.itemTimer = 0.6 + rnd() * 0.8;
    }
  }
  // Occasional shortcut gamble from the back half of the field.
  if (k.rank >= 5 && !k.tookShortcut && k.lastIdx > 0) {
    const rel = ((k.lastIdx - state.startIdx) % N + N) % N;
    if (rel > N * 0.10 && rel < N * 0.13 && rnd() < dt * 0.8) k.tookShortcut = true;
  }
  if (k.tookShortcut) {
    const rel = ((k.lastIdx - state.startIdx) % N + N) % N;
    if (rel > N * 0.20) k.tookShortcut = false;
    else {
      const sx = 2145, sy = 1010;
      const sd = angleDelta(Math.atan2(sy - k.y, sx - k.x), k.angle);
      if (Math.abs(sd) < 0.9) k.steer = Math.max(-1, Math.min(1, sd * 2.1));
    }
  }
}
