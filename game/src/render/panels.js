// The decision panels: the bait bucket (three numbered choices, each with the depth its prey
// swims at, their size, the snap risk and the worth), the fight gauge in the sky (tension %,
// the fish's stamina, what it is doing and how to answer), the bite cue and the catch card.
import { SURFACE_Y, SEA_BOTTOM_Y, PANEL_X, W } from './view.js';
import { SPOTS, periodAt } from '../data/spots.js';
import { forecastBait } from '../game/foodchain.js';
import { currentRod } from '../game/profile.js';
import { activeQuests } from '../game/day.js';
import { questProgress } from '../data/quests.js';
import { drawFish, fishPixels } from './fishArt.js';
import { roundRect, GOLD, CREAM } from './hud.js';
import { SPECIES } from '../data/species.js';

const fmt = (n) => Math.round(n).toLocaleString('en-US');
const RED = '#ff6a50';
const GREEN = '#8fe36c';

function riskColor(risk) {
  return risk > 0.6 ? RED : risk > 0.35 ? '#ffb347' : GREEN;
}

/** The bait bucket: up to 3 choices from `choices` starting at `offset`; `selected` is on the hook. */
export function drawBaitPanel(ctx, profile, day, choices, offset, selected, onHook, hits) {
  const x = PANEL_X;
  const y0 = SURFACE_Y + 8;
  ctx.fillStyle = 'rgba(32,20,14,0.86)';
  roundRect(ctx, x, y0, W - x - 8, SEA_BOTTOM_Y - y0 - 6, 12);
  ctx.fill();
  ctx.strokeStyle = 'rgba(255,211,107,0.5)';
  ctx.lineWidth = 1.5;
  ctx.stroke();
  ctx.textAlign = 'left';
  ctx.fillStyle = GOLD;
  ctx.font = '900 15px Georgia, serif';
  ctx.fillText(onHook ? 'ON THE HOOK NOW' : 'NEXT BAIT · press 1 2 3', x + 12, y0 + 22);
  ctx.fillStyle = 'rgba(255,241,214,0.75)';
  ctx.font = '600 11px Georgia, serif';
  ctx.fillText(`Bucket: ${profile.bucket.length} live · Tab: more (${choices.length})`, x + 12, y0 + 38);
  const rod = currentRod(profile);
  const period = periodAt(day.clock);
  for (let i = 0; i < 3; i += 1) {
    const bait = choices[offset + i];
    const cy = y0 + 48 + i * 120;
    const cw = W - x - 24;
    const isSel = bait && bait === selected;
    ctx.fillStyle = isSel ? 'rgba(255,211,107,0.2)' : 'rgba(255,241,214,0.06)';
    roundRect(ctx, x + 8, cy, cw, 112, 9);
    ctx.fill();
    ctx.strokeStyle = isSel ? GOLD : 'rgba(255,241,214,0.2)';
    ctx.lineWidth = isSel ? 2.5 : 1;
    ctx.stroke();
    if (hits) hits.push({ x: x + 8, y: cy, w: cw, h: 112, action: `bait:${offset + i}` });
    if (!bait) continue;
    ctx.fillStyle = isSel ? GOLD : CREAM;
    ctx.font = '900 18px Georgia, serif';
    ctx.fillText(`${i + 1}`, x + 16, cy + 22);
    if (bait.live && SPECIES[bait.speciesId]) {
      drawFish(ctx, SPECIES[bait.speciesId], x + 52, cy + 17, 38, 1, 0, {});
    }
    ctx.font = '800 13px Georgia, serif';
    ctx.fillStyle = CREAM;
    const name = bait.live ? `${bait.name.replace('Live ', '')} ${bait.length}cm` : `${bait.name}${bait.count && bait.count < 90 ? ` x${bait.count}` : ''}`;
    ctx.fillText(name.length > 22 ? `${name.slice(0, 21)}.` : name, x + (bait.live ? 76 : 34), cy + 22);
    const f = forecastBait(bait, day.spot, period, rod);
    ctx.fillStyle = bait.live ? GOLD : 'rgba(255,241,214,0.8)';
    ctx.font = '800 11px Georgia, serif';
    ctx.fillText(`${bait.live ? 'LIVE BAIT' : 'SHOP BAIT'} · feeds LINK ${f.link}`, x + 16, cy + 40);
    ctx.font = '700 12px Georgia, serif';
    if (f.prey === 0) {
      ctx.fillStyle = '#ffb38a';
      ctx.fillText('No takers at this spot', x + 16, cy + 60);
      ctx.fillStyle = CREAM;
      ctx.fillText(f.suggest !== null ? `→ sail to ${SPOTS[f.suggest].name}` : 'Too big for any fish', x + 16, cy + 78);
      continue;
    }
    ctx.fillStyle = CREAM;
    ctx.fillText(`REACH  ${f.depthMin}–${f.depthMax} m`, x + 16, cy + 60);
    ctx.fillText(`PREY   ${f.sizeMin}–${f.sizeMax} cm · ${f.active}/${f.prey} feeding`, x + 16, cy + 77);
    ctx.fillStyle = riskColor(f.risk);
    ctx.fillText(`SNAP RISK ${Math.round(f.risk * 100)}%`, x + 16, cy + 95);
    ctx.fillStyle = GOLD;
    ctx.textAlign = 'right';
    ctx.fillText(f.boss ? `BOSS: ${f.boss.name}` : `~${fmt(f.worth)} coins`, x + cw + 2, cy + 95);
    ctx.textAlign = 'left';
  }
  // Quests.
  const qy = y0 + 48 + 3 * 120 + 4;
  ctx.fillStyle = GOLD;
  ctx.font = '900 12px Georgia, serif';
  ctx.fillText(`QUESTS ${profile.questsDone.length} / 40`, x + 12, qy);
  ctx.font = '600 11px Georgia, serif';
  activeQuests(profile).slice(0, 2).forEach((q, i) => {
    const [done, need] = questProgress(q, profile, day);
    ctx.fillStyle = CREAM;
    const text = `${q.text} (${Math.min(done, need)}/${need})`;
    ctx.fillText(text.length > 40 ? `${text.slice(0, 39)}.` : text, x + 12, qy + 16 + i * 15);
  });
}

