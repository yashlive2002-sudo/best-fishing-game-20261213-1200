// The 9 bosses: one giant at the floor of nine spots, each feeding only in its own hours and only
// on live bait one link below it. The last is the sea lord at 1,000 m, link 7 of the chain.
import { SPOTS, DAWN, DAY, DUSK, NIGHT } from './spots.js';

const BOSS_LIST = [
  { name: 'Old Whiskers', spot: 2, family: 'bream', len: 95, periods: DAWN | DUSK, hue: 30 },
  { name: 'Granite Jaw', spot: 4, family: 'perch', len: 140, periods: DAY | DUSK, hue: 15 },
  { name: 'Coral Queen', spot: 6, family: 'puffer', len: 120, periods: DAY, hue: 340 },
  { name: 'Rib Warden', spot: 8, family: 'pike', len: 260, periods: DUSK | NIGHT, hue: 200 },
  { name: 'Dusk Tyrant', spot: 9, family: 'tuna', len: 310, periods: DUSK, hue: 260 },
  { name: 'Vent Mother', spot: 11, family: 'angler', len: 280, periods: NIGHT | DAWN, hue: 12 },
  { name: 'Glimmer King', spot: 12, family: 'hatchet', len: 240, periods: NIGHT, hue: 45 },
  { name: 'Basalt Wyrm', spot: 14, family: 'eel', len: 620, periods: DUSK | NIGHT, hue: 280 },
  { name: 'The Sea Lord', spot: 15, family: 'bream', len: 480, periods: DAWN | DAY | DUSK | NIGHT, hue: 42 },
];

export const BOSSES = BOSS_LIST.map((b, index) => {
  const spot = SPOTS[b.spot];
  const tier = Math.min(7, spot.tier + 1);
  return {
    id: 1000 + index,
    boss: true,
    name: b.name,
    family: b.family,
    spot: b.spot,
    tier,
    depthMin: spot.floor - 40,
    depthMax: spot.floor,
    periods: b.periods,
    avgLen: b.len,
    rarity: 0.5,
    pull: 0.6 + tier * 0.1,
    stamina: 2.2 + tier * 0.35,
    value: Math.round(400 * Math.pow(1.9, tier)),
    colors: {
      body: `hsl(${b.hue} 70% 50%)`,
      back: `hsl(${(b.hue + 330) % 360} 60% 28%)`,
      belly: `hsl(${(b.hue + 30) % 360} 80% 80%)`,
      fin: `hsl(${(b.hue + 180) % 360} 75% 58%)`,
      glow: 'hsl(46 100% 66%)',
    },
    pattern: 'scales',
  };
});

export function bossAt(spotIndex) {
  return BOSSES.find((b) => b.spot === spotIndex) ?? null;
}
