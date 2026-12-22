// Bright daylight track rendering: striped mown grass, citrus grove,
// saturated teal asphalt with thick red/white edges, dirt shortcut,
// checkered start line, glowing item boxes and chevron boost pads.

import { SAMPLES, N, ROAD_HALF, SHORTCUT, START, BOOST_PADS, sampleAt, START_IDX } from './track-layout.js';

function traceCentreline(ctx) {
  ctx.beginPath();
  ctx.moveTo(SAMPLES[0].x, SAMPLES[0].y);
  for (let i = 1; i < N; i++) ctx.lineTo(SAMPLES[i].x, SAMPLES[i].y);
  ctx.closePath();
}

export function drawGround(ctx, cam) {
  // Mown stripes across the whole orchard.
  ctx.fillStyle = '#79c94e';
  ctx.fillRect(cam.x - 900, cam.y - 620, 1800 + 900, 1240 + 620);
  ctx.fillStyle = '#86d65a';
  const stripe = 180;
  const x0 = Math.floor((cam.x - 1000) / stripe) * stripe;
  for (let x = x0; x < cam.x + 1500; x += stripe * 2) {
    ctx.fillRect(x, cam.y - 800, stripe, 1700);
  }
}

export function drawTrack(ctx, state) {
  ctx.lineJoin = 'round'; ctx.lineCap = 'round';
  // Soft drop shadow under the whole circuit.
  ctx.save(); ctx.translate(14, 20);
  traceCentreline(ctx);
  ctx.strokeStyle = 'rgba(46,94,32,0.35)'; ctx.lineWidth = ROAD_HALF * 2 + 26; ctx.stroke();
  ctx.restore();
  // Red outer edge, white band, then saturated asphalt.
  traceCentreline(ctx); ctx.strokeStyle = '#e63946'; ctx.lineWidth = ROAD_HALF * 2 + 22; ctx.stroke();
  traceCentreline(ctx); ctx.strokeStyle = '#ffffff'; ctx.lineWidth = ROAD_HALF * 2 + 8; ctx.stroke();
  traceCentreline(ctx); ctx.strokeStyle = '#2a7f9e'; ctx.lineWidth = ROAD_HALF * 2 - 6; ctx.stroke();
  // Sun-bleached centre sheen + dashed centre line.
  traceCentreline(ctx); ctx.strokeStyle = 'rgba(255,255,255,0.10)'; ctx.lineWidth = ROAD_HALF * 1.15; ctx.stroke();
  traceCentreline(ctx);
  ctx.strokeStyle = 'rgba(255,246,200,0.85)'; ctx.lineWidth = 7;
  ctx.setLineDash([34, 30]); ctx.stroke(); ctx.setLineDash([]);

  drawShortcut(ctx);
  drawStartLine(ctx);
  drawBoostPads(ctx, state.time);
  drawItemBoxes(ctx, state);
  drawSigns(ctx);
}

function drawShortcut(ctx) {
  ctx.lineCap = 'round';
  ctx.beginPath(); ctx.moveTo(SHORTCUT.ax, SHORTCUT.ay); ctx.lineTo(SHORTCUT.bx, SHORTCUT.by);
  ctx.strokeStyle = '#c98a4b'; ctx.lineWidth = SHORTCUT.half * 2 + 18; ctx.stroke();
  ctx.beginPath(); ctx.moveTo(SHORTCUT.ax, SHORTCUT.ay); ctx.lineTo(SHORTCUT.bx, SHORTCUT.by);
  ctx.strokeStyle = '#e0a55e'; ctx.lineWidth = SHORTCUT.half * 2 - 8; ctx.stroke();
  // Wheel ruts + edge stones.
  const ang = Math.atan2(SHORTCUT.by - SHORTCUT.ay, SHORTCUT.bx - SHORTCUT.ax);
  const nx = Math.cos(ang + Math.PI / 2), ny = Math.sin(ang + Math.PI / 2);
  ctx.strokeStyle = 'rgba(140,90,40,0.55)'; ctx.lineWidth = 16;
  for (const off of [-34, 34]) {
    ctx.beginPath();
    ctx.moveTo(SHORTCUT.ax + nx * off, SHORTCUT.ay + ny * off);
    ctx.lineTo(SHORTCUT.bx + nx * off, SHORTCUT.by + ny * off);
    ctx.stroke();
  }
  ctx.fillStyle = '#fff6e0';
  for (let t = 0.04; t < 1; t += 0.09) {
    for (const side of [-1, 1]) {
      const x = SHORTCUT.ax + (SHORTCUT.bx - SHORTCUT.ax) * t + nx * side * (SHORTCUT.half + 4);
      const y = SHORTCUT.ay + (SHORTCUT.by - SHORTCUT.ay) * t + ny * side * (SHORTCUT.half + 4);
      ctx.beginPath(); ctx.arc(x, y, 9, 0, 7); ctx.fill();
    }
  }
}

