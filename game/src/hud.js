// Huge, bold HUD built to survive being shrunk: lap, position, held item
// with icon + name, minimap with coloured dots, speed and drift meter.

import { SAMPLES, N, WORLD, SHORTCUT } from './track-layout.js';
import { ITEMS } from './items.js';
import { roundRect } from './render-track.js';
import { speedOf } from './kart-physics.js';

const FONT = '"Trebuchet MS", Arial, sans-serif';
const ord = (n) => n + (['th', 'st', 'nd', 'rd'][n] || 'th');

function panel(ctx, x, y, w, h, fill = 'rgba(20,33,61,0.82)') {
  ctx.fillStyle = fill;
  roundRect(ctx, x, y, w, h, 18); ctx.fill();
  ctx.strokeStyle = '#ffffff'; ctx.lineWidth = 4; ctx.stroke();
}

export function drawHud(ctx, state) {
  const p = state.karts[0];
  // Lap + position, top-left.
  panel(ctx, 22, 20, 300, 104);
  ctx.textAlign = 'left'; ctx.textBaseline = 'middle';
  ctx.fillStyle = '#ffd23f'; ctx.font = `900 30px ${FONT}`;
  ctx.fillText(`LAP ${Math.min(p.lap, 3)}/3`, 42, 52);
  ctx.fillStyle = '#ffffff'; ctx.font = `900 46px ${FONT}`;
  ctx.fillText(`POS ${p.rank}/8`, 40, 98);
  ctx.font = `800 22px ${FONT}`; ctx.fillStyle = '#9be7ff';
  ctx.fillText(fmtTime(state.raceTime), 196, 52);

  drawMinimap(ctx, state);
  drawItemSlot(ctx, state);
  drawSpeed(ctx, state);

  if (p.wrongWay && state.phase === 'race') {
    ctx.save(); ctx.translate(640, 150);
    panel(ctx, -190, -38, 380, 76, 'rgba(214,40,57,0.92)');
    ctx.fillStyle = '#ffffff'; ctx.textAlign = 'center';
    ctx.font = `900 44px ${FONT}`;
    ctx.fillText('⚠ WRONG WAY!', 0, 2);
    ctx.restore();
  }
  if (state.banner && state.time < state.bannerUntil) {
    ctx.save(); ctx.translate(640, 118);
    const remain = state.bannerUntil - state.time;
    const pop = remain < 2 ? 1 + Math.max(0, remain - 1.7) * 0.35 : 1;
    ctx.scale(pop, pop);
    ctx.font = `900 58px ${FONT}`;
    const w = ctx.measureText(state.banner).width + 64;
    panel(ctx, -w / 2, -44, w, 88, state.bannerColor || 'rgba(20,33,61,0.88)');
    ctx.fillStyle = '#ffffff'; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
    ctx.fillText(state.banner, 0, 3);
    ctx.restore();
  }
}

function drawMinimap(ctx, state) {
  const x = 1280 - 268, y = 20, w = 246, h = 172;
  panel(ctx, x, y, w, h);
  const sx = (v) => x + 16 + (v / WORLD.w) * (w - 32);
  const sy = (v) => y + 14 + (v / WORLD.h) * (h - 28);
  ctx.strokeStyle = '#e0a55e'; ctx.lineWidth = 5; ctx.lineCap = 'round';
  ctx.beginPath(); ctx.moveTo(sx(SHORTCUT.ax), sy(SHORTCUT.ay)); ctx.lineTo(sx(SHORTCUT.bx), sy(SHORTCUT.by)); ctx.stroke();
  ctx.strokeStyle = '#ffffff'; ctx.lineWidth = 9; ctx.lineJoin = 'round';
  ctx.beginPath();
  SAMPLES.forEach((s, i) => i ? ctx.lineTo(sx(s.x), sy(s.y)) : ctx.moveTo(sx(s.x), sy(s.y)));
  ctx.closePath(); ctx.stroke();
  ctx.strokeStyle = '#2a7f9e'; ctx.lineWidth = 5; ctx.stroke();
  for (const k of [...state.karts].sort((a, b) => b.id - a.id)) {
    ctx.fillStyle = k.color;
    ctx.beginPath(); ctx.arc(sx(k.x), sy(k.y), k.id === 0 ? 10 : 7.5, 0, 7); ctx.fill();
    ctx.strokeStyle = '#ffffff'; ctx.lineWidth = k.id === 0 ? 4 : 2.5; ctx.stroke();
  }
  ctx.fillStyle = '#ffd23f'; ctx.font = `900 17px ${FONT}`;
  ctx.textAlign = 'left'; ctx.textBaseline = 'middle';
  ctx.fillText('ORCHARD MAP', x + 16, y + h - 16);
}

