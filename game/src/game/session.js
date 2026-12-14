// The whole running game in one object (screen, profile, day, line, camera, bait choices), and
// keeping its bait choices fresh: what is in the bucket and on the shelf, and which is picked.
import { makeRng } from '../rng.js';
import { periodAt } from '../data/spots.js';
import { baitChoices, currentRod } from './profile.js';
import { newDay } from './day.js';
import { newLine } from './fishing.js';
import { forecastBait } from './foodchain.js';

/** Bait identity across frames: live bait by fish and size, shop bait by its shelf. */
export const baitKey = (b) => (b ? (b.live ? `live:${b.speciesId}:${b.length}` : `shop:${b.shopIndex}`) : '');

export function makeGame(profile, seed = Date.now()) {
  return {
    screen: 'title', profile, day: newDay(profile), line: newLine(), rng: makeRng(seed),
    time: 0, camDepth: 0, choices: [], choiceOffset: 0, selected: null, selectedKey: '',
    chartCursor: profile.spot, shopCursor: 1, hits: [],
  };
}

/** The best bait for here by default: the deepest link that has takers at this spot. */
function defaultBait(game) {
  const rod = currentRod(game.profile);
  const period = periodAt(game.day.clock);
  return game.choices.find((b) => forecastBait(b, game.day.spot, period, rod).prey > 0) ?? game.choices[game.choices.length - 1];
}

export function refreshChoices(game) {
  game.choices = baitChoices(game.profile);
  let sel = game.choices.find((b) => baitKey(b) === game.selectedKey);
  if (!sel) {
    sel = defaultBait(game);
    game.selectedKey = baitKey(sel);
  }
  game.selected = sel;
  if (game.choiceOffset > Math.max(0, game.choices.length - 3)) game.choiceOffset = 0;
}
