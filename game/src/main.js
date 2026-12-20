// Ember Coast Air Mail — game loop and state machine.
// Menu (the coast drifts by behind the mission cards) → flying → results.
// Wires input, flight model, missions, renderers, HUD and audio together.
import { MISSIONS } from './config.js';
import { createInput } from './input.js';
import { createAudio } from './audio.js';
import { newPlane, stepFlight } from './flight-model.js';
import { startMission, stepMission, dropParcel } from './missions.js';
import { createCamera, updateCamera, makeProjector, CAMERA_MODES } from './camera.js';
import { drawSky, drawClouds, drawBirds } from './render-sky.js';
import { drawTerrain, drawAirfields, drawSetDressing, drawMissionObjects } from './render-terrain.js';
import { drawAircraft, createParticles, emitParticles, drawParticles } from './render-aircraft.js';
import { drawHud, drawMenu, drawResults, drawPause } from './hud.js';
import { shotMode, stageShot } from './shots.js';
import { groundAt } from './world.js';

const canvas = document.getElementById('game');
const ctx = canvas.getContext('2d');
const statusEl = document.getElementById('status');
const input = createInput(canvas);
const audio = createAudio();

const BEST_KEY = 'ember-coast-air-mail-best';
function loadBest() {
  try { return JSON.parse(localStorage.getItem(BEST_KEY)) || {}; } catch { return {}; }
}
function saveBest(best) {
  try { localStorage.setItem(BEST_KEY, JSON.stringify(best)); } catch { /* private mode */ }
}

const game = {
  state: 'menu', // menu | flying | paused | results
  plane: newPlane(-420, 300, -980, 0.72, 70),
  mission: startMission('rings'),
  camera: createCamera(),
  particles: createParticles(),
  wind: { x: 3.2, z: -1.8, gust: 2.6 }, // a steady WNW sea breeze, gusting
  best: loadBest(),
  menuRects: [],
  hover: -1,
  time: 0,
  warnCooldown: 0,
  snapCamera() { updateCamera(this.camera, this.plane, 0, true); },
  startMission(id) {
    this.mission = startMission(id);
    const s = this.mission.start;
    this.plane = newPlane(s.x, s.y, s.z, s.heading, s.speed);
    this.particles = createParticles();
    this.state = 'flying';
    this.snapCamera();
    statusEl.textContent = `${MISSIONS.find((m) => m.id === id).name}. ${this.mission.objective}`;
  },
};
game.plane.bank = -0.3;
game.snapCamera();

const shot = shotMode();
if (shot) stageShot(game, shot);

let width = 1280, height = 720, dpr = 1;
function resize() {
  dpr = Math.min(window.devicePixelRatio || 1, 2);
  width = window.innerWidth; height = window.innerHeight;
  canvas.width = Math.round(width * dpr);
  canvas.height = Math.round(height * dpr);
}
addEventListener('resize', resize);
resize();

canvas.addEventListener('pointermove', (e) => {
  game.hover = game.menuRects.findIndex((r) =>
    e.clientX >= r.x && e.clientX <= r.x + r.w && e.clientY >= r.y && e.clientY <= r.y + r.h);
});

function handleActions() {
  for (const action of input.takeActions()) {
    if (action && action.type === 'click') {
      audio.unlock(); audio.click();
      if (game.state === 'menu') {
        const hit = game.menuRects.find((r) =>
          action.x >= r.x && action.x <= r.x + r.w && action.y >= r.y && action.y <= r.y + r.h);
        if (hit) game.startMission(hit.id);
      } else if (game.state === 'results') {
        game.state = 'menu';
      }
      continue;
    }
    audio.unlock();
    if (action.startsWith('mission') && game.state === 'menu') {
      game.startMission(MISSIONS[Number(action.slice(7)) - 1].id);
    } else if (action === 'gear' && game.state === 'flying' && !game.plane.onGround) {
      game.plane.gearDown = !game.plane.gearDown;
      game.mission.message = game.plane.gearDown ? 'Gear down and locked' : 'Gear up';
      game.mission.messageT = 1.6;
    } else if (action === 'camera') {
      const next = (CAMERA_MODES.indexOf(game.camera.mode) + 1) % CAMERA_MODES.length;
      game.camera.mode = CAMERA_MODES[next];
      game.snapCamera();
    } else if (action === 'pause') {
      if (game.state === 'flying') game.state = 'paused';
      else if (game.state === 'paused') game.state = 'flying';
    } else if (action === 'mute') {
      const muted = audio.setMuted(!audio.muted);
      game.mission.message = muted ? 'Sound off' : 'Sound on';
      game.mission.messageT = 1.4;
    } else if (action === 'restart' && (game.state === 'flying' || game.state === 'results' || game.state === 'paused')) {
      game.startMission(game.mission.id);
    } else if (action === 'menu') {
      game.state = 'menu';
      game.plane = newPlane(-420, 300, -980, 0.72, 70);
      game.plane.bank = -0.3;
      game.snapCamera();
    } else if (action === 'drop' && game.state === 'flying') {
      if (dropParcel(game.mission, game.plane, game.wind)) audio.drop();
    } else if (action === 'throttleStepUp') {
      game.plane.throttle = Math.min(1, game.plane.throttle + 0.08);
    } else if (action === 'throttleStepDown') {
      game.plane.throttle = Math.max(0, game.plane.throttle - 0.08);
    } else if (action === 'confirm' && game.state === 'results') {
      game.state = 'menu';
    }
  }
}

