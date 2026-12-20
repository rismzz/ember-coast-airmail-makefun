// Terrain and everything standing on it: heightfield patches shaded by
// height and slope, runways with markings, villages, trees, the lighthouse,
// boats, mission rings, mail pads, balloons and falling parcels.
import { PALETTE, WORLD } from './config.js';
import { clamp, lerp } from './random.js';
import { terrainHeight, TREES, ROCKS, HOUSES, BOATS, AIRFIELDS, LIGHTHOUSE } from './world.js';
import { projectPolygon, drawPolygon, fogMix } from './camera.js';

function shade(hex, f) {
  const n = parseInt(hex.slice(1), 16);
  const r = clamp(((n >> 16) & 255) * f, 0, 255);
  const g = clamp(((n >> 8) & 255) * f, 0, 255);
  const b = clamp((n & 255) * f, 0, 255);
  return `rgb(${r | 0},${g | 0},${b | 0})`;
}
function fogged(hex, depth, light = 1) {
  const n = parseInt(hex.slice(1), 16);
  const f = fogMix(depth);
  const mix = (c, fog) => Math.round(lerp(clamp(c * light, 0, 255), fog, f));
  return `rgb(${mix((n >> 16) & 255, 232)},${mix((n >> 8) & 255, 150)},${mix(n & 255, 118)})`;
}
function groundColour(h, slope) {
  if (h < -6) return PALETTE.seaDeep;
  if (h < 0.5) return PALETTE.seaShallow;
  if (h < 4) return PALETTE.sand;
  if (h > 190) return PALETTE.snow;
  if (slope > 0.85) return PALETTE.rock;
  if (h > 95) return '#7f9159';
  return slope > 0.45 ? PALETTE.forest : PALETTE.grass;
}

export function drawTerrain(ctx, project, cam) {
  const step = WORLD.gridStep;
  const range = WORLD.viewDistance;
  const x0 = Math.floor((cam.x - range) / step) * step;
  const z0 = Math.floor((cam.z - range) / step) * step;
  const patches = [];
  for (let gx = x0; gx < cam.x + range; gx += step) {
    for (let gz = z0; gz < cam.z + range; gz += step) {
      const cx = gx + step / 2, cz = gz + step / 2;
      const dx = cx - cam.x, dz = cz - cam.z;
      const depth = dx * Math.sin(cam.heading) + dz * Math.cos(cam.heading);
      if (depth < -step || Math.hypot(dx, dz) > range) continue;
      patches.push({ gx, gz, depth });
    }
  }
  patches.sort((a, b) => b.depth - a.depth);
  for (const { gx, gz, depth } of patches) {
    const h00 = terrainHeight(gx, gz), h10 = terrainHeight(gx + step, gz);
    const h11 = terrainHeight(gx + step, gz + step), h01 = terrainHeight(gx, gz + step);
    const avg = (h00 + h10 + h11 + h01) / 4;
    const slope = Math.max(Math.abs(h10 - h00), Math.abs(h01 - h00)) / step;
    // Sunset light rakes in from the WNW: west-facing slopes glow.
    const light = clamp(1.08 - (h10 - h00) / step * 0.55 - slope * 0.18, 0.62, 1.22);
    const sea = avg < 0.5;
    const pts = projectPolygon(project, [
      [gx, sea ? 0 : h00, gz], [gx + step, sea ? 0 : h10, gz],
      [gx + step, sea ? 0 : h11, gz + step], [gx, sea ? 0 : h01, gz + step],
    ]);
    if (!pts) continue;
    drawPolygon(ctx, pts, fogged(groundColour(avg, slope), depth, sea ? 0.98 : light));
    if (avg >= -2 && avg < 4) { // foam line where beach meets water
      ctx.save(); ctx.globalAlpha = 0.5; ctx.strokeStyle = PALETTE.foam; ctx.lineWidth = 1.6;
      ctx.beginPath(); ctx.moveTo(pts[0].x, pts[0].y);
      for (let i = 1; i < 4; i++) ctx.lineTo(pts[i].x, pts[i].y);
      ctx.closePath(); ctx.stroke(); ctx.restore();
    }
  }
}

