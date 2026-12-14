// Full screens over the sea: the title (the chain from worm to sea lord), the sea chart of 16
// spots, the day's log with what the day was worth beside the harbor shop, and the codex.
import { W, H, SEA_BOTTOM_Y } from './view.js';
import { SPOTS } from '../data/spots.js';
import { SPECIES, GRADES } from '../data/species.js';
import { RODS, BAITS } from '../data/gear.js';
import { BOSSES } from '../data/bosses.js';
import { drawFish } from './fishArt.js';
import { roundRect, GOLD, CREAM, drawTiles } from './hud.js';
import { clockText } from '../game/day.js';

const fmt = (n) => Math.round(n).toLocaleString('en-US');
const INK = '#3a2414';
const PAPER = '#f4e4c1';

function paper(ctx, x, y, w, h) {
  ctx.fillStyle = 'rgba(0,0,0,0.35)';
  roundRect(ctx, x + 6, y + 8, w, h, 14);
  ctx.fill();
  const g = ctx.createLinearGradient(x, y, x, y + h);
  g.addColorStop(0, '#f8ebcd');
  g.addColorStop(1, '#e8d2a4');
  ctx.fillStyle = g;
  roundRect(ctx, x, y, w, h, 14);
  ctx.fill();
  ctx.strokeStyle = '#8a5a2e';
  ctx.lineWidth = 3;
  ctx.stroke();
}

/** One fish per link, worm to sea lord, joined by arrows: the whole idea in one row. */
function chainRow(ctx, y, time) {
  const picks = [1, 2, 3, 4, 5, 6, 7].map((tier) => SPECIES.find((s) => s.tier === tier && s.spot === [0, 3, 5, 7, 10, 12, 14][tier - 1]));
  ctx.textAlign = 'center';
  ctx.fillStyle = INK;
  ctx.font = '800 13px Georgia, serif';
  ctx.fillText('WORM', 120, y + 5);
  picks.forEach((s, i) => {
    const x = 220 + i * 145;
    ctx.strokeStyle = '#8a5a2e';
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.moveTo(x - 95, y);
    ctx.lineTo(x - 60, y);
    ctx.lineTo(x - 68, y - 6);
    ctx.moveTo(x - 60, y);
    ctx.lineTo(x - 68, y + 6);
    ctx.stroke();
    const sp = i === 6 ? BOSSES[8] : s;
    drawFish(ctx, sp, x, y, 46 + i * 9, 1, time * 3 + i, { glow: sp.colors.glow ? 0.6 : 0 });
    ctx.fillStyle = INK;
    ctx.font = '800 11px Georgia, serif';
    ctx.fillText(`LINK ${i + 1}`, x, y + 44);
    ctx.font = '600 11px Georgia, serif';
    ctx.fillText(sp.name, x, y + 58);
  });
}

export function drawTitle(ctx, time, hasSave) {
  paper(ctx, 90, 70, 1100, 600);
  ctx.textAlign = 'center';
  ctx.fillStyle = '#7a3a1a';
  ctx.font = '900 76px Georgia, serif';
  ctx.fillText('BAIT CHAIN', 640, 160);
  ctx.fillStyle = INK;
  ctx.font = 'italic 700 26px Georgia, serif';
  ctx.fillText('Every catch becomes the next bait', 640, 200);
  ctx.font = '600 17px Georgia, serif';
  ctx.fillText('Land a small fish, put it on the hook, and something bigger bites. Climb seven links', 640, 240);
  ctx.fillText('of the food chain, from the village pier down to the sea lord asleep at 1,000 m.', 640, 264);
  chainRow(ctx, 340, time);
  ctx.textAlign = 'left';
  ctx.fillStyle = INK;
  ctx.font = '800 15px Georgia, serif';
  const rows = [
    ['1 2 3 / click', 'pick a bait: each card shows reach, prey size and snap risk'],
    ['SPACE / hold mouse', 'cast, hold to sink; on BITE! press to strike; in a fight hold to reel'],
    ['A D / move mouse', 'lean the rod against the fish’s run to ease the tension'],
    ['W / R', 'raise the hook / reel it all in'],
    ['M  C  L', 'sea chart (sail to 16 spots)  ·  codex  ·  end the day: log and shop'],
  ];
  rows.forEach(([k, v], i) => {
    ctx.fillStyle = '#7a3a1a';
    ctx.fillText(k, 220, 450 + i * 28);
    ctx.fillStyle = INK;
    ctx.font = '600 15px Georgia, serif';
    ctx.fillText(v, 420, 450 + i * 28);
    ctx.font = '800 15px Georgia, serif';
  });
  ctx.textAlign = 'center';
  ctx.fillStyle = '#7a3a1a';
  ctx.font = '900 24px Georgia, serif';
  const blink = 0.6 + 0.4 * Math.sin(time * 4);
  ctx.globalAlpha = blink;
  ctx.fillText(hasSave ? 'SPACE: set out again  ·  N: new game' : 'SPACE: set out at dawn', 640, 640);
  ctx.globalAlpha = 1;
  drawTiles(ctx);
}

