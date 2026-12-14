// The game loop and its screens: title -> sea (fishing) <-> chart / codex -> day's log and shop ->
// the next day. ?shot=<name> stages a screenshot scene instead (see shots.js).
import { W, H } from './render/view.js';
import { makeInput } from './input.js';
import { lerp } from './rng.js';
import { loadProfile, saveProfile, newProfile } from './game/profile.js';
import { newDay, DAY_END, toast } from './game/day.js';
import { newLine, updateLine, cast } from './game/fishing.js';
import { makeGame, baitKey, refreshChoices } from './game/session.js';
import { SPOTS, periodAt } from './data/spots.js';
import { forecastBait } from './game/foodchain.js';
import { currentRod } from './game/profile.js';
import { RODS, BAITS } from './data/gear.js';
import { drawSeaFrame } from './render/frame.js';
import { drawTitle, drawChart, drawLogShop, drawCodex } from './render/screens.js';
import { drawSky } from './render/sky.js';
import { drawSea } from './render/sea.js';
import { makeView } from './render/view.js';
import { drawSurface, drawBoat, drawAngler } from './render/boat.js';
import { drawBanner, drawTiles } from './render/hud.js';
import { play, reelTick, toggleMute, startWaves } from './audio.js';
import { stageShot } from './shots.js';

const canvas = document.getElementById('game');
const ctx = canvas.getContext('2d');
const status = document.getElementById('status');

function fit() {
  const scale = Math.min(innerWidth / W, innerHeight / H);
  const dpr = devicePixelRatio || 1;
  canvas.width = Math.round(W * scale * dpr);
  canvas.height = Math.round(H * scale * dpr);
  canvas.style.width = `${W * scale}px`;
  canvas.style.height = `${H * scale}px`;
  canvas.style.left = `${(innerWidth - W * scale) / 2}px`;
  canvas.style.top = `${(innerHeight - H * scale) / 2}px`;
  ctx.setTransform(scale * dpr, 0, 0, scale * dpr, 0, 0);
}
addEventListener('resize', fit);
fit();

function selectBait(game, index) {
  const b = game.choices[index];
  if (!b || game.line.phase !== 'ready') return;
  game.selectedKey = baitKey(b);
  game.selected = b;
}

function endDay(game) {
  game.screen = 'log';
  game.shopCursor = 1;
  saveProfile(game.profile);
}

function startNextDay(game) {
  game.profile.day += 1;
  game.day = newDay(game.profile);
  game.line = newLine();
  game.screen = 'sea';
  saveProfile(game.profile);
}

function buy(game, index) {
  const p = game.profile;
  if (index < 12) {
    const rod = RODS[index];
    if (p.rodsOwned.includes(index)) { p.rod = index; play('buy'); return; }
    if (p.coins < rod.price) { play('deny'); return; }
    p.coins -= rod.price;
    p.rodsOwned.push(index);
    p.rod = index;
  } else {
    const bi = index - 12;
    const bait = BAITS[bi];
    if (!bait || p.coins < bait.price) { play('deny'); return; }
    p.coins -= bait.price;
    p.shopBaits[bi] = (p.shopBaits[bi] ?? 0) + bait.pack;
  }
  play('buy');
  saveProfile(p);
}

function sailTo(game, spotIndex) {
  const spot = SPOTS[spotIndex];
  if (RODS[game.profile.rod].depth < spot.top + 20) { play('deny'); return; }
  if (spotIndex !== game.day.spot) game.day.clock += 30;
  game.profile.spot = spotIndex;
  game.day.spot = spotIndex;
  game.line = newLine();
  game.selectedKey = '';
  game.screen = 'sea';
  toast(game.day, `Anchored at ${spot.name}`, `${spot.top}–${spot.floor} m · ${spot.note}`, '#ffd36b');
}

function clickHit(game, clicks) {
  for (const c of clicks) {
    const hit = game.hits.find((h) => c.x >= h.x && c.x <= h.x + h.w && c.y >= h.y && c.y <= h.y + h.h);
    if (hit) return hit.action;
  }
  return null;
}

