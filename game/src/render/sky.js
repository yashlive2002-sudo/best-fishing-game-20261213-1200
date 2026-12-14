// The sky above the boat, painted by the hour: pink dawn, gold day, orange dusk, violet night,
// with the sun or moon, soft clouds, a far headland and gulls.
import { W, SURFACE_Y } from './view.js';
import { clamp, lerp } from '../rng.js';

const KEYS = [
  { h: 5, top: [70, 60, 120], mid: [240, 150, 150], low: [255, 205, 160] },
  { h: 8, top: [110, 170, 225], mid: [190, 220, 235], low: [255, 230, 190] },
  { h: 15, top: [80, 160, 220], mid: [170, 215, 235], low: [255, 235, 200] },
  { h: 18, top: [120, 90, 160], mid: [250, 150, 100], low: [255, 200, 120] },
  { h: 20, top: [40, 30, 80], mid: [140, 70, 110], low: [240, 130, 90] },
  { h: 22, top: [20, 18, 50], mid: [50, 40, 90], low: [90, 60, 110] },
];

function mix(a, b, t) {
  return `rgb(${Math.round(lerp(a[0], b[0], t))},${Math.round(lerp(a[1], b[1], t))},${Math.round(lerp(a[2], b[2], t))})`;
}

export function skyColors(minutes) {
  const h = minutes / 60;
  let i = 0;
  while (i < KEYS.length - 2 && h > KEYS[i + 1].h) i += 1;
  const a = KEYS[i];
  const b = KEYS[i + 1];
  const t = clamp((h - a.h) / (b.h - a.h), 0, 1);
  return { top: mix(a.top, b.top, t), mid: mix(a.mid, b.mid, t), low: mix(a.low, b.low, t), night: clamp((h - 19.5) / 1.5, 0, 1) };
}

/** The sun on its arc from east (05:00) to west (21:00). */
export function sunPosition(minutes) {
  const arc = clamp((minutes / 60 - 5) / 16, 0, 1);
  return { x: lerp(1180, 120, arc), y: SURFACE_Y - 30 - Math.sin(arc * Math.PI) * 120 };
}

function cloud(ctx, x, y, s, color) {
  ctx.fillStyle = color;
  ctx.beginPath();
  ctx.ellipse(x, y, 60 * s, 16 * s, 0, 0, Math.PI * 2);
  ctx.ellipse(x - 30 * s, y - 8 * s, 30 * s, 18 * s, 0, 0, Math.PI * 2);
  ctx.ellipse(x + 18 * s, y - 14 * s, 34 * s, 22 * s, 0, 0, Math.PI * 2);
  ctx.fill();
}

export function drawSky(ctx, minutes, time) {
  const c = skyColors(minutes);
  const g = ctx.createLinearGradient(0, 70, 0, SURFACE_Y);
  g.addColorStop(0, c.top);
  g.addColorStop(0.55, c.mid);
  g.addColorStop(1, c.low);
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, W, SURFACE_Y);

  const { x: sx, y: sy } = sunPosition(minutes);
  if (c.night < 0.7) {
    const sun = ctx.createRadialGradient(sx, sy, 6, sx, sy, 90);
    sun.addColorStop(0, 'rgba(255,245,200,0.95)');
    sun.addColorStop(0.25, 'rgba(255,210,120,0.55)');
    sun.addColorStop(1, 'rgba(255,170,90,0)');
    ctx.fillStyle = sun;
    ctx.fillRect(sx - 90, sy - 90, 180, 180);
    ctx.fillStyle = '#fff3c4';
    ctx.beginPath();
    ctx.arc(sx, sy, 22, 0, Math.PI * 2);
    ctx.fill();
  }
  if (c.night > 0) {
    ctx.globalAlpha = c.night;
    ctx.fillStyle = '#fff8e0';
    for (let i = 0; i < 40; i += 1) {
      const x = (i * 337) % W;
      const y = 80 + ((i * 131) % 140);
      ctx.fillRect(x, y, 2, 2);
    }
    ctx.beginPath();
    ctx.arc(900, 120, 18, 0, Math.PI * 2);
    ctx.fill();
    ctx.globalAlpha = 1;
  }
  // Far headland with a little lighthouse-free cottage row.
  ctx.fillStyle = 'rgba(70,60,90,0.45)';
  ctx.beginPath();
  ctx.moveTo(0, SURFACE_Y);
  ctx.bezierCurveTo(80, SURFACE_Y - 50, 160, SURFACE_Y - 40, 240, SURFACE_Y - 18);
  ctx.bezierCurveTo(300, SURFACE_Y - 8, 340, SURFACE_Y - 6, 380, SURFACE_Y);
  ctx.fill();
  ctx.fillStyle = 'rgba(60,50,80,0.35)';
  ctx.beginPath();
  ctx.moveTo(760, SURFACE_Y);
  ctx.bezierCurveTo(820, SURFACE_Y - 26, 930, SURFACE_Y - 34, 1010, SURFACE_Y - 12);
  ctx.lineTo(1040, SURFACE_Y);
  ctx.fill();
  const drift = (time * 6) % (W + 300);
  cloud(ctx, ((200 + drift) % (W + 300)) - 150, 120, 1.1, 'rgba(255,240,230,0.75)');
  cloud(ctx, ((760 + drift * 0.7) % (W + 300)) - 150, 160, 0.8, 'rgba(255,230,220,0.6)');
  cloud(ctx, ((1100 + drift * 0.5) % (W + 300)) - 150, 105, 0.7, 'rgba(255,245,235,0.55)');
  // Gulls.
  ctx.strokeStyle = 'rgba(60,40,50,0.7)';
  ctx.lineWidth = 2;
  for (let i = 0; i < 3; i += 1) {
    const gx = (600 + i * 70 + time * 22) % (W + 100) - 50;
    const gy = 130 + i * 18 + Math.sin(time * 2 + i) * 6;
    const flap = Math.sin(time * 6 + i) * 4;
    ctx.beginPath();
    ctx.moveTo(gx - 10, gy - flap);
    ctx.quadraticCurveTo(gx - 5, gy - 6, gx, gy);
    ctx.quadraticCurveTo(gx + 5, gy - 6, gx + 10, gy - flap);
    ctx.stroke();
  }
}