function drawItemSlot(ctx, state) {
  const p = state.karts[0];
  const x = 22, y = 720 - 142;
  panel(ctx, x, y, 292, 120, p.item ? 'rgba(255,140,0,0.92)' : 'rgba(20,33,61,0.82)');
  ctx.textAlign = 'left'; ctx.textBaseline = 'middle';
  if (p.item) {
    const it = ITEMS[p.item];
    ctx.font = '64px serif';
    ctx.fillText(it.icon, x + 18, y + 56);
    ctx.fillStyle = '#ffffff'; ctx.font = `900 27px ${FONT}`;
    wrapName(ctx, it.name, x + 102, y + 40);
    ctx.font = `800 19px ${FONT}`; ctx.fillStyle = '#fff3d6';
    ctx.fillText('[E] USE ITEM', x + 102, y + 94);
  } else if (state.itemRolling > 0) {
    const icons = Object.values(ITEMS);
    const it = icons[Math.floor(state.time * 14) % icons.length];
    ctx.font = '64px serif'; ctx.fillText(it.icon, x + 18, y + 56);
    ctx.fillStyle = '#ffffff'; ctx.font = `900 27px ${FONT}`;
    ctx.fillText('ROLLING…', x + 102, y + 58);
  } else {
    ctx.font = '54px serif'; ctx.globalAlpha = 0.5;
    ctx.fillText('🎁', x + 22, y + 56); ctx.globalAlpha = 1;
    ctx.fillStyle = '#ffffff'; ctx.font = `900 25px ${FONT}`;
    ctx.fillText('NO ITEM', x + 102, y + 44);
    ctx.font = `800 18px ${FONT}`; ctx.fillStyle = '#9be7ff';
    ctx.fillText('Grab a ? box!', x + 102, y + 80);
  }
  if (p.shieldTime > 0) {
    ctx.fillStyle = '#4cc9f0'; ctx.font = `900 21px ${FONT}`;
    ctx.fillText('🫧 SHIELD UP', x + 8, y - 18);
  }
  if (p.surgeTime > 0) {
    ctx.fillStyle = '#ffe45e'; ctx.font = `900 21px ${FONT}`;
    ctx.fillText('⭐ SURGE!', x + 170, y - 18);
  }
}

function wrapName(ctx, name, x, y) {
  const words = name.split(' ');
  if (words.length > 1 && ctx.measureText(name).width > 178) {
    ctx.fillText(words[0], x, y - 14);
    ctx.fillText(words.slice(1).join(' '), x, y + 18);
  } else ctx.fillText(name, x, y);
}

function drawSpeed(ctx, state) {
  const p = state.karts[0];
  const kmh = Math.round(speedOf(p) * 0.32);
  const x = 1280 - 262, y = 720 - 142;
  panel(ctx, x, y, 240, 120);
  ctx.textAlign = 'right'; ctx.textBaseline = 'middle';
  ctx.fillStyle = '#ffffff'; ctx.font = `900 58px ${FONT}`;
  ctx.fillText(String(kmh), x + 158, y + 48);
  ctx.fillStyle = '#ffd23f'; ctx.font = `900 24px ${FONT}`;
  ctx.fillText('km/h', x + 222, y + 56);
  // Drift charge meter: blue tier 1, orange tier 2.
  ctx.textAlign = 'left'; ctx.font = `900 18px ${FONT}`; ctx.fillStyle = '#9be7ff';
  ctx.fillText(p.driftTier === 2 ? 'DRIFT BOOST MAX!' : p.drifting ? 'DRIFTING…' : 'DRIFT [SHIFT]', x + 18, y + 86);
  ctx.fillStyle = 'rgba(255,255,255,0.25)';
  roundRect(ctx, x + 18, y + 98, 204, 13, 7); ctx.fill();
  const frac = p.drifting ? Math.min(1, p.driftTime / 1.5) : 0;
  if (frac > 0) {
    ctx.fillStyle = p.driftTier === 2 ? '#ff7a1a' : p.driftTier === 1 ? '#4cc9f0' : '#ffffff';
    roundRect(ctx, x + 18, y + 98, 204 * frac, 13, 7); ctx.fill();
  }
}

export function fmtTime(t) {
  const m = Math.floor(t / 60), s = t - m * 60;
  return `${m}:${s < 10 ? '0' : ''}${s.toFixed(1)}`;
}

