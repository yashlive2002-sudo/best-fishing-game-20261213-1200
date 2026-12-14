// Depth behind the action: sun glitter on the surface, far-off schools of fish drifting in the
// haze, and the spot's boss as a huge shadow at the back of the water when the hook nears its
// floor, a hint of what the chain is climbing toward.
import { SURFACE_Y, W } from './view.js';
import { bossAt } from '../data/bosses.js';
import { SPOTS } from '../data/spots.js';
import { drawFish } from './fishArt.js';

const frac = (v) => v - Math.floor(v);

/** Glints on the water in a path below the sun. */
export function drawGlitter(ctx, sunX, time, strength) {
  if (strength <= 0) return;
  ctx.save();
  ctx.globalCompositeOperation = 'lighter';
  for (let i = 0; i < 70; i += 1) {
    const k = frac(i * 0.618);
    const spread = 30 + k * 200;
    const x = sunX + (frac(i * 0.37) - 0.5) * spread * 2;
    const y = SURFACE_Y + 2 + k * 26;
    const tw = 0.5 + 0.5 * Math.sin(time * 4 + i * 1.7);
    ctx.fillStyle = `rgba(255,225,150,${0.55 * tw * strength * (1 - k * 0.6)})`;
    ctx.fillRect(x, y, 6 + (1 - k) * 10, 2);
  }
  ctx.restore();
}

/** A far school of small fish, silhouettes in the haze. */
function drawSchool(ctx, cx, cy, time, color) {
  ctx.save();
  ctx.fillStyle = color;
  for (let i = 0; i < 26; i += 1) {
    const a = i * 2.4;
    const r = 18 + (i % 7) * 9;
    const x = cx + Math.cos(a + time * 0.4) * r * 1.8;
    const y = cy + Math.sin(a + time * 0.4) * r * 0.6;
    ctx.beginPath();
    ctx.ellipse(x, y, 7, 2.6, 0, 0, Math.PI * 2);
    ctx.moveTo(x - 7, y);
    ctx.lineTo(x - 11, y - 3);
    ctx.lineTo(x - 11, y + 3);
    ctx.fill();
  }
  ctx.restore();
}

/** Rock walls fading into the haze at both sides of the deep window, with a few glowing tips. */
function drawWalls(ctx, view, spotIndex, time) {
  const top = view.breakBottom;
  const bottom = view.y(view.windowBottom) + 10;
  const sides = [
    { edge: 52, dir: 1, reach: 150 },
    { edge: 1002, dir: -1, reach: 170 },
  ];
  for (const [layer, alpha] of [[1.0, 0.22], [0.6, 0.4]]) {
    for (const s of sides) {
      ctx.fillStyle = `rgba(14,18,40,${alpha})`;
      ctx.beginPath();
      ctx.moveTo(s.edge, top);
      for (let y = top; y <= bottom; y += 24) {
        const k = (y + spotIndex * 37 + layer * 90) * 0.021;
        const w = s.reach * layer * (0.55 + 0.3 * Math.sin(k) + 0.15 * Math.sin(k * 2.7));
        ctx.lineTo(s.edge + s.dir * w, y);
      }
      ctx.lineTo(s.edge, bottom);
      ctx.closePath();
      ctx.fill();
    }
  }
  ctx.fillStyle = 'rgba(255,200,120,0.75)';
  for (let i = 0; i < 6; i += 1) {
    const s = sides[i % 2];
    const y = top + 40 + i * 55;
    const k = (y + spotIndex * 37 + 0.6 * 90) * 0.021;
    const w = s.reach * 0.6 * (0.55 + 0.3 * Math.sin(k) + 0.15 * Math.sin(k * 2.7));
    ctx.globalAlpha = 0.5 + 0.4 * Math.sin(time * 2 + i);
    ctx.beginPath();
    ctx.arc(s.edge + s.dir * (w - 4), y, 3, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.globalAlpha = 1;
}

/** Far life in the water: rock walls in the deep, drifting schools. */
export function drawBackdrop(ctx, view, spotIndex, time, night) {
  if (view.folded) drawWalls(ctx, view, spotIndex, time);
  const deep = spotIndex / 15;
  const haze = `rgba(${Math.round(20 + 30 * (1 - deep))},${Math.round(40 + 60 * (1 - deep))},${Math.round(70 + 40 * (1 - deep))},${0.35 - night * 0.1})`;
  const drift = (time * 14) % (W + 400);
  drawSchool(ctx, (drift + 200) % (W + 400) - 200, view.folded ? view.breakBottom + 60 : SURFACE_Y + 120, time, haze);
  drawSchool(ctx, W - ((drift * 0.6 + 500) % (W + 400)) + 100, view.folded ? view.breakBottom + 250 : SURFACE_Y + 300, time + 3, haze);
}

/** The spot's boss as a faint shadow crossing the far water, only while the hook waits near its floor. */
export function drawBossShadow(ctx, view, spotIndex, time) {
  const boss = bossAt(spotIndex);
  if (!boss || !view.folded) return;
  const floor = SPOTS[spotIndex].floor;
  if (view.windowBottom < floor) return;
  const y = view.y(floor - 30);
  const x = ((time * 25) % (W + 800)) - 400;
  ctx.save();
  ctx.globalAlpha = 0.14;
  const shadow = { ...boss, colors: { body: '#0d0a18', back: '#0d0a18', belly: '#0d0a18', fin: '#0d0a18', glow: null }, pattern: 'plain' };
  drawFish(ctx, shadow, x, y, 480, 1, time * 0.8, { silhouette: true });
  ctx.restore();
}
