// Arcade-but-honest flight model: throttle makes speed, pitch trades speed
// for height, bank turns, the wing stalls if you ask too much of it, and
// fuel, gear drag and gusts keep every sortie a set of decisions.
import { PLANE, WORLD } from './config.js';
import { clamp, lerp, wrapAngle } from './random.js';
import { terrainHeight, onRunway, clampToWorld } from './world.js';

export function newPlane(x, y, z, heading, speed) {
  return {
    x, y, z, heading, speed,
    pitch: 0, bank: 0, vy: 0,
    throttle: 0.62, fuel: 100, damage: 0,
    gearDown: false, brake: false, onGround: false,
    stalled: false, propAngle: 0, time: 0,
  };
}

export function stepFlight(p, input, dt, wind) {
  p.time += dt;
  p.propAngle += dt * (6 + p.throttle * 46);

  // Throttle: Shift/Ctrl or W/S-style keys walk it; it stays where you put it.
  if (input.throttleUp) p.throttle = clamp(p.throttle + dt * 0.55, 0, 1);
  if (input.throttleDown) p.throttle = clamp(p.throttle - dt * 0.55, 0, 1);
  if (p.fuel <= 0) p.throttle = Math.max(0, p.throttle - dt * 0.4);
  p.fuel = clamp(p.fuel - dt * PLANE.fuelBurn * p.throttle * p.throttle, 0, 100);

  // Controls answer more at speed; a stalled wing barely answers at all.
  const authority = clamp(p.speed / 55, 0.25, 1.15) * (p.stalled ? 0.35 : 1);
  const targetBank = clamp(input.roll, -1, 1) * PLANE.maxBank;
  p.bank = lerp(p.bank, targetBank, 1 - Math.exp(-dt * 3.4 * authority));
  const targetPitch = clamp(input.pitch, -1, 1) * PLANE.maxPitch;
  p.pitch = lerp(p.pitch, targetPitch, 1 - Math.exp(-dt * 2.6 * authority));

  // Energy: engine pushes, drag and climbing bleed, diving pays back.
  const thrust = p.throttle * 35;
  const drag = 0.0038 * p.speed * p.speed * (p.gearDown ? 1 + PLANE.gearDrag : 1);
  const gravityTrade = -Math.sin(p.pitch) * 21;
  p.speed = clamp(p.speed + (thrust - drag + gravityTrade) * dt, 0, PLANE.maxSpeed);
  if (p.onGround && p.brake) p.speed = Math.max(0, p.speed - dt * 26);

  // Stall: below the wing's speed, nose drops and height pours away.
  p.stalled = !p.onGround && p.speed < PLANE.stallSpeed;
  const lift = clamp((p.speed - 18) / 34, 0, 1);
  let climb = Math.sin(p.pitch) * p.speed * lift - (1 - lift) * 13;
  if (p.stalled) climb -= 9 + Math.sin(p.time * 7) * 2.5; // wing rock
  p.vy = lerp(p.vy, climb, 1 - Math.exp(-dt * 2.2));

  // Banked flight turns; the turn tightens with bank, eases with speed.
  const turn = Math.tan(p.bank) * PLANE.turnRate * clamp(52 / Math.max(p.speed, 20), 0.45, 1.5);
  if (!p.onGround || p.speed > 8) p.heading = wrapAngle(p.heading + turn * dt * (p.onGround ? 0.35 : 1));

  const gust = Math.sin(p.time * 0.7) * wind.gust + Math.sin(p.time * 2.3) * wind.gust * 0.4;
  p.x += (Math.sin(p.heading) * p.speed + wind.x + gust * 0.4) * dt;
  p.z += (Math.cos(p.heading) * p.speed + wind.z) * dt;
  p.y += p.vy * dt;
  p.y = Math.min(p.y, 950);
  clampToWorld(p);

  // Ground contact: runway, beach, hillside and sea each read differently.
  const ground = terrainHeight(p.x, p.z);
  const floor = Math.max(ground, WORLD.seaLevel);
  const events = [];
  if (p.y <= floor + 2.2) {
    const runway = onRunway(p.x, p.z);
    const sink = -p.vy;
    if (!p.onGround) events.push({ type: 'touchdown', sink, runway: !!runway, water: ground < 0, bank: Math.abs(p.bank), speed: p.speed });
    p.y = floor + 2.2;
    p.vy = 0;
    p.onGround = true;
    p.bank = lerp(p.bank, 0, dt * 4);
    if (p.pitch < 0) p.pitch = lerp(p.pitch, 0, dt * 3);
    // Rolling resistance; rough ground and water slow you fast and hurt.
    const rough = runway ? 1.2 : ground < 0 ? 30 : 9;
    p.speed = Math.max(0, p.speed - rough * dt * (p.throttle > 0.7 && runway ? 0.15 : 1));
    if (!runway && ground >= 0 && p.speed > 24) p.damage = clamp(p.damage + dt * 9, 0, 100);
  } else if (p.y > floor + 6) {
    p.onGround = false;
  }
  if (p.damage >= 100) events.push({ type: 'wrecked' });
  return events;
}

export function gradeTouchdown(t) {
  // Returns 0..100 and a word a pilot would actually hear on the radio.
  let score = 100;
  score -= Math.max(0, t.sink - 1.2) * 13;
  score -= Math.max(0, t.bank - 0.06) * 160;
  score -= Math.max(0, t.speed - 46) * 1.1;
  if (!t.runway) score -= t.water ? 55 : 34;
  score = clamp(Math.round(score), 0, 100);
  const word = t.water ? 'ditched' : score >= 88 ? 'greased it' : score >= 70 ? 'smooth'
    : score >= 48 ? 'firm' : score >= 25 ? 'rough' : 'hard arrival';
  return { score, word };
}
