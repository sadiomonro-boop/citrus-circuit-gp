// Five original orchard items, weighted by race position: leaders mostly
// draw defence, tail-enders draw the comeback tools. Every item is drawn
// with a labelled icon so the HUD slot reads at a glance.

export const ITEMS = {
  burst:  { name: 'Lemon Burst',   icon: '🍋', color: '#ffd23f', blurb: 'Instant speed burst' },
  bubble: { name: 'Soda Bubble',   icon: '🫧', color: '#4cc9f0', blurb: 'Shield that blocks one hit' },
  peel:   { name: 'Orange Peel',   icon: '🍊', color: '#ff8c42', blurb: 'Drop a slippery hazard behind' },
  bee:    { name: 'Homing Bee',    icon: '🐝', color: '#ffb703', blurb: 'Seeker that chases the kart ahead' },
  surge:  { name: 'Starfruit Surge', icon: '⭐', color: '#ffe45e', blurb: 'Rare: invincible speed, spin rivals' },
};

// rank 1..8 -> weights. Surge only appears from 5th place back.
const TABLE = [
  { peel: 4, bubble: 4, burst: 2, bee: 0, surge: 0 },
  { peel: 3, bubble: 3, burst: 3, bee: 1, surge: 0 },
  { peel: 2, bubble: 2, burst: 4, bee: 2, surge: 0 },
  { peel: 2, bubble: 2, burst: 4, bee: 3, surge: 0 },
  { burst: 4, bee: 4, bubble: 1, peel: 1, surge: 1 },
  { burst: 4, bee: 4, bubble: 1, peel: 0, surge: 2 },
  { burst: 4, bee: 3, bubble: 1, peel: 0, surge: 3 },
  { burst: 3, bee: 3, bubble: 1, peel: 0, surge: 4 },
];

export function rollItem(rank, rnd) {
  const row = TABLE[Math.max(0, Math.min(7, rank - 1))];
  let total = 0;
  for (const k in row) total += row[k];
  let pick = rnd() * total;
  for (const k in row) { pick -= row[k]; if (pick <= 0) return k; }
  return 'burst';
}

// Apply an item for kart k. World effects (peels, bees) go into state arrays.
export function useItem(state, k, fx) {
  const item = k.item;
  if (!item) return null;
  k.item = null;
  if (item === 'burst') { k.boostTime = Math.max(k.boostTime, 1.25); k.boostPower = 1; fx.boost(k); }
  else if (item === 'bubble') { k.shieldTime = 9; fx.shield(k); }
  else if (item === 'surge') { k.surgeTime = 5.5; k.boostTime = Math.max(k.boostTime, 5.5); fx.surge(k); }
  else if (item === 'peel') {
    state.peels.push({ x: k.x - Math.cos(k.angle) * 58, y: k.y - Math.sin(k.angle) * 58,
      born: state.time, owner: k.id, rot: k.angle });
    fx.drop(k);
  } else if (item === 'bee') {
    // Target: the kart immediately ahead in the standings, else the leader.
    const ahead = state.karts.filter(o => o.id !== k.id && o.progress > k.progress)
      .sort((a, b) => a.progress - b.progress)[0]
      || state.karts.filter(o => o.id !== k.id).sort((a, b) => b.progress - a.progress)[0];
    state.bees.push({ x: k.x + Math.cos(k.angle) * 46, y: k.y + Math.sin(k.angle) * 46,
      angle: k.angle, speed: 535, target: ahead ? ahead.id : -1, owner: k.id, life: 7 });
    fx.bee(k);
  }
  return item;
}

export function stepWorldItems(state, dt, fx) {
  // Peels: spin any kart that runs over one (shield eats it instead).
  for (const p of state.peels) {
    if (p.dead) continue;
    for (const k of state.karts) {
      if (state.time - p.born < 0.8 && k.id === p.owner) continue;
      if (Math.hypot(k.x - p.x, k.y - p.y) < 44 && k.spinTime <= 0) {
        p.dead = true;
        if (k.surgeTime > 0) { /* surge ploughs through */ }
        else if (k.shieldTime > 0) { k.shieldTime = 0; fx.shieldPop(k); }
        else fx.spin(k, null);
        break;
      }
    }
  }
  state.peels = state.peels.filter(p => !p.dead && state.time - p.born < 45);

  // Bees home in, weaving, and sting on contact.
  for (const b of state.bees) {
    b.life -= dt;
    const t = state.karts[b.target];
    if (t) {
      const want = Math.atan2(t.y - b.y, t.x - b.x);
      let d = want - b.angle;
      while (d > Math.PI) d -= Math.PI * 2;
      while (d < -Math.PI) d += Math.PI * 2;
      b.angle += Math.max(-3.4 * dt, Math.min(3.4 * dt, d));
      if (Math.hypot(t.x - b.x, t.y - b.y) < 46) {
        b.life = 0;
        if (t.surgeTime > 0) { /* shrugged off */ }
        else if (t.shieldTime > 0) { t.shieldTime = 0; fx.shieldPop(t); }
        else if (t.spinTime <= 0) fx.spin(t, null);
      }
    }
    b.x += Math.cos(b.angle) * b.speed * dt;
    b.y += Math.sin(b.angle) * b.speed * dt;
  }
  state.bees = state.bees.filter(b => b.life > 0);
}
