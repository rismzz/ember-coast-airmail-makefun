// Instruments and screens: compass strip, speed/altitude tapes, artificial
// horizon, throttle/fuel/damage bars, minimap, objective marker, warnings,
// the mission menu and the results card. Everything a pilot reads at a glance.
import { PALETTE, MISSIONS, KEYS_HELP } from './config.js';
import { clamp, wrapAngle } from './random.js';
import { ISLANDS, AIRFIELDS, groundAt } from './world.js';
import { currentTarget } from './missions.js';

const FONT = 'system-ui, "Segoe UI", sans-serif';
function panel(ctx, x, y, w, h, alpha = 0.62) {
  ctx.save();
  ctx.fillStyle = `rgba(16,22,32,${alpha})`;
  ctx.strokeStyle = 'rgba(255,217,138,0.4)';
  ctx.lineWidth = 1.4;
  ctx.beginPath(); ctx.roundRect(x, y, w, h, 12); ctx.fill(); ctx.stroke();
  ctx.restore();
}
function text(ctx, str, x, y, size, colour = PALETTE.cream, align = 'left', weight = 600) {
  ctx.fillStyle = colour;
  ctx.font = `${weight} ${size}px ${FONT}`;
  ctx.textAlign = align;
  ctx.textBaseline = 'middle';
  ctx.fillText(str, x, y);
}

export function drawHud(ctx, w, h, plane, mission, cam, time) {
  drawCompass(ctx, w, plane);
  drawTape(ctx, 26, h * 0.3, h * 0.42, plane.speed * 1.944, 'kt', 10, PALETTE.ok);
  drawTape(ctx, w - 92, h * 0.3, h * 0.42, plane.y * 3.281, 'ft', 200, PALETTE.ring);
  drawHorizon(ctx, w / 2, h - 108, 62, plane);
  drawBars(ctx, 26, h - 150, plane);
  drawMinimap(ctx, w - 196, h - 196, 170, plane, mission);
  drawMissionCard(ctx, w, mission, plane);
  drawObjectiveMarker(ctx, w, h, plane, mission, cam, time);
  drawWarnings(ctx, w, h, plane, mission, time);
  if (mission.messageT > 0 && mission.message) {
    const a = clamp(mission.messageT, 0, 1);
    ctx.save(); ctx.globalAlpha = a;
    panel(ctx, w / 2 - 300, h * 0.2, 600, 46, 0.55);
    text(ctx, mission.message, w / 2, h * 0.2 + 24, 21, PALETTE.ringNext, 'center', 700);
    ctx.restore();
  }
  text(ctx, 'C camera · P pause · M mute · Esc menu', w / 2, h - 18, 13, 'rgba(255,243,221,0.65)', 'center', 500);
}

function drawCompass(ctx, w, plane) {
  const cw = Math.min(520, w * 0.52), x = w / 2 - cw / 2, y = 16;
  panel(ctx, x, y, cw, 44, 0.55);
  const headingDeg = ((plane.heading * 180 / Math.PI) % 360 + 360) % 360;
  const names = { 0: 'N', 45: 'NE', 90: 'E', 135: 'SE', 180: 'S', 225: 'SW', 270: 'W', 315: 'NW' };
  ctx.save();
  ctx.beginPath(); ctx.rect(x + 6, y + 4, cw - 82, 36); ctx.clip();
  for (let d = -70; d <= 70; d += 5) {
    const deg = Math.round((headingDeg + d) / 5) * 5;
    const px = w / 2 + (deg - headingDeg) * (cw / 130);
    const norm = ((deg % 360) + 360) % 360;
    if (names[norm]) text(ctx, names[norm], px, y + 22, 17, norm === 0 ? PALETTE.danger : PALETTE.cream, 'center', 800);
    else if (norm % 30 === 0) text(ctx, String(norm / 10).padStart(2, '0'), px, y + 22, 13, 'rgba(255,243,221,0.75)', 'center');
    else { ctx.fillStyle = 'rgba(255,243,221,0.5)'; ctx.fillRect(px - 1, y + 16, 2, 12); }
  }
  ctx.restore();
  ctx.fillStyle = PALETTE.ring;
  ctx.beginPath();
  ctx.moveTo(w / 2 - 8, y + 44); ctx.lineTo(w / 2 + 8, y + 44); ctx.lineTo(w / 2, y + 34);
  ctx.closePath(); ctx.fill();
  text(ctx, `${String(Math.round(headingDeg)).padStart(3, '0')}°`, w / 2 + cw / 2 - 34, y + 22, 16, PALETTE.ringNext, 'center', 800);
}