function quad(ctx, project, corners, fill) {
  const pts = projectPolygon(project, corners);
  if (pts) drawPolygon(ctx, pts, fill);
  return pts;
}
function local(f, along, across, y) {
  return [f.x + Math.sin(f.heading) * along + Math.cos(f.heading) * across,
    y, f.z + Math.cos(f.heading) * along - Math.sin(f.heading) * across];
}

export function drawAirfields(ctx, project, time) {
  for (const f of AIRFIELDS) {
    const L = f.length / 2, W = f.width / 2, y = f.elev + 0.6;
    quad(ctx, project, [local(f, -L - 30, -W - 16, y - 0.4), local(f, L + 30, -W - 16, y - 0.4),
      local(f, L + 30, W + 16, y - 0.4), local(f, -L - 30, W + 16, y - 0.4)], '#9a8a68');
    quad(ctx, project, [local(f, -L, -W, y), local(f, L, -W, y),
      local(f, L, W, y), local(f, -L, W, y)], '#3c4148');
    for (let i = -5; i <= 5; i++) { // centreline dashes
      const a = i * (f.length / 11);
      quad(ctx, project, [local(f, a - 16, -1.6, y + 0.3), local(f, a + 16, -1.6, y + 0.3),
        local(f, a + 16, 1.6, y + 0.3), local(f, a - 16, 1.6, y + 0.3)], '#f5efdd');
    }
    for (const end of [-L + 26, L - 26]) { // threshold piano keys
      for (let i = -3; i <= 3; i++) {
        quad(ctx, project, [local(f, end - 14, i * 6 - 2, y + 0.3), local(f, end + 14, i * 6 - 2, y + 0.3),
          local(f, end + 14, i * 6 + 2, y + 0.3), local(f, end - 14, i * 6 + 2, y + 0.3)], '#f5efdd');
      }
    }
    // Edge lights blink amber at dusk.
    for (let i = 0; i <= 10; i++) {
      const a = -L + (i / 10) * f.length;
      for (const side of [-W - 4, W + 4]) {
        const p = project(...local(f, a, side, y + 2));
        if (!p) continue;
        ctx.save();
        ctx.globalAlpha = 0.55 + 0.45 * Math.sin(time * 3 + i);
        ctx.fillStyle = '#ffcf6e';
        ctx.beginPath(); ctx.arc(p.x, p.y, Math.min(5, Math.max(1.4, 1.6 * p.scale)), 0, Math.PI * 2); ctx.fill();
        ctx.restore();
      }
    }
    // Windsock + hangar beside the strip.
    const sock = project(...local(f, -L + 60, W + 42, y + 17));
    const pole = project(...local(f, -L + 60, W + 42, y));
    if (sock && pole) {
      ctx.strokeStyle = '#e8e2d2'; ctx.lineWidth = Math.max(1, 0.5 * sock.scale);
      ctx.beginPath(); ctx.moveTo(pole.x, pole.y); ctx.lineTo(sock.x, sock.y); ctx.stroke();
      ctx.fillStyle = '#e8643c';
      ctx.beginPath();
      ctx.moveTo(sock.x, sock.y - 1.6 * sock.scale);
      ctx.lineTo(sock.x + 10 * sock.scale, sock.y + 0.6 * sock.scale);
      ctx.lineTo(sock.x, sock.y + 1.6 * sock.scale);
      ctx.closePath(); ctx.fill();
    }
  }
}

