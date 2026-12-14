// The boat, the angler (Pip, in a yellow sou'wester, whose face reads the fight), the rod that
// bends with the tension, and the line from the rod tip down through the fold to the hook.
import { SURFACE_Y, W } from './view.js';
import { BOAT_X } from '../game/fishing.js';
import { clamp } from '../rng.js';

const INK = '#2a1a14';

export function drawSurface(ctx, time, night) {
  // A wavy bright surface line over the water's top.
  ctx.fillStyle = `rgba(255,240,210,${0.55 - night * 0.3})`;
  ctx.beginPath();
  ctx.moveTo(0, SURFACE_Y - 2);
  for (let x = 0; x <= W; x += 20) ctx.lineTo(x, SURFACE_Y - 2 + Math.sin(x * 0.03 + time * 2) * 2.5);
  for (let x = W; x >= 0; x -= 20) ctx.lineTo(x, SURFACE_Y + 5 + Math.sin(x * 0.03 + time * 2 + 0.6) * 2.5);
  ctx.fill();
}

/** Boat bobbing on the surface; returns where the angler's hands and the rod's base are. */
export function drawBoat(ctx, time) {
  const bob = Math.sin(time * 1.6) * 3;
  const x = BOAT_X;
  const y = SURFACE_Y + bob;
  ctx.save();
  ctx.lineWidth = 3;
  ctx.strokeStyle = INK;
  // Hull.
  const hull = ctx.createLinearGradient(0, y - 30, 0, y + 30);
  hull.addColorStop(0, '#c0643a');
  hull.addColorStop(1, '#7a3420');
  ctx.fillStyle = hull;
  ctx.beginPath();
  ctx.moveTo(x - 140, y - 26);
  ctx.lineTo(x + 130, y - 26);
  ctx.quadraticCurveTo(x + 120, y + 18, x + 70, y + 26);
  ctx.lineTo(x - 100, y + 26);
  ctx.quadraticCurveTo(x - 135, y + 10, x - 140, y - 26);
  ctx.closePath();
  ctx.fill();
  ctx.stroke();
  // Planks and a white trim.
  ctx.strokeStyle = 'rgba(42,26,20,0.5)';
  ctx.lineWidth = 1.5;
  ctx.beginPath();
  ctx.moveTo(x - 132, y - 8);
  ctx.lineTo(x + 122, y - 8);
  ctx.moveTo(x - 118, y + 10);
  ctx.lineTo(x + 108, y + 10);
  ctx.stroke();
  ctx.fillStyle = '#f4e6c8';
  ctx.fillRect(x - 140, y - 30, 270, 6);
  ctx.strokeStyle = INK;
  ctx.lineWidth = 2;
  ctx.strokeRect(x - 140, y - 30, 270, 6);
  // Name on the hull.
  ctx.fillStyle = '#f7e2b0';
  ctx.font = 'italic 700 13px Georgia, serif';
  ctx.textAlign = 'center';
  ctx.fillText('LITTLE CHAIN', x - 20, y + 4);
  // Bait bucket on deck.
  ctx.fillStyle = '#6aa0b8';
  ctx.strokeStyle = INK;
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.moveTo(x - 110, y - 30);
  ctx.lineTo(x - 104, y - 58);
  ctx.lineTo(x - 72, y - 58);
  ctx.lineTo(x - 66, y - 30);
  ctx.closePath();
  ctx.fill();
  ctx.stroke();
  ctx.restore();
  return { x, y };
}

/**
 * Miso, the ship's ginger cat, on the bow. alert: 0 dozing, 1 watching the line, 2 wide-eyed
 * (a bite or a big fish).
 */
