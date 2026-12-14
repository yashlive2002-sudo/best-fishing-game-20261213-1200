// Under the surface: water that darkens with depth, sun shafts near the top, the fold that hides
// the long dark middle, the spot's seabed when the floor is in view, drifting motes and the depth
// ruler at the left edge.
import { W, SURFACE_Y, SEA_BOTTOM_Y } from './view.js';
import { SPOTS, MAX_DEPTH } from '../data/spots.js';
import { clamp, lerp } from '../rng.js';

function waterColor(depth, night) {
  const t = clamp(depth / MAX_DEPTH, 0, 1);
  const r = lerp(64, 24, Math.pow(t, 0.6)) * (1 - night * 0.4);
  const g = lerp(170, 30, Math.pow(t, 0.6)) * (1 - night * 0.45);
  const b = lerp(170, 72, Math.pow(t, 0.7)) * (1 - night * 0.3);
  return `rgb(${r | 0},${g | 0},${b | 0})`;
}

export function drawSea(ctx, view, spotIndex, time, night) {
  const g = ctx.createLinearGradient(0, SURFACE_Y, 0, SEA_BOTTOM_Y);
  if (view.folded) {
    g.addColorStop(0, waterColor(0, night));
    g.addColorStop((view.breakTop - SURFACE_Y) / (SEA_BOTTOM_Y - SURFACE_Y), waterColor(30, night));
    g.addColorStop((view.breakBottom - SURFACE_Y) / (SEA_BOTTOM_Y - SURFACE_Y), waterColor(view.windowTop, night));
    g.addColorStop(1, waterColor(view.windowBottom, night));
  } else {
    g.addColorStop(0, waterColor(0, night));
    g.addColorStop(1, waterColor(200, night));
  }
  ctx.fillStyle = g;
  ctx.fillRect(0, SURFACE_Y, W, SEA_BOTTOM_Y - SURFACE_Y + 4);

  // Sun shafts in the top water.
  ctx.save();
  ctx.globalCompositeOperation = 'lighter';
  for (let i = 0; i < 7; i += 1) {
    const x = 80 + i * 170 + Math.sin(time * 0.3 + i) * 30;
    const shaft = ctx.createLinearGradient(0, SURFACE_Y, 0, SURFACE_Y + 220);
    shaft.addColorStop(0, `rgba(255,230,170,${0.10 * (1 - night)})`);
    shaft.addColorStop(1, 'rgba(255,230,170,0)');
    ctx.fillStyle = shaft;
    ctx.beginPath();
    ctx.moveTo(x, SURFACE_Y);
    ctx.lineTo(x + 40, SURFACE_Y);
    ctx.lineTo(x + 120, SURFACE_Y + 220);
    ctx.lineTo(x + 50, SURFACE_Y + 220);
    ctx.fill();
  }
  ctx.restore();

  // Warm deep glow around the window in deep water, so the deep stays inviting, not black.
  if (view.folded && view.focus > 300) {
    const glow = ctx.createRadialGradient(480, (view.breakBottom + SEA_BOTTOM_Y) / 2, 20, 480, (view.breakBottom + SEA_BOTTOM_Y) / 2, 520);
    glow.addColorStop(0, 'rgba(255,170,90,0.16)');
    glow.addColorStop(1, 'rgba(255,170,90,0)');
    ctx.fillStyle = glow;
    ctx.fillRect(0, view.breakBottom, W, SEA_BOTTOM_Y - view.breakBottom);
  }

  drawSeabed(ctx, view, spotIndex, time);

  if (view.folded) {
    // The fold: a torn band that hides the long middle of the water.
    const y0 = view.breakTop;
    const y1 = view.breakBottom;
    ctx.fillStyle = 'rgba(10,20,40,0.55)';
    ctx.beginPath();
    ctx.moveTo(0, y0);
    for (let x = 0; x <= W; x += 40) ctx.lineTo(x, y0 + Math.sin(x * 0.05 + time) * 3);
    for (let x = W; x >= 0; x -= 40) ctx.lineTo(x, y1 + Math.sin(x * 0.05 + time + 1) * 3);
    ctx.fill();
    ctx.fillStyle = 'rgba(255,236,200,0.8)';
    ctx.font = '600 13px Georgia, serif';
    ctx.textAlign = 'right';
    ctx.fillText(`≈ 30 m ... ${Math.max(30, Math.round(view.windowTop))} m ≈`, 990, (y0 + y1) / 2 + 5);
  }

  // Drifting motes.
  ctx.fillStyle = 'rgba(255,245,220,0.35)';
  for (let i = 0; i < 46; i += 1) {
    const x = (i * 211 + time * (8 + (i % 5) * 3)) % W;
    const y = SURFACE_Y + 20 + ((i * 97 + time * 6) % (SEA_BOTTOM_Y - SURFACE_Y - 30));
    if (view.folded && y > view.breakTop - 4 && y < view.breakBottom + 4) continue;
    ctx.fillRect(x, y, 2, 2);
  }
  drawRuler(ctx, view);
}