export function drawCountdown(ctx, state) {
  // Big start lights: three reds, then green GO.
  const lit = state.phase === 'countdown' ? Math.min(3, Math.floor(state.countT) + 1) : 0;
  ctx.save(); ctx.translate(640, 208);
  panel(ctx, -150, -52, 300, 104);
  for (let i = 0; i < 3; i++) {
    const on = state.phase === 'race' ? false : i < lit;
    ctx.fillStyle = on ? '#e63946' : 'rgba(255,255,255,0.22)';
    ctx.beginPath(); ctx.arc(-84 + i * 84, 0, 34, 0, 7); ctx.fill();
    ctx.strokeStyle = '#ffffff'; ctx.lineWidth = 5; ctx.stroke();
    if (on) {
      ctx.fillStyle = 'rgba(255,255,255,0.65)';
      ctx.beginPath(); ctx.arc(-96 + i * 84, -12, 10, 0, 7); ctx.fill();
    }
  }
  ctx.restore();
}

export function drawTitle(ctx, state) {
  ctx.fillStyle = 'rgba(20,60,30,0.30)';
  ctx.fillRect(0, 0, 1280, 720);
  ctx.save(); ctx.translate(640, 196);
  ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
  ctx.font = `900 92px ${FONT}`;
  ctx.lineWidth = 16; ctx.strokeStyle = '#14532d'; ctx.lineJoin = 'round';
  ctx.strokeText('CITRUS CIRCUIT GP', 0, 0);
  const grad = ctx.createLinearGradient(0, -50, 0, 50);
  grad.addColorStop(0, '#ffe45e'); grad.addColorStop(0.55, '#ff9f1c'); grad.addColorStop(1, '#ff5d8f');
  ctx.fillStyle = grad;
  ctx.fillText('CITRUS CIRCUIT GP', 0, 0);
  ctx.font = `900 34px ${FONT}`; ctx.fillStyle = '#ffffff';
  ctx.lineWidth = 8; ctx.strokeStyle = 'rgba(20,33,61,0.8)';
  const sub = '🍊 8 karts · 3 laps · drift boosts · orchard items · one risky shortcut 🍋';
  ctx.strokeText(sub, 0, 72); ctx.fillText(sub, 0, 72);
  ctx.restore();

  panel(ctx, 330, 452, 620, 196);
  ctx.fillStyle = '#ffffff'; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
  ctx.font = `900 30px ${FONT}`; ctx.fillStyle = '#ffd23f';
  ctx.fillText('HOW TO RACE', 640, 486);
  ctx.font = `800 25px ${FONT}`; ctx.fillStyle = '#ffffff';
  ctx.fillText('W A S D / Arrows — drive        SHIFT / SPACE — drift', 640, 528);
  ctx.fillText('E or Click — use item        M — mute        R — restart', 640, 566);
  ctx.font = `900 34px ${FONT}`; ctx.fillStyle = '#57cc63';
  const blink = Math.sin(state.time * 4) > -0.35;
  if (blink) ctx.fillText('▶  PRESS ENTER OR CLICK TO RACE  ◀', 640, 616);
}

export function drawResults(ctx, state) {
  const rows = [...state.karts].sort((a, b) => a.rank - b.rank);
  const x = 826, y = 206, w = 420, h = 66 + rows.length * 42;
  panel(ctx, x, y, w, h, 'rgba(20,33,61,0.90)');
  ctx.textBaseline = 'middle';
  ctx.fillStyle = '#ffd23f'; ctx.font = `900 34px ${FONT}`; ctx.textAlign = 'left';
  ctx.fillText('🏁 FINAL RESULTS', x + 26, y + 40);
  rows.forEach((k, i) => {
    const ry = y + 80 + i * 42;
    if (k.id === 0) { ctx.fillStyle = 'rgba(255,122,26,0.35)'; roundRect(ctx, x + 12, ry - 21, w - 24, 42, 12); ctx.fill(); }
    ctx.fillStyle = k.color;
    ctx.beginPath(); ctx.arc(x + 42, ry, 15, 0, 7); ctx.fill();
    ctx.strokeStyle = '#ffffff'; ctx.lineWidth = 3; ctx.stroke();
    ctx.fillStyle = '#ffffff'; ctx.font = `900 26px ${FONT}`;
    ctx.fillText(`${ord(i + 1)}  ${k.name}`, x + 70, ry);
    ctx.textAlign = 'right'; ctx.font = `800 24px ${FONT}`; ctx.fillStyle = '#9be7ff';
    ctx.fillText(k.finishTime ? fmtTime(k.finishTime) : '—', x + w - 26, ry);
    ctx.textAlign = 'left';
  });
}

export function drawFinishBanner(ctx, state) {
  ctx.save(); ctx.translate(430, 150);
  ctx.font = `900 64px ${FONT}`;
  const text = state.finishText || '🏁 FINISH!';
  const w = ctx.measureText(text).width + 72;
  panel(ctx, -w / 2, -50, w, 100, 'rgba(255,140,0,0.94)');
  ctx.fillStyle = '#ffffff'; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
  ctx.fillText(text, 0, 3);
  ctx.restore();
}
