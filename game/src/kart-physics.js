// Kart handling: arcade velocity model with a two-tier drift boost.
// Heading and velocity direction are separate, so drifting visibly slides
// the kart sideways while sparks charge the boost.

export const RACERS = [
  { name: 'YOU',   driver: 'Pip',    color: '#ff7a1a', trim: '#fff3e0', helmet: '#ffd23f' },
  { name: 'RUBY',  driver: 'Ruby',   color: '#e63946', trim: '#ffe5e8', helmet: '#ffffff' },
  { name: 'COBALT',driver: 'Cobalt', color: '#1d6fe0', trim: '#e0f0ff', helmet: '#ffd23f' },
  { name: 'MINT',  driver: 'Mint',   color: '#12b76a', trim: '#e2fff0', helmet: '#ffffff' },
  { name: 'VIOLET',driver: 'Violet', color: '#8b3dff', trim: '#f0e4ff', helmet: '#ffd23f' },
  { name: 'LEMON', driver: 'Lemon',  color: '#f5c400', trim: '#fff8d6', helmet: '#e63946' },
  { name: 'CORAL', driver: 'Coral',  color: '#ff5d8f', trim: '#ffe4ee', helmet: '#ffffff' },
  { name: 'TEAL',  driver: 'Teal',   color: '#00a8a8', trim: '#dcffff', helmet: '#ff7a1a' },
];

export function makeKart(i, x, y, angle) {
  return {
    id: i, ...RACERS[i], x, y, angle, vx: 0, vy: 0,
    steer: 0, throttle: 0, braking: false, driftKey: false,
    drifting: false, driftDir: 0, driftTime: 0, driftTier: 0,
    boostTime: 0, boostPower: 0, spinTime: 0, spinDir: 1,
    shieldTime: 0, surgeTime: 0, offroad: false, wrongWay: false,
    item: null, itemTimer: 0, progress: 0, lastIdx: 0, lap: 1,
    finished: false, finishTime: 0, skill: 0.925 + (i % 5) * 0.024,
    lane: (i % 3 - 1) * 55, wobble: i * 1.7, rank: i + 1,
  };
}

const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
export const speedOf = (k) => Math.hypot(k.vx, k.vy);

export function stepKart(k, dt, surface) {
  // surface: 'road' | 'shortcut' | 'grass'
  k.offroad = surface === 'grass';
  const topSpeed = k.surgeTime > 0 ? 640 : k.boostTime > 0 ? 600
    : surface === 'grass' ? 235 : surface === 'shortcut' ? 430 : 465;
  const accel = surface === 'grass' ? 300 : 465;

  if (k.spinTime > 0) {
    k.spinTime -= dt;
    k.angle += k.spinDir * 11 * dt;               // exactly one full spin-out
    k.vx *= Math.pow(0.12, dt); k.vy *= Math.pow(0.12, dt);
    k.drifting = false; k.driftTime = 0; k.driftTier = 0;
  } else {
    const spd = speedOf(k);
    const gripTurn = clamp(spd / 220, 0, 1);
    const wantDrift = k.driftKey && Math.abs(k.steer) > 0.25 && spd > 230 && surface !== 'grass';
    if (wantDrift && !k.drifting) { k.drifting = true; k.driftDir = Math.sign(k.steer); k.driftTime = 0; }
    if (k.drifting) {
      if (!k.driftKey || spd < 150) {
        // Releasing the drift pays out the charged boost tier.
        if (k.driftTier === 2) { k.boostTime = Math.max(k.boostTime, 1.15); k.boostPower = 1; }
        else if (k.driftTier === 1) { k.boostTime = Math.max(k.boostTime, 0.65); k.boostPower = 0.6; }
        k.drifting = false; k.driftTime = 0; k.driftTier = 0;
      } else {
        k.driftTime += dt;
        k.driftTier = k.driftTime > 1.5 ? 2 : k.driftTime > 0.65 ? 1 : 0;
        k.angle += k.driftDir * 2.55 * dt * gripTurn;
      }
    } else {
      k.angle += k.steer * 2.35 * dt * gripTurn * (spd > 420 ? 0.82 : 1);
    }
    const fx = Math.cos(k.angle), fy = Math.sin(k.angle);
    if (k.throttle > 0) { k.vx += fx * accel * k.throttle * dt; k.vy += fy * accel * k.throttle * dt; }
    if (k.braking) { k.vx -= fx * 520 * dt; k.vy -= fy * 520 * dt; }
    if (k.boostTime > 0 || k.surgeTime > 0) {
      const push = k.surgeTime > 0 ? 720 : 640;
      k.vx += fx * push * dt; k.vy += fy * push * dt;
    }
    // Grip pulls velocity toward heading; drifting loosens it for the slide.
    const grip = k.drifting ? 2.1 : surface === 'grass' ? 3.2 : 7.5;
    const fwd = k.vx * fx + k.vy * fy;
    const latX = k.vx - fx * fwd, latY = k.vy - fy * fwd;
    const keep = Math.exp(-grip * dt);
    k.vx = fx * fwd + latX * keep;
    k.vy = fy * fwd + latY * keep;
    const drag = surface === 'grass' ? 1.15 : 0.32;
    const dk = Math.exp(-drag * dt);
    k.vx *= dk; k.vy *= dk;
    const s2 = speedOf(k);
    if (s2 > topSpeed) { k.vx *= topSpeed / s2; k.vy *= topSpeed / s2; }
  }
  k.boostTime = Math.max(0, k.boostTime - dt);
  k.shieldTime = Math.max(0, k.shieldTime - dt);
  k.surgeTime = Math.max(0, k.surgeTime - dt);
  k.x += k.vx * dt; k.y += k.vy * dt;
}

// Soft kart-to-kart bumps; a surging kart spins whoever it touches.
export function bumpKarts(karts, onSpin) {
  for (let i = 0; i < karts.length; i++) for (let j = i + 1; j < karts.length; j++) {
    const a = karts[i], b = karts[j];
    const dx = b.x - a.x, dy = b.y - a.y;
    const d = Math.hypot(dx, dy);
    if (d > 0.01 && d < 62) {
      const push = (62 - d) / 2, ux = dx / d, uy = dy / d;
      a.x -= ux * push; a.y -= uy * push; b.x += ux * push; b.y += uy * push;
      const rel = (a.vx - b.vx) * ux + (a.vy - b.vy) * uy;
      if (rel > 0) { a.vx -= ux * rel * 0.55; a.vy -= uy * rel * 0.55; b.vx += ux * rel * 0.55; b.vy += uy * rel * 0.55; }
      if (a.surgeTime > 0 && b.spinTime <= 0 && b.shieldTime <= 0) onSpin(b, a);
      if (b.surgeTime > 0 && a.spinTime <= 0 && a.shieldTime <= 0) onSpin(a, b);
    }
  }
}
