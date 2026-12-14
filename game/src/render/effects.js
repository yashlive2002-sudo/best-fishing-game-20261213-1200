// Water effects that give a fight its weight: bubbles streaming off a fish that fights, swirl
// lines behind a run, rings and spray where a taut line cuts the surface, and the splash of a
// fish breaking the surface. All computed from the clock, so a still frame shows them too.
import { SURFACE_Y } from './view.js';

const frac = (v) => v - Math.floor(v);

/** Bubbles rising off a fighting fish at (x, y), `L` px long, more when it pulls harder. */
export function drawFightBubbles(ctx, x, y, L, dir, time, strength) {
  const n = Math.round(10 + strength * 16);
  ctx.save();
  for (let i = 0; i < n; i += 1) {
    const seed = i * 12.9898;
    const life = frac(time * (0.35 + frac(seed) * 0.4) + frac(seed * 7.1));
    const bx = x + dir * L * (0.1 + frac(seed * 3.3) * 0.5) + Math.sin(time * 3 + i) * 6;
    const by = y - L * 0.1 - life * (80 + frac(seed * 5.7) * 90);
    const r = 2 + frac(seed * 2.1) * 4 * (1 - life * 0.5);
    ctx.globalAlpha = 0.75 * (1 - life);
    ctx.strokeStyle = 'rgba(235,250,255,0.9)';
    ctx.lineWidth = 1.3;
    ctx.beginPath();
    ctx.arc(bx, by, r, 0, Math.PI * 2);
    ctx.stroke();
    ctx.fillStyle = 'rgba(255,255,255,0.5)';
    ctx.beginPath();
    ctx.arc(bx - r * 0.3, by - r * 0.3, r * 0.3, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.restore();
}

/** Swirl lines trailing a fish that runs. */
export function drawRunSwirl(ctx, x, y, L, dir, time) {
  ctx.save();
  ctx.strokeStyle = 'rgba(220,245,255,0.45)';
  ctx.lineWidth = 2.5;
  ctx.lineCap = 'round';
  for (let i = 0; i < 5; i += 1) {
    const off = (i - 2) * 16;
    const tailX = x - dir * L * 0.55;
    const len = 50 + ((i * 37) % 40) + Math.sin(time * 6 + i) * 10;
    ctx.beginPath();
    ctx.moveTo(tailX - dir * 10, y + off);
    ctx.quadraticCurveTo(tailX - dir * len * 0.5, y + off + Math.sin(time * 5 + i) * 8, tailX - dir * len, y + off);
    ctx.stroke();
  }
  ctx.restore();
}

/** Rings, and spray when the line is taut, where the line enters the water. */
export function drawLineEntry(ctx, x, tension, time) {
  ctx.save();
  for (let i = 0; i < 3; i += 1) {
    const k = frac(time * 0.8 + i / 3);
    ctx.strokeStyle = `rgba(255,250,235,${0.6 * (1 - k)})`;
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    ctx.ellipse(x, SURFACE_Y + 1, 6 + k * 30, 2 + k * 5, 0, 0, Math.PI * 2);
    ctx.stroke();
  }
  if (tension > 0.55) {
    ctx.fillStyle = 'rgba(255,255,255,0.8)';
    const n = Math.round((tension - 0.5) * 20);
    for (let i = 0; i < n; i += 1) {
      const k = frac(time * 2.2 + i * 0.37);
      const a = -Math.PI / 2 + (frac(i * 0.61) - 0.5) * 1.6;
      const d = k * 26;
      ctx.globalAlpha = 1 - k;
      ctx.beginPath();
      ctx.arc(x + Math.cos(a) * d, SURFACE_Y + Math.sin(a) * d + k * k * 18, 2, 0, Math.PI * 2);
      ctx.fill();
    }
  }
  ctx.restore();
}

/** The splash of a fish breaking the surface at x; `k` runs 0..1 over the splash. */
export function drawSplash(ctx, x, k, size) {
  ctx.save();
  ctx.fillStyle = 'rgba(255,255,255,0.85)';
  for (let i = 0; i < 26; i += 1) {
    const a = -Math.PI / 2 + (frac(i * 0.618) - 0.5) * 2.2;
    const v = (0.6 + frac(i * 0.37) * 0.8) * size;
    const px = x + Math.cos(a) * v * k;
    const py = SURFACE_Y + Math.sin(a) * v * k + k * k * size * 0.9;
    ctx.globalAlpha = Math.max(0, 1 - k);
    ctx.beginPath();
    ctx.arc(px, py, 3 + frac(i * 0.21) * 4, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.restore();
}
