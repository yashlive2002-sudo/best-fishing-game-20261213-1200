// The decision panels, all kept out of the water on a wooden sidebar: the fight gauge (tension %,
// the fish's stamina, what it is doing and how to answer) or, between fights, the hour and who is
// feeding; the bait bucket (three numbered choices, each with the depth its prey swims at, their
// size, the snap risk and the worth); the quests. Also the bite cue and the catch card.
import { SURFACE_Y, SEA_BOTTOM_Y, PANEL_X, W } from './view.js';
import { SPOTS, periodAt, PERIOD_NAMES } from '../data/spots.js';
import { forecastBait, spotFish } from '../game/foodchain.js';
import { currentRod } from '../game/profile.js';
import { activeQuests } from '../game/day.js';
import { questProgress } from '../data/quests.js';
import { drawFish, fishPixels } from './fishArt.js';
import { roundRect, GOLD, CREAM } from './hud.js';
import { SPECIES } from '../data/species.js';

const fmt = (n) => Math.round(n).toLocaleString('en-US');
const RED = '#ff6a50';
const GREEN = '#8fe36c';
const TOP = 88;
const SIDE_W = W - PANEL_X - 8;

function riskColor(risk) {
  return risk > 0.6 ? RED : risk > 0.35 ? '#ffb347' : GREEN;
}

function sidebarFrame(ctx) {
  const g = ctx.createLinearGradient(PANEL_X, 0, W, 0);
  g.addColorStop(0, '#3a2416');
  g.addColorStop(1, '#2a180e');
  ctx.fillStyle = g;
  roundRect(ctx, PANEL_X, TOP, SIDE_W, SEA_BOTTOM_Y - TOP - 6, 12);
  ctx.fill();
  ctx.strokeStyle = '#c98a3e';
  ctx.lineWidth = 2;
  ctx.stroke();
  // Plank lines.
  ctx.strokeStyle = 'rgba(0,0,0,0.25)';
  ctx.lineWidth = 1;
  for (let y = TOP + 60; y < SEA_BOTTOM_Y - 20; y += 92) {
    ctx.beginPath();
    ctx.moveTo(PANEL_X + 4, y);
    ctx.lineTo(W - 12, y);
    ctx.stroke();
  }
}

const MODE_TEXT = {
  run: (dir) => [`RUNS ${dir < 0 ? 'LEFT ←' : 'RIGHT →'}`, `lean ${dir < 0 ? 'RIGHT [D]' : 'LEFT [A]'}`],
  shake: () => ['HEAD-SHAKE', 'ease off'],
  tired: () => ['TIRED', 'REEL NOW x2'],
};

