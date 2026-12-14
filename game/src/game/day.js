// One fishing day: the clock from 05:00 to 21:00, the spot, the catch log and what the day was
// worth, the food chain climbed today, toasts, and the quest checks after every catch.
import { periodAt } from '../data/spots.js';
import { QUESTS, questProgress } from '../data/quests.js';

export const DAY_START = 5 * 60;
export const DAY_END = 21 * 60;
/** Game minutes per real second while the line is idle, and while a fish fights. */
export const CLOCK_RATE = 3;
export const CLOCK_RATE_FIGHT = 1;

export function newDay(profile) {
  return {
    number: profile.day,
    spot: profile.spot,
    clock: DAY_START,
    log: [],
    worth: 0,
    chainBest: 0,
    chainByTier: {},
    snaps: 0,
    escapes: 0,
    questsDone: [],
    toasts: [],
  };
}

export const dayPeriod = (day) => periodAt(day.clock);

export function clockText(minutes) {
  const h = Math.floor(minutes / 60);
  const m = Math.floor(minutes % 60);
  return `${String(h).padStart(2, '0')}:${String(m).padStart(2, '0')}`;
}

export function toast(day, text, sub = '', color = '#ffd36b', seconds = 3.2) {
  day.toasts.push({ text, sub, color, t: 0, life: seconds });
  if (day.toasts.length > 3) day.toasts.shift();
}

/** The 3 quests on the board now: the first not yet finished, in order. */
export function activeQuests(profile) {
  return QUESTS.filter((q) => !profile.questsDone.includes(q.id)).slice(0, 3);
}

/** Pay out every active quest the latest catch finished; returns the ones it finished. */
export function settleQuests(profile, day) {
  const finished = [];
  for (const quest of activeQuests(profile)) {
    const [done, need] = questProgress(quest, profile, day);
    if (done >= need) {
      profile.questsDone.push(quest.id);
      profile.coins += quest.reward;
      day.questsDone.push(quest.id);
      finished.push(quest);
    }
  }
  return finished;
}