export function drawCat(ctx, boat, alert, time) {
  const x = boat.x - 40;
  const y = boat.y - 30;
  ctx.save();
  ctx.strokeStyle = INK;
  ctx.lineWidth = 2.2;
  // Tail, swishing faster when alert.
  ctx.strokeStyle = '#e08a3c';
  ctx.lineWidth = 6;
  ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.moveTo(x - 14, y - 6);
  ctx.quadraticCurveTo(x - 34, y - 10 + Math.sin(time * (2 + alert * 3)) * 8, x - 30, y - 34);
  ctx.stroke();
  ctx.lineWidth = 2.2;
  ctx.strokeStyle = INK;
  // Body.
  ctx.fillStyle = '#e8944a';
  ctx.beginPath();
  ctx.ellipse(x, y - 14, 18, 14, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();
  // Head, turned toward the line.
  const hx = x + 12;
  const hy = y - 34 - (alert > 1 ? 4 : 0);
  ctx.beginPath();
  ctx.moveTo(hx - 12, hy - 6);
  ctx.lineTo(hx - 10, hy - 20);
  ctx.lineTo(hx - 3, hy - 11);
  ctx.moveTo(hx + 4, hy - 11);
  ctx.lineTo(hx + 12, hy - 20);
  ctx.lineTo(hx + 13, hy - 5);
  ctx.fill();
  ctx.stroke();
  ctx.beginPath();
  ctx.arc(hx, hy, 13, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();
  // Stripes.
  ctx.strokeStyle = '#b5652a';
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.moveTo(hx - 3, hy - 12); ctx.lineTo(hx - 1, hy - 7);
  ctx.moveTo(hx + 3, hy - 12); ctx.lineTo(hx + 2, hy - 7);
  ctx.stroke();
  // Face.
  ctx.fillStyle = INK;
  ctx.strokeStyle = INK;
  ctx.lineWidth = 1.8;
  if (alert === 0) {
    ctx.beginPath();
    ctx.arc(hx - 5, hy - 1, 3, 0.1 * Math.PI, 0.9 * Math.PI);
    ctx.moveTo(hx + 10, hy - 1);
    ctx.arc(hx + 7, hy - 1, 3, 0.1 * Math.PI, 0.9 * Math.PI);
    ctx.stroke();
  } else {
    const r = alert > 1 ? 3.6 : 2.6;
    ctx.fillStyle = '#fff';
    ctx.beginPath();
    ctx.arc(hx - 5, hy - 1, r + 1, 0, Math.PI * 2);
    ctx.arc(hx + 7, hy - 1, r + 1, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = INK;
    ctx.beginPath();
    ctx.arc(hx - 4, hy - 1, r * 0.6, 0, Math.PI * 2);
    ctx.arc(hx + 8, hy - 1, r * 0.6, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.fillStyle = '#e27a8a';
  ctx.beginPath();
  ctx.moveTo(hx, hy + 4);
  ctx.lineTo(hx + 3, hy + 4);
  ctx.lineTo(hx + 1.5, hy + 6);
  ctx.fill();
  ctx.beginPath();
  ctx.moveTo(hx + 1.5, hy + 6);
  ctx.quadraticCurveTo(hx - 2, hy + (alert > 1 ? 11 : 9), hx - 4, hy + 7);
  ctx.moveTo(hx + 1.5, hy + 6);
  ctx.quadraticCurveTo(hx + 5, hy + (alert > 1 ? 11 : 9), hx + 7, hy + 7);
  ctx.stroke();
  // Whiskers.
  ctx.lineWidth = 1;
  ctx.beginPath();
  ctx.moveTo(hx + 10, hy + 4); ctx.lineTo(hx + 22, hy + 1);
  ctx.moveTo(hx + 10, hy + 6); ctx.lineTo(hx + 22, hy + 7);
  ctx.moveTo(hx - 8, hy + 4); ctx.lineTo(hx - 19, hy + 1);
  ctx.stroke();
  ctx.restore();
}

/**
 * Pip the angler, sitting in the stern. mood: calm, strain, joy, shock, sleepy.
 * lean: -1..1 leans with the rod. Returns the hands' position.
 */
export function drawAngler(ctx, boat, mood, lean, time) {
  const x = boat.x + 20 + lean * 8;
  const y = boat.y - 30;
  ctx.save();
  ctx.lineWidth = 2.5;
  ctx.strokeStyle = INK;
  // Body: yellow oilskin coat.
  ctx.fillStyle = '#f2b632';
  ctx.beginPath();
  ctx.moveTo(x - 26, y);
  ctx.quadraticCurveTo(x - 30 + lean * 6, y - 50, x - 4 + lean * 10, y - 64);
  ctx.quadraticCurveTo(x + 22 + lean * 10, y - 60, x + 28, y);
  ctx.closePath();
  ctx.fill();
  ctx.stroke();
  // Head.
  const hx = x + 2 + lean * 12;
  const hy = y - 84 + (mood === 'strain' ? Math.sin(time * 30) * 1.2 : 0);
  ctx.fillStyle = '#f3c9a0';
  ctx.beginPath();
  ctx.arc(hx, hy, 21, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();
  // Beard.
  ctx.fillStyle = '#9a5a32';
  ctx.beginPath();
  ctx.moveTo(hx - 18, hy + 4);
  ctx.quadraticCurveTo(hx, hy + 32, hx + 18, hy + 4);
  ctx.quadraticCurveTo(hx, hy + 14, hx - 18, hy + 4);
  ctx.fill();
  // Sou'wester hat.
  ctx.fillStyle = '#f2b632';
  ctx.beginPath();
  ctx.moveTo(hx - 30, hy - 8);
  ctx.quadraticCurveTo(hx, hy - 16, hx + 30, hy - 6);
  ctx.quadraticCurveTo(hx + 16, hy - 40, hx - 4, hy - 36);
  ctx.quadraticCurveTo(hx - 22, hy - 32, hx - 30, hy - 8);
  ctx.fill();
  ctx.stroke();
  // Cheeks.
  ctx.fillStyle = 'rgba(230,110,90,0.45)';
  ctx.beginPath();
  ctx.arc(hx - 11, hy + 3, 5, 0, Math.PI * 2);
  ctx.arc(hx + 13, hy + 3, 5, 0, Math.PI * 2);
  ctx.fill();
  // Eyes and mouth by mood.
  ctx.fillStyle = INK;
  ctx.strokeStyle = INK;
  ctx.lineWidth = 2.2;
  const ey = hy - 4;
  if (mood === 'strain') {
    ctx.beginPath();
    ctx.moveTo(hx - 12, ey - 3); ctx.lineTo(hx - 4, ey);
    ctx.moveTo(hx + 14, ey - 3); ctx.lineTo(hx + 6, ey);
    ctx.stroke();
    ctx.fillStyle = '#fff';
    ctx.fillRect(hx - 6, hy + 8, 14, 5);
    ctx.strokeRect(hx - 6, hy + 8, 14, 5);
  } else if (mood === 'joy') {
    ctx.beginPath();
    ctx.arc(hx - 8, ey + 1, 4, Math.PI, 0);
    ctx.arc(hx + 10, ey + 1, 4, Math.PI, 0);
    ctx.stroke();
    ctx.fillStyle = '#7a2a20';
    ctx.beginPath();
    ctx.arc(hx + 1, hy + 9, 6, 0, Math.PI);
    ctx.fill();
  } else if (mood === 'shock') {
    ctx.beginPath();
    ctx.arc(hx - 8, ey, 3.5, 0, Math.PI * 2);
    ctx.arc(hx + 10, ey, 3.5, 0, Math.PI * 2);
    ctx.fill();
    ctx.beginPath();
    ctx.ellipse(hx + 1, hy + 11, 4, 6, 0, 0, Math.PI * 2);
    ctx.fill();
  } else {
    ctx.beginPath();
    ctx.arc(hx - 8, ey, 2.6, 0, Math.PI * 2);
    ctx.arc(hx + 10, ey, 2.6, 0, Math.PI * 2);
    ctx.fill();
    ctx.beginPath();
    ctx.arc(hx + 1, hy + 7, 5, 0.15 * Math.PI, 0.85 * Math.PI);
    ctx.stroke();
  }
  // Arms reaching to the rod.
  const handX = x + 36 + lean * 14;
  const handY = y - 40;
  ctx.strokeStyle = INK;
  ctx.lineWidth = 9;
  ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.moveTo(x + 4, y - 50);
  ctx.lineTo(handX, handY);
  ctx.stroke();
  ctx.strokeStyle = '#f2b632';
  ctx.lineWidth = 6;
  ctx.stroke();
  ctx.fillStyle = '#f3c9a0';
  ctx.strokeStyle = INK;
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.arc(handX, handY, 6, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();
  ctx.restore();
  return { x: handX, y: handY };
}

/** The rod from the hands, bent toward the hook by `bend` (0..1.2). Returns the tip. */
export function drawRod(ctx, hands, bend, toward) {
  const len = 190;
  const baseAngle = -0.78;
  const pullAngle = Math.atan2(toward.y - hands.y, toward.x - hands.x);
  const k = clamp(bend, 0, 1.2) * 0.55;
  const tipAngle = baseAngle + (pullAngle - baseAngle) * k;
  const tip = { x: hands.x + Math.cos(tipAngle) * len, y: hands.y + Math.sin(tipAngle) * len };
  const mid = { x: hands.x + Math.cos(baseAngle) * len * 0.6, y: hands.y + Math.sin(baseAngle) * len * 0.6 };
  ctx.save();
  ctx.lineCap = 'round';
  ctx.strokeStyle = INK;
  ctx.lineWidth = 6;
  ctx.beginPath();
  ctx.moveTo(hands.x - 18, hands.y + 12);
  ctx.quadraticCurveTo(mid.x, mid.y, tip.x, tip.y);
  ctx.stroke();
  ctx.strokeStyle = '#8b5a2b';
  ctx.lineWidth = 3.5;
  ctx.stroke();
  // Reel.
  ctx.fillStyle = '#c9c2b0';
  ctx.strokeStyle = INK;
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.arc(hands.x - 6, hands.y + 8, 7, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();
  ctx.restore();
  return tip;
}

/**
 * The fishing line from the rod tip to the hook. Slack lines sag; taut ones run straight and turn
 * from cream to red as tension climbs; a line near breaking shivers.
 */
export function drawLine(ctx, tip, entryX, hook, tension, shake, view, time) {
  const t = clamp(tension, 0, 1.2);
  const r = Math.round(250 - 20 * t);
  const g = Math.round(240 - 190 * clamp(t - 0.4, 0, 1));
  const b = Math.round(220 - 180 * clamp(t - 0.3, 0, 1));
  ctx.save();
  ctx.strokeStyle = `rgb(${r},${g},${b})`;
  ctx.lineWidth = 1.6 + t * 1.6;
  ctx.shadowColor = t > 0.85 ? 'rgba(255,80,60,0.9)' : 'rgba(255,240,200,0.6)';
  ctx.shadowBlur = t > 0.85 ? 10 : 4;
  const jitter = () => (shake > 0 ? (Math.random() - 0.5) * shake * 3 : 0);
  const sag = (1 - clamp(t * 1.4, 0, 1)) * 40;
  ctx.beginPath();
  ctx.moveTo(tip.x, tip.y);
  ctx.quadraticCurveTo((tip.x + entryX) / 2, (tip.y + SURFACE_Y) / 2 + sag, entryX, SURFACE_Y);
  if (view.folded && hook.y > view.breakBottom) {
    const foldX = entryX + (hook.x - entryX) * 0.3;
    ctx.lineTo(foldX + jitter(), view.breakTop);
    ctx.stroke();
    ctx.setLineDash([4, 5]);
    ctx.beginPath();
    ctx.moveTo(foldX, view.breakTop);
    ctx.lineTo(foldX + (hook.x - foldX) * 0.08, view.breakBottom);
    ctx.stroke();
    ctx.setLineDash([]);
    ctx.beginPath();
    ctx.moveTo(foldX + (hook.x - foldX) * 0.08, view.breakBottom);
  }
  ctx.quadraticCurveTo(hook.x + jitter() + Math.sin(time * 3) * sag * 0.3, (hook.y + SURFACE_Y) / 2, hook.x, hook.y);
  ctx.stroke();
  ctx.restore();
  // Hook and sinker.
  ctx.save();
  ctx.fillStyle = '#3a3a44';
  ctx.beginPath();
  ctx.ellipse(hook.x, hook.y - 14, 3.5, 5, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = '#d6d6dc';
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.moveTo(hook.x, hook.y - 9);
  ctx.lineTo(hook.x, hook.y);
  ctx.arc(hook.x - 5, hook.y, 5, 0, Math.PI * 0.9);
  ctx.stroke();
  ctx.restore();
}
