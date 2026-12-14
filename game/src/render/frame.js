// One frame at sea, back to front: sky, water and seabed, the fish around the hook, the boat and
// Pip, the rod and line, then the frame (banner, progress, tiles) and the panels on top.
import { makeView, SURFACE_Y } from './view.js';
import { drawSky, skyColors, sunPosition } from './sky.js';
import { drawBackdrop, drawGlitter, drawBossShadow } from './backdrop.js';
import { drawSea } from './sea.js';
import { drawSurface, drawBoat, drawAngler, drawRod, drawLine, drawCat } from './boat.js';
import { drawFish, fishPixels } from './fishArt.js';
import { drawBanner, drawProgress, drawTiles, drawToasts } from './hud.js';
import { drawSidebar, drawStakes, drawBiteCue, drawCatchCard, drawHint } from './panels.js';
import { currentRod } from '../game/profile.js';
import { SPOTS } from '../data/spots.js';
import { drawFightBubbles, drawRunSwirl, drawLineEntry, drawSplash } from './effects.js';

function moodOf(line) {
  if (line.phase === 'landed') return 'joy';
  if (line.phase === 'bite' || line.phase === 'approach') return 'shock';
  if (line.phase === 'recall' && line.reason !== 'recall') return 'shock';
  if (line.phase === 'fight') return line.fight.tension > 0.75 ? 'strain' : 'calm';
  return 'calm';
}

/** How wide-eyed Miso the cat is: 0 dozing, 1 watching, 2 a bite or a big pull. */
function catAlert(line) {
  if (line.phase === 'ready') return 0;
  if (line.phase === 'bite' || line.phase === 'approach' || line.phase === 'landed') return 2;
  if (line.phase === 'fight') return line.fight.tension > 0.7 ? 2 : 1;
  return 1;
}

/** The two-line hint for the line's phase. */
function hintFor(line, maxDepth) {
  switch (line.phase) {
    case 'ready': return ['1 2 3 pick bait · SPACE cast', 'M chart · C codex · L end the day'];
    case 'sinking':
    case 'waiting': return [line.depth >= maxDepth - 1 ? `Rod limit ${Math.round(maxDepth)} m: wait for a bite` : 'Hold SPACE to sink into REACH', 'W raise · R reel in · C codex'];
    case 'approach': return ['Something is coming...', 'wait for BITE!, then SPACE'];
    case 'bite': return ['BITE! Press SPACE now', 'to set the hook'];
    case 'fight': return ['Hold SPACE / mouse to reel', 'A D lean against the run'];
    case 'landing': return ['Up it comes...', ''];
    default: return ['', ''];
  }
}

/** Draw the sea scene for `game` (profile, day, line, camera, bait choices). `hits` collects clickable areas. */
export function drawSeaFrame(ctx, game, hits) {
  const { profile, day, line, time } = game;
  const view = makeView(game.camDepth, SPOTS[day.spot].floor);
  const sky = skyColors(day.clock);
  drawSky(ctx, day.clock, time);
  drawSea(ctx, view, day.spot, time, sky.night);
  drawBackdrop(ctx, view, day.spot, time, sky.night);
  if (line.phase === 'waiting' || line.phase === 'sinking') drawBossShadow(ctx, view, day.spot, time);
  drawGlitter(ctx, sunPosition(day.clock).x, time, 1 - sky.night);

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
  drawCat(ctx, boat, catAlert(line), time);
  const hands = drawAngler(ctx, boat, moodOf(line), lean, time);
  const tension = line.fight ? line.fight.tension : line.phase === 'bite' ? 0.5 : 0.15;
  const tip = drawRod(ctx, hands, line.phase === 'ready' ? 0 : tension, hook);
  if (line.phase === 'recall' && line.reason === 'snapped') {
    // The broken line whips back and hangs loose from the rod tip.
    const k = Math.min(1, line.t / 0.6);
    ctx.strokeStyle = 'rgba(255,120,90,0.9)';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(tip.x, tip.y);
    for (let i = 1; i <= 12; i += 1) {
      const s = i / 12;
      const whip = Math.sin(s * 9 + line.t * 25) * 26 * (1 - k) * s;
      ctx.lineTo(tip.x + whip + s * 40 * (1 - k), tip.y + s * (60 + 50 * k));
    }
    ctx.stroke();
  } else if (line.phase === 'ready') {
    ctx.strokeStyle = 'rgba(255,240,210,0.8)';
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    ctx.moveTo(tip.x, tip.y);
    ctx.lineTo(tip.x, tip.y + 46);
    ctx.stroke();
  } else {
    const entryX = tip.x + (line.hookX - tip.x) * 0.35;
    drawLine(ctx, tip, entryX, hook, tension, line.shake, view, time);
    drawLineEntry(ctx, entryX, tension, time);
  }
  const big = line.fight?.actor ?? line.biter;
  if (big && line.phase !== 'landed') {
    const y = view.y(big.depth);
    const L = fishPixels(big.len, true) * (line.phase === 'approach' ? 0.85 : 1);
    const f = line.fight;
    const tilt = f ? (f.mode === 'run' ? -0.12 : Math.sin(time * 20) * 0.1 * (f.mode === 'shake' ? 1 : 0)) : 0;
    const cx = big.x - big.dir * L * 0.42;
    if (f && f.mode === 'run') drawRunSwirl(ctx, cx, y, L, big.dir, time);
    drawFish(ctx, big.species, cx, y, L, big.dir, big.phase, { glow: 0.9, hooked: !!f, mouth: line.phase === 'bite' ? 1 : 0.3, tilt });
    if (f) drawFightBubbles(ctx, cx, y, L, big.dir, time, Math.min(1, f.tension));
  }
  if (line.phase === 'landing' && line.depth < 30) drawSplash(ctx, line.hookX, 1 - line.depth / 30, 90);
  drawSurface(ctx, time, sky.night);
  if (line.phase === 'bite') drawBiteCue(ctx, hook, Math.max(0, 1 - line.t / 0.95));

  drawBanner(ctx, day);
  drawProgress(ctx, profile, day, line.depth);
  drawTiles(ctx);
  drawSidebar(ctx, profile, day, game.choices, game.choiceOffset, game.selected, line.phase === 'fight' ? line.fight : null, line.depth, hits);
  if (line.phase === 'fight') drawStakes(ctx, line.fight, day.spot);
  drawToasts(ctx, day);
  if (line.phase === 'landed' && line.landed) drawCatchCard(ctx, line.landed, line.t);
  else drawHint(ctx, hintFor(line, Math.min(rod.depth, 1000)));
}