function finishIfNeeded(previouslyDone) {
  const m = game.mission;
  if ((m.done || m.failed) && !previouslyDone) {
    if (m.score > (game.best[m.id] || 0)) { game.best[m.id] = m.score; saveBest(game.best); }
    if (m.done) audio.fanfare(); else audio.fail();
    statusEl.textContent = m.result ? m.result.text : 'Mission over.';
    setTimeout(() => { if (game.state === 'flying') game.state = 'results'; }, 1400);
  }
}

function step(dt) {
  game.time += dt;
  handleActions();
  const axes = input.axes();
  game.plane.brake = axes.brake;

  if (game.state === 'menu') {
    // Attract mode: a gentle banked circuit over Home Atoll behind the cards.
    game.plane.heading += dt * 0.055;
    game.plane.bank = -0.34 + Math.sin(game.time * 0.4) * 0.06;
    game.plane.pitch = Math.sin(game.time * 0.3) * 0.05;
    game.plane.x += Math.sin(game.plane.heading) * game.plane.speed * dt;
    game.plane.z += Math.cos(game.plane.heading) * game.plane.speed * dt;
    game.plane.y = 300 + Math.sin(game.time * 0.22) * 26;
    game.plane.propAngle += dt * 34;
    updateCamera(game.camera, game.plane, dt);
    emitParticles(game.particles, game.plane, dt);
    audio.update(game.plane, false);
    return;
  }
  if (game.state !== 'flying') { audio.update(game.plane, false); return; }

  const wasDone = game.mission.done || game.mission.failed;
  const scoreBefore = game.mission.score;
  const events = stepFlight(game.plane, axes, dt, game.wind);
  for (const ev of events) {
    if (ev.type === 'touchdown') {
      audio.thud();
      game.camera.shake = Math.min(1, ev.sink / 9);
    }
  }
  stepMission(game.mission, game.plane, dt, events);
  if (game.mission.score > scoreBefore && !game.mission.done) {
    if (game.mission.message.includes('centre') || game.mission.message.includes('Bullseye')) audio.centre();
    else if (game.mission.message.includes('Balloon')) audio.pop();
    else if (game.mission.message.includes('Delivered')) audio.delivered();
    else audio.ring();
  }
  game.warnCooldown -= dt;
  if ((game.plane.stalled || game.plane.fuel < 12) && game.warnCooldown <= 0) {
    audio.warning();
    game.warnCooldown = 1.6;
  }
  emitParticles(game.particles, game.plane, dt);
  updateCamera(game.camera, game.plane, dt);
  audio.update(game.plane, true);
  finishIfNeeded(wasDone);
}

function drawGroundShadow(project) {
  const p = game.plane;
  const ground = groundAt(p.x, p.z);
  const agl = p.y - ground;
  if (agl > 320) return;
  const s = project(p.x, ground + 1, p.z);
  if (!s) return;
  ctx.save();
  ctx.globalAlpha = 0.34 * (1 - agl / 340);
  ctx.fillStyle = '#10202e';
  ctx.beginPath();
  ctx.ellipse(s.x, s.y, Math.max(4, 14 * s.scale), Math.max(2, 4 * s.scale), 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();
}

function render() {
  ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  const project = makeProjector(game.camera, width, height, game.time);
  drawSky(ctx, width, height, game.camera, game.time);
  drawTerrain(ctx, project, game.camera);
  drawAirfields(ctx, project, game.time);
  drawSetDressing(ctx, project, game.camera, game.time);
  if (game.state !== 'menu') drawMissionObjects(ctx, project, game.mission, game.time);
  drawClouds(ctx, project, game.camera, game.time);
  drawBirds(ctx, project, game.time);
  drawParticles(ctx, project, game.particles);
  drawGroundShadow(project);
  drawAircraft(ctx, width, height, game.plane, game.camera, game.time);

  if (game.state === 'menu') {
    game.menuRects = drawMenu(ctx, width, height, game.best, game.hover);
  } else {
    drawHud(ctx, width, height, game.plane, game.mission, game.camera, game.time);
    if (game.state === 'paused') drawPause(ctx, width, height);
    if (game.state === 'results') drawResults(ctx, width, height, game.mission, game.best);
  }
}

let last = performance.now();
function frame(now) {
  const dt = Math.min((now - last) / 1000, 0.05);
  last = now;
  if (!shot) step(dt);
  else { game.time += dt; handleActions(); }
  render();
  requestAnimationFrame(frame);
}
requestAnimationFrame(frame);

// Test hooks: headless playtests drive the real game through these.
window.__emberCoast = { game, startMission: (id) => game.startMission(id) };