/** Where each spot sits on the chart: a coast-to-trench path. */
export function chartPoint(i) {
  const col = i % 8;
  const row = Math.floor(i / 8);
  const x = row === 0 ? 130 + col * 140 : 1110 - col * 140;
  const y = row === 0 ? 260 + Math.sin(col) * 30 : 470 + Math.sin(col + 2) * 30;
  return { x, y };
}

export function drawChart(ctx, profile, cursor, time, hits) {
  paper(ctx, 40, 60, 1200, 650);
  ctx.textAlign = 'center';
  ctx.fillStyle = '#7a3a1a';
  ctx.font = '900 34px Georgia, serif';
  ctx.fillText('SEA CHART · 16 SPOTS FROM PIER TO 1,000 m', 640, 110);
  ctx.fillStyle = INK;
  ctx.font = '600 15px Georgia, serif';
  ctx.fillText('Arrows or click to choose, SPACE to sail there (30 min). Deeper spots need a longer rod and bigger bait. Esc: back', 640, 136);
  ctx.strokeStyle = 'rgba(138,90,46,0.6)';
  ctx.setLineDash([8, 8]);
  ctx.lineWidth = 3;
  ctx.beginPath();
  for (let i = 0; i < 16; i += 1) {
    const p = chartPoint(i);
    if (i === 0) ctx.moveTo(p.x, p.y);
    else ctx.lineTo(p.x, p.y);
  }
  ctx.stroke();
  ctx.setLineDash([]);
  const rod = RODS[profile.rod];
  SPOTS.forEach((spot, i) => {
    const p = chartPoint(i);
    const locked = rod.depth < spot.top + 20;
    const boss = BOSSES.find((b) => b.spot === i);
    const caught = SPECIES.filter((s) => s.spot === i && profile.codex[s.id] !== undefined).length;
    const r = 30;
    ctx.fillStyle = locked ? '#b9a98a' : spot.water;
    ctx.beginPath();
    ctx.arc(p.x, p.y, r, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = i === cursor ? '#c0392b' : i === profile.spot ? GOLD : INK;
    ctx.lineWidth = i === cursor ? 5 : 2.5;
    ctx.stroke();
    ctx.fillStyle = '#fff';
    ctx.font = '900 18px Georgia, serif';
    ctx.fillText(String(i + 1), p.x, p.y + 6);
    ctx.fillStyle = INK;
    ctx.font = '800 13px Georgia, serif';
    ctx.fillText(spot.name, p.x, p.y + 50);
    ctx.font = '600 12px Georgia, serif';
    ctx.fillText(`${spot.top}–${spot.floor} m · link ${spot.tier}+`, p.x, p.y + 66);
    ctx.fillText(locked ? `needs ${spot.top + 20} m rod` : `${caught}/8 caught${boss ? (profile.bosses.includes(boss.id - 1000) ? ' · boss ✓' : ' · BOSS') : ''}`, p.x, p.y + 81);
    if (hits) hits.push({ x: p.x - 50, y: p.y - 35, w: 100, h: 120, action: `spot:${i}` });
  });
  // Selected spot detail.
  const s = SPOTS[cursor];
  ctx.textAlign = 'left';
  ctx.fillStyle = '#7a3a1a';
  ctx.font = '900 20px Georgia, serif';
  ctx.fillText(`${cursor + 1}. ${s.name} — ${s.note}`, 80, 640);
  ctx.fillStyle = INK;
  ctx.font = '600 14px Georgia, serif';
  const fish = SPECIES.filter((f) => f.spot === cursor);
  ctx.fillText(`Fish: ${fish.map((f) => (profile.codex[f.id] !== undefined ? f.name : '???')).join(', ')}`, 80, 664, 1120);
  const boss = BOSSES.find((b) => b.spot === cursor);
  if (boss) ctx.fillText(`Boss: ${boss.name} · ${boss.avgLen} cm · link ${boss.tier} · floor ${s.floor} m · eats live link-${boss.tier - 1} bait`, 80, 686);
}

/** The day's log (what the day was worth) and the harbor shop on facing pages. */
export function drawLogShop(ctx, profile, day, cursor, time, hits) {
  paper(ctx, 30, 50, 600, 664);
  paper(ctx, 650, 50, 600, 664);
  ctx.textAlign = 'left';
  ctx.fillStyle = '#7a3a1a';
  ctx.font = '900 28px Georgia, serif';
  ctx.fillText(`DAY ${day.number} CATCH LOG`, 56, 94);
  ctx.font = '700 14px Georgia, serif';
  ctx.fillStyle = INK;
  ctx.fillText(`${SPOTS[day.spot].name} · ${day.log.length} fish landed · ${day.snaps} snapped · ${day.escapes} got away`, 56, 118);
  const cols = [56, 110, 330, 390, 450, 510];
  ctx.font = '800 12px Georgia, serif';
  ['TIME', 'FISH', 'CM', 'DEPTH', 'LINK', 'COINS'].forEach((c, i) => ctx.fillText(c, cols[i], 146));
  ctx.strokeStyle = 'rgba(58,36,20,0.4)';
  ctx.beginPath();
  ctx.moveTo(56, 152);
  ctx.lineTo(604, 152);
  ctx.stroke();
  const rows = day.log.slice(-17);
  ctx.font = '600 13px Georgia, serif';
  rows.forEach((e, i) => {
    const y = 172 + i * 24;
    const s = e.boss ? BOSSES[e.speciesId - 1000] : SPECIES[e.speciesId];
    ctx.fillStyle = INK;
    ctx.fillText(clockText(e.time), cols[0], y);
    if (s) drawFish(ctx, s, cols[1] + 14, y - 5, 26, 1, 0, {});
    ctx.fillText(`${e.name}${e.isNew ? ' *' : ''}`, cols[1] + 34, y);
    ctx.fillText(String(e.len), cols[2], y);
    ctx.fillText(`${e.depth} m`, cols[3], y);
    ctx.fillText(String(e.link), cols[4], y);
    ctx.textAlign = 'right';
    ctx.fillText(fmt(e.value), cols[5] + 80, y);
    ctx.textAlign = 'left';
  });
  if (rows.length === 0) {
    ctx.fillStyle = INK;
    ctx.fillText('No fish today. Tomorrow the worms will be fresher.', 56, 180);
  }
  // What each link of the chain earned today, as bars, when the page has room.
  const chartTop = 172 + rows.length * 24 + 16;
  if (chartTop < 470) {
    const byLink = [1, 2, 3, 4, 5, 6, 7].map((link) => day.log.filter((e) => e.link === link).reduce((s, e) => s + e.value, 0));
    const top = Math.max(1, ...byLink);
    const barH = 560 - chartTop - 40;
    ctx.fillStyle = '#7a3a1a';
    ctx.font = '800 13px Georgia, serif';
    ctx.fillText('COINS BY FOOD-CHAIN LINK', 56, chartTop + 8);
    byLink.forEach((v, i) => {
      const bx = 70 + i * 76;
      const h = (barH * v) / top;
      const by = 560 - h;
      const g = ctx.createLinearGradient(0, by, 0, 560);
      g.addColorStop(0, '#e8a33c');
      g.addColorStop(1, '#a0522d');
      ctx.fillStyle = g;
      ctx.fillRect(bx, by, 46, h);
      ctx.strokeStyle = INK;
      ctx.lineWidth = 1.5;
      ctx.strokeRect(bx, by, 46, h);
      ctx.fillStyle = INK;
      ctx.textAlign = 'center';
      ctx.font = '700 11px Georgia, serif';
      ctx.fillText(v ? fmt(v) : '-', bx + 23, by - 6);
      ctx.font = '800 11px Georgia, serif';
      ctx.fillText(`LINK ${i + 1}`, bx + 23, 578);
      ctx.textAlign = 'left';
    });
  }
  ctx.fillStyle = 'rgba(122,58,26,0.12)';
  ctx.fillRect(46, 600, 570, 100);
  ctx.fillStyle = '#7a3a1a';
  ctx.font = '900 26px Georgia, serif';
  ctx.fillText(`THE DAY WAS WORTH ${fmt(day.worth)} coins`, 56, 634);
  ctx.fillStyle = INK;
  ctx.font = '700 14px Georgia, serif';
  const best = [...day.log].sort((a, b) => b.value - a.value)[0];
  ctx.fillText(`Food chain climbed: ${day.chainBest} of 7 links · quests done today: ${day.questsDone.length}`, 56, 660);
  ctx.fillText(best ? `Best: ${best.name} ${best.len} cm (${GRADES[best.grade].name}) = ${fmt(best.value)} coins` : 'Best: -', 56, 682);
  ctx.fillText(`Purse: ${fmt(profile.coins)} coins`, 56, 704);

  // Shop.
  ctx.fillStyle = '#7a3a1a';
  ctx.font = '900 28px Georgia, serif';
  ctx.fillText('HARBOR SHOP', 676, 94);
  ctx.fillStyle = INK;
  ctx.font = '700 14px Georgia, serif';
  ctx.fillText(`Purse ${fmt(profile.coins)} coins · click or arrows + Enter to buy · SPACE: Day ${day.number + 1}`, 676, 118);
  ctx.font = '800 13px Georgia, serif';
  ctx.fillText('RODS (depth · line strength)', 676, 146);
  RODS.forEach((rod, i) => {
    const y = 162 + i * 22;
    const owned = profile.rodsOwned.includes(i);
    const sel = cursor === i;
    if (sel) {
      ctx.fillStyle = 'rgba(192,57,43,0.18)';
      ctx.fillRect(670, y - 14, 280, 20);
    }
    ctx.fillStyle = profile.rod === i ? '#1d6b3a' : INK;
    ctx.font = `${profile.rod === i ? 800 : 600} 13px Georgia, serif`;
    ctx.fillText(`${rod.name} · ${rod.depth} m · ${Math.round(rod.strength * 100)}`, 676, y);
    ctx.textAlign = 'right';
    ctx.fillText(profile.rod === i ? 'IN HAND' : owned ? 'owned' : `${fmt(rod.price)}`, 946, y);
    ctx.textAlign = 'left';
    if (hits) hits.push({ x: 670, y: y - 14, w: 280, h: 20, action: `shop:${i}` });
  });
  ctx.font = '800 13px Georgia, serif';
  ctx.fillStyle = INK;
  ctx.fillText('BAITS (link fed · pack)', 966, 146);
  BAITS.forEach((b, i) => {
    if (i === 0) return;
    const y = 162 + (i - 1) * 22;
    const sel = cursor === 12 + i;
    if (sel) {
      ctx.fillStyle = 'rgba(192,57,43,0.18)';
      ctx.fillRect(960, y - 14, 276, 20);
    }
    ctx.fillStyle = INK;
    ctx.font = '600 12px Georgia, serif';
    const have = profile.shopBaits[i] ?? 0;
    ctx.fillText(`${b.name} · L${b.tier + 1} · x${b.pack}${have ? ` (${have})` : ''}`, 966, y);
    ctx.textAlign = 'right';
    ctx.fillText(fmt(b.price), 1230, y);
    ctx.textAlign = 'left';
    if (hits) hits.push({ x: 960, y: y - 14, w: 276, h: 20, action: `shop:${12 + i}` });
  });
  ctx.fillStyle = '#7a3a1a';
  ctx.font = '900 18px Georgia, serif';
  ctx.textAlign = 'center';
  ctx.globalAlpha = 0.6 + 0.4 * Math.sin(time * 4);
  ctx.fillText(`SPACE: sail out on Day ${day.number + 1}`, 810, 694);
  ctx.globalAlpha = 1;
  if (hits) hits.push({ x: 650, y: 672, w: 320, h: 32, action: 'nextday' });
  ctx.textAlign = 'left';
}

export function drawCodex(ctx, profile, time) {
  paper(ctx, 20, 48, 1240, 668);
  ctx.textAlign = 'center';
  ctx.fillStyle = '#7a3a1a';
  ctx.font = '900 26px Georgia, serif';
  const found = Object.keys(profile.codex).length;
  const forms = Object.values(profile.codex).reduce((s, g) => s + g + 1, 0);
  ctx.fillText(`CODEX · ${found} / ${SPECIES.length} SPECIES · ${forms} / ${SPECIES.length * GRADES.length} FORMS · ${profile.bosses.length} / 9 BOSSES`, 640, 82);
  // One column per spot (pier on the left, 1,000 m on the right), its 8 species down the column.
  const cw = 76;
  const ch = 66;
  const x0 = 32;
  const y0 = 128;
  ctx.font = '800 11px Georgia, serif';
  SPOTS.forEach((spot, c) => {
    const x = x0 + c * cw;
    ctx.fillStyle = c % 2 ? 'rgba(58,36,20,0.06)' : 'rgba(58,36,20,0.0)';
    ctx.fillRect(x, y0 - 30, cw, ch * 8 + 30);
    ctx.fillStyle = '#7a3a1a';
    ctx.textAlign = 'center';
    ctx.font = '900 13px Georgia, serif';
    ctx.fillText(`${c + 1}`, x + cw / 2, y0 - 16);
    ctx.font = '700 9px Georgia, serif';
    ctx.fillText(`${spot.floor} m`, x + cw / 2, y0 - 4);
  });
  SPECIES.forEach((s, i) => {
    const x = x0 + s.spot * cw;
    const y = y0 + (s.id % 8) * ch;
    const known = profile.codex[s.id] !== undefined;
    ctx.fillStyle = known ? 'rgba(255,255,255,0.4)' : 'rgba(58,36,20,0.07)';
    roundRect(ctx, x + 3, y + 3, cw - 6, ch - 6, 6);
    ctx.fill();
    if (known) drawFish(ctx, s, x + cw / 2, y + 26, s.family === 'eel' ? 64 : 54, 1, time * 2 + i, { glow: s.colors.glow ? 0.4 : 0 });
    else {
      ctx.globalAlpha = 0.22;
      drawFish(ctx, { ...s, colors: { body: '#3a2414', back: '#3a2414', belly: '#3a2414', fin: '#3a2414', glow: null }, pattern: 'plain' }, x + cw / 2, y + 26, 50, 1, 0, {});
      ctx.globalAlpha = 1;
    }
    ctx.textAlign = 'center';
    ctx.fillStyle = INK;
    ctx.font = '700 8.5px Georgia, serif';
    ctx.fillText(known ? s.name : '? ? ?', x + cw / 2, y + 52, cw - 8);
    ctx.font = '600 8px Georgia, serif';
    ctx.fillText(known ? `${GRADES[profile.codex[s.id]].name} · L${s.tier}` : `link ${s.tier}`, x + cw / 2, y + 61, cw - 8);
  });
  ctx.textAlign = 'center';
  ctx.fillStyle = INK;
  ctx.font = '700 13px Georgia, serif';
  ctx.fillText('Columns: the 16 spots from the pier to 1,000 m · each species comes in 6 grades: Fry, Small, Common, Large, Trophy, Record · C or Esc: back', 640, 700);
}

export { W, H, SEA_BOTTOM_Y, PAPER };
