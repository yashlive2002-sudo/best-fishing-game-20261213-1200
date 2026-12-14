// The 128 species: 8 for each of the 16 spots, grown from one seed so every player meets the same
// sea. A species knows its body family (how it is drawn), colours, depth band, food-chain tier,
// the hours it feeds, its size range, its pull on the line and what it is worth.
import { makeRng, pick, range } from '../rng.js';
import { SPOTS, DAWN, DAY, DUSK, NIGHT } from './spots.js';

export const FAMILIES = ['perch', 'bream', 'pike', 'eel', 'tuna', 'puffer', 'angler', 'hatchet'];

const FAMILY_NOUNS = {
  perch: ['Perch', 'Bass', 'Snapper', 'Grunt', 'Rockfish'],
  bream: ['Bream', 'Carp', 'Porgy', 'Sunfish', 'Moonfish'],
  pike: ['Pike', 'Gar', 'Needlejaw', 'Barracuda', 'Spearfin'],
  eel: ['Eel', 'Conger', 'Ribbonfish', 'Wormeel', 'Oarfish'],
  tuna: ['Tuna', 'Mackerel', 'Bonito', 'Runner', 'Jack'],
  puffer: ['Puffer', 'Boxfish', 'Globefish', 'Burrfish', 'Cowfish'],
  angler: ['Angler', 'Gulper', 'Lurefish', 'Dragonet', 'Toadfish'],
  hatchet: ['Hatchetfish', 'Glassjaw', 'Viperfish', 'Bristlemouth', 'Fangtooth'],
};

const SHALLOW_WORDS = ['Amber', 'Copper', 'Saffron', 'Speckled', 'Butter', 'Rose', 'Sunny', 'Marigold', 'Pebble',
  'Reed', 'Freckled', 'Honey', 'Thistle', 'Clover', 'Cherry', 'Barley', 'Tangerine', 'Willow', 'Mossy', 'Biscuit'];
const MIDDLE_WORDS = ['Silver', 'Striped', 'Coral', 'Harbor', 'Jade', 'Marble', 'Banded', 'Turquoise', 'Gilded',
  'Blushing', 'Spotted', 'Kelp', 'Brass', 'Sapphire', 'Painted', 'Royal', 'Saddled', 'Zebra', 'Peacock', 'Opal'];
const DEEP_WORDS = ['Moon', 'Velvet', 'Ghost', 'Glimmer', 'Pale', 'Abyss', 'Starry', 'Hollow', 'Violet', 'Frost',
  'Glass', 'Whisper', 'Midnight', 'Comet', 'Hush', 'Phantom', 'Silk', 'Halo', 'Gloom', 'Aurora'];

/** Average length in cm for each tier (index 1..7). */
const TIER_LENGTH = [0, 22, 36, 55, 75, 96, 128, 170];

/** What a fish of a tier is worth, at its average size, in coins. */
export function tierValue(tier) {
  return Math.round(10 * Math.pow(2.15, tier));
}

function periodsFor(rng, spotIndex) {
  const all = [DAWN, DAY, DUSK, NIGHT];
  const count = spotIndex >= 9 ? 3 + (rng() < 0.4 ? 1 : 0) : 2 + (rng() < 0.45 ? 1 : 0);
  const chosen = new Set();
  // Shallow fish lean toward dawn and dusk; deep ones toward night.
  chosen.add(spotIndex >= 9 ? NIGHT : rng() < 0.5 ? DAWN : DUSK);
  while (chosen.size < count) chosen.add(pick(rng, all));
  let mask = 0;
  for (const bit of chosen) mask |= bit;
  return mask;
}

function makeSpecies() {
  const rng = makeRng(20261213);
  const used = new Set();
  const list = [];
  SPOTS.forEach((spot, spotIndex) => {
    const words = spotIndex < 5 ? SHALLOW_WORDS : spotIndex < 10 ? MIDDLE_WORDS : DEEP_WORDS;
    for (let j = 0; j < 8; j += 1) {
      const family = FAMILIES[(spotIndex * 3 + j * 5) % FAMILIES.length];
      let name = '';
      for (let tries = 0; tries < 50; tries += 1) {
        name = `${pick(rng, words)} ${pick(rng, FAMILY_NOUNS[family])}`;
        if (!used.has(name)) break;
      }
      used.add(name);
      const tier = Math.min(7, spot.tier + (j >= 5 ? 1 : 0));
      const span = spot.floor - spot.top;
      const centre = spot.top + span * ((j + 0.5) / 8);
      const half = Math.max(8, span * 0.28);
      const deep = spotIndex / 15;
      const hue = spotIndex < 5 ? range(rng, 10, 60) : spotIndex < 10 ? range(rng, 0, 360) : range(rng, 200, 330);
      const avg = TIER_LENGTH[tier] * range(rng, 0.8, 1.2) * (family === 'eel' ? 1.5 : family === 'puffer' ? 0.6 : 1);
      list.push({
        id: list.length,
        name,
        family,
        spot: spotIndex,
        tier,
        depthMin: Math.max(spot.top, Math.round(centre - half)),
        depthMax: Math.min(spot.floor, Math.round(centre + half)),
        periods: periodsFor(rng, spotIndex),
        avgLen: Math.round(avg),
        rarity: j === 7 ? 0.35 : j >= 5 ? 0.7 : 1,
        pull: 0.42 + tier * 0.075 + (family === 'tuna' ? 0.12 : family === 'puffer' ? -0.08 : 0),
        stamina: 0.8 + tier * 0.18 + (family === 'eel' ? 0.3 : 0),
        value: Math.round(tierValue(tier) * (j === 7 ? 1.8 : 1) * range(rng, 0.9, 1.15)),
        colors: {
          body: `hsl(${hue.toFixed(0)} ${(55 + 25 * rng()).toFixed(0)}% ${(52 - deep * 18).toFixed(0)}%)`,
          back: `hsl(${((hue + 330) % 360).toFixed(0)} ${(50 + 20 * rng()).toFixed(0)}% ${(32 - deep * 12).toFixed(0)}%)`,
          belly: `hsl(${((hue + 30) % 360).toFixed(0)} 70% ${(82 - deep * 20).toFixed(0)}%)`,
          fin: `hsl(${((hue + 160 + 60 * rng()) % 360).toFixed(0)} 70% ${(58 - deep * 10).toFixed(0)}%)`,
          glow: spotIndex >= 9 ? `hsl(${(40 + 20 * rng()).toFixed(0)} 100% 65%)` : null,
        },
        pattern: pick(rng, ['plain', 'stripes', 'spots', 'bands', 'scales']),
      });
    }
  });
  return list;
}

export const SPECIES = makeSpecies();

/** Size grades: the 6 forms each species can come in. 128 species x 6 grades = 768 forms. */
export const GRADES = [
  { name: 'Fry', min: 0, mult: 0.5 },
  { name: 'Small', min: 0.7, mult: 0.75 },
  { name: 'Common', min: 0.88, mult: 1 },
  { name: 'Large', min: 1.08, mult: 1.4 },
  { name: 'Trophy', min: 1.25, mult: 2.1 },
  { name: 'Record', min: 1.42, mult: 3.2 },
];

export function gradeOf(lengthRatio) {
  let index = 0;
  for (let i = 0; i < GRADES.length; i += 1) if (lengthRatio >= GRADES[i].min) index = i;
  return index;
}

export const FORMS = SPECIES.length * GRADES.length;

export function speciesAt(spotIndex) {
  return SPECIES.filter((s) => s.spot === spotIndex);
}