function drawTape(ctx, x, y, height, value, unit, step, colour) {
  panel(ctx, x, y, 66, height, 0.55);
  ctx.save();
  ctx.beginPath(); ctx.rect(x + 4, y + 6, 58, height - 12); ctx.clip();
  const pxPerUnit = height / (step * 7);
  const base = Math.floor(value / step) * step;
  for (let v = base - step * 4; v <= base + step * 4; v += step) {
    if (v < 0) continue;
    const py = y + height / 2 - (v - value) * pxPerUnit;
    text(ctx, String(v), x + 40, py, 14, 'rgba(255,243,221,0.85)', 'right');
    ctx.fillStyle = 'rgba(255,243,221,0.55)';
    ctx.fillRect(x + 46, py - 1, 12, 2);
  }
  ctx.restore();
  ctx.fillStyle = colour;
  ctx.beginPath();
  ctx.moveTo(x + 66, y + height / 2 - 9); ctx.lineTo(x + 66, y + height / 2 + 9);
  ctx.lineTo(x + 54, y + height / 2); ctx.closePath(); ctx.fill();
  panel(ctx, x - 4, y + height / 2 - 19, 74, 38, 0.82);
  text(ctx, `${Math.round(value)}`, x + 33, y + height / 2 - 4, 20, '#fff', 'center', 800);
  text(ctx, unit, x + 33, y + height / 2 + 13, 11, colour, 'center', 700);
}

function drawHorizon(ctx, cx, cy, r, plane) {
  ctx.save();
  ctx.beginPath(); ctx.arc(cx, cy, r, 0, Math.PI * 2); ctx.clip();
  ctx.translate(cx, cy);
  ctx.rotate(-plane.bank);
  const pitchPx = plane.pitch * r * 1.5;
  ctx.fillStyle = '#4d7d99'; ctx.fillRect(-r * 1.6, -r * 1.6 + pitchPx, r * 3.2, r * 1.6);
  ctx.fillStyle = '#8a5a34'; ctx.fillRect(-r * 1.6, pitchPx, r * 3.2, r * 1.6);
  ctx.fillStyle = '#fff3dd'; ctx.fillRect(-r * 1.6, pitchPx - 1.5, r * 3.2, 3);
  ctx.strokeStyle = 'rgba(255,243,221,0.7)'; ctx.lineWidth = 2;
  for (const deg of [-20, -10, 10, 20]) {
    const ly = pitchPx - deg * r * 0.045;
    ctx.beginPath(); ctx.moveTo(-r * 0.32, ly); ctx.lineTo(r * 0.32, ly); ctx.stroke();
  }
  ctx.restore();
  ctx.strokeStyle = 'rgba(255,217,138,0.65)'; ctx.lineWidth = 2.4;
  ctx.beginPath(); ctx.arc(cx, cy, r, 0, Math.PI * 2); ctx.stroke();
  ctx.strokeStyle = PALETTE.ring; ctx.lineWidth = 3.4; ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.moveTo(cx - r * 0.55, cy); ctx.lineTo(cx - r * 0.16, cy); ctx.lineTo(cx, cy + r * 0.14);
  ctx.lineTo(cx + r * 0.16, cy); ctx.lineTo(cx + r * 0.55, cy);
  ctx.stroke();
  text(ctx, `VS ${plane.vy >= 0 ? '+' : ''}${Math.round(plane.vy * 196.85)} fpm`, cx, cy + r + 16, 13, 'rgba(255,243,221,0.85)', 'center', 700);
}

function bar(ctx, x, y, w, label, frac, colour) {
  text(ctx, label, x, y + 8, 12, 'rgba(255,243,221,0.8)', 'left', 700);
  ctx.fillStyle = 'rgba(255,243,221,0.16)';
  ctx.beginPath(); ctx.roundRect(x + 58, y, w, 15, 7); ctx.fill();
  ctx.fillStyle = colour;
  ctx.beginPath(); ctx.roundRect(x + 58, y, Math.max(8, w * clamp(frac, 0, 1)), 15, 7); ctx.fill();
}
function drawBars(ctx, x, y, plane) {
  panel(ctx, x - 10, y - 12, 252, 128, 0.55);
  bar(ctx, x, y, 160, 'THR', plane.throttle, PALETTE.ring);
  bar(ctx, x, y + 28, 160, 'FUEL', plane.fuel / 100, plane.fuel < 18 ? PALETTE.danger : PALETTE.ok);
  bar(ctx, x, y + 56, 160, 'HULL', 1 - plane.damage / 100, plane.damage > 55 ? PALETTE.danger : '#7ec8e0');
  text(ctx, plane.gearDown || plane.onGround ? 'GEAR ▼ DOWN' : 'GEAR ▲ UP', x + 4, y + 96, 14,
    plane.gearDown || plane.onGround ? PALETTE.ok : 'rgba(255,243,221,0.7)', 'left', 800);
  text(ctx, `${Math.round(plane.fuel)}%`, x + 226, y + 36, 13, PALETTE.cream, 'right', 700);
}