export function drawSetDressing(ctx, project, cam, time) {
  const items = [];
  const push = (x, z, draw) => {
    const depth = (x - cam.x) * Math.sin(cam.heading) + (z - cam.z) * Math.cos(cam.heading);
    if (depth > 10 && depth < 3000) items.push({ depth, draw });
  };
  for (const t of TREES) push(t.x, t.z, () => {
    const base = project(t.x, t.h, t.z);
    if (!base) return;
    const s = 26 * t.s * base.scale;
    if (s < 1.6) return;
    ctx.fillStyle = shade('#5d4030', 0.9);
    ctx.fillRect(base.x - s * 0.05, base.y - s * 0.4, s * 0.1, s * 0.4);
    const tone = t.tone > 0.8 ? '#c96f3a' : t.tone > 0.55 ? '#3e7d46' : '#2f6b3e';
    ctx.fillStyle = fogged(tone, base.depth, 1.02);
    for (let i = 0; i < 3; i++) {
      const wdt = s * (0.62 - i * 0.16), top = base.y - s * (0.55 + i * 0.34);
      ctx.beginPath();
      ctx.moveTo(base.x - wdt / 2, top + s * 0.42);
      ctx.lineTo(base.x, top);
      ctx.lineTo(base.x + wdt / 2, top + s * 0.42);
      ctx.closePath(); ctx.fill();
    }
  });
  for (const r of ROCKS) push(r.x, r.z, () => {
    const p = project(r.x, r.h + 4 * r.s, r.z);
    if (!p) return;
    const s = 15 * r.s * p.scale;
    if (s < 1.5) return;
    ctx.fillStyle = fogged('#7d6a58', p.depth);
    ctx.beginPath();
    ctx.moveTo(p.x - s, p.y + s * 0.4); ctx.lineTo(p.x - s * 0.3, p.y - s * 0.7);
    ctx.lineTo(p.x + s * 0.55, p.y - s * 0.4); ctx.lineTo(p.x + s, p.y + s * 0.4);
    ctx.closePath(); ctx.fill();
  });
  for (const house of HOUSES) push(house.x, house.z, () => drawHouse(ctx, project, house));
  for (const boat of BOATS) push(boat.x, boat.z, () => {
    const p = project(boat.x, 2, boat.z);
    if (!p) return;
    const s = 12 * boat.s * p.scale;
    if (s < 2) return;
    const bob = Math.sin(time * 1.4 + boat.x * 0.01) * s * 0.05;
    ctx.fillStyle = '#7a4a34';
    ctx.beginPath();
    ctx.moveTo(p.x - s, p.y + bob); ctx.lineTo(p.x + s, p.y + bob);
    ctx.lineTo(p.x + s * 0.6, p.y + s * 0.32 + bob); ctx.lineTo(p.x - s * 0.6, p.y + s * 0.32 + bob);
    ctx.closePath(); ctx.fill();
    if (boat.sail) {
      ctx.fillStyle = 'rgba(255,244,222,0.95)';
      ctx.beginPath();
      ctx.moveTo(p.x, p.y - s * 1.7 + bob);
      ctx.lineTo(p.x, p.y + bob);
      ctx.lineTo(p.x + s * 0.85, p.y + bob);
      ctx.closePath(); ctx.fill();
    }
  });
  push(LIGHTHOUSE.x, LIGHTHOUSE.z, () => drawLighthouse(ctx, project, time));
  items.sort((a, b) => b.depth - a.depth);
  for (const item of items) item.draw();
}

function drawHouse(ctx, project, house) {
  const c = Math.cos(house.rot), s = Math.sin(house.rot);
  const corner = (dx, dy, dz) => [house.x + dx * c - dz * s, house.h + dy, house.z + dx * s + dz * c];
  const w = house.w / 2, d = house.d / 2, hgt = house.height;
  quad(ctx, project, [corner(-w, 0, d), corner(w, 0, d), corner(w, hgt, d), corner(-w, hgt, d)], shade(house.wall, 0.92));
  quad(ctx, project, [corner(w, 0, -d), corner(w, 0, d), corner(w, hgt, d), corner(w, hgt, -d)], shade(house.wall, 0.72));
  quad(ctx, project, [corner(-w - 2, hgt, d + 2), corner(w + 2, hgt, d + 2),
    corner(w + 2, hgt + hgt * 0.55, 0), corner(-w - 2, hgt + hgt * 0.55, 0)], house.roof);
  const win = project(...corner(0, hgt * 0.55, d + 0.4));
  if (win && win.scale > 0.012) { // lamplit window
    ctx.fillStyle = '#ffd98a';
    const s2 = Math.max(1.6, 3.2 * win.scale);
    ctx.fillRect(win.x - s2 / 2, win.y - s2 / 2, s2, s2);
  }
}