export function step(game, input, dt) {
  game.time += dt;
  const events = [];
  const p = input.pressed;
  const action = clickHit(game, input.clicks);
  if (p.has('mute')) toggleMute();
  switch (game.screen) {
    case 'title':
      if (p.has('new')) {
        game.profile = newProfile();
        Object.assign(game, makeGame(game.profile), { screen: 'sea' });
        startWaves();
      } else if (p.has('strike') || p.has('confirm') || p.has('click')) {
        game.screen = 'sea';
        startWaves();
      }
      break;
    case 'chart': {
      if (p.has('left') || p.has('up')) game.chartCursor = Math.max(0, game.chartCursor - 1);
      if (p.has('right') || p.has('down')) game.chartCursor = Math.min(15, game.chartCursor + 1);
      if (action?.startsWith('spot:')) {
        const i = Number(action.slice(5));
        if (game.chartCursor === i) sailTo(game, i);
        else game.chartCursor = i;
      } else if ((p.has('strike') && !p.has('click')) || p.has('confirm')) sailTo(game, game.chartCursor);
      if (p.has('back') || p.has('chart')) game.screen = 'sea';
      break;
    }
    case 'codex':
      if (p.has('back') || p.has('codex') || p.has('strike')) game.screen = 'sea';
      break;
    case 'log': {
      if (p.has('up')) game.shopCursor = Math.max(1, game.shopCursor - 1);
      if (p.has('down')) game.shopCursor = Math.min(12 + BAITS.length - 1, game.shopCursor + 1);
      if (p.has('left') && game.shopCursor >= 12) game.shopCursor -= 12;
      if (p.has('right') && game.shopCursor < 12) game.shopCursor += 12;
      if (action === 'nextday') startNextDay(game);
      else if (action?.startsWith('shop:')) {
        game.shopCursor = Number(action.slice(5));
        buy(game, game.shopCursor);
      } else if (p.has('confirm')) buy(game, game.shopCursor);
      else if (p.has('strike') && !p.has('click')) startNextDay(game);
      break;
    }
    case 'sea': {
      refreshChoices(game);
      const line = game.line;
      if (action?.startsWith('bait:')) {
        selectBait(game, Number(action.slice(5)));
        input.pressed.delete('strike');
        input.reel = false;
        input.consumed = true;
      }
      if (p.has('b1')) selectBait(game, game.choiceOffset);
      if (p.has('b2')) selectBait(game, game.choiceOffset + 1);
      if (p.has('b3')) selectBait(game, game.choiceOffset + 2);
      if (p.has('more') && game.choices.length > 3) game.choiceOffset = (game.choiceOffset + 3) % game.choices.length;
      if (line.phase === 'ready') {
        if (p.has('chart')) {
          // Open the chart on where the picked bait has takers, if not here.
          const f = forecastBait(game.selected, game.day.spot, periodAt(game.day.clock), currentRod(game.profile));
          game.screen = 'chart';
          game.chartCursor = f.prey === 0 && f.suggest !== null ? f.suggest : game.profile.spot;
          break;
        }
        if (p.has('codex')) { game.screen = 'codex'; break; }
        if (p.has('log') || game.day.clock >= DAY_END) { endDay(game); break; }
        if (p.has('strike') && line.t > 0.25) {
          cast(line, game.selected, events);
          input.pressed.delete('strike');
        }
      } else if (p.has('codex') && line.phase !== 'fight') {
        game.screen = 'codex';
        break;
      }
      updateLine(line, game.profile, game.day, input, dt, game.rng, events);
      if (line.phase === 'fight' && input.reel) reelTick(dt, line.fight.tension);
      game.camDepth = lerp(game.camDepth, line.depth, Math.min(1, dt * 5));
      if ((line.phase === 'waiting' || line.phase === 'sinking') && game.day.clock >= DAY_END) {
        // Nine o'clock: the line comes in by itself and the day goes to the log.
        toast(game.day, 'Nine o’clock: reeling in to sell the day', 'The catch log and the shop are next', '#ffd36b');
        line.phase = 'recall';
        line.reason = 'recall';
        line.t = 0;
      }
      break;
    }
    default:
      break;
  }
  for (const e of events) {
    play(e);
    if (e === 'catch' || e === 'boss-catch') saveProfile(game.profile);
  }
  return events;
}

export function render(game) {
  ctx.clearRect(0, 0, W, H);
  game.hits = [];
  if (game.screen === 'sea') {
    drawSeaFrame(ctx, game, game.hits);
    return;
  }
  // Behind every screen, the calm sea at the current spot.
  const view = makeView(20, SPOTS[game.day.spot].floor);
  drawSky(ctx, game.day.clock, game.time);
  drawSea(ctx, view, game.day.spot, game.time, 0);
  drawSurface(ctx, game.time, 0);
  drawAngler(ctx, drawBoat(ctx, game.time), 'calm', 0, game.time);
  if (game.screen !== 'title') {
    drawBanner(ctx, game.day);
    drawTiles(ctx);
  }
  if (game.screen === 'title') drawTitle(ctx, game.time, game.profile.day > 1 || game.profile.coins > 0);
  else if (game.screen === 'chart') drawChart(ctx, game.profile, game.chartCursor, game.time, game.hits);
  else if (game.screen === 'log') drawLogShop(ctx, game.profile, game.day, game.shopCursor, game.time, game.hits);
  else if (game.screen === 'codex') drawCodex(ctx, game.profile, game.time);
}

function announce(game) {
  const line = game.line;
  const text = game.screen !== 'sea' ? `Screen: ${game.screen}` : line.phase === 'bite' ? 'Bite! Press space to strike.'
    : line.phase === 'fight' ? `Fighting ${line.fight.species.name}, tension ${Math.round(line.fight.tension * 100)} percent`
      : line.phase === 'landed' ? `Landed ${line.landed.species.name}` : `Depth ${Math.round(line.depth)} metres`;
  if (status.textContent !== text) status.textContent = text;
}

const params = new URLSearchParams(location.search);
const shot = params.get('shot');
if (shot) {
  const game = stageShot(shot, Number(params.get('seed') ?? 1), Number(params.get('hero') ?? -1));
  refreshChoices(game);
  render(game);
  document.body.dataset.ready = 'yes';
} else {
  const input = makeInput(canvas);
  const game = makeGame(loadProfile());
  let last = performance.now();
  const frame = (now) => {
    const dt = Math.min(0.05, (now - last) / 1000);
    last = now;
    const snapshot = input.read();
    if (game.screen === 'sea' && clickHit(game, snapshot.clicks)?.startsWith('bait:')) input.consumeMouse();
    step(game, snapshot, dt);
    input.endFrame();
    render(game);
    announce(game);
    requestAnimationFrame(frame);
  };
  requestAnimationFrame(frame);
}
