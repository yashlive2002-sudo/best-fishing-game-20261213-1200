// One frame at sea, back to front: sky, water and seabed, the fish around the hook, the boat and
// Pip, the rod and line, then the frame (banner, progress, tiles) and the panels on top.
import { makeView, SURFACE_Y } from './view.js';
import { drawSky, skyColors } from './sky.js';
import { drawSea } from './sea.js';
import { drawSurface, drawBoat, drawAngler, drawRod, drawLine } from './boat.js';
import { drawFish, fishPixels } from './fishArt.js';
import { drawBanner, drawProgress, drawTiles, drawToasts } from './hud.js';
import { drawBaitPanel, drawFightPanel, drawBiteCue, drawCatchCard, drawHint } from './panels.js';
import { currentRod } from '../game/profile.js';
import { SPOTS } from '../data/spots.js';

function moodOf(line) {
  if (line.phase === 'landed') return 'joy';
  if (line.phase === 'bite' || line.phase === 'approach') return 'shock';
  if (line.phase === 'recall' && line.reason !== 'recall') return 'shock';
  if (line.phase === 'fight') return line.fight.tension > 0.75 ? 'strain' : 'calm';
  return 'calm';
}

function hintFor(line, maxDepth) {
  switch (line.phase) {
    case 'ready': return 'Pick a bait (1 2 3), then SPACE to cast  ·  M chart  ·  C codex  ·  L end the day';
    case 'sinking':
    case 'waiting': return line.depth >= maxDepth - 1
      ? `Rod limit ${Math.round(maxDepth)} m  ·  W raise  ·  R reel in  ·  wait for a bite`
      : 'Hold SPACE to sink  ·  W raise  ·  R reel in  ·  wait in the REACH band for a bite';
    case 'approach': return 'Something is coming... wait for it';
    case 'fight': return 'Hold SPACE/mouse to reel  ·  A/D lean against the run  ·  keep TENSION green';
    default: return '';
  }
}

/** Draw the sea scene for `game` (profile, day, line, camera, bait choices). `hits` collects clickable areas. */
export function drawSeaFrame(ctx, game, hits) {
  const { profile, day, line, time } = game;
  const view = makeView(game.camDepth, SPOTS[day.spot].floor);
  const sky = skyColors(day.clock);
  drawSky(ctx, day.clock, time);
  drawSea(ctx, view, day.spot, time, sky.night);

  // Ambient fish, then the fish on the line.
  for (const a of line.actors) {
    if (a.role !== 'ambient' || !view.visible(a.depth)) continue;
    const y = view.y(a.depth);
    if (y < SURFACE_Y + 10) continue;
    drawFish(ctx, a.species, a.x, y, fishPixels(a.len), a.dir, a.phase, { glow: a.species.colors.glow ? 0.35 : 0 });
  }
  const hook = { x: line.hookX, y: view.y(line.depth) };
  const rod = currentRod(profile);
  const boat = drawBoat(ctx, time);
  const lean = line.fight ? line.fight.angle : 0;
  const hands = drawAngler(ctx, boat, moodOf(line), lean, time);
  const tension = line.fight ? line.fight.tension : line.phase === 'bite' ? 0.5 : 0.15;
  const tip = drawRod(ctx, hands, line.phase === 'ready' ? 0 : tension, hook);
  if (line.phase === 'ready') {
    ctx.strokeStyle = 'rgba(255,240,210,0.8)';
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    ctx.moveTo(tip.x, tip.y);
    ctx.lineTo(tip.x, tip.y + 46);
    ctx.stroke();
  } else {
    drawLine(ctx, tip, tip.x + (line.hookX - tip.x) * 0.35, hook, tension, line.shake, view, time);
  }
  const big = line.fight?.actor ?? line.biter;
  if (big && line.phase !== 'landed') {
    const y = view.y(big.depth);
    const L = fishPixels(big.len, true) * (line.phase === 'approach' ? 0.85 : 1);
    const tilt = line.fight ? (line.fight.mode === 'run' ? -0.12 : Math.sin(time * 20) * 0.1 * (line.fight.mode === 'shake' ? 1 : 0)) : 0;
    drawFish(ctx, big.species, big.x - big.dir * L * 0.42, y, L, big.dir, big.phase, { glow: 0.9, hooked: !!line.fight, mouth: line.phase === 'bite' ? 1 : 0.3, tilt });
  }
  drawSurface(ctx, time, sky.night);
  if (line.phase === 'bite') drawBiteCue(ctx, hook, Math.max(0, 1 - line.t / 0.95));

  drawBanner(ctx, day);
  drawProgress(ctx, profile, day, line.depth);
  drawTiles(ctx);
  drawBaitPanel(ctx, profile, day, game.choices, game.choiceOffset, game.selected, line.phase !== 'ready' && !line.fight && line.bait, hits);
  if (line.fight && line.phase === 'fight') drawFightPanel(ctx, line.fight, rod);
  drawToasts(ctx, day);
  if (line.phase === 'landed' && line.landed) drawCatchCard(ctx, line.landed, time);
  else drawHint(ctx, hintFor(line, Math.min(rod.depth, 1000)));
}
