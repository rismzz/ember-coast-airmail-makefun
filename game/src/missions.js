// Four sorties over the Ember Coast. Each mission owns its objectives,
// scoring and win/fail rules; main.js just feeds it the plane each frame.
import { clamp, wrapAngle } from './random.js';
import { AIRFIELDS, VILLAGES, terrainHeight, groundAt } from './world.js';
import { gradeTouchdown } from './flight-model.js';

const RING_COURSE = [
  [420, 210, 620], [980, 260, 1080], [1520, 300, 980], [1760, 340, 420],
  [1280, 420, -260], [620, 460, -760], [-180, 430, -1080], [-980, 380, -760],
  [-1420, 330, -60], [-760, 280, 560],
].map(([x, y, z], i) => ({ x, y, z, r: 46 - i * 1.6, id: i }));

const MAIL_PADS = [
  { x: 1680, z: 1180, name: 'Palm Cay pad' },
  { x: -1480, z: -1280, name: 'Turtleback pad' },
  { x: -300, z: -2560, name: 'Farhaven pad' },
];

export function startMission(id) {
  const base = {
    id, time: 0, score: 0, done: false, failed: false, message: '', messageT: 0,
    parcels: [], balloons: [], log: [],
  };
  if (id === 'rings') {
    return { ...base, rings: RING_COURSE.map((r) => ({ ...r, taken: false })), next: 0,
      start: { x: -80, y: 230, z: -40, heading: 0.6, speed: 66 },
      objective: 'Fly through ring 1 of 10' };
  }
  if (id === 'mail') {
    return { ...base, pads: MAIL_PADS.map((p) => ({ ...p, delivered: 0 })),
      parcelsLeft: 5, delivered: 0,
      start: { x: 120, y: 260, z: -500, heading: 0.9, speed: 64 },
      objective: 'Drop a parcel on the Palm Cay pad (SPACE)' };
  }
  if (id === 'landing') {
    const f = AIRFIELDS[1];
    return { ...base, field: f, touched: false,
      start: { x: f.x + 1500, y: 330, z: f.z + 260, heading: -Math.PI / 2 - 0.16, speed: 58 },
      objective: 'Land on Gullwing Field runway 27 — gear down (G)' };
  }
  return { ...base, pops: 0,
    balloons: Array.from({ length: 9 }, (_, i) => ({
      x: Math.sin(i * 2.4) * 1500, z: Math.cos(i * 1.7) * 1500,
      y: 240 + (i % 4) * 90, hue: i * 40, popped: false, phase: i * 1.3,
    })),
    start: { x: 0, y: 300, z: -700, heading: 0.2, speed: 68 },
    objective: 'Free flight — pop balloons, buzz the lighthouse, land smooth' };
}

export function currentTarget(m) {
  if (m.id === 'rings' && m.next < m.rings.length) return m.rings[m.next];
  if (m.id === 'mail') {
    const pad = m.pads.find((p) => p.delivered === 0) || m.pads[0];
    return { x: pad.x, y: groundAt(pad.x, pad.z) + 30, z: pad.z };
  }
  if (m.id === 'landing') return { x: m.field.x, y: m.field.elev + 24, z: m.field.z };
  const b = m.balloons.find((x) => !x.popped);
  return b ? { x: b.x, y: b.y, z: b.z } : { x: 2050, y: 160, z: -980 };
}

function say(m, text) { m.message = text; m.messageT = 3.2; m.log.push(text); }

export function dropParcel(m, plane, wind) {
  if (m.id !== 'mail' || m.parcelsLeft <= 0 || plane.onGround) return false;
  m.parcelsLeft -= 1;
  m.parcels.push({
    x: plane.x, y: plane.y - 4, z: plane.z,
    vx: Math.sin(plane.heading) * plane.speed * 0.55,
    vz: Math.cos(plane.heading) * plane.speed * 0.55,
    vy: -2, landed: false, windX: wind.x, windZ: wind.z,
  });
  say(m, `Parcel away — ${m.parcelsLeft} left in the hold`);
  return true;
}

