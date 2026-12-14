// The frame around the water: the title banner with the one-line rule, the progress strip
// (depth, food-chain links, codex, the day's worth, spot), the size tiles along the bottom and
// the toasts that announce catches, snaps and quests.
import { W, H, SEA_BOTTOM_Y } from './view.js';
import { SPOTS, MAX_DEPTH, CHAIN_LINKS, PERIOD_NAMES } from '../data/spots.js';
import { SPECIES, FORMS } from '../data/species.js';
import { RODS, BAITS } from '../data/gear.js';
import { BOSSES } from '../data/bosses.js';
import { QUESTS } from '../data/quests.js';
import { clockText, dayPeriod } from '../game/day.js';
import { drawFish } from './fishArt.js';
import { spotFish } from '../game/foodchain.js';

export const GOLD = '#ffd36b';
export const CREAM = '#fff1d6';
export const WOOD = '#3b2417';
const fmt = (n) => Math.round(n).toLocaleString('en-US');

export function roundRect(ctx, x, y, w, h, r) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + w, y, x + w, y + h, r);
  ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r);
  ctx.arcTo(x, y, x + w, y, r);
  ctx.closePath();
}

export function drawBanner(ctx, day) {
  const g = ctx.createLinearGradient(0, 0, 0, 40);
  g.addColorStop(0, '#5a3520');
  g.addColorStop(1, WOOD);
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, W, 40);
  ctx.fillStyle = '#c98a3e';
  ctx.fillRect(0, 39, W, 2);
  ctx.textBaseline = 'middle';
  ctx.textAlign = 'left';
  ctx.fillStyle = GOLD;
  ctx.font = '900 24px Georgia, serif';
  ctx.fillText('BAIT CHAIN', 16, 21);
  ctx.textAlign = 'center';
  ctx.fillStyle = CREAM;
  ctx.font = '800 21px Georgia, serif';
  ctx.fillText('EVERY CATCH BECOMES THE NEXT BAIT → 7 links down to 1,000 m', 630, 21, 760);
  if (day) {
    ctx.textAlign = 'right';
    ctx.fillStyle = GOLD;
    ctx.font = '800 17px Georgia, serif';
    ctx.fillText(`DAY ${day.number} · ${clockText(day.clock)} ${PERIOD_NAMES[dayPeriod(day)].toUpperCase()}`, W - 14, 21);
  }
  ctx.textBaseline = 'alphabetic';
}

function chip(ctx, x, w, label, value) {
  ctx.fillStyle = 'rgba(40,24,16,0.72)';
  roundRect(ctx, x, 46, w, 34, 8);
  ctx.fill();
  ctx.strokeStyle = 'rgba(255,211,107,0.45)';
  ctx.lineWidth = 1;
  ctx.stroke();
  ctx.textAlign = 'left';
  ctx.fillStyle = 'rgba(255,241,214,0.7)';
  ctx.font = '700 10px Georgia, serif';
  ctx.fillText(label, x + 9, 59);
  ctx.fillStyle = CREAM;
  ctx.font = '800 15px Georgia, serif';
  ctx.fillText(value, x + 9, 75);
}