/** The fight gauge: tension %, stamina, the fish's move and the answer to it. */
function drawFightCard(ctx, fight) {
  const x = PANEL_X + 10;
  const y = TOP + 8;
  const w = SIDE_W - 20;
  ctx.fillStyle = fight.tension > 1 ? 'rgba(255,90,60,0.25)' : 'rgba(255,241,214,0.07)';
  roundRect(ctx, x, y, w, 150, 9);
  ctx.fill();
  ctx.strokeStyle = fight.tension > 1 ? RED : GOLD;
  ctx.lineWidth = 2;
  ctx.stroke();
  const s = fight.species;
  ctx.textAlign = 'left';
  ctx.fillStyle = GOLD;
  ctx.font = '900 15px Georgia, serif';
  ctx.fillText(`${s.boss ? 'BOSS ' : ''}${s.name.toUpperCase()}`, x + 8, y + 19, w - 16);
  ctx.fillStyle = CREAM;
  ctx.font = '700 12px Georgia, serif';
  ctx.fillText(`ON THE LINE · ~${Math.round(fight.len)} cm · LINK ${s.tier}`, x + 8, y + 35);
  const bx = x + 8;
  const bw = w - 16;
  const by = y + 43;
  ctx.fillStyle = 'rgba(255,255,255,0.12)';
  ctx.fillRect(bx, by, bw, 20);
  ctx.fillStyle = 'rgba(143,227,108,0.35)';
  ctx.fillRect(bx + (bw * 0.3) / 1.2, by, (bw * 0.6) / 1.2, 20);
  ctx.fillStyle = 'rgba(255,106,80,0.4)';
  ctx.fillRect(bx + bw / 1.2, by, (bw * 0.2) / 1.2, 20);
  ctx.fillStyle = fight.tension > 1 ? RED : fight.tension > 0.9 ? '#ffb347' : fight.tension < 0.12 ? '#9ab' : GREEN;
  ctx.fillRect(bx, by + 5, (bw * Math.min(1.2, fight.tension)) / 1.2, 10);
  ctx.fillStyle = CREAM;
  ctx.font = '900 20px Georgia, serif';
  ctx.fillText(`TENSION ${Math.round(fight.tension * 100)}%`, bx, by + 40);
  ctx.textAlign = 'right';
  ctx.font = '800 11px Georgia, serif';
  ctx.fillStyle = fight.danger > 0 ? RED : 'rgba(255,241,214,0.75)';
  ctx.fillText(fight.danger > 0 ? `SNAP IN ${Math.max(0, 0.45 - fight.danger).toFixed(1)}s` : 'snaps >100%', bx + bw, by + 38);
  ctx.textAlign = 'left';
  ctx.fillStyle = 'rgba(255,255,255,0.12)';
  ctx.fillRect(bx, by + 47, bw, 8);
  ctx.fillStyle = '#6ec6ff';
  ctx.fillRect(bx, by + 47, bw * Math.max(0, fight.stamina), 8);
  ctx.fillStyle = CREAM;
  ctx.font = '700 11px Georgia, serif';
  ctx.fillText(`FISH STAMINA ${Math.round(Math.max(0, fight.stamina) * 100)}%`, bx, by + 69);
  if (fight.upcoming) {
    ctx.textAlign = 'right';
    ctx.font = 'italic 600 11px Georgia, serif';
    ctx.fillText(`next: ${MODE_TEXT[fight.upcoming.mode](fight.upcoming.dir)[0].toLowerCase()}`, bx + bw, by + 69);
    ctx.textAlign = 'left';
  }
  const [what, answer] = MODE_TEXT[fight.mode](fight.runDir);
  ctx.fillStyle = fight.mode === 'tired' ? GREEN : fight.mode === 'shake' ? '#ffb347' : GOLD;
  ctx.font = '900 15px Georgia, serif';
  ctx.fillText(what, bx, by + 93);
  ctx.textAlign = 'right';
  ctx.fillStyle = CREAM;
  ctx.font = '800 13px Georgia, serif';
  ctx.fillText(answer, bx + bw, by + 93);
  ctx.textAlign = 'left';
}

/** Between fights: the hour, who feeds at it here, and the rod's reach. */
function drawConditionsCard(ctx, profile, day, depth) {
  const x = PANEL_X + 10;
  const y = TOP + 8;
  const w = SIDE_W - 20;
  ctx.fillStyle = 'rgba(255,241,214,0.07)';
  roundRect(ctx, x, y, w, 150, 9);
  ctx.fill();
  const period = periodAt(day.clock);
  const fish = spotFish(day.spot);
  const feeding = fish.filter((f) => f.periods & period);
  const rod = currentRod(profile);
  ctx.textAlign = 'left';
  ctx.fillStyle = GOLD;
  ctx.font = '900 15px Georgia, serif';
  ctx.fillText(`${PERIOD_NAMES[period].toUpperCase()} AT ${SPOTS[day.spot].name.toUpperCase()}`, x + 8, y + 19, w - 16);
  ctx.fillStyle = CREAM;
  ctx.font = '700 12px Georgia, serif';
  ctx.fillText(`${feeding.length} of ${fish.length} kinds feeding now`, x + 8, y + 37);
  feeding.slice(0, 6).forEach((f, i) => drawFish(ctx, f, x + 26 + (i % 3) * 78, y + 58 + Math.floor(i / 3) * 26, 34, 1, i, {}));
  ctx.fillText(`Rod ${rod.name}: line to ${rod.depth} m`, x + 8, y + 118);
  ctx.fillText(`Hook at ${Math.round(depth)} m · floor ${SPOTS[day.spot].floor} m`, x + 8, y + 136);
}

