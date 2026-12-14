// Screenshot scenes behind ?shot=fight|catch|log|chart|codex|title. Each builds a real game in the
// state the picture shows by playing the game's own rules: earlier days' catches are landed with
// registerCatch (so the codex, chain, bucket, coins and quests add up), then the scene is set.
import { makeGame } from './game/session.js';
import { newProfile, addToBucket } from './game/profile.js';
import { newDay, toast } from './game/day.js';
import { newLine, registerCatch, HOOK_X } from './game/fishing.js';
import { SPECIES, GRADES } from './data/species.js';
import { BOSSES } from './data/bosses.js';
import { SPOTS } from './data/spots.js';
import { makeRng, range } from './rng.js';

/** Land one fish through the game's own catch rules. */
function land(game, species, len, depth, baitName, clock) {
  game.day.clock = clock;
  game.day.spot = species.spot;
  game.line.bait = { name: baitName, tier: species.tier - 1 };
  game.line.fight = { species, len, startDepth: depth, actor: null };
  game.profile.deepestHook = Math.max(game.profile.deepestHook, depth);
  registerCatch(game.line, game.profile, game.day, []);
  game.line = newLine();
}

const inSpot = (spot, tier) => SPECIES.filter((s) => s.spot === spot && s.tier === tier);

/** Three days of fishing before the pictured one: spots 0-11, links 1-5, three bosses. */
function history(game, rng) {
  for (let spot = 0; spot <= 11; spot += 1) {
    const fish = SPECIES.filter((s) => s.spot === spot);
    fish.slice(0, spot < 8 ? 6 : 3).forEach((s, i) => {
      land(game, s, Math.round(s.avgLen * range(rng, 0.8, 1.35)), Math.round((s.depthMin + s.depthMax) / 2), 'Red Worm', 300 + spot * 50 + i * 7);
    });
  }
  [0, 1, 2].forEach((b) => land(game, BOSSES[b], BOSSES[b].avgLen, SPOTS[BOSSES[b].spot].floor - 10, 'Live bait', 900));
  game.profile.rodsOwned = [0, 1, 2, 3, 4, 5, 6, 7, 8, 9];
  game.profile.rod = 9;
  game.profile.day = 4;
  game.profile.bucket = [];
  game.profile.shopBaits = { 0: 99, 2: 6, 9: 4, 13: 2, 19: 1 };
  game.day = newDay(game.profile);
}

/** Today's climb: link 1 to link 5, each caught on the one before it. */
function todaysClimb(game) {
  const climb = [
    [inSpot(0, 1)[1], 'Red Worm', 5 * 60 + 40],
    [inSpot(3, 2)[0], 'Live bait', 7 * 60 + 5],
    [inSpot(5, 3)[2], 'Live bait', 9 * 60 + 30],
    [inSpot(5, 3)[0], 'Red Worm', 10 * 60 + 2],
    [inSpot(8, 4)[1], 'Live bait', 12 * 60 + 15],
    [inSpot(7, 4)[0], 'Live bait', 13 * 60 + 40],
    [inSpot(10, 5)[0], 'Live bait', 15 * 60 + 20],
    [inSpot(11, 5)[2], 'Live bait', 16 * 60 + 50],
  ];
  let prevName = 'Red Worm';
  for (const [s, , clock] of climb) {
    land(game, s, Math.round(s.avgLen * 1.12), Math.round((s.depthMin + s.depthMax) / 2), prevName.startsWith('Live') ? prevName : `Live ${prevName}`, clock);
    prevName = `Live ${s.name}`;
  }
  game.day.log[0].bait = 'Red Worm';
}

function seaAt(game, spot, depth, rng) {
  game.day.spot = spot;
  game.profile.spot = spot;
  const near = SPECIES.filter((s) => s.spot === spot && s.depthMax >= depth - 90 && s.depthMin <= depth + 70);
  for (let i = 0; i < 6 && near.length; i += 1) {
    const s = near[i % near.length];
    game.line.actors.push({
      species: s, role: 'ambient', dir: i % 2 ? 1 : -1, x: [120, 860, 250, 760, 600, 150][i],
      depth: depth + [-70, -40, 55, 70, -85, 30][i], speed: 30, len: s.avgLen * range(rng, 0.7, 1.0), phase: i,
    });
  }
}

