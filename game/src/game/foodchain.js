// The food chain rule at the heart of the game: a fish only takes bait exactly one link below it.
// A worm feeds link 1; a landed link-1 fish feeds link 2; and so on up to the sea lord at link 7.
// Also the forecast each bait card shows: where its prey swims, how big it runs, the snap risk.
import { SPECIES } from '../data/species.js';
import { BOSSES } from '../data/bosses.js';
import { SPOTS, DAWN, DUSK } from '../data/spots.js';
import { clamp } from '../rng.js';

export const eats = (fish, bait) => fish.tier === bait.tier + 1;

/** How keen a fish is on this bait at this depth and hour (0 = will not bite). */
export function biteWeight(fish, bait, depth, period) {
  if (!eats(fish, bait)) return 0;
  if (depth < fish.depthMin - 12 || depth > fish.depthMax + 12) return 0;
  let w = fish.rarity * bait.scent;
  w *= fish.periods & period ? 1 : 0.12;
  if (depth > 400) w *= 0.6 + 0.8 * (bait.glow ?? 0);
  if ((period === DAWN || period === DUSK) && bait.dawn) w *= 1 + 0.6 * bait.dawn;
  return w;
}

/** The fish of a spot (its 8 species and its boss, if any). */
export function spotFish(spotIndex) {
  const fish = SPECIES.filter((s) => s.spot === spotIndex);
  const boss = BOSSES.find((b) => b.spot === spotIndex);
  if (boss) fish.push(boss);
  return fish;
}

/** Chance (0..1) that a fish this strong snaps this rod's line in a careless fight. */
export function snapRisk(fish, rod) {
  return clamp((fish.pull * (fish.boss ? 1.25 : 1) / rod.strength - 0.38) * 1.35, 0.03, 0.95);
}

/**
 * What a bait would do at this spot, hour and rod: the link it feeds, its prey's depth band
 * (cut at the rod's reach), size range, snap risk, how many species take it, and a boss if one
 * would. With no taker here, `suggest` names the nearest spot where it has takers.
 */
export function forecastBait(bait, spotIndex, period, rod) {
  const reachCap = Math.min(rod.depth, SPOTS[spotIndex].floor);
  const prey = spotFish(spotIndex).filter((f) => eats(f, bait) && f.depthMin <= reachCap);
  const link = bait.tier + 1;
  if (prey.length === 0) {
    let suggest = null;
    for (let d = 1; d < SPOTS.length && !suggest; d += 1) {
      for (const s of [spotIndex + d, spotIndex - d]) {
        if (s < 0 || s >= SPOTS.length) continue;
        if (spotFish(s).some((f) => eats(f, bait))) { suggest = s; break; }
      }
    }
    return { link, prey: 0, suggest, boss: null };
  }
  const active = prey.filter((f) => f.periods & period);
  const pool = active.length ? active : prey;
  const depthMin = Math.min(...pool.map((f) => f.depthMin));
  const depthMax = Math.min(reachCap, Math.max(...pool.map((f) => f.depthMax)));
  const sizeMin = Math.round(Math.min(...pool.map((f) => f.avgLen)) * 0.75);
  const sizeMax = Math.round(Math.max(...pool.map((f) => f.avgLen)) * 1.3);
  const risk = Math.max(...pool.map((f) => snapRisk(f, rod)));
  const worth = Math.round(pool.reduce((sum, f) => sum + f.value, 0) / pool.length);
  const boss = prey.find((f) => f.boss) ?? null;
  return { link, prey: prey.length, active: active.length, depthMin, depthMax, sizeMin, sizeMax, risk, worth, boss, suggest: null };
}