/** The whole sidebar. `fight` is the fight in progress, if any. */
export function drawSidebar(ctx, profile, day, choices, offset, selected, fight, depth, hits) {
  sidebarFrame(ctx);
  if (fight) drawFightCard(ctx, fight);
  else drawConditionsCard(ctx, profile, day, depth);
  const x = PANEL_X;
  const y0 = TOP + 166;
  ctx.textAlign = 'left';
  ctx.fillStyle = GOLD;
  ctx.font = '900 15px Georgia, serif';
  ctx.fillText('NEXT BAIT · press 1 2 3', x + 12, y0 + 12);
  ctx.fillStyle = 'rgba(255,241,214,0.75)';
  ctx.font = '600 11px Georgia, serif';
  ctx.fillText(`bucket ${profile.bucket.length}/5 live · Tab: more (${choices.length})`, x + 12, y0 + 27);
  const rod = currentRod(profile);
  const period = periodAt(day.clock);
  for (let i = 0; i < 3; i += 1) {
    const bait = choices[offset + i];
    const cy = y0 + 34 + i * 108;
    const cw = SIDE_W - 20;
    const isSel = bait && bait === selected;
    ctx.fillStyle = isSel ? 'rgba(255,211,107,0.2)' : 'rgba(255,241,214,0.06)';
    roundRect(ctx, x + 10, cy, cw, 102, 9);
    ctx.fill();
    ctx.strokeStyle = isSel ? GOLD : 'rgba(255,241,214,0.2)';
    ctx.lineWidth = isSel ? 2.5 : 1;
    ctx.stroke();
    if (hits) hits.push({ x: x + 10, y: cy, w: cw, h: 102, action: `bait:${offset + i}` });
    if (!bait) continue;
    ctx.fillStyle = isSel ? GOLD : CREAM;
    ctx.font = '900 18px Georgia, serif';
    ctx.fillText(`${i + 1}`, x + 18, cy + 21);
    if (bait.live && SPECIES[bait.speciesId]) drawFish(ctx, SPECIES[bait.speciesId], x + 52, cy + 15, 36, 1, 0, {});
    ctx.font = '800 14px Georgia, serif';
    ctx.fillStyle = CREAM;
    const name = bait.live ? `${bait.name.replace('Live ', '')} ${bait.length}cm` : `${bait.name}${bait.count && bait.count < 90 ? ` x${bait.count}` : ''}`;
    ctx.fillText(name, x + (bait.live ? 74 : 34), cy + 20, cw - (bait.live ? 70 : 30));
    const f = forecastBait(bait, day.spot, period, rod);
    ctx.fillStyle = bait.live ? GOLD : 'rgba(255,241,214,0.8)';
    ctx.font = '800 12px Georgia, serif';
    ctx.fillText(`${bait.live ? 'LIVE BAIT' : 'SHOP BAIT'} · feeds LINK ${f.link}`, x + 18, cy + 37);
    ctx.font = '800 13.5px Georgia, serif';
    if (f.prey === 0) {
      ctx.fillStyle = '#ffb38a';
      ctx.fillText('No takers at this spot', x + 18, cy + 57);
      ctx.fillStyle = CREAM;
      ctx.fillText(f.suggest !== null ? `→ sail to ${SPOTS[f.suggest].name} [M]` : 'Too big for any fish', x + 18, cy + 75);
      continue;
    }
    ctx.fillStyle = CREAM;
    ctx.fillText(`REACH  ${f.depthMin}–${f.depthMax} m`, x + 18, cy + 55);
    ctx.fillText(`PREY  ${f.sizeMin}–${f.sizeMax} cm · ${f.active}/${f.prey} feed`, x + 18, cy + 72, cw - 16);
    ctx.fillStyle = riskColor(f.risk);
    ctx.font = '900 14px Georgia, serif';
    ctx.fillText(`SNAP ${Math.round(f.risk * 100)}%`, x + 18, cy + 91);
    ctx.fillStyle = GOLD;
    ctx.textAlign = 'right';
    ctx.font = '800 13px Georgia, serif';
    ctx.fillText(f.boss ? `BOSS ${f.boss.name}` : `~${fmt(f.worth)} coins`, x + cw + 4, cy + 91);
    ctx.textAlign = 'left';
  }
  const qy = y0 + 34 + 3 * 108 + 14;
  ctx.fillStyle = GOLD;
  ctx.font = '900 12px Georgia, serif';
  ctx.fillText(`QUESTS ${profile.questsDone.length} / 40`, x + 12, qy);
  ctx.font = '600 11px Georgia, serif';
  activeQuests(profile).slice(0, 2).forEach((q, i) => {
    const [done, need] = questProgress(q, profile, day);
    ctx.fillStyle = CREAM;
    ctx.fillText(`• ${q.text} (${Math.min(done, need)}/${need})`, x + 12, qy + 16 + i * 15, SIDE_W - 24);
  });
}