export function stageShot(name, seed, heroPick = -1) {
  const rng = makeRng(seed);
  const game = makeGame(newProfile(), seed);
  game.time = 12.5;
  history(game, rng);
  todaysClimb(game);
  // The fish on the line in the cover: a link-6 Glimmer Deep rockfish at 640 m (?hero=<n> picks another).
  const heroes = inSpot(12, 6);
  const hero = heroes[heroPick >= 0 ? heroPick : 4] ?? heroes[0];
  if (name === 'title') {
    game.screen = 'title';
    return game;
  }
  if (name === 'log') {
    game.day.clock = 21 * 60;
    land(game, hero, Math.round(hero.avgLen * 1.18), 640, `Live ${game.day.log[game.day.log.length - 1].name}`, 18 * 60 + 5);
    game.screen = 'log';
    game.shopCursor = 10;
    return game;
  }
  if (name === 'chart') {
    game.screen = 'chart';
    game.chartCursor = 12;
    return game;
  }
  if (name === 'codex') {
    game.screen = 'codex';
    return game;
  }
  if (name === 'bite') {
    // Dawn of the same day at Kelp Shelf: a live link-1 bait at 64 m, and a link-2 fish takes it.
    game.day = newDay(game.profile);
    game.profile.bucket = [];
    const first = inSpot(0, 1)[1];
    land(game, first, Math.round(first.avgLen * 1.1), 14, 'Red Worm', 5 * 60 + 40);
    game.screen = 'sea';
    game.day.clock = 6 * 60 + 52;
    seaAt(game, 3, 64, rng);
    const prey = inSpot(3, 2).find((s) => s.depthMin <= 64 && s.depthMax >= 64) ?? inSpot(3, 2)[0];
    game.line.bait = game.profile.bucket.find((b) => b.speciesId === first.id) ?? { name: `Live ${first.name}`, tier: 1 };
    game.line.phase = 'bite';
    game.line.t = 0.25;
    game.line.depth = 64;
    const biter = { species: prey, role: 'biter', dir: -1, len: Math.round(prey.avgLen * 1.2), x: HOOK_X + 18, depth: 64, speed: 0, phase: 1.1 };
    game.line.biter = biter;
    game.line.actors.push(biter);
    game.camDepth = 64;
    game.day.toasts = [];
    const e = game.day.log[0];
    toast(game.day, `${e.name.toUpperCase()} ${e.len} cm = +${e.value} coins · LINK 1`, 'On the hook as live bait: link-2 fish want it', '#ffd36b', 9);
    game.day.toasts[0].t = 1;
    return game;
  }
  game.screen = 'sea';
  game.day.clock = 17 * 60 + 40;
  seaAt(game, 12, 640, rng);
  const last = game.day.log[game.day.log.length - 1];
  if (name === 'catch') {
    land(game, hero, Math.round(hero.avgLen * 1.18), 640, `Live ${last.name}`, 18 * 60 + 5);
    seaAt(game, 12, 20, rng);
    game.line.phase = 'landed';
    game.line.t = 2;
    const entry = game.day.log[game.day.log.length - 1];
    game.line.landed = { entry, species: hero, gradeName: GRADES[entry.grade].name };
    game.camDepth = 0;
    return game;
  }
  // The cover: a link-6 fish on the line at 640 m, running left, the rod leaning right.
  const bait = game.profile.bucket.find((b) => b.tier === 5);
  const len = Math.round(hero.avgLen * 1.18);
  const actor = { species: hero, role: 'biter', dir: -1, len, x: HOOK_X - 90, depth: 640, speed: 0, phase: 2.2 };
  game.line.actors.push(actor);
  game.line.phase = 'fight';
  game.line.bait = bait ?? { name: 'Live bait', tier: 5 };
  game.line.depth = 640;
  game.line.hookX = HOOK_X - 90;
  game.line.fight = {
    actor, species: hero, len, startDepth: 700, tension: 0.78, stamina: 0.42, staminaMax: hero.stamina, pull: hero.pull,
    mode: 'run', modeTimer: 0.4, upcoming: { mode: 'tired', time: 1.4, dir: -1 }, runDir: -1, offset: -90, danger: 0, slack: 0,
    time: 9, reeling: true, angle: 0.65,
  };
  // The bait on the hook has left the bucket; a link-5 spare from earlier today stays in it.
  if (bait) game.profile.bucket = game.profile.bucket.filter((b) => b !== bait);
  const spare = inSpot(10, 5)[1];
  if (spare) addToBucket(game.profile, { name: `Live ${spare.name}`, tier: 5, sink: 1.8, scent: 1.35, glow: 0.7, dawn: 0, live: true, speciesId: spare.id, length: Math.round(spare.avgLen) });
  game.camDepth = 640;
  game.day.toasts = [];
  toast(game.day, `${last.name.toUpperCase()} ${last.len} cm = +${last.value.toLocaleString('en-US')} coins · LINK ${last.link}`, 'Straight back on the hook as live bait: now it hunts link 6', '#ffd36b', 9);
  game.day.toasts[0].t = 1;
  return game;
}
