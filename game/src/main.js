// Citrus Circuit GP — entry point. Canvas setup, camera, fixed-step
// loop, title/countdown/race/finish flow, and ?shot= screenshot poses.

import { Race } from './race-state.js';
import { Input } from './input.js';
import { GameAudio } from './audio.js';
import { drawGround, drawTrack, drawDecor, drawWorldItems } from './render-track.js';
import { drawKart } from './render-karts.js';
import { drawHud, drawCountdown, drawTitle, drawResults, drawFinishBanner } from './hud.js';
import { applyShot } from './shot-states.js';
import { speedOf } from './kart-physics.js';

const canvas = document.getElementById('game');
const ctx = canvas.getContext('2d');
const params = new URLSearchParams(location.search);
const seed = parseInt(params.get('seed') || '20261223', 10) || 20261223;
const shot = params.get('shot');

const audio = new GameAudio();
const input = new Input(canvas);
const race = new Race(seed, audio);

let cam = { x: 1010, y: 1312, zoom: 0.8 };
let shotCam = null;
if (shot) {
  shotCam = applyShot(race, shot);
  if (shotCam) cam = { ...shotCam };
  // Settle particles/effects so the first painted frame is the pose.
  race.particles.step(0.016);
}

let paused = false;
let last = performance.now();
let accumulator = 0;
const STEP = 1 / 120;   // fixed physics step, render-rate independent

function handleEvents(events) {
  for (const e of events) {
    if (e === 'mute') { audio.ensure(); race.showBanner(audio.toggleMute() ? '🔇 MUTED' : '🔊 SOUND ON', 1.2); }
    if (e === 'pause' && race.phase === 'race') paused = !paused;
    if ((e === 'start' || e === 'click') && race.phase === 'title') {
      audio.ensure(); race.startCountdown();
    } else if ((e === 'start' || e === 'click' || e === 'restart') && race.phase === 'finish') {
      audio.ensure(); race.startCountdown();
    } else if (e === 'restart' && race.phase !== 'title') {
      audio.ensure(); race.startCountdown();
    } else if (e === 'click') audio.ensure();
  }
}

function updateCamera(dt) {
  if (shotCam) { cam = { ...shotCam }; return; }
  const p = race.karts[0];
  if (race.phase === 'title' || race.phase === 'countdown') {
    cam.x += (1010 - cam.x) * Math.min(1, dt * 3);
    cam.y += (1312 - cam.y) * Math.min(1, dt * 3);
    cam.zoom += (0.8 - cam.zoom) * Math.min(1, dt * 3);
    return;
  }
  const look = Math.min(150, speedOf(p) * 0.30);
  const tx = p.x + Math.cos(p.angle) * look;
  const ty = p.y + Math.sin(p.angle) * look;
  const ease = Math.min(1, dt * 4.2);
  cam.x += (tx - cam.x) * ease;
  cam.y += (ty - cam.y) * ease;
  const targetZoom = race.phase === 'finish' ? 0.86 : 1.0 - Math.min(0.10, speedOf(p) / 6500);
  cam.zoom += (targetZoom - cam.zoom) * Math.min(1, dt * 2.5);
}

function render() {
  ctx.setTransform(1, 0, 0, 1, 0, 0);
  ctx.fillStyle = '#79c94e';
  ctx.fillRect(0, 0, 1280, 720);
  ctx.save();
  ctx.translate(640, 360);
  ctx.scale(cam.zoom, cam.zoom);
  ctx.translate(-cam.x, -cam.y);
  drawGround(ctx, cam);
  drawTrack(ctx, race);
  drawWorldItems(ctx, race);
  const sorted = [...race.karts].sort((a, b) => a.y - b.y);
  for (const k of sorted) drawKart(ctx, k, race.time);
  race.particles.draw(ctx);
  drawDecor(ctx, race.decor, cam);
  ctx.restore();

  if (race.phase !== 'title') drawHud(ctx, race);
  if (race.phase === 'countdown') drawCountdown(ctx, race);
  if (race.phase === 'title') drawTitle(ctx, race);
  if (race.phase === 'finish') { drawFinishBanner(ctx, race); drawResults(ctx, race); }
  if (paused) {
    ctx.fillStyle = 'rgba(20,33,61,0.55)'; ctx.fillRect(0, 0, 1280, 720);
    ctx.fillStyle = '#ffffff'; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
    ctx.font = '900 64px "Trebuchet MS", Arial, sans-serif';
    ctx.fillText('⏸ PAUSED', 640, 340);
    ctx.font = '800 28px "Trebuchet MS", Arial, sans-serif';
    ctx.fillText('Press P to resume · R to restart', 640, 402);
  }
}

function frame(now) {
  requestAnimationFrame(frame);
  let dt = Math.min(0.05, (now - last) / 1000);
  last = now;
  const events = input.drain();
  handleEvents(events);
  if (!paused && !shot) {
    accumulator += dt;
    let first = true;
    while (accumulator >= STEP) {
      race.step(STEP, input.drive(), first ? events : []);
      first = false;
      accumulator -= STEP;
    }
    updateCamera(dt);
  } else if (shot) {
    // Screenshot poses stay frozen except for gentle effect animation.
    race.time += dt;
    race.particles.step(dt * 0.35);
    if (race.phase === 'finish' && Math.random() < dt * 1.4) {
      race.particles.confetti(race.karts[0].x, race.karts[0].y, 14);
    }
  }
  render();
}
requestAnimationFrame(frame);