const MODE_TEXT = {
  run: (dir) => [`RUNS ${dir < 0 ? 'LEFT ←' : 'RIGHT →'}`, `lean ${dir < 0 ? 'RIGHT [D]' : 'LEFT [A]'} against it`],
  shake: () => ['HEAD-SHAKE', 'ease off the reel'],
  tired: () => ['TIRED', 'REEL NOW for double'],
};

/** The fight gauge in the sky: tension %, stamina, the fish's move and the answer to it. */
export function drawFightPanel(ctx, fight, rod) {
  const x = 610;
  const y = 92;
  const w = 384;
  const h = 150;
  ctx.fillStyle = 'rgba(32,20,14,0.86)';
  roundRect(ctx, x, y, w, h, 12);
  ctx.fill();
  ctx.strokeStyle = fight.tension > 1 ? RED : 'rgba(255,211,107,0.6)';
  ctx.lineWidth = 2;
  ctx.stroke();
  ctx.textAlign = 'left';
  ctx.fillStyle = GOLD;
  ctx.font = '900 15px Georgia, serif';
  const s = fight.species;
  ctx.fillText(`${s.boss ? 'BOSS · ' : ''}${s.name.toUpperCase()} · ~${Math.round(fight.len)} cm · LINK ${s.tier}`, x + 12, y + 22);
  // Tension bar with its green band.
  const bx = x + 12;
  const by = y + 34;
  const bw = w - 24;
  ctx.fillStyle = 'rgba(255,255,255,0.12)';
  ctx.fillRect(bx, by, bw, 22);
  ctx.fillStyle = 'rgba(143,227,108,0.35)';
  ctx.fillRect(bx + bw * 0.3 / 1.2, by, bw * 0.6 / 1.2, 22);
  ctx.fillStyle = 'rgba(255,106,80,0.35)';
  ctx.fillRect(bx + bw / 1.2, by, bw * 0.2 / 1.2, 22);
  const t = Math.min(1.2, fight.tension);
  ctx.fillStyle = fight.tension > 1 ? RED : fight.tension > 0.9 ? '#ffb347' : fight.tension < 0.12 ? '#9ab' : GREEN;
  ctx.fillRect(bx, by + 5, (bw * t) / 1.2, 12);
  ctx.fillStyle = CREAM;
  ctx.font = '900 16px Georgia, serif';
  ctx.fillText(`TENSION ${Math.round(fight.tension * 100)}%`, bx, by + 42);
  ctx.textAlign = 'right';
  ctx.fillStyle = fight.danger > 0 ? RED : CREAM;
  ctx.fillText(fight.danger > 0 ? `SNAPS IN ${Math.max(0, 0.45 - fight.danger).toFixed(1)} s` : 'SNAPS OVER 100%', bx + bw, by + 42);
  // Stamina.
  ctx.textAlign = 'left';
  ctx.fillStyle = 'rgba(255,255,255,0.12)';
  ctx.fillRect(bx, by + 52, bw, 10);
  ctx.fillStyle = '#6ec6ff';
  ctx.fillRect(bx, by + 52, bw * Math.max(0, fight.stamina), 10);
  ctx.fillStyle = CREAM;
  ctx.font = '700 12px Georgia, serif';
  ctx.fillText(`FISH STAMINA ${Math.round(Math.max(0, fight.stamina) * 100)}%`, bx, by + 78);
  const [what, answer] = MODE_TEXT[fight.mode](fight.runDir);
  ctx.fillStyle = fight.mode === 'tired' ? GREEN : fight.mode === 'shake' ? '#ffb347' : GOLD;
  ctx.font = '900 16px Georgia, serif';
  ctx.fillText(what, bx, by + 102);
  ctx.fillStyle = CREAM;
  ctx.font = '700 13px Georgia, serif';
  ctx.fillText(answer, bx + 140, by + 102);
  if (fight.upcoming) {
    ctx.textAlign = 'right';
    ctx.fillStyle = 'rgba(255,241,214,0.7)';
    ctx.font = 'italic 600 11px Georgia, serif';
    ctx.fillText(`next: ${MODE_TEXT[fight.upcoming.mode](fight.upcoming.dir)[0].toLowerCase()}`, bx + bw, by + 78);
  }
  ctx.textAlign = 'left';
}