/**
 * The stakes of the fight, in the sky: what landing this fish is worth, which link it fills, and
 * what it will catch next as live bait at this spot.
 */
export function drawStakes(ctx, fight, spotIndex) {
  const s = fight.species;
  const worth = Math.round((s.value * Math.pow(fight.len / s.avgLen, 1.5)) / 5) * 5;
  const next = spotFish(spotIndex).filter((f) => f.tier === s.tier + 1);
  const boss = next.find((f) => f.boss);
  const x = 588;
  const y = 146;
  ctx.fillStyle = 'rgba(30,18,12,0.85)';
  roundRect(ctx, x, y, 408, 62, 10);
  ctx.fill();
  ctx.strokeStyle = GREEN;
  ctx.lineWidth = 2;
  ctx.stroke();
  ctx.textAlign = 'left';
  ctx.fillStyle = GREEN;
  ctx.font = '900 18px Georgia, serif';
  ctx.fillText(`LAND IT = +${fmt(worth)} coins · LINK ${s.tier} of 7`, x + 12, y + 24, 384);
  ctx.fillStyle = CREAM;
  ctx.font = '700 13px Georgia, serif';
  const then = s.tier >= 7 ? 'the top of the chain: nothing eats it'
    : boss ? `→ then live bait for ${next.length} link-${s.tier + 1} fish here, BOSS ${boss.name} too`
      : next.length ? `→ then live bait for ${next.length} link-${s.tier + 1} fish here` : `→ then live bait for link-${s.tier + 1} fish deeper down`;
  ctx.fillText(then, x + 12, y + 44, 384);
}

/** "BITE!" over the hook, with the window draining. */
export function drawBiteCue(ctx, hook, remaining) {
  ctx.save();
  ctx.textAlign = 'center';
  ctx.font = '900 34px Georgia, serif';
  ctx.lineWidth = 6;
  ctx.strokeStyle = '#2a1a14';
  ctx.fillStyle = GOLD;
  const y = Math.max(SURFACE_Y + 40, hook.y - 60);
  ctx.strokeText('BITE!  SPACE', hook.x, y);
  ctx.fillText('BITE!  SPACE', hook.x, y);
  ctx.fillStyle = 'rgba(255,255,255,0.25)';
  ctx.fillRect(hook.x - 80, y + 10, 160, 6);
  ctx.fillStyle = GOLD;
  ctx.fillRect(hook.x - 80, y + 10, 160 * remaining, 6);
  ctx.restore();
}

