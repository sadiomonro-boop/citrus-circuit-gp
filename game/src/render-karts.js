// Big, readable karts: saturated body, white trim, four chunky wheels,
// helmeted driver, rear spoiler and a bold number roundel. Effects —
// drift sparks, boost flames, shield bubble, spin stars — draw here too.

import { roundRect } from './render-track.js';

export function drawKart(ctx, k, time) {
  ctx.save(); ctx.translate(k.x, k.y);
  // Soft shadow stays put while the kart rotates above it.
  ctx.fillStyle = 'rgba(20,50,30,0.38)';
  ctx.beginPath(); ctx.ellipse(7, 16, 44, 30, 0, 0, 7); ctx.fill();
  ctx.rotate(k.angle);

  if (k.boostTime > 0 || k.surgeTime > 0) drawFlames(ctx, k, time);

  // Wheels with white hubcaps.
  ctx.fillStyle = '#1b2430';
  for (const [wx, wy] of [[24, -27], [24, 27], [-24, -29], [-24, 29]]) {
    roundRect(ctx, wx - 13, wy - 9, 26, 18, 6); ctx.fill();
    ctx.fillStyle = '#f1fa8c';
    ctx.beginPath(); ctx.arc(wx, wy, 5, 0, 7); ctx.fill();
    ctx.fillStyle = '#1b2430';
  }
  // Body: nose cone, side pods, cockpit surround.
  ctx.fillStyle = k.color;
  ctx.strokeStyle = 'rgba(20,33,61,0.55)'; ctx.lineWidth = 3.5;
  ctx.beginPath();
  ctx.moveTo(42, 0);
  ctx.quadraticCurveTo(40, -20, 16, -23);
  ctx.lineTo(-30, -25);
  ctx.quadraticCurveTo(-42, -24, -42, -12);
  ctx.lineTo(-42, 12);
  ctx.quadraticCurveTo(-42, 24, -30, 25);
  ctx.lineTo(16, 23);
  ctx.quadraticCurveTo(40, 20, 42, 0);
  ctx.closePath(); ctx.fill(); ctx.stroke();
  // White racing stripe + nose roundel with the kart number.
  ctx.fillStyle = k.trim;
  ctx.beginPath();
  ctx.moveTo(42, 0); ctx.quadraticCurveTo(38, -9, 14, -10);
  ctx.lineTo(-34, -10); ctx.lineTo(-34, 10); ctx.lineTo(14, 10);
  ctx.quadraticCurveTo(38, 9, 42, 0); ctx.closePath(); ctx.fill();
  ctx.fillStyle = '#ffffff';
  ctx.beginPath(); ctx.arc(27, 0, 11.5, 0, 7); ctx.fill();
  ctx.strokeStyle = k.color; ctx.lineWidth = 3; ctx.stroke();
  ctx.fillStyle = '#14213d';
  ctx.font = '900 15px "Trebuchet MS", Arial, sans-serif';
  ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
  ctx.fillText(String(k.id + 1), 27, 1);
  // Rear spoiler on two struts.
  ctx.fillStyle = '#14213d';
  ctx.fillRect(-46, -26, 7, 52);
  ctx.fillStyle = k.color;
  roundRect(ctx, -52, -30, 11, 60, 5); ctx.fill();
  ctx.strokeStyle = 'rgba(20,33,61,0.55)'; ctx.lineWidth = 3; ctx.stroke();
  // Seat + driver: suit shoulders, arms to the wheel, big helmet.
  ctx.fillStyle = '#22304a';
  roundRect(ctx, -26, -17, 30, 34, 9); ctx.fill();
  ctx.fillStyle = k.color;
  ctx.beginPath(); ctx.arc(-8, 0, 15, 0, 7); ctx.fill();
  ctx.strokeStyle = k.color; ctx.lineWidth = 8; ctx.lineCap = 'round';
  ctx.beginPath(); ctx.moveTo(-6, -11); ctx.lineTo(10, -8); ctx.stroke();
  ctx.beginPath(); ctx.moveTo(-6, 11); ctx.lineTo(10, 8); ctx.stroke();
  ctx.strokeStyle = '#14213d'; ctx.lineWidth = 5;
  ctx.beginPath(); ctx.arc(13, 0, 9, 0, 7); ctx.stroke();
  // Helmet with visor stripe.
  ctx.fillStyle = k.helmet;
  ctx.beginPath(); ctx.arc(-9, 0, 14.5, 0, 7); ctx.fill();
  ctx.strokeStyle = 'rgba(20,33,61,0.5)'; ctx.lineWidth = 3; ctx.stroke();
  ctx.fillStyle = '#14213d';
  ctx.beginPath(); ctx.ellipse(-1, 0, 7.5, 10.5, 0, -1.25, 1.25); ctx.closePath(); ctx.fill();
  ctx.fillStyle = k.color;
  ctx.fillRect(-23, -3.5, 15, 7);
  ctx.restore();

  // Name tag above every kart so the field reads instantly.
  ctx.save(); ctx.translate(k.x, k.y - 60);
  ctx.font = '900 19px "Trebuchet MS", Arial, sans-serif';
  const w = ctx.measureText(k.name).width + 20;
  ctx.fillStyle = k.id === 0 ? '#ff7a1a' : 'rgba(20,33,61,0.78)';
  roundRect(ctx, -w / 2, -15, w, 30, 15); ctx.fill();
  ctx.strokeStyle = '#ffffff'; ctx.lineWidth = 3; ctx.stroke();
  ctx.fillStyle = '#ffffff'; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
  ctx.fillText(k.name, 0, 1);
  if (k.id === 0) {
    ctx.fillStyle = '#ff7a1a';
    ctx.beginPath(); ctx.moveTo(-9, 15); ctx.lineTo(9, 15); ctx.lineTo(0, 27); ctx.closePath(); ctx.fill();
  }
  ctx.restore();

  if (k.shieldTime > 0) drawShield(ctx, k, time);
  if (k.spinTime > 0) drawSpinStars(ctx, k, time);
  if (k.surgeTime > 0) drawSurgeRing(ctx, k, time);
}

