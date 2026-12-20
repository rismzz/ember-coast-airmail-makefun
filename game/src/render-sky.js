// Sunset sky: gradient bands, a low sun with glow, drifting cloud banks,
// distant island silhouettes and birds. The light is the game's signature.
import { PALETTE } from './config.js';
import { clamp, hash2 } from './random.js';
import { CLOUDS } from './world.js';

export function drawSky(ctx, w, h, cam, time) {
  const horizon = h * 0.46 + cam.pitch * h * 0.55;
  const grad = ctx.createLinearGradient(0, 0, 0, Math.max(horizon, 1));
  grad.addColorStop(0, PALETTE.skyTop);
  grad.addColorStop(0.45, PALETTE.skyMid);
  grad.addColorStop(0.78, PALETTE.skyLow);
  grad.addColorStop(1, PALETTE.horizon);
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, w, Math.max(horizon, 0) + 2);
  // Sea haze below the horizon line; terrain paints over most of it.
  const sea = ctx.createLinearGradient(0, horizon, 0, h);
  sea.addColorStop(0, '#e8906a');
  sea.addColorStop(0.25, PALETTE.seaShallow);
  sea.addColorStop(1, PALETTE.seaDeep);
  ctx.fillStyle = sea;
  ctx.fillRect(0, horizon, w, h - horizon);

  // Sun sits WNW: it slides across the view as you turn, and sets the mood.
  const sunHeading = -1.85;
  let rel = sunHeading - cam.heading;
  while (rel > Math.PI) rel -= Math.PI * 2;
  while (rel < -Math.PI) rel += Math.PI * 2;
  if (Math.abs(rel) < 1.5) {
    const sx = w / 2 + Math.tan(rel) * h * 0.92;
    const sy = horizon - h * 0.078;
    const glow = ctx.createRadialGradient(sx, sy, 4, sx, sy, h * 0.55);
    glow.addColorStop(0, 'rgba(255,217,138,0.85)');
    glow.addColorStop(0.18, 'rgba(255,170,90,0.42)');
    glow.addColorStop(1, 'rgba(255,140,80,0)');
    ctx.fillStyle = glow;
    ctx.fillRect(0, 0, w, h);
    ctx.beginPath();
    ctx.arc(sx, sy, h * 0.045, 0, Math.PI * 2);
    ctx.fillStyle = PALETTE.sun;
    ctx.fill();
    // Sun glitter path on the water.
    ctx.save();
    ctx.globalAlpha = 0.35;
    ctx.fillStyle = '#ffd98a';
    for (let i = 0; i < 26; i++) {
      const t = i / 26;
      const gy = horizon + 6 + t * h * 0.42;
      const gw = (14 + t * 150) * (0.6 + hash2(i, 7) * 0.7);
      const gx = sx + Math.sin(time * 1.7 + i * 2.1) * (4 + t * 26);
      ctx.fillRect(gx - gw / 2, gy, gw, 2.2);
    }
    ctx.restore();
  }

  // Early stars up top, away from the glow.
  ctx.save();
  ctx.fillStyle = 'rgba(255,246,220,0.75)';
  for (let i = 0; i < 70; i++) {
    const sx = hash2(i, 31) * w;
    const sy = hash2(i, 47) * horizon * 0.42;
    const tw = 0.4 + 0.6 * Math.abs(Math.sin(time * 1.3 + i));
    ctx.globalAlpha = tw * (1 - sy / (horizon * 0.5 + 1));
    ctx.fillRect(sx, sy, 1.8, 1.8);
  }
  ctx.restore();
}

export function drawClouds(ctx, project, cam, time) {
  const sorted = [...CLOUDS].sort((a, b) =>
    Math.hypot(b.x - cam.x, b.z - cam.z) - Math.hypot(a.x - cam.x, a.z - cam.z));
  for (const cloud of sorted) {
    const drift = (time * 6) % 9000;
    const x = ((cloud.x + drift + 4500) % 9000) - 4500;
    const p = project(x, cloud.y, cloud.z);
    if (!p || p.depth > 5200 || p.depth < 420) continue; // never swallow the camera
    const s = cloud.s * p.scale;
    if (s < 6) continue;
    ctx.save();
    ctx.globalAlpha = clamp(0.88 - p.depth / 7000, 0.25, 0.88);
    for (let i = 0; i < cloud.puffs; i++) {
      const px = p.x + (hash2(i, cloud.seed) - 0.5) * s * 1.7;
      const py = p.y + (hash2(i, cloud.seed + 9) - 0.5) * s * 0.34;
      const r = s * (0.32 + hash2(i, cloud.seed + 3) * 0.3);
      const g = ctx.createRadialGradient(px, py - r * 0.35, r * 0.1, px, py, r);
      g.addColorStop(0, 'rgba(255,224,196,0.95)');
      g.addColorStop(0.55, 'rgba(244,164,140,0.75)');
      g.addColorStop(1, 'rgba(190,120,150,0)');
      ctx.fillStyle = g;
      ctx.beginPath();
      ctx.ellipse(px, py, r * 1.35, r * 0.62, 0, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.restore();
  }
}

export function drawBirds(ctx, project, time) {
  ctx.save();
  ctx.strokeStyle = 'rgba(30,32,48,0.8)';
  ctx.lineWidth = 2;
  for (let flock = 0; flock < 3; flock++) {
    const cx = Math.sin(time * 0.021 + flock * 2.2) * 1900;
    const cz = Math.cos(time * 0.017 + flock * 1.6) * 1900;
    for (let i = 0; i < 7; i++) {
      const bx = cx + (i % 4) * 26 - 40 + Math.sin(time + i) * 4;
      const bz = cz + Math.floor(i / 4) * 30;
      const by = 300 + flock * 60 + Math.sin(time * 1.4 + i * 2) * 6;
      const p = project(bx, by, bz);
      if (!p || p.depth > 2600) continue;
      const s = Math.min(16, Math.max(3, 90 * p.scale));
      const flap = Math.sin(time * 9 + i * 1.7) * s * 0.45;
      ctx.beginPath();
      ctx.moveTo(p.x - s, p.y + flap);
      ctx.quadraticCurveTo(p.x - s * 0.3, p.y - s * 0.3, p.x, p.y);
      ctx.quadraticCurveTo(p.x + s * 0.3, p.y - s * 0.3, p.x + s, p.y + flap);
      ctx.stroke();
    }
  }
  ctx.restore();
}