/** The catch card: the fish held up, its value and its link, and the bait it becomes. */
export function drawCatchCard(ctx, landed, time) {
  const { entry, species, gradeName } = landed;
  const x = 150;
  const y = 270;
  const w = 720;
  const h = 300;
  const pop = Math.min(1, time);
  ctx.fillStyle = 'rgba(40,24,14,0.92)';
  roundRect(ctx, x, y, w, h, 16);
  ctx.fill();
  ctx.strokeStyle = GOLD;
  ctx.lineWidth = 3;
  ctx.stroke();
  const glow = ctx.createRadialGradient(x + w / 2, y + 150, 10, x + w / 2, y + 150, 300);
  glow.addColorStop(0, 'rgba(255,200,110,0.35)');
  glow.addColorStop(1, 'rgba(255,200,110,0)');
  ctx.fillStyle = glow;
  ctx.fillRect(x, y, w, h);
  // Rays behind the fish, inside the card.
  ctx.save();
  roundRect(ctx, x, y, w, h, 16);
  ctx.clip();
  ctx.translate(x + w / 2, y + 150);
  ctx.rotate(time * 0.3);
  ctx.fillStyle = 'rgba(255,220,140,0.12)';
  for (let i = 0; i < 12; i += 1) {
    ctx.rotate(Math.PI / 6);
    ctx.beginPath();
    ctx.moveTo(0, 0);
    ctx.lineTo(260, -26);
    ctx.lineTo(260, 26);
    ctx.fill();
  }
  ctx.restore();
  const flop = Math.sin(time * 9) * 0.12 * Math.max(0, 1 - time / 2.5);
  const L = Math.min(330, fishPixels(entry.len, true) * 0.85) * (0.8 + 0.2 * pop);
  drawFish(ctx, species, x + w / 2, y + 150, L, 1, time * 3, { glow: 1, tilt: flop, mouth: 0.6 });
  // The measuring tape under the fish.
  const tx = x + w / 2 - L / 2;
  const ty = y + 222;
  ctx.fillStyle = '#f2d27a';
  ctx.fillRect(tx, ty, L, 14);
  ctx.strokeStyle = '#2a1a14';
  ctx.lineWidth = 1.5;
  ctx.strokeRect(tx, ty, L, 14);
  for (let i = 0; i <= 10; i += 1) {
    ctx.beginPath();
    ctx.moveTo(tx + (L * i) / 10, ty);
    ctx.lineTo(tx + (L * i) / 10, ty + (i % 5 === 0 ? 10 : 5));
    ctx.stroke();
  }
  ctx.fillStyle = '#2a1a14';
  ctx.font = '900 12px Georgia, serif';
  ctx.textAlign = 'right';
  ctx.fillText(`${entry.len} cm`, tx + L - 4, ty + 12);
  ctx.textAlign = 'center';
  ctx.fillStyle = GOLD;
  ctx.font = '900 26px Georgia, serif';
  ctx.fillText(`${species.name.toUpperCase()} ${entry.len} cm = +${fmt(entry.value)} coins · LINK ${entry.link}`, x + w / 2, y + 40, w - 30);
  ctx.fillStyle = CREAM;
  ctx.font = '700 15px Georgia, serif';
  ctx.fillText(`${gradeName} grade · hooked at ${entry.depth} m on ${entry.bait}${entry.isNew ? ' · NEW SPECIES!' : ''}`, x + w / 2, y + 66);
  ctx.fillStyle = GOLD;
  ctx.font = '800 16px Georgia, serif';
  ctx.fillText(entry.link < 7 ? `→ Into the bait bucket: now it hunts LINK ${entry.link + 1} fish` : '→ The top of the chain. The sea is yours.', x + w / 2, y + h - 38);
  ctx.fillStyle = 'rgba(255,241,214,0.75)';
  ctx.font = '600 13px Georgia, serif';
  ctx.fillText('SPACE / click to fish on', x + w / 2, y + h - 14);
}

/** What to do next, at the foot of the sidebar (never over the water): up to two short lines. */
export function drawHint(ctx, lines) {
  const x = PANEL_X + 12;
  const y = SEA_BOTTOM_Y - 34;
  ctx.fillStyle = 'rgba(255,211,107,0.14)';
  roundRect(ctx, PANEL_X + 8, y - 15, SIDE_W - 16, 38, 7);
  ctx.fill();
  ctx.textAlign = 'left';
  ctx.fillStyle = CREAM;
  ctx.font = '800 12px Georgia, serif';
  lines.slice(0, 2).forEach((text, i) => ctx.fillText(text, x, y + i * 16, SIDE_W - 24));
}