function drawFlames(ctx, k, time) {
  const flick = 0.8 + Math.sin(time * 42 + k.id * 3) * 0.35;
  const len = (k.surgeTime > 0 ? 94 : 70) * flick;
  for (const oy of [-13, 13]) {
    const grad = ctx.createLinearGradient(-44, oy, -44 - len, oy);
    grad.addColorStop(0, '#ffffff');
    grad.addColorStop(0.25, '#ffd23f');
    grad.addColorStop(0.6, '#ff7a1a');
    grad.addColorStop(1, 'rgba(230,57,70,0)');
    ctx.fillStyle = grad;
    ctx.beginPath();
    ctx.moveTo(-44, oy - 11);
    ctx.quadraticCurveTo(-44 - len * 0.6, oy - 6, -44 - len, oy);
    ctx.quadraticCurveTo(-44 - len * 0.6, oy + 6, -44, oy + 11);
    ctx.closePath(); ctx.fill();
  }
}

function drawShield(ctx, k, time) {
  ctx.save(); ctx.translate(k.x, k.y);
  const r = 62 + Math.sin(time * 5) * 4;
  const grad = ctx.createRadialGradient(-16, -18, 8, 0, 0, r);
  grad.addColorStop(0, 'rgba(255,255,255,0.55)');
  grad.addColorStop(0.55, 'rgba(76,201,240,0.20)');
  grad.addColorStop(1, 'rgba(76,201,240,0.45)');
  ctx.fillStyle = grad;
  ctx.beginPath(); ctx.arc(0, 0, r, 0, 7); ctx.fill();
  ctx.strokeStyle = 'rgba(255,255,255,0.9)'; ctx.lineWidth = 4; ctx.stroke();
  ctx.fillStyle = 'rgba(255,255,255,0.85)';
  for (let i = 0; i < 6; i++) {
    const a = time * 2.2 + i * 1.05;
    ctx.beginPath(); ctx.arc(Math.cos(a) * (r - 9), Math.sin(a) * (r - 9), 4.5, 0, 7); ctx.fill();
  }
  ctx.restore();
}

