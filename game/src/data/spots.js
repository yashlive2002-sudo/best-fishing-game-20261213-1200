// The 16 fishing spots, from the village pier out to the 1,000 m hollow where the sea lord sleeps.
// Each spot holds 8 species between its top and floor depths; tier is the food-chain link its
// fish start at (1 = eats worms, 7 = eats everything below it).

export const MAX_DEPTH = 1000;
export const CHAIN_LINKS = 7;

export const SPOTS = [
  { name: 'Willow Pier', top: 0, floor: 30, tier: 1, water: '#3aa6a0', note: 'Calm planks, small fry' },
  { name: 'Reedmouth Shallows', top: 0, floor: 45, tier: 1, water: '#3c9f95', note: 'Reeds and river mouths' },
  { name: 'Pebble Cove', top: 5, floor: 70, tier: 1, water: '#3797a0', note: 'Round stones, quick bites' },
  { name: 'Kelp Shelf', top: 20, floor: 120, tier: 2, water: '#2f8f8e', note: 'Forests of kelp' },
  { name: 'Gull Rock', top: 40, floor: 170, tier: 2, water: '#2b8296', note: 'Cliffs and diving gulls' },
  { name: 'Coral Steps', top: 70, floor: 230, tier: 3, water: '#28769a', note: 'Terraced warm reef' },
  { name: 'Sunken Orchard', top: 110, floor: 290, tier: 3, water: '#256a95', note: 'A drowned village' },
  { name: 'Blue Drop', top: 170, floor: 360, tier: 4, water: '#235d90', note: 'The shelf falls away' },
  { name: 'Whalebone Wreck', top: 230, floor: 430, tier: 4, water: '#21528a', note: 'Ribs of an old whale' },
  { name: 'Twilight Wall', top: 300, floor: 500, tier: 4, water: '#204884', note: 'Last of the sunlight' },
  { name: 'Siltglass Canyon', top: 380, floor: 580, tier: 5, water: '#1f3e7b', note: 'Glass-clear silt' },
  { name: 'Hollow Vents', top: 450, floor: 660, tier: 5, water: '#20366f', note: 'Warm vents, odd fish' },
  { name: 'Glimmer Deep', top: 540, floor: 740, tier: 6, water: '#212f64', note: 'Fish that carry light' },
  { name: 'Pale Garden', top: 620, floor: 820, tier: 6, water: '#22295a', note: 'White sea-lilies' },
  { name: 'Basalt Throat', top: 720, floor: 920, tier: 7, water: '#221f4f', note: 'Black stone chimney' },
  { name: "Lord's Hollow", top: 800, floor: 1000, tier: 7, water: '#211a45', note: 'Where the sea lord sleeps' },
];

/** The time-of-day windows a fish can be active in, as bits. */
export const DAWN = 1;
export const DAY = 2;
export const DUSK = 4;
export const NIGHT = 8;
export const PERIOD_NAMES = { [DAWN]: 'Dawn', [DAY]: 'Day', [DUSK]: 'Dusk', [NIGHT]: 'Night' };

/** Which window a clock time (minutes since midnight) falls in. */
export function periodAt(minutes) {
  const h = minutes / 60;
  if (h < 8) return DAWN;
  if (h < 16) return DAY;
  if (h < 19.5) return DUSK;
  return NIGHT;
}
