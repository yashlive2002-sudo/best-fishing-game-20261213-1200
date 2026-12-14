// Plays whole days with the game's own rules and a simple bot, to check the loop and the balance:
// it picks the deepest bait with takers, sinks into the reach band, strikes on the bite, and fights
// by reeling in the green, leaning against runs and easing off on shakes. With `mash` it just
// holds the reel down the whole fight, to show what not reading the fish costs.
//   node tools/simulate.mjs [days] [seed] [read|mash]
import { newProfile, baitChoices, currentRod } from '../game/src/game/profile.js';
import { newDay, DAY_END } from '../game/src/game/day.js';
import { newLine, updateLine, cast } from '../game/src/game/fishing.js';
import { forecastBait } from '../game/src/game/foodchain.js';
import { periodAt, SPOTS } from '../game/src/data/spots.js';
import { RODS } from '../game/src/data/gear.js';
import { makeRng } from '../game/src/rng.js';

const days = Number(process.argv[2] ?? 5);
const rng = makeRng(Number(process.argv[3] ?? 7));
const mash = process.argv[4] === 'mash';
const profile = newProfile();
const dt = 1 / 30;

function bestSpot() {
  // The deepest spot the rod reaches where some bait in hand has takers.
  const rod = currentRod(profile);
  for (let s = SPOTS.length - 1; s >= 0; s -= 1) {
    if (rod.depth < SPOTS[s].top + 20) continue;
    if (baitChoices(profile).some((b) => forecastBait(b, s, 2, rod).prey > 0)) return s;
  }
  return 0;
}

for (let d = 0; d < days; d += 1) {
  profile.spot = bestSpot();
  const day = newDay(profile);
  let line = newLine();
  let ticks = 0;
  let target = 0;
  let fightTicks = 0;
  const fightLog = [];
  while (day.clock < DAY_END && ticks < 200000) {
    ticks += 1;
    const input = { reel: false, up: false, steer: 0, recall: false, pressed: new Set() };
    const rod = currentRod(profile);
    if (line.phase === 'ready') {
      // Move on when nothing here takes our best bait.
      const period = periodAt(day.clock);
      const choices = baitChoices(profile);
      const better = bestSpot();
      if (better !== day.spot) { day.spot = better; profile.spot = better; day.clock += 30; }
      const bait = choices.find((b) => forecastBait(b, day.spot, period, rod).prey > 0) ?? choices[choices.length - 1];
      const f = forecastBait(bait, day.spot, period, rod);
      target = f.prey ? (f.depthMin + f.depthMax) / 2 : 10;
      cast(line, bait, []);
    } else if (line.phase === 'sinking' || line.phase === 'waiting') {
      input.reel = line.depth < target;
    } else if (line.phase === 'bite') {
      if (line.t > 0.3) input.pressed.add('strike');
    } else if (line.phase === 'fight') {
      const f = line.fight;
      input.steer = mash ? 0 : f.mode === 'run' ? -f.runDir : 0;
      input.reel = mash || (f.mode === 'shake' ? f.tension < 0.45 : f.tension < 0.88);
    } else if (line.phase === 'landed') {
      input.pressed.add('confirm');
    }
    const events = [];
    updateLine(line, profile, day, input, dt, rng, events);
    for (const e of events) if (['snap', 'escape', 'catch', 'boss-catch'].includes(e)) fightLog.push(e);
    if (line.phase === 'fight') fightTicks += 1;
  }
  // Day over: buy the next rod when it pays.
  const next = profile.rod + 1;
  if (RODS[next] && profile.coins >= RODS[next].price) {
    profile.coins -= RODS[next].price;
    profile.rodsOwned.push(next);
    profile.rod = next;
  }
  const count = (e) => fightLog.filter((x) => x === e).length;
  console.log(`Day ${profile.day}: spot ${day.spot} ${SPOTS[day.spot].name}, ${day.log.length} fish, worth ${day.worth}, chain ${day.chainBest}/7, snaps ${count('snap')}, escapes ${count('escape')}, coins ${profile.coins}, rod ${RODS[profile.rod].name}, fight avg ${(fightTicks * dt / Math.max(1, fightLog.length)).toFixed(1)}s, codex ${Object.keys(profile.codex).length}, quests ${profile.questsDone.length}, bucket [${profile.bucket.map((b) => b.tier).join(',')}]`);
  console.log(`   links: ${day.log.map((e) => `${e.link}:${e.name}@${e.depth}m`).join(' | ')}`);
  profile.day += 1;
}