function drawMinimap(ctx, x, y, size, plane, mission) {
  panel(ctx, x - 8, y - 8, size + 16, size + 16, 0.55);
  const scale = size / 8200;
  const mx = (wx) => x + size / 2 + wx * scale;
  const my = (wz) => y + size / 2 - wz * scale;
  ctx.save();
  ctx.beginPath(); ctx.roundRect(x, y, size, size, 9); ctx.clip();
  ctx.fillStyle = '#17506e'; ctx.fillRect(x, y, size, size);
  for (const isle of ISLANDS) {
    ctx.fillStyle = '#5f9e52';
    ctx.beginPath(); ctx.arc(mx(isle.x), my(isle.z), isle.r * scale * 0.82, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = '#e8c98a';
    ctx.beginPath(); ctx.arc(mx(isle.x), my(isle.z), isle.r * scale * 0.9, 0, Math.PI * 2);
    ctx.globalAlpha = 0.35; ctx.fill(); ctx.globalAlpha = 1;
  }
  for (const f of AIRFIELDS) {
    ctx.save();
    ctx.translate(mx(f.x), my(f.z));
    ctx.rotate(-f.heading);
    ctx.fillStyle = '#f5efdd'; ctx.fillRect(-2, -13, 4, 26);
    ctx.restore();
  }
  const target = currentTarget(mission);
  if (target) {
    ctx.fillStyle = PALETTE.ring;
    ctx.beginPath(); ctx.arc(mx(target.x), my(target.z), 5.5, 0, Math.PI * 2); ctx.fill();
    ctx.strokeStyle = PALETTE.ringNext; ctx.lineWidth = 1.6;
    ctx.beginPath(); ctx.arc(mx(target.x), my(target.z), 9, 0, Math.PI * 2); ctx.stroke();
  }
  ctx.save();
  ctx.translate(mx(plane.x), my(plane.z));
  ctx.rotate(plane.heading);
  ctx.fillStyle = '#fff';
  ctx.beginPath();
  ctx.moveTo(0, -9); ctx.lineTo(6, 7); ctx.lineTo(0, 3.4); ctx.lineTo(-6, 7);
  ctx.closePath(); ctx.fill();
  ctx.restore();
  ctx.restore();
  text(ctx, 'N', x + size / 2, y + 11, 12, PALETTE.cream, 'center', 800);
}

function drawMissionCard(ctx, w, mission, plane) {
  const name = MISSIONS.find((m) => m.id === mission.id)?.name || '';
  panel(ctx, 22, 16, 330, 104, 0.58);
  text(ctx, name.toUpperCase(), 40, 40, 16, PALETTE.ringNext, 'left', 800);
  wrapText(ctx, mission.objective, 40, 66, 300, 16, 20, PALETTE.cream);
  const mm = String(Math.floor(mission.time / 60)).padStart(2, '0');
  const ss = String(Math.floor(mission.time % 60)).padStart(2, '0');
  text(ctx, `⏱ ${mm}:${ss}`, 40, 104, 15, 'rgba(255,243,221,0.85)', 'left', 700);
  text(ctx, `SCORE ${mission.score}`, 336, 104, 17, '#fff', 'right', 800);
  void w; void plane;
}
function wrapText(ctx, str, x, y, maxW, size, lineH, colour) {
  ctx.font = `600 ${size}px ${FONT}`;
  const words = str.split(' ');
  let line = '', ly = y;
  for (const word of words) {
    if (ctx.measureText(`${line} ${word}`).width > maxW && line) {
      text(ctx, line, x, ly, size, colour, 'left', 600);
      line = word; ly += lineH;
    } else line = line ? `${line} ${word}` : word;
  }
  if (line) text(ctx, line, x, ly, size, colour, 'left', 600);
  return ly;
}

function drawObjectiveMarker(ctx, w, h, plane, mission, cam, time) {
  const target = currentTarget(mission);
  if (!target || mission.done || mission.failed) return;
  const dx = target.x - plane.x, dz = target.z - plane.z;
  const dist = Math.hypot(dx, dz, target.y - plane.y);
  const bearing = Math.atan2(dx, dz);
  const rel = wrapAngle(bearing - cam.heading);
  const onScreen = Math.abs(rel) < 0.95;
  const mx = onScreen ? w / 2 + Math.tan(rel) * h * 0.92 : w / 2 + Math.sign(rel) * (w / 2 - 70);
  const my = onScreen
    ? clamp(h * 0.46 - ((target.y - cam.y) / Math.max(dist, 1)) * h * 0.9, 90, h - 150)
    : h * 0.42;
  ctx.save();
  ctx.translate(mx, my);
  ctx.rotate(onScreen ? Math.PI / 4 : (rel > 0 ? Math.PI / 2 : -Math.PI / 2));
  const pulse = 13 + Math.sin(time * 4.5) * 2.4;
  ctx.strokeStyle = PALETTE.ring; ctx.lineWidth = 3;
  ctx.strokeRect(-pulse / 1.4, -pulse / 1.4, pulse * 1.42, pulse * 1.42);
  ctx.restore();
  text(ctx, dist > 950 ? `${(dist / 1000).toFixed(1)} km` : `${Math.round(dist)} m`,
    mx, my + 30, 15, PALETTE.ringNext, 'center', 800);
}

function drawWarnings(ctx, w, h, plane, mission, time) {
  const warnings = [];
  if (plane.stalled) warnings.push(['STALL', PALETTE.danger]);
  if (plane.fuel < 15 && plane.fuel > 0) warnings.push(['LOW FUEL', PALETTE.ring]);
  if (plane.fuel <= 0) warnings.push(['ENGINE OUT', PALETTE.danger]);
  const agl = plane.y - groundAt(plane.x, plane.z);
  if (!plane.onGround && agl < 55 && plane.vy < -7) warnings.push(['SINK RATE', PALETTE.danger]);
  if (mission.id === 'landing' && !plane.gearDown && agl < 190 && !plane.onGround) {
    warnings.push(['GEAR UP', PALETTE.ring]);
  }
  warnings.forEach(([label, colour], i) => {
    if (Math.sin(time * 6 + i) < -0.55) return; // blink
    panel(ctx, w / 2 - 86, h * 0.3 + i * 42, 172, 36, 0.7);
    text(ctx, `⚠ ${label}`, w / 2, h * 0.3 + i * 42 + 19, 17, colour, 'center', 800);
  });
}

export function drawMenu(ctx, w, h, best, hover) {
  ctx.save();
  const shadeGrad = ctx.createLinearGradient(0, 0, 0, h);
  shadeGrad.addColorStop(0, 'rgba(20,24,44,0.42)');
  shadeGrad.addColorStop(0.55, 'rgba(20,24,44,0.1)');
  shadeGrad.addColorStop(1, 'rgba(16,20,34,0.55)');
  ctx.fillStyle = shadeGrad; ctx.fillRect(0, 0, w, h);
  text(ctx, 'EMBER COAST', w / 2, h * 0.13, Math.min(74, w * 0.062), '#fff3dd', 'center', 900);
  text(ctx, 'A I R   M A I L', w / 2, h * 0.13 + 52, 26, PALETTE.ring, 'center', 800);
  text(ctx, 'One little mail plane, seven sunset islands, and the last light of the day.',
    w / 2, h * 0.13 + 88, 17, 'rgba(255,243,221,0.92)', 'center', 500);

  const cardW = Math.min(272, (w - 120) / 4), cardH = 196;
  const totalW = cardW * 4 + 54;
  const startX = w / 2 - totalW / 2, y = h * 0.42;
  const rects = MISSIONS.map((mission, i) => {
    const x = startX + i * (cardW + 18);
    const active = hover === i;
    panel(ctx, x, y - (active ? 8 : 0), cardW, cardH, active ? 0.86 : 0.68);
    text(ctx, mission.icon, x + cardW / 2, y + 36 - (active ? 8 : 0), 38, PALETTE.ringNext, 'center', 700);
    text(ctx, `${i + 1} · ${mission.name}`, x + cardW / 2, y + 74 - (active ? 8 : 0), 18, '#fff', 'center', 800);
    wrapText(ctx, mission.brief, x + 18, y + 102 - (active ? 8 : 0), cardW - 36, 14.5, 19, 'rgba(255,243,221,0.92)');
    const bestScore = best[mission.id];
    text(ctx, bestScore ? `BEST ${bestScore}` : 'NOT FLOWN YET', x + cardW / 2, y + cardH - 22 - (active ? 8 : 0),
      13, bestScore ? PALETTE.ok : 'rgba(255,243,221,0.55)', 'center', 800);
    return { x, y: y - 8, w: cardW, h: cardH + 8, id: mission.id };
  });

  panel(ctx, w / 2 - 430, h - 178, 860, 138, 0.6);
  KEYS_HELP.forEach(([key, what], i) => {
    const col = i % 4, row = Math.floor(i / 4);
    const x = w / 2 - 408 + col * 212, yy = h - 154 + row * 30;
    text(ctx, key, x, yy, 13.5, PALETTE.ringNext, 'left', 800);
    text(ctx, what, x + 92, yy, 13.5, 'rgba(255,243,221,0.88)', 'left', 500);
  });
  text(ctx, 'Click a mission or press 1–4 · Shift/Ctrl throttle · pull ↓ to climb',
    w / 2, h - 22, 15, 'rgba(255,243,221,0.85)', 'center', 600);
  ctx.restore();
  return rects;
}

export function drawResults(ctx, w, h, mission, best) {
  ctx.save();
  ctx.fillStyle = 'rgba(14,18,30,0.45)';
  ctx.fillRect(0, 0, w, h);
  const cw = 560, ch = 380, x = w / 2 - cw / 2, y = h / 2 - ch / 2;
  panel(ctx, x, y, cw, ch, 0.9);
  const name = MISSIONS.find((m) => m.id === mission.id)?.name || '';
  text(ctx, mission.done ? 'MISSION COMPLETE' : 'MISSION OVER', w / 2, y + 52, 30,
    mission.done ? PALETTE.ok : PALETTE.danger, 'center', 900);
  text(ctx, name, w / 2, y + 88, 17, PALETTE.ringNext, 'center', 700);
  wrapText(ctx, mission.result?.text || '', x + 60, y + 122, cw - 120, 16, 22, PALETTE.cream);
  text(ctx, mission.result?.grade || 'D', x + cw - 84, y + 150, 84, PALETTE.ring, 'center', 900);
  const mm = String(Math.floor(mission.time / 60)).padStart(2, '0');
  const ss = String(Math.floor(mission.time % 60)).padStart(2, '0');
  const rows = [
    ['Flying time', `${mm}:${ss}`],
    ['Time bonus', `+${mission.result?.timeBonus || 0}`],
    ['Fuel bonus', `+${mission.result?.fuelBonus || 0}`],
    ['Best on this mission', String(best[mission.id] || mission.score)],
  ];
  rows.forEach(([label, value], i) => {
    text(ctx, label, x + 64, y + 196 + i * 34, 16, 'rgba(255,243,221,0.8)', 'left', 600);
    text(ctx, value, x + cw - 170, y + 196 + i * 34, 16, '#fff', 'right', 800);
  });
  text(ctx, `SCORE  ${mission.score}`, w / 2, y + ch - 62, 30, '#fff', 'center', 900);
  text(ctx, 'R fly it again · Esc mission menu', w / 2, y + ch - 28, 15, 'rgba(255,243,221,0.8)', 'center', 600);
  ctx.restore();
}

export function drawPause(ctx, w, h) {
  ctx.save();
  ctx.fillStyle = 'rgba(14,18,30,0.5)'; ctx.fillRect(0, 0, w, h);
  panel(ctx, w / 2 - 240, h / 2 - 130, 480, 260, 0.9);
  text(ctx, 'PAUSED', w / 2, h / 2 - 78, 34, PALETTE.ringNext, 'center', 900);
  KEYS_HELP.slice(0, 8).forEach(([key, what], i) => {
    const col = i % 2, row = Math.floor(i / 2);
    text(ctx, key, w / 2 - 210 + col * 220, h / 2 - 28 + row * 32, 14, PALETTE.ringNext, 'left', 800);
    text(ctx, what, w / 2 - 118 + col * 220, h / 2 - 28 + row * 32, 14, PALETTE.cream, 'left', 500);
  });
  text(ctx, 'P resume · R restart · Esc menu', w / 2, h / 2 + 104, 15, 'rgba(255,243,221,0.85)', 'center', 600);
  ctx.restore();
}