/** The progress strip under the banner. */
export function drawProgress(ctx, profile, day, depth) {
  // Depth gauge.
  chip(ctx, 8, 232, `HOOK DEPTH · ROD REACHES ${RODS[profile.rod].depth} m`, `${fmt(depth)} m / ${fmt(MAX_DEPTH)} m`);
  ctx.fillStyle = 'rgba(255,255,255,0.15)';
  ctx.fillRect(150, 66, 82, 7);
  ctx.fillStyle = GOLD;
  ctx.fillRect(150, 66, 82 * Math.min(1, depth / MAX_DEPTH), 7);
  // Food chain links.
  chip(ctx, 248, 372, 'FOOD CHAIN TODAY', `${day.chainBest} of ${CHAIN_LINKS} links`);
  for (let i = 1; i <= CHAIN_LINKS; i += 1) {
    const cx = 394 + (i - 1) * 32;
    const entry = day.chainByTier[i];
    ctx.strokeStyle = entry ? GOLD : 'rgba(255,241,214,0.35)';
    ctx.lineWidth = 2.5;
    ctx.beginPath();
    ctx.ellipse(cx, 63, 14, 10, 0, 0, Math.PI * 2);
    ctx.stroke();
    if (i < CHAIN_LINKS) {
      ctx.beginPath();
      ctx.moveTo(cx + 13, 63);
      ctx.lineTo(cx + 20, 63);
      ctx.stroke();
    }
    if (entry) {
      const s = entry.boss ? BOSSES[entry.speciesId - 1000] : SPECIES[entry.speciesId];
      if (s) drawFish(ctx, s, cx, 63, 22, 1, 0, {});
    } else {
      ctx.fillStyle = 'rgba(255,241,214,0.45)';
      ctx.font = '700 10px Georgia, serif';
      ctx.textAlign = 'center';
      ctx.fillText(String(i), cx, 67);
    }
  }
  chip(ctx, 628, 150, 'CODEX', `${Object.keys(profile.codex).length} / ${SPECIES.length} species`);
  chip(ctx, 786, 190, "TODAY'S CATCH WORTH", `${fmt(day.worth)} coins · ${day.log.length} fish`);
  const spot = SPOTS[day.spot];
  const period = dayPeriod(day);
  const here = spotFish(day.spot);
  const feeding = here.filter((f) => f.periods & period).length;
  chip(ctx, 984, 288, `SPOT ${day.spot + 1}/16 · ${PERIOD_NAMES[period].toUpperCase()}: ${feeding} OF ${here.length} KINDS FEEDING`, `${spot.name} · ${spot.top}–${spot.floor} m`);
}

export const TILES = [
  [String(SPECIES.length), 'SPECIES'],
  ['1,000 m', 'DEPTH'],
  ['7', 'CHAIN LINKS'],
  [String(BAITS.length), 'SHOP BAITS'],
  [String(RODS.length), 'RODS'],
  [String(SPOTS.length), 'SPOTS'],
  [String(BOSSES.length), 'BOSSES'],
  [String(QUESTS.length), 'QUESTS'],
  [fmt(FORMS), 'FISH FORMS'],
];

/** The size band along the bottom: big-number tiles of how much sea there is. */
export function drawTiles(ctx) {
  const y = SEA_BOTTOM_Y + 2;
  const h = H - y;
  const g = ctx.createLinearGradient(0, y, 0, H);
  g.addColorStop(0, '#4a2c1a');
  g.addColorStop(1, '#2b180e');
  ctx.fillStyle = g;
  ctx.fillRect(0, y, W, h);
  ctx.fillStyle = '#c98a3e';
  ctx.fillRect(0, y, W, 2);
  const tw = (W - 20) / TILES.length;
  TILES.forEach(([num, label], i) => {
    const x = 10 + i * tw;
    ctx.fillStyle = 'rgba(255,230,180,0.08)';
    roundRect(ctx, x + 3, y + 8, tw - 6, h - 16, 8);
    ctx.fill();
    ctx.textAlign = 'center';
    ctx.fillStyle = GOLD;
    ctx.font = '900 27px Georgia, serif';
    ctx.fillText(num, x + tw / 2, y + 41);
    ctx.fillStyle = CREAM;
    ctx.font = '700 11px Georgia, serif';
    ctx.fillText(label, x + tw / 2, y + 60);
  });
}

export function drawToasts(ctx, day) {
  day.toasts.forEach((t, i) => {
    const a = Math.min(1, t.t * 4, (t.life - t.t) * 2);
    ctx.globalAlpha = Math.max(0, a);
    // Toasts hang in the sky, never over the water.
    const y = 92 + i * 54;
    ctx.fillStyle = 'rgba(30,18,12,0.85)';
    roundRect(ctx, 588, y, 408, 48, 10);
    ctx.fill();
    ctx.strokeStyle = t.color;
    ctx.lineWidth = 2;
    ctx.stroke();
    ctx.textAlign = 'center';
    ctx.fillStyle = t.color;
    ctx.font = '900 16px Georgia, serif';
    ctx.fillText(t.text, 792, y + 20, 392);
    ctx.fillStyle = CREAM;
    ctx.font = '600 12px Georgia, serif';
    ctx.fillText(t.sub, 792, y + 39, 392);
    ctx.globalAlpha = 1;
  });
}