function drawStartLine(ctx) {
  const s = sampleAt(START_IDX);
  const nx = Math.cos(s.angle + Math.PI / 2), ny = Math.sin(s.angle + Math.PI / 2);
  const fx = Math.cos(s.angle), fy = Math.sin(s.angle);
  const cols = 8, rows = 2, cell = (ROAD_HALF * 2 - 10) / cols;
  for (let c = 0; c < cols; c++) for (let r = 0; r < rows; r++) {
    ctx.fillStyle = (c + r) % 2 ? '#14213d' : '#ffffff';
    const lat = -ROAD_HALF + 5 + c * cell, lon = (r - rows / 2) * cell;
    ctx.save();
    ctx.translate(s.x + nx * lat + fx * lon, s.y + ny * lat + fy * lon);
    ctx.rotate(s.angle);
    ctx.fillRect(0, 0, cell, cell);
    ctx.restore();
  }
  // Gantry posts + banner over the line.
  for (const side of [-1, 1]) {
    const px = s.x + nx * side * (ROAD_HALF + 34), py = s.y + ny * side * (ROAD_HALF + 34);
    ctx.fillStyle = '#8a5a2b';
    ctx.beginPath(); ctx.arc(px, py, 17, 0, 7); ctx.fill();
    ctx.fillStyle = '#ff8c42';
    ctx.beginPath(); ctx.arc(px, py, 11, 0, 7); ctx.fill();
  }
}

function drawBoostPads(ctx, time) {
  for (const pad of BOOST_PADS) {
    ctx.save(); ctx.translate(pad.x, pad.y); ctx.rotate(pad.angle);
    const pulse = 0.75 + Math.sin(time * 6 + pad.x) * 0.25;
    ctx.fillStyle = `rgba(255,170,0,${0.35 * pulse})`;
    ctx.beginPath(); ctx.ellipse(0, 0, 86, 62, 0, 0, 7); ctx.fill();
    for (let i = -1; i <= 1; i++) {
      ctx.fillStyle = i === 0 ? '#ffd23f' : '#ff9f1c';
      ctx.beginPath();
      const ox = i * 34;
      ctx.moveTo(ox - 16, -46); ctx.lineTo(ox + 20, 0); ctx.lineTo(ox - 16, 46);
      ctx.lineTo(ox - 4, 0); ctx.closePath(); ctx.fill();
      ctx.strokeStyle = '#ffffff'; ctx.lineWidth = 4; ctx.stroke();
    }
    ctx.restore();
  }
}