/** "BITE!" over the hook, with the window draining. */
export function drawBiteCue(ctx, hook, remaining) {
  ctx.save();
  ctx.textAlign = 'center';
  ctx.font = '900 34px Georgia, serif';
  ctx.lineWidth = 6;
  ctx.strokeStyle = '#2a1a14';
  ctx.fillStyle = GOLD;
  const y = hook.y - 60;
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
  drawFish(ctx, species, x + w / 2, y + 150, fishPixels(entry.len, true) * 0.95, 1, time * 3, { glow: 1 });
  ctx.textAlign = 'center';
  ctx.fillStyle = GOLD;
  ctx.font = '900 26px Georgia, serif';
  ctx.fillText(`${species.name.toUpperCase()} ${entry.len} cm = +${fmt(entry.value)} coins · LINK ${entry.link}`, x + w / 2, y + 40);
  ctx.fillStyle = CREAM;
  ctx.font = '700 15px Georgia, serif';
  ctx.fillText(`${gradeName} grade · hooked at ${entry.depth} m on ${entry.bait}${entry.isNew ? ' · NEW SPECIES!' : ''}`, x + w / 2, y + 66);
  ctx.fillStyle = GOLD;
  ctx.font = '800 16px Georgia, serif';
  ctx.fillText(entry.link < 7 ? `→ Into the bait bucket: now feeds LINK ${entry.link + 1} fish` : '→ The top of the chain. The sea is yours.', x + w / 2, y + h - 38);
  ctx.fillStyle = 'rgba(255,241,214,0.75)';
  ctx.font = '600 13px Georgia, serif';
  ctx.fillText('SPACE / click to fish on', x + w / 2, y + h - 14);
}

/** A one-line hint under the boat for what to do next. */
export function drawHint(ctx, text) {
  ctx.textAlign = 'center';
  ctx.font = '800 15px Georgia, serif';
  ctx.lineWidth = 4;
  ctx.strokeStyle = 'rgba(30,18,12,0.85)';
  ctx.strokeText(text, 520, SEA_BOTTOM_Y - 14);
  ctx.fillStyle = CREAM;
  ctx.fillText(text, 520, SEA_BOTTOM_Y - 14);
}