function drawSpinStars(ctx, k, time) {
  ctx.save(); ctx.translate(k.x, k.y - 44);
  ctx.font = '30px serif'; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
  for (let i = 0; i < 3; i++) {
    const a = time * 7 + i * 2.09;
    ctx.fillText('⭐', Math.cos(a) * 34, Math.sin(a) * 11);
  }
  ctx.restore();
}

function drawSurgeRing(ctx, k, time) {
  ctx.save(); ctx.translate(k.x, k.y);
  ctx.strokeStyle = `rgba(255,228,94,${0.65 + Math.sin(time * 9) * 0.3})`;
  ctx.lineWidth = 7;
  ctx.beginPath(); ctx.arc(0, 0, 58 + Math.sin(time * 9) * 6, 0, 7); ctx.stroke();
  ctx.font = '26px serif'; ctx.textAlign = 'center';
  for (let i = 0; i < 4; i++) {
    const a = time * 4 + i * 1.57;
    ctx.fillText('⭐', Math.cos(a) * 62, Math.sin(a) * 62);
  }
  ctx.restore();
}

// Particle pool: drift sparks, boost trails, dust, confetti, item bursts.
export class Particles {
  constructor() { this.list = []; }
  spawn(x, y, vx, vy, life, size, color, gravity = 0, shape = 'dot') {
    if (this.list.length > 900) this.list.shift();
    this.list.push({ x, y, vx, vy, life, max: life, size, color, gravity, shape, rot: Math.random() * 6 });
  }
  burst(x, y, colors, n, speed, life = 0.7, size = 6) {
    for (let i = 0; i < n; i++) {
      const a = Math.random() * Math.PI * 2, s = speed * (0.35 + Math.random() * 0.85);
      this.spawn(x, y, Math.cos(a) * s, Math.sin(a) * s, life * (0.6 + Math.random() * 0.7),
        size * (0.6 + Math.random() * 0.8), colors[i % colors.length]);
    }
  }
  confetti(x, y, n) {
    const colors = ['#ff5d8f', '#ffd23f', '#4cc9f0', '#57cc63', '#ff7a1a', '#8b3dff'];
    for (let i = 0; i < n; i++) {
      this.spawn(x + (Math.random() - 0.5) * 700, y - 260 - Math.random() * 220,
        (Math.random() - 0.5) * 130, 60 + Math.random() * 150,
        2.6 + Math.random() * 1.6, 9 + Math.random() * 8, colors[i % colors.length], 190, 'rect');
    }
  }
  step(dt) {
    for (const p of this.list) {
      p.life -= dt; p.vy += p.gravity * dt;
      p.x += p.vx * dt; p.y += p.vy * dt; p.rot += dt * 6;
      p.vx *= Math.exp(-1.6 * dt);
      if (p.gravity === 0) p.vy *= Math.exp(-1.6 * dt);
    }
    this.list = this.list.filter(p => p.life > 0);
  }
  draw(ctx) {
    for (const p of this.list) {
      ctx.save(); ctx.translate(p.x, p.y);
      ctx.globalAlpha = Math.max(0, Math.min(1, p.life / p.max * 1.6));
      ctx.fillStyle = p.color;
      if (p.shape === 'rect') { ctx.rotate(p.rot); ctx.fillRect(-p.size / 2, -p.size / 4, p.size, p.size / 2); }
      else { ctx.beginPath(); ctx.arc(0, 0, p.size * (0.4 + 0.6 * p.life / p.max), 0, 7); ctx.fill(); }
      ctx.restore();
    }
    ctx.globalAlpha = 1;
  }
}