function drawItemBoxes(ctx, state) {
  for (const box of state.boxes) {
    if (!box.active) continue;
    const bob = Math.sin(state.time * 3.2 + box.x * 0.05) * 6;
    ctx.save(); ctx.translate(box.x, box.y + bob);
    ctx.fillStyle = 'rgba(30,80,20,0.30)';
    ctx.beginPath(); ctx.ellipse(0, 34 - bob, 30, 10, 0, 0, 7); ctx.fill();
    const glow = ctx.createRadialGradient(0, 0, 4, 0, 0, 58);
    glow.addColorStop(0, 'rgba(255,230,120,0.85)');
    glow.addColorStop(1, 'rgba(255,230,120,0)');
    ctx.fillStyle = glow;
    ctx.beginPath(); ctx.arc(0, 0, 58, 0, 7); ctx.fill();
    ctx.rotate(Math.sin(state.time * 2 + box.y) * 0.14);
    const grad = ctx.createLinearGradient(-30, -30, 30, 30);
    grad.addColorStop(0, '#ffe45e'); grad.addColorStop(0.55, '#ff9f1c'); grad.addColorStop(1, '#ff5d8f');
    ctx.fillStyle = grad;
    ctx.strokeStyle = '#ffffff'; ctx.lineWidth = 5;
    roundRect(ctx, -31, -31, 62, 62, 13); ctx.fill(); ctx.stroke();
    ctx.fillStyle = '#ffffff';
    ctx.font = '900 40px "Trebuchet MS", Arial, sans-serif';
    ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
    ctx.fillText('?', 0, 3);
    ctx.restore();
  }
}

export function roundRect(ctx, x, y, w, h, r) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + w, y, x + w, y + h, r);
  ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r);
  ctx.arcTo(x, y, x + w, y, r);
  ctx.closePath();
}

function drawSigns(ctx) {
  // Shortcut sign at the dirt mouth — big, wooden, unmissable.
  ctx.save(); ctx.translate(1452, 1206); ctx.rotate(-0.06);
  ctx.fillStyle = 'rgba(30,80,20,0.30)';
  ctx.beginPath(); ctx.ellipse(8, 66, 92, 16, 0, 0, 7); ctx.fill();
  ctx.fillStyle = '#7a4a21'; ctx.fillRect(-8, 6, 16, 62);
  ctx.fillStyle = '#a86a32'; ctx.strokeStyle = '#ffffff'; ctx.lineWidth = 5;
  roundRect(ctx, -104, -58, 208, 70, 12); ctx.fill(); ctx.stroke();
  ctx.fillStyle = '#ffffff'; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
  ctx.font = '900 31px "Trebuchet MS", Arial, sans-serif';
  ctx.fillText('SHORTCUT ➜', 0, -32);
  ctx.font = '800 19px "Trebuchet MS", Arial, sans-serif';
  ctx.fillStyle = '#ffe9b8';
  ctx.fillText('DIRT · RISKY · FAST', 0, -4);
  ctx.restore();
  // Orchard welcome sign near the grid.
  ctx.save(); ctx.translate(468, 1162); ctx.rotate(0.04);
  ctx.fillStyle = '#7a4a21'; ctx.fillRect(-7, 4, 14, 54);
  ctx.fillStyle = '#1d7a4f'; ctx.strokeStyle = '#ffffff'; ctx.lineWidth = 5;
  roundRect(ctx, -118, -52, 236, 62, 12); ctx.fill(); ctx.stroke();
  ctx.fillStyle = '#ffffff'; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
  ctx.font = '900 27px "Trebuchet MS", Arial, sans-serif';
  ctx.fillText('🍊 CITRUS CIRCUIT', 0, -21);
  ctx.restore();
}

