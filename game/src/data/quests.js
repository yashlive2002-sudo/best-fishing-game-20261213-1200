// The 40 harbor quests, worked through 3 at a time. Each is a goal the day's catch log can prove:
// land fish of a tier, climb the chain, reach a depth, earn a day's worth, land a grade or a boss.
import { SPOTS } from './spots.js';
import { BOSSES } from './bosses.js';
import { SPECIES } from './species.js';

function build() {
  const quests = [];
  const add = (kind, target, count, text, reward) => quests.push({ id: quests.length, kind, target, count, text, reward });
  add('tier', 1, 3, 'Land 3 link-1 fish', 60);
  add('chain', 2, 1, 'Feed a catch back as bait: reach link 2', 90);
  add('spot', 2, 2, 'Land 2 fish at Pebble Cove', 80);
  add('worth', 300, 1, 'Make a day worth 300 coins', 100);
  add('tier', 2, 3, 'Land 3 link-2 fish', 150);
  add('boss', 0, 1, `Land ${BOSSES[0].name}`, 400);
  add('chain', 3, 1, 'Reach link 3 of the food chain', 220);
  add('depth', 150, 1, 'Hook a fish below 150 m', 200);
  add('grade', 3, 1, 'Land a Large grade fish', 180);
  add('spot', 4, 2, 'Land 2 fish at Gull Rock', 240);
  add('boss', 1, 1, `Land ${BOSSES[1].name}`, 700);
  add('worth', 1200, 1, 'Make a day worth 1,200 coins', 300);
  add('tier', 3, 4, 'Land 4 link-3 fish', 380);
  add('chain', 4, 1, 'Reach link 4 of the food chain', 500);
  add('depth', 300, 1, 'Hook a fish below 300 m', 450);
  add('boss', 2, 1, `Land ${BOSSES[2].name}`, 1100);
  add('grade', 4, 1, 'Land a Trophy grade fish', 600);
  add('spot', 7, 2, 'Land 2 fish at Blue Drop', 600);
  add('worth', 3000, 1, 'Make a day worth 3,000 coins', 700);
  add('boss', 3, 1, `Land ${BOSSES[3].name}`, 1600);
  add('tier', 4, 4, 'Land 4 link-4 fish', 800);
  add('chain', 5, 1, 'Reach link 5 of the food chain', 1000);
  add('depth', 450, 1, 'Hook a fish below 450 m', 900);
  add('boss', 4, 1, `Land ${BOSSES[4].name}`, 2200);
  add('spot', 10, 2, 'Land 2 fish at Siltglass Canyon', 1100);
  add('worth', 6000, 1, 'Make a day worth 6,000 coins', 1400);
  add('tier', 5, 3, 'Land 3 link-5 fish', 1500);
  add('boss', 5, 1, `Land ${BOSSES[5].name}`, 3000);
  add('depth', 600, 1, 'Hook a fish below 600 m', 1600);
  add('chain', 6, 1, 'Reach link 6 of the food chain', 2000);
  add('grade', 5, 1, 'Land a Record grade fish', 2000);
  add('boss', 6, 1, `Land ${BOSSES[6].name}`, 3800);
  add('spot', 13, 2, 'Land 2 fish at Pale Garden', 2400);
  add('tier', 6, 3, 'Land 3 link-6 fish', 2800);
  add('depth', 800, 1, 'Hook a fish below 800 m', 3000);
  add('worth', 12000, 1, 'Make a day worth 12,000 coins', 3200);
  add('boss', 7, 1, `Land ${BOSSES[7].name}`, 5000);
  add('chain', 7, 1, 'Climb all 7 links of the food chain', 6000);
  add('codex', 64, 1, 'Fill half the codex: 64 species', 5000);
  add('boss', 8, 1, `Land ${BOSSES[8].name} at 1,000 m`, 20000);
  return quests;
}

export const QUESTS = build();

/** How far a quest has come, from the profile's records and today's log, as [done, needed]. */
export function questProgress(quest, profile, day) {
  switch (quest.kind) {
    case 'tier': return [profile.landedByTier[quest.target] ?? 0, quest.count];
    case 'chain': return [Math.max(day.chainBest, 0) >= quest.target ? 1 : 0, 1];
    case 'spot': return [profile.landedBySpot[quest.target] ?? 0, quest.count];
    case 'worth': return [day.worth >= quest.target ? 1 : 0, 1];
    case 'boss': return [profile.bosses.includes(quest.target) ? 1 : 0, 1];
    case 'depth': return [profile.deepestHook >= quest.target ? 1 : 0, 1];
    case 'grade': return [profile.bestGrade >= quest.target ? 1 : 0, 1];
    case 'codex': return [Object.keys(profile.codex).length, quest.count];
    default: return [0, 1];
  }
}

export const SPOT_COUNT = SPOTS.length;
export const SPECIES_COUNT = SPECIES.length;
