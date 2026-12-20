// The Ember Coast: seven islands on a sunset sea, built once from a seed.
// Height is an analytic function (gaussian peaks + ridged sine detail), so
// terrain rendering, collision and the minimap all agree exactly.
import { mulberry32, clamp, smoothstep } from './random.js';

export const ISLANDS = [
  { name: 'Home Atoll', x: 0, z: 0, r: 1150, peak: 88 },
  { name: 'Gullwing Isle', x: -2100, z: 1500, r: 980, peak: 150 },
  { name: 'Palm Cay', x: 1750, z: 1250, r: 760, peak: 96 },
  { name: 'Ember Peak', x: 650, z: 2850, r: 1050, peak: 265 },
  { name: 'Turtleback', x: -1550, z: -1350, r: 820, peak: 110 },
  { name: 'Lantern Rock', x: 2150, z: -1050, r: 560, peak: 132 },
  { name: 'Farhaven', x: -350, z: -2650, r: 900, peak: 84 },
];

export function terrainHeight(x, z) {
  let h = -14;
  for (const isle of ISLANDS) {
    const dx = x - isle.x, dz = z - isle.z;
    const d2 = (dx * dx + dz * dz) / (isle.r * isle.r);
    if (d2 > 4) continue;
    const dome = Math.exp(-d2 * 1.65);
    const ridge = 0.82 + 0.18 * Math.sin(Math.atan2(dz, dx) * 3 + isle.x * 0.001);
    h = Math.max(h, -10 + isle.peak * dome * ridge);
  }
  if (h > 2) {
    // Gullies and shoulders, fading out at the shoreline so beaches stay soft.
    const detail = Math.sin(x * 0.011 + z * 0.004) * Math.cos(z * 0.009 - x * 0.003);
    h += detail * 7 * smoothstep(2, 40, h);
  }
  // Flatten the two airfields into their islands.
  for (const field of AIRFIELDS) {
    const dx = x - field.x, dz = z - field.z;
    const along = dx * Math.sin(field.heading) + dz * Math.cos(field.heading);
    const across = dx * Math.cos(field.heading) - dz * Math.sin(field.heading);
    const t = smoothstep(field.length * 0.72, field.length * 0.42, Math.abs(along))
      * smoothstep(210, 90, Math.abs(across));
    if (t > 0) h = h * (1 - t) + field.elev * t;
  }
  return h;
}

export const AIRFIELDS = [
  { name: 'Home Field', x: 120, z: -260, heading: 0.35, length: 620, width: 46, elev: 16, runway: '04' },
  { name: 'Gullwing Field', x: -2050, z: 1420, heading: -Math.PI / 2, length: 700, width: 50, elev: 26, runway: '27' },
];

export const VILLAGES = [
  { name: 'Palm Cay village', x: 1680, z: 1180, houses: 16 },
  { name: 'Turtleback port', x: -1480, z: -1280, houses: 14 },
  { name: 'Farhaven town', x: -300, z: -2560, houses: 18 },
  { name: 'Home harbour', x: 330, z: 240, houses: 15 },
];

export const LIGHTHOUSE = { x: 2050, z: -980, height: 74 };

function scatterOnLand(count, seed, minH, maxH) {
  const rng = mulberry32(seed);
  const out = [];
  let guard = count * 40;
  while (out.length < count && guard-- > 0) {
    const isle = ISLANDS[Math.floor(rng() * ISLANDS.length)];
    const a = rng() * Math.PI * 2;
    const d = Math.sqrt(rng()) * isle.r * 0.92;
    const x = isle.x + Math.cos(a) * d;
    const z = isle.z + Math.sin(a) * d;
    const h = terrainHeight(x, z);
    if (h < minH || h > maxH) continue;
    out.push({ x, z, h, s: 0.75 + rng() * 0.8, tone: rng() });
  }
  return out;
}

export const TREES = scatterOnLand(950, 20261220, 4, 130);
export const ROCKS = scatterOnLand(160, 777, 1, 60);

export const HOUSES = (() => {
  const rng = mulberry32(4242);
  const out = [];
  for (const v of VILLAGES) {
    for (let i = 0; i < v.houses; i++) {
      const a = rng() * Math.PI * 2;
      const d = 30 + rng() * 190;
      const x = v.x + Math.cos(a) * d;
      const z = v.z + Math.sin(a) * d;
      const h = terrainHeight(x, z);
      if (h < 2.5) continue;
      out.push({
        x, z, h, w: 16 + rng() * 14, d: 14 + rng() * 12,
        height: 11 + rng() * 13, rot: rng() * Math.PI,
        wall: ['#f2e3c8', '#e8b48a', '#d97f5f', '#f6efe0', '#c96f4a'][Math.floor(rng() * 5)],
        roof: ['#8c3b2e', '#6e4630', '#a34a32', '#54423a'][Math.floor(rng() * 4)],
      });
    }
  }
  return out;
})();

export const BOATS = (() => {
  const rng = mulberry32(9911);
  const out = [];
  for (let i = 0; i < 26; i++) {
    const a = rng() * Math.PI * 2;
    const d = 700 + rng() * 3300;
    const x = Math.cos(a) * d, z = Math.sin(a) * d;
    if (terrainHeight(x, z) > -3) continue;
    out.push({ x, z, heading: rng() * Math.PI * 2, s: 0.8 + rng() * 0.9, sail: rng() > 0.45 });
  }
  return out;
})();

export const CLOUDS = (() => {
  const rng = mulberry32(1357);
  const out = [];
  for (let i = 0; i < 46; i++) {
    out.push({
      x: (rng() - 0.5) * 9000, z: (rng() - 0.5) * 9000,
      y: 340 + rng() * 260, s: 140 + rng() * 260, puffs: 4 + Math.floor(rng() * 4),
      seed: rng() * 100,
    });
  }
  return out;
})();

export function onRunway(x, z) {
  for (const f of AIRFIELDS) {
    const dx = x - f.x, dz = z - f.z;
    const along = dx * Math.sin(f.heading) + dz * Math.cos(f.heading);
    const across = dx * Math.cos(f.heading) - dz * Math.sin(f.heading);
    if (Math.abs(along) < f.length / 2 && Math.abs(across) < f.width / 2 + 6) {
      return { field: f, along, across };
    }
  }
  return null;
}

export const groundAt = (x, z) => Math.max(terrainHeight(x, z), 0);
export const altitudeAboveGround = (p) => p.y - groundAt(p.x, p.z);
export const clampToWorld = (p) => {
  const d = Math.hypot(p.x, p.z);
  if (d > 5200) { p.x *= 5200 / d; p.z *= 5200 / d; return true; }
  return false;
};
export { clamp };