export function drawDecor(ctx, decor, cam) {
  for (const f of decor.flowers) {
    if (Math.abs(f.x - cam.x) > 1050 || Math.abs(f.y - cam.y) > 700) continue;
    ctx.fillStyle = f.c;
    for (let p = 0; p < 5; p++) {
      const a = p / 5 * Math.PI * 2;
      ctx.beginPath(); ctx.arc(f.x + Math.cos(a) * f.r, f.y + Math.sin(a) * f.r, f.r * 0.72, 0, 7); ctx.fill();
    }
    ctx.fillStyle = '#ff9f1c';
    ctx.beginPath(); ctx.arc(f.x, f.y, f.r * 0.55, 0, 7); ctx.fill();
  }
  for (const c of decor.crates) {
    if (Math.abs(c.x - cam.x) > 1050 || Math.abs(c.y - cam.y) > 700) continue;
    ctx.save(); ctx.translate(c.x, c.y); ctx.rotate(c.rot);
    ctx.fillStyle = 'rgba(30,80,20,0.28)';
    ctx.beginPath(); ctx.ellipse(5, 22, 34, 10, 0, 0, 7); ctx.fill();
    ctx.fillStyle = '#b07a3f'; ctx.strokeStyle = '#7a4a21'; ctx.lineWidth = 4;
    ctx.fillRect(-30, -22, 60, 44); ctx.strokeRect(-30, -22, 60, 44);
    ctx.beginPath(); ctx.moveTo(-30, 0); ctx.lineTo(30, 0); ctx.stroke();
    for (let i = 0; i < 6; i++) {
      ctx.fillStyle = i % 2 ? '#ff8c42' : '#ffb703';
      ctx.beginPath(); ctx.arc(-18 + (i % 3) * 18, -11 + Math.floor(i / 3) * 20, 9, 0, 7); ctx.fill();
    }
    ctx.restore();
  }
  // Trees drawn after track so canopies can overhang the verge.
  for (const t of decor.trees) {
    if (Math.abs(t.x - cam.x) > 1100 || Math.abs(t.y - cam.y) > 750) continue;
    ctx.fillStyle = 'rgba(30,80,20,0.30)';
    ctx.beginPath(); ctx.ellipse(t.x + 12, t.y + t.r * 0.75, t.r * 1.02, t.r * 0.34, 0, 0, 7); ctx.fill();
    ctx.fillStyle = '#7a4a21';
    ctx.beginPath(); ctx.arc(t.x, t.y + t.r * 0.35, 9, 0, 7); ctx.fill();
    const greens = ['#2e9e4f', '#37b24d', '#28a745'];
    for (let i = 0; i < 3; i++) {
      const a = t.seed + i * 2.1;
      ctx.fillStyle = greens[i];
      ctx.beginPath();
      ctx.arc(t.x + Math.cos(a) * t.r * 0.38, t.y + Math.sin(a) * t.r * 0.3 - 6, t.r * 0.72, 0, 7);
      ctx.fill();
    }
    ctx.fillStyle = '#57cc63';
    ctx.beginPath(); ctx.arc(t.x - t.r * 0.2, t.y - t.r * 0.42, t.r * 0.5, 0, 7); ctx.fill();
    for (let i = 0; i < t.fruit; i++) {
      const a = t.seed * 3 + i * 2.4;
      const fx = t.x + Math.cos(a) * t.r * 0.62, fy = t.y + Math.sin(a) * t.r * 0.5 - 4;
      ctx.fillStyle = i % 2 ? '#ff8c42' : '#ffd23f';
      ctx.beginPath(); ctx.arc(fx, fy, 7.5, 0, 7); ctx.fill();
      ctx.fillStyle = 'rgba(255,255,255,0.55)';
      ctx.beginPath(); ctx.arc(fx - 2.5, fy - 2.5, 2.6, 0, 7); ctx.fill();
    }
  }
}

export function drawWorldItems(ctx, state) {
  for (const p of state.peels) {
    ctx.save(); ctx.translate(p.x, p.y); ctx.rotate(p.rot);
    ctx.fillStyle = 'rgba(30,80,20,0.25)';
    ctx.beginPath(); ctx.ellipse(3, 12, 26, 8, 0, 0, 7); ctx.fill();
    ctx.font = '42px serif'; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
    ctx.fillText('🍊', 0, 0);
    ctx.restore();
  }
  for (const b of state.bees) {
    ctx.save(); ctx.translate(b.x, b.y); ctx.rotate(b.angle);
    ctx.fillStyle = 'rgba(255,183,3,0.35)';
    ctx.beginPath(); ctx.arc(0, 0, 34, 0, 7); ctx.fill();
    ctx.font = '44px serif'; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
    ctx.fillText('🐝', 0, 0);
    ctx.restore();
  }
}