export function stepMission(m, plane, dt, events) {
  if (m.done || m.failed) return;
  m.time += dt;
  if (m.messageT > 0) m.messageT -= dt;

  for (const parcel of m.parcels) {
    if (parcel.landed) continue;
    parcel.vy = Math.max(parcel.vy - dt * 6, -11);       // canopy opens, sink settles
    parcel.vx += (parcel.windX * 1.6 - parcel.vx) * dt * 0.7;
    parcel.vz += (parcel.windZ * 1.6 - parcel.vz) * dt * 0.7;
    parcel.x += parcel.vx * dt; parcel.z += parcel.vz * dt; parcel.y += parcel.vy * dt;
    const ground = groundAt(parcel.x, parcel.z);
    if (parcel.y <= ground + 2) {
      parcel.y = ground + 2; parcel.landed = true;
      let best = null;
      for (const pad of m.pads) {
        const d = Math.hypot(parcel.x - pad.x, parcel.z - pad.z);
        if (!best || d < best.d) best = { pad, d };
      }
      if (best && best.d < 55) {
        const bullseye = best.d < 18;
        const points = bullseye ? 450 : Math.round(320 - best.d * 3);
        m.score += points; m.delivered += 1; best.pad.delivered += 1;
        say(m, bullseye ? `Bullseye on ${best.pad.name}! +${points}` : `Delivered to ${best.pad.name} +${points}`);
        if (m.delivered >= 3) finish(m, plane, 'All three villages have their mail.');
      } else {
        say(m, best ? `Missed ${best.pad.name} by ${Math.round(best.d)} m` : 'Parcel lost to the sea');
      }
      if (!m.done && m.parcelsLeft === 0 && m.parcels.every((p) => p.landed)) {
        if (m.delivered >= 2) finish(m, plane, 'Most of the mail got through.');
        else fail(m, 'The mail run came up short.');
      }
    }
  }

  if (m.id === 'rings') {
    const ring = m.rings[m.next];
    if (ring) {
      const d = Math.hypot(plane.x - ring.x, plane.y - ring.y, plane.z - ring.z);
      if (d < ring.r) {
        const centred = clamp(1 - d / ring.r, 0, 1);
        const points = 200 + Math.round(centred * 300);
        m.score += points; ring.taken = true; m.next += 1;
        say(m, centred > 0.7 ? `Dead centre! +${points}` : `Ring ${m.next} of 10 +${points}`);
        m.objective = m.next < 10 ? `Fly through ring ${m.next + 1} of 10` : 'Course complete!';
        if (m.next >= 10) finish(m, plane, 'Ten rings, one sunset. Textbook.');
      }
    }
  }

  if (m.id === 'free') {
    for (const b of m.balloons) {
      if (b.popped) continue;
      b.y += Math.sin(m.time * 0.8 + b.phase) * dt * 4;
      if (Math.hypot(plane.x - b.x, plane.y - b.y, plane.z - b.z) < 34) {
        b.popped = true; m.pops += 1; m.score += 250;
        say(m, `Balloon popped! ${m.pops} of 9 · +250`);
        if (m.pops >= 9) finish(m, plane, 'Every balloon on the coast, popped.');
      }
    }
    const agl = plane.y - groundAt(plane.x, plane.z);
    if (!plane.onGround && agl < 26 && plane.speed > 55 && m.time - (m.lastBuzz || -9) > 6) {
      m.lastBuzz = m.time; m.score += 120; say(m, 'Low pass! +120');
    }
  }

  for (const ev of events) {
    if (ev.type === 'wrecked') { fail(m, 'The airframe gave up. She is in pieces.'); return; }
    if (ev.type !== 'touchdown') continue;
    const grade = gradeTouchdown(ev);
    if (ev.water && ev.speed > 30) { fail(m, 'Ditched hard in the swell. The boat crew waves.'); return; }
    if (ev.sink > 9) { fail(m, `Came down at ${ev.sink.toFixed(0)} m/s — the gear folded.`); return; }
    if (m.id === 'landing') {
      const align = Math.abs(wrapAngle(plane.heading - m.field.heading));
      const alignScore = clamp(100 - align * 220, 0, 100);
      m.score += Math.round(grade.score * 6 + alignScore * 4);
      say(m, `Touchdown: ${grade.word} (${grade.score}/100)`);
      if (ev.runway) finish(m, plane, `Down on runway ${m.field.runway}. The tower approves.`);
      else fail(m, 'Down safely — but that was not the runway.');
    } else if (m.id === 'free' && ev.speed > 12) {
      m.score += grade.score * 3;
      say(m, `Touchdown ${grade.word} +${grade.score * 3}`);
    } else if (ev.sink > 5.5) {
      plane.damage = clamp(plane.damage + 26, 0, 100);
      say(m, `Heavy arrival — damage ${Math.round(plane.damage)}%`);
    }
  }
  if (plane.fuel <= 0 && plane.onGround && plane.speed < 3 && !m.done) {
    fail(m, 'Out of fuel, parked wherever the coast left you.');
  }
}

function finish(m, plane, text) {
  m.done = true;
  const timeBonus = Math.max(0, Math.round((240 - m.time) * 2));
  const fuelBonus = Math.round(plane.fuel * 3);
  m.score += timeBonus + fuelBonus;
  m.result = { text, timeBonus, fuelBonus, grade: gradeFor(m.score) };
  say(m, text);
}
function fail(m, text) {
  m.failed = true;
  m.result = { text, timeBonus: 0, fuelBonus: 0, grade: gradeFor(m.score) };
  say(m, text);
}
export function gradeFor(score) {
  return score >= 4200 ? 'S' : score >= 3000 ? 'A' : score >= 1900 ? 'B' : score >= 900 ? 'C' : 'D';
}
export { VILLAGES, terrainHeight };
