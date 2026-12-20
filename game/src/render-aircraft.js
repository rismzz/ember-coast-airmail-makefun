// The mail plane herself: a cream-and-ember high-wing monoplane drawn from
// behind, banking and pitching with the flight model, propeller blurred,
// gear legs, nav lights, exhaust puffs and wingtip vapour in hard turns.
import { clamp } from './random.js';

export function createParticles() {
  return { list: [] };
}
export function emitParticles(particles, plane, dt) {
  if (plane.throttle > 0.25 && Math.random() < dt * 26) {
    particles.list.push({
      x: plane.x - Math.sin(plane.heading) * 9, y: plane.y - 1.5,
      z: plane.z - Math.cos(plane.heading) * 9,
      vx: -Math.sin(plane.heading) * 14, vy: -2, vz: -Math.cos(plane.heading) * 14,
      life: 0, max: 1.1, kind: 'exhaust',
    });
  }
  if (Math.abs(plane.bank) > 0.55 && plane.speed > 55) {
    for (const side of [-1, 1]) {
      particles.list.push({
        x: plane.x + Math.cos(plane.heading) * side * 17,
        y: plane.y + Math.sin(plane.bank) * side * 6,
        z: plane.z - Math.sin(plane.heading) * side * 17,
        vx: 0, vy: -1, vz: 0, life: 0, max: 1.6, kind: 'vapour',
      });
    }
  }
  for (const p of particles.list) {
    p.life += dt; p.x += p.vx * dt; p.y += p.vy * dt; p.z += p.vz * dt;
  }
  particles.list = particles.list.filter((p) => p.life < p.max);
}
export function drawParticles(ctx, project, particles) {
  for (const p of particles.list) {
    const s = project(p.x, p.y, p.z);
    if (!s) continue;
    const t = p.life / p.max;
    ctx.save();
    ctx.globalAlpha = (p.kind === 'vapour' ? 0.5 : 0.32) * (1 - t);
    ctx.fillStyle = p.kind === 'vapour' ? '#ffffff' : '#d8c9b8';
    ctx.beginPath();
    ctx.arc(s.x, s.y, Math.max(1.5, (1.6 + t * 4.5) * s.scale), 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  }
}

export function drawAircraft(ctx, w, h, plane, cam, time) {
  if (cam.mode === 'cockpit') return drawCockpit(ctx, w, h, plane, time);
  const cx = w / 2;
  const cy = h * (cam.mode === 'close' ? 0.6 : 0.62) + plane.pitch * h * 0.1;
  const s = h * (cam.mode === 'close' ? 0.0023 : 0.00165); // px per design unit
  ctx.save();
  ctx.translate(cx, cy);
  ctx.rotate(plane.bank * 0.82);
  ctx.scale(s * 100, s * 100 * (1 - Math.abs(plane.pitch) * 0.16));

  // Soft shadow blob is drawn on the ground by main; here: the airframe.
  // Tailplane + fin first (furthest from the chase camera).
  ctx.fillStyle = '#c8433a';
  poly(ctx, [[-0.62, 0.34], [0.62, 0.34], [0.5, 0.52], [-0.5, 0.52]]);
  poly(ctx, [[-0.07, 0.36], [0.07, 0.36], [0.05, -0.42], [-0.16, -0.3]]);
  ctx.fillStyle = '#f4ede2';
  poly(ctx, [[-0.05, -0.12], [0.05, -0.12], [0.04, -0.4], [-0.13, -0.29]]);

  // Fuselage: tapered body with sunset shading and an ember cheatline.
  const body = ctx.createLinearGradient(-0.34, 0, 0.34, 0);
  body.addColorStop(0, '#d9c9a8'); body.addColorStop(0.38, '#fff3dd');
  body.addColorStop(0.72, '#f2ddba'); body.addColorStop(1, '#c9a878');
  ctx.fillStyle = body;
  ctx.beginPath();
  ctx.moveTo(0, -1.28);
  ctx.bezierCurveTo(0.3, -1.2, 0.36, -0.6, 0.3, 0.05);
  ctx.bezierCurveTo(0.24, 0.55, 0.12, 0.85, 0, 0.95);
  ctx.bezierCurveTo(-0.12, 0.85, -0.24, 0.55, -0.3, 0.05);
  ctx.bezierCurveTo(-0.36, -0.6, -0.3, -1.2, 0, -1.28);
  ctx.fill();
  ctx.fillStyle = '#c8433a';
  ctx.beginPath();
  ctx.moveTo(-0.315, -0.28); ctx.lineTo(0.315, -0.28);
  ctx.lineTo(0.27, -0.02); ctx.lineTo(-0.27, -0.02);
  ctx.closePath(); ctx.fill();

  // Canopy glass with a sunset glint and the pilot's silhouette.
  const glass = ctx.createLinearGradient(0, -0.95, 0, -0.35);
  glass.addColorStop(0, '#bfe3ee'); glass.addColorStop(0.5, '#4d7d99'); glass.addColorStop(1, '#2c4a63');
  ctx.fillStyle = glass;
  ctx.beginPath();
  ctx.moveTo(0, -1.02);
  ctx.bezierCurveTo(0.22, -0.98, 0.26, -0.62, 0.2, -0.38);
  ctx.lineTo(-0.2, -0.38);
  ctx.bezierCurveTo(-0.26, -0.62, -0.22, -0.98, 0, -1.02);
  ctx.fill();
  ctx.fillStyle = 'rgba(255,217,138,0.75)';
  ctx.beginPath(); ctx.ellipse(-0.09, -0.82, 0.07, 0.16, -0.4, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = 'rgba(23,32,43,0.85)';
  ctx.beginPath(); ctx.arc(0, -0.62, 0.1, 0, Math.PI * 2); ctx.fill();
  ctx.fillRect(-0.13, -0.52, 0.26, 0.16);

  // Main wing: high-wing with dihedral, ember tips, aileron lines, struts.
  for (const side of [-1, 1]) {
    const wing = ctx.createLinearGradient(side * 0.2, 0, side * 2.15, 0);
    wing.addColorStop(0, '#fff3dd'); wing.addColorStop(0.8, '#eed9b4'); wing.addColorStop(1, '#d9b988');
    ctx.fillStyle = wing;
    poly(ctx, [
      [side * 0.16, -0.52], [side * 2.12, -0.78], [side * 2.2, -0.6],
      [side * 2.05, -0.18], [side * 0.2, -0.06],
    ]);
    ctx.fillStyle = '#c8433a';
    poly(ctx, [[side * 1.78, -0.72], [side * 2.12, -0.78], [side * 2.2, -0.6], [side * 1.82, -0.24]]);
    ctx.strokeStyle = 'rgba(90,64,40,0.55)'; ctx.lineWidth = 0.018;
    ctx.beginPath();
    ctx.moveTo(side * 0.9, -0.14); ctx.lineTo(side * 1.95, -0.3);
    ctx.moveTo(side * 0.22, 0.34); ctx.lineTo(side * 1.05, -0.34); // strut
    ctx.stroke();
    // Nav light: port red, starboard green, strobing.
    ctx.fillStyle = side < 0 ? '#ff4d4d' : '#4dff88';
    ctx.save();
    ctx.globalAlpha = 0.55 + 0.45 * Math.abs(Math.sin(time * 2.6));
    ctx.beginPath(); ctx.arc(side * 2.16, -0.62, 0.045, 0, Math.PI * 2); ctx.fill();
    ctx.restore();
  }

  // Engine cowling + blurred propeller disc with two ghost blades.
  ctx.fillStyle = '#a83a32';
  ctx.beginPath(); ctx.ellipse(0, -1.24, 0.24, 0.16, 0, 0, Math.PI * 2); ctx.fill();
  ctx.save();
  ctx.globalAlpha = 0.16 + plane.throttle * 0.12;
  ctx.fillStyle = '#2c3440';
  ctx.beginPath(); ctx.ellipse(0, -1.3, 0.78, 0.82, 0, 0, Math.PI * 2); ctx.fill();
  ctx.restore();
  ctx.save();
  ctx.translate(0, -1.3);
  ctx.rotate(plane.propAngle);
  ctx.fillStyle = 'rgba(44,52,64,0.75)';
  for (const a of [0, Math.PI]) {
    ctx.save(); ctx.rotate(a);
    ctx.beginPath(); ctx.ellipse(0, -0.44, 0.055, 0.44, 0, 0, Math.PI * 2); ctx.fill();
    ctx.restore();
  }
  ctx.restore();
  ctx.fillStyle = '#d9a441';
  ctx.beginPath(); ctx.arc(0, -1.3, 0.07, 0, Math.PI * 2); ctx.fill();

  // Landing gear: legs, spats and wheels when down; tucked bumps when up.
  if (plane.gearDown || plane.onGround) {
    for (const side of [-1, 1]) {
      ctx.strokeStyle = '#4a4238'; ctx.lineWidth = 0.05;
      ctx.beginPath();
      ctx.moveTo(side * 0.18, 0.28); ctx.lineTo(side * 0.52, 0.86);
      ctx.stroke();
      ctx.fillStyle = '#c8433a';
      ctx.beginPath(); ctx.ellipse(side * 0.55, 0.82, 0.1, 0.2, side * 0.2, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = '#22262e';
      ctx.beginPath(); ctx.ellipse(side * 0.55, 0.98, 0.11, 0.13, 0, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = '#e8e2d2';
      ctx.beginPath(); ctx.arc(side * 0.55, 0.98, 0.045, 0, Math.PI * 2); ctx.fill();
    }
    ctx.strokeStyle = '#4a4238'; ctx.lineWidth = 0.04;
    ctx.beginPath(); ctx.moveTo(0, -0.95); ctx.lineTo(0, -0.62); ctx.stroke();
    ctx.fillStyle = '#22262e';
    ctx.beginPath(); ctx.ellipse(0, -0.56, 0.07, 0.1, 0, 0, Math.PI * 2); ctx.fill();
  }
  ctx.restore();

  // Damage smoke when she has been hurt.
  if (plane.damage > 35) {
    ctx.save();
    ctx.globalAlpha = clamp((plane.damage - 35) / 90, 0, 0.55);
    ctx.fillStyle = '#3a3430';
    for (let i = 0; i < 5; i++) {
      const t = (time * 0.9 + i * 0.2) % 1;
      ctx.beginPath();
      ctx.arc(cx + Math.sin(time * 3 + i) * 12, cy - h * 0.12 - t * h * 0.16, 8 + t * 26, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.restore();
  }
}

function poly(ctx, pts) {
  ctx.beginPath();
  ctx.moveTo(pts[0][0], pts[0][1]);
  for (let i = 1; i < pts.length; i++) ctx.lineTo(pts[i][0], pts[i][1]);
  ctx.closePath(); ctx.fill();
}

function drawCockpit(ctx, w, h, plane, time) {
  // Panel, glareshield, yoke and a windscreen frame; dials live in hud.js.
  ctx.save();
  ctx.translate(w / 2, h);
  ctx.rotate(plane.bank * 0.06);
  const panel = ctx.createLinearGradient(0, -h * 0.34, 0, 0);
  panel.addColorStop(0, '#33302c'); panel.addColorStop(1, '#171512');
  ctx.fillStyle = panel;
  ctx.beginPath();
  ctx.moveTo(-w * 0.52, 0);
  ctx.lineTo(-w * 0.52, -h * 0.16);
  ctx.quadraticCurveTo(0, -h * 0.36, w * 0.52, -h * 0.16);
  ctx.lineTo(w * 0.52, 0);
  ctx.closePath(); ctx.fill();
  ctx.strokeStyle = '#d9a441'; ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.moveTo(-w * 0.52, -h * 0.16);
  ctx.quadraticCurveTo(0, -h * 0.36, w * 0.52, -h * 0.16);
  ctx.stroke();
  // Yoke that turns with the bank.
  ctx.save();
  ctx.translate(0, -h * 0.1);
  ctx.rotate(plane.bank * 0.7);
  ctx.strokeStyle = '#0e0d0b'; ctx.lineWidth = h * 0.016; ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.moveTo(-w * 0.085, 0); ctx.quadraticCurveTo(0, h * 0.045, w * 0.085, 0);
  ctx.stroke();
  ctx.restore();
  // Windscreen pillars.
  ctx.fillStyle = 'rgba(23,21,18,0.92)';
  poly(ctx, [[-w * 0.52, -h], [-w * 0.44, -h], [-w * 0.3, -h * 0.24], [-w * 0.4, -h * 0.2]]);
  poly(ctx, [[w * 0.52, -h], [w * 0.44, -h], [w * 0.3, -h * 0.24], [w * 0.4, -h * 0.2]]);
  ctx.restore();
  void time;
}