function drawLighthouse(ctx, project, time) {
  const { x, z, height } = LIGHTHOUSE;
  const baseY = terrainHeight(x, z);
  const bands = 5;
  for (let i = 0; i < bands; i++) {
    const y0 = baseY + (height / bands) * i, y1 = baseY + (height / bands) * (i + 1);
    const w0 = 13 - i * 1.4, w1 = 13 - (i + 1) * 1.4;
    quad(ctx, project, [[x - w0, y0, z], [x + w0, y0, z], [x + w1, y1, z], [x - w1, y1, z]],
      i % 2 ? '#c8433a' : '#f4ede2');
  }
  const lamp = project(x, baseY + height + 6, z);
  if (!lamp) return;
  ctx.fillStyle = '#2c3440';
  const s = Math.max(2, 13 * lamp.scale);
  ctx.fillRect(lamp.x - s / 2, lamp.y - s * 0.7, s, s * 0.7);
  ctx.fillStyle = '#ffe9a8';
  ctx.beginPath(); ctx.arc(lamp.x, lamp.y - s * 0.35, s * 0.26, 0, Math.PI * 2); ctx.fill();
  // Rotating beam sweeping the dusk.
  const angle = time * 0.55;
  const tip = project(x + Math.sin(angle) * 620, baseY + height - 26, z + Math.cos(angle) * 620);
  if (tip) {
    ctx.save();
    ctx.globalAlpha = 0.16;
    ctx.fillStyle = '#ffe9a8';
    ctx.beginPath();
    ctx.moveTo(lamp.x, lamp.y - s * 0.35);
    ctx.lineTo(tip.x, tip.y - 30 * tip.scale);
    ctx.lineTo(tip.x, tip.y + 30 * tip.scale);
    ctx.closePath(); ctx.fill();
    ctx.restore();
  }
}

