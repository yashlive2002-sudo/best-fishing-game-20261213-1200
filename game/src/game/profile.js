// The angler's lasting record across days: coins, rods, shop baits, the live-bait bucket, the
// codex of species and grades, boss trophies and quest progress. Saved to localStorage.
import { RODS, BAITS } from '../data/gear.js';

const SAVE_KEY = 'bait-chain-save-v1';
export const BUCKET_SIZE = 5;

export function newProfile() {
  return {
    day: 1,
    coins: 0,
    rod: 0,
    rodsOwned: [0],
    shopBaits: { 0: 99, 1: 5, 2: 5 },
    bucket: [],
    codex: {},
    landedByTier: {},
    landedBySpot: {},
    bosses: [],
    deepestHook: 0,
    bestGrade: 0,
    questNext: 0,
    questsDone: [],
    lifetimeWorth: 0,
    spot: 0,
  };
}

export function loadProfile() {
  try {
    const raw = globalThis.localStorage?.getItem(SAVE_KEY);
    if (raw) return { ...newProfile(), ...JSON.parse(raw) };
  } catch {
    // a private window or a broken save: start fresh
  }
  return newProfile();
}

export function saveProfile(profile) {
  try {
    globalThis.localStorage?.setItem(SAVE_KEY, JSON.stringify(profile));
  } catch {
    // storage full or blocked: the game goes on unsaved
  }
}

export const currentRod = (profile) => RODS[profile.rod];

/** Every bait the angler can put on the hook now: live bait first (deepest link first), then shop baits. */
export function baitChoices(profile) {
  const live = [...profile.bucket].sort((a, b) => b.tier - a.tier || b.length - a.length);
  const shop = Object.entries(profile.shopBaits)
    .filter(([, count]) => count > 0)
    .map(([index, count]) => ({ ...BAITS[Number(index)], shopIndex: Number(index), count }))
    .sort((a, b) => b.tier - a.tier || b.scent - a.scent);
  return [...live, ...shop];
}

/** Put a landed fish's live bait in the bucket; when it is full, the longest-kept bait goes back to the sea. */
export function addToBucket(profile, bait) {
  profile.baitStamp = (profile.baitStamp ?? 0) + 1;
  bait.stamp = profile.baitStamp;
  profile.bucket.push(bait);
  while (profile.bucket.length > BUCKET_SIZE) {
    let oldest = 0;
    profile.bucket.forEach((b, i) => { if ((b.stamp ?? 0) < (profile.bucket[oldest].stamp ?? 0)) oldest = i; });
    profile.bucket.splice(oldest, 1);
  }
  profile.bucket.sort((a, b) => b.tier - a.tier || b.length - a.length);
}

/** Take one of a bait off the shelf: a live bait leaves the bucket, a shop bait drops one from its pack. */
export function spendBait(profile, bait) {
  if (bait.live) {
    const index = profile.bucket.indexOf(bait);
    const found = index >= 0 ? index : profile.bucket.findIndex((b) => b.speciesId === bait.speciesId && b.length === bait.length);
    if (found >= 0) profile.bucket.splice(found, 1);
  } else if (bait.shopIndex !== undefined && bait.shopIndex !== 0) {
    profile.shopBaits[bait.shopIndex] = Math.max(0, (profile.shopBaits[bait.shopIndex] ?? 0) - 1);
  }
}
