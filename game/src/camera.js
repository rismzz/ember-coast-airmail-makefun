// Chase / close / cockpit camera with a soft lag, plus the one projection
// every renderer shares: world metres in, screen pixels (or null) out.
import { clamp, lerp, wrapAngle } from './random.js';

export const CAMERA_MODES = ['chase', 'close', 'cockpit'];

export function createCamera() {
  return { x: 0, y: 300, z: -800, heading: 0, pitch: 0, mode: 'chase', shake: 0 };
}

export function updateCamera(cam, plane, dt, instant = false) {
  const back = cam.mode === 'cockpit' ? 0 : cam.mode === 'close' ? 30 : 54;
  const up = cam.mode === 'cockpit' ? 3.4 : cam.mode === 'close' ? 10 : 16;
  const tx = plane.x - Math.sin(plane.heading) * back;
  const tz = plane.z - Math.cos(plane.heading) * back;
  const ty = plane.y + up;
  const k = instant ? 1 : 1 - Math.exp(-dt * 4.2);
  cam.x = lerp(cam.x, tx, k);
  cam.z = lerp(cam.z, tz, k);
  cam.y = lerp(cam.y, ty, instant ? 1 : 1 - Math.exp(-dt * 3.2));
  cam.heading += wrapAngle(plane.heading - cam.heading) * (instant ? 1 : 1 - Math.exp(-dt * 5));
  cam.pitch = lerp(cam.pitch, plane.pitch * 0.55, instant ? 1 : 1 - Math.exp(-dt * 3));
  cam.shake = Math.max(0, cam.shake - dt * 2.4);
}

export function makeProjector(cam, width, height, time = 0) {
  const focal = height * 0.92;
  const cx = width / 2;
  const horizon = height * 0.46 + cam.pitch * height * 0.55;
  const fx = Math.sin(cam.heading), fz = Math.cos(cam.heading);
  const rx = Math.cos(cam.heading), rz = -Math.sin(cam.heading);
  const shakeX = cam.shake ? Math.sin(time * 61) * cam.shake * 7 : 0;
  const shakeY = cam.shake ? Math.cos(time * 53) * cam.shake * 6 : 0;
  return function project(x, y, z) {
    const dx = x - cam.x, dz = z - cam.z;
    const depth = dx * fx + dz * fz;
    if (depth < 6) return null;
    const side = dx * rx + dz * rz;
    return {
      x: cx + (side / depth) * focal + shakeX,
      y: horizon - ((y - cam.y) / depth) * focal + shakeY,
      depth,
      scale: focal / depth,
    };
  };
}

export function projectPolygon(project, points) {
  const out = [];
  for (const [x, y, z] of points) {
    const p = project(x, y, z);
    if (!p) return null;
    out.push(p);
  }
  return out;
}

export function drawPolygon(ctx, pts, fill) {
  ctx.beginPath();
  ctx.moveTo(pts[0].x, pts[0].y);
  for (let i = 1; i < pts.length; i++) ctx.lineTo(pts[i].x, pts[i].y);
  ctx.closePath();
  ctx.fillStyle = fill;
  ctx.fill();
}

export const fogMix = (depth) => clamp((depth - 900) / 2600, 0, 0.82);