export function drawMissionObjects(ctx, project, mission, time) {
  if (mission.id === 'rings') {
    mission.rings.forEach((ring, i) => {
      if (ring.taken) return;
      const isNext = i === mission.next;
      const pts = [];
      for (let k = 0; k <= 28; k++) {
        const a = (k / 28) * Math.PI * 2;
        // Rings face the incoming pilot: circle in the vertical plane of travel.
        const prev = mission.rings[i - 1] || { x: ring.x - 400, z: ring.z - 400 };
        const heading = Math.atan2(ring.x - prev.x, ring.z - prev.z);
        const px = ring.x + Math.cos(heading) * Math.cos(a) * ring.r;
        const pz = ring.z - Math.sin(heading) * Math.cos(a) * ring.r;
        const p = project(px, ring.y + Math.sin(a) * ring.r, pz);
        if (!p) return;
        pts.push(p);
      }
      const centre = project(ring.x, ring.y, ring.z);
      ctx.save();
      ctx.strokeStyle = isNext ? PALETTE.ringNext : 'rgba(255,201,77,0.55)';
      ctx.lineWidth = Math.min(8, Math.max(2.4, (isNext ? 4.2 : 2.8) * (centre ? centre.scale : 0.01)));
      ctx.shadowColor = '#ffb84d'; ctx.shadowBlur = isNext ? 18 : 6;
      ctx.beginPath();
      pts.forEach((p, k) => (k ? ctx.lineTo(p.x, p.y) : ctx.moveTo(p.x, p.y)));
      ctx.stroke();
      if (isNext && centre) {
        const pulse = 1 + Math.sin(time * 4) * 0.12;
        ctx.fillStyle = '#fff3dd';
        ctx.font = `700 ${Math.min(36, Math.max(14, 30 * centre.scale * pulse))}px system-ui, sans-serif`;
        ctx.textAlign = 'center';
        ctx.fillText(String(i + 1), centre.x, centre.y - ring.r * centre.scale - 12);
      }
      ctx.restore();
    });
  }
  if (mission.id === 'mail') {
    for (const pad of mission.pads) {
      const y = Math.max(terrainHeight(pad.x, pad.z), 0) + 1;
      const done = pad.delivered > 0;
      for (const [r, alpha] of [[55, 0.35], [36, 0.5], [18, 0.8]]) {
        const pts = [];
        for (let k = 0; k <= 24; k++) {
          const a = (k / 24) * Math.PI * 2;
          const p = project(pad.x + Math.cos(a) * r, y, pad.z + Math.sin(a) * r);
          if (!p) break;
          pts.push(p);
        }
        if (pts.length < 10) continue;
        ctx.save();
        ctx.globalAlpha = alpha;
        ctx.strokeStyle = done ? PALETTE.ok : PALETTE.ring;
        ctx.lineWidth = 3;
        ctx.beginPath();
        pts.forEach((p, k) => (k ? ctx.lineTo(p.x, p.y) : ctx.moveTo(p.x, p.y)));
        ctx.stroke(); ctx.restore();
      }
      const beacon = project(pad.x, y + 130, pad.z);
      const foot = project(pad.x, y, pad.z);
      if (beacon && foot && !done) {
        ctx.save(); ctx.globalAlpha = 0.28 + 0.14 * Math.sin(time * 3);
        ctx.strokeStyle = PALETTE.ring; ctx.lineWidth = Math.min(7, Math.max(2, 3.4 * foot.scale));
        ctx.beginPath(); ctx.moveTo(foot.x, foot.y); ctx.lineTo(beacon.x, beacon.y); ctx.stroke();
        ctx.restore();
      }
    }
  }
  if (mission.id === 'free') {
    for (const b of mission.balloons) {
      if (b.popped) continue;
      const p = project(b.x, b.y, b.z);
      if (!p) continue;
      const s = 17 * p.scale;
      if (s < 3) continue;
      for (let stripe = -2; stripe <= 2; stripe++) {
        ctx.fillStyle = `hsl(${(b.hue + stripe * 26) % 360} 72% ${52 + stripe * 5}%)`;
        ctx.beginPath();
        ctx.ellipse(p.x + stripe * s * 0.34, p.y, s * 0.36, s * 1.05, 0, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.strokeStyle = 'rgba(40,30,20,0.7)'; ctx.lineWidth = Math.max(1, s * 0.05);
      ctx.beginPath();
      ctx.moveTo(p.x - s * 0.4, p.y + s * 0.9); ctx.lineTo(p.x - s * 0.22, p.y + s * 1.45);
      ctx.moveTo(p.x + s * 0.4, p.y + s * 0.9); ctx.lineTo(p.x + s * 0.22, p.y + s * 1.45);
      ctx.stroke();
      ctx.fillStyle = '#8a5a34';
      ctx.fillRect(p.x - s * 0.3, p.y + s * 1.45, s * 0.6, s * 0.45);
    }
  }
  for (const parcel of mission.parcels) {
    const p = project(parcel.x, parcel.y, parcel.z);
    if (!p) continue;
    const s = Math.max(3.5, 7.5 * p.scale);
    if (!parcel.landed) { // striped canopy
      for (let i = 0; i < 5; i++) {
        ctx.fillStyle = i % 2 ? '#f4ede2' : '#c8433a';
        ctx.beginPath();
        ctx.moveTo(p.x, p.y - s * 0.2);
        ctx.arc(p.x, p.y - s * 0.2, s, Math.PI + (i / 5) * Math.PI, Math.PI + ((i + 1) / 5) * Math.PI);
        ctx.closePath(); ctx.fill();
      }
      ctx.strokeStyle = 'rgba(30,26,20,0.8)'; ctx.lineWidth = 1.2;
      ctx.beginPath();
      ctx.moveTo(p.x - s, p.y - s * 0.2); ctx.lineTo(p.x, p.y + s * 0.9);
      ctx.moveTo(p.x + s, p.y - s * 0.2); ctx.lineTo(p.x, p.y + s * 0.9);
      ctx.stroke();
    }
    ctx.fillStyle = '#b07a3f';
    ctx.fillRect(p.x - s * 0.42, p.y + s * 0.75, s * 0.84, s * 0.62);
    ctx.fillStyle = '#fff3dd';
    ctx.fillRect(p.x - s * 0.42, p.y + s * 0.98, s * 0.84, s * 0.14);
  }
}