function drawSeabed(ctx, view, spotIndex, time) {
  const spot = SPOTS[spotIndex];
  if (!view.visible(spot.floor) && view.y(spot.floor) > SEA_BOTTOM_Y) return;
  const y = view.y(spot.floor);
  if (y > SEA_BOTTOM_Y + 10) return;
  const deep = spotIndex / 15;
  const bed = ctx.createLinearGradient(0, y - 12, 0, SEA_BOTTOM_Y);
  bed.addColorStop(0, deep > 0.5 ? '#4a3a66' : '#d9b985');
  bed.addColorStop(1, deep > 0.5 ? '#1c162c' : '#8a6a44');
  ctx.fillStyle = bed;
  ctx.beginPath();
  ctx.moveTo(0, SEA_BOTTOM_Y + 4);
  for (let x = 0; x <= W; x += 32) ctx.lineTo(x, y + Math.sin(x * 0.013 + spotIndex) * 10 + Math.sin(x * 0.051) * 4);
  ctx.lineTo(W, SEA_BOTTOM_Y + 4);
  ctx.fill();
  // Spot dressing: kelp in the shallows, coral on the steps, glowing lilies deep down.
  for (let i = 0; i < 14; i += 1) {
    const x = 30 + i * 92 + (spotIndex * 37) % 50;
    const baseY = y + Math.sin(x * 0.013 + spotIndex) * 10;
    if (spotIndex < 5) {
      ctx.strokeStyle = '#4f7a3a';
      ctx.lineWidth = 5;
      ctx.beginPath();
      ctx.moveTo(x, baseY);
      for (let k = 1; k <= 6; k += 1) ctx.lineTo(x + Math.sin(time * 1.2 + k + i) * 8, baseY - k * 16);
      ctx.stroke();
    } else if (spotIndex < 10) {
      ctx.fillStyle = i % 2 ? '#e0775f' : '#f2b25c';
      ctx.beginPath();
      ctx.ellipse(x, baseY - 10, 14, 18, 0, 0, Math.PI * 2);
      ctx.ellipse(x + 12, baseY - 22, 8, 12, 0.4, 0, Math.PI * 2);
      ctx.fill();
    } else {
      ctx.strokeStyle = '#d9d2ff';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.moveTo(x, baseY);
      ctx.quadraticCurveTo(x + 6, baseY - 30, x + Math.sin(time + i) * 6, baseY - 50);
      ctx.stroke();
      ctx.fillStyle = 'rgba(255,220,150,0.85)';
      ctx.beginPath();
      ctx.arc(x + Math.sin(time + i) * 6, baseY - 52, 4, 0, Math.PI * 2);
      ctx.fill();
    }
  }
}

function drawRuler(ctx, view) {
  ctx.fillStyle = 'rgba(20,16,30,0.35)';
  ctx.fillRect(0, SURFACE_Y, 52, SEA_BOTTOM_Y - SURFACE_Y);
  ctx.font = '600 11px Georgia, serif';
  ctx.textAlign = 'left';
  ctx.strokeStyle = 'rgba(255,240,210,0.7)';
  ctx.fillStyle = 'rgba(255,240,210,0.85)';
  const step = view.folded ? 25 : view.scale > 6 ? 5 : 20;
  for (let d = 0; d <= MAX_DEPTH; d += step) {
    if (!view.visible(d)) continue;
    const y = view.y(d);
    if (y < SURFACE_Y || y > SEA_BOTTOM_Y) continue;
    const major = d % (step * 2) === 0;
    ctx.beginPath();
    ctx.moveTo(0, y);
    ctx.lineTo(major ? 14 : 8, y);
    ctx.stroke();
    if (major) ctx.fillText(`${d}m`, 16, y + 4);
  }
}
