// The line in the water: cast, sink, the bite, the fight and the landing.
// Phases: ready (hook at the boat) -> sinking/waiting -> approach -> bite -> fight -> landing ->
// landed (the catch card). The fight is read, not mashed: the fish runs left or right, shakes or
// tires; hold to reel, lean the rod against the run, and keep the tension in the green.
import { SPOTS, periodAt } from '../data/spots.js';
import { GRADES, gradeOf } from '../data/species.js';
import { liveBaitFrom } from '../data/gear.js';
import { biteWeight, spotFish } from './foodchain.js';
import { currentRod, addToBucket, spendBait } from './profile.js';
import { toast, settleQuests, CLOCK_RATE, CLOCK_RATE_FIGHT, DAY_END } from './day.js';
import { clamp, lerp, range } from '../rng.js';

export const BOAT_X = 330;
export const HOOK_X = 470;
const SINK_SPEED = 34;
const RISE_SPEED = 70;
const BITE_WINDOW = 0.95;
const SNAP_AFTER = 0.45;
const SLACK_AFTER = 2.6;

export function newLine() {
  return { phase: 'ready', t: 0, depth: 0, hookX: HOOK_X, bait: null, rollTimer: 0, actors: [], fight: null, landed: null, biter: null, shake: 0 };
}

export const maxHookDepth = (profile, day) => Math.min(currentRod(profile).depth, SPOTS[day.spot].floor);

/** Swap the ambient fish for ones that live around the hook's depth at this spot. */
function refreshActors(line, day, rng) {
  const fish = spotFish(day.spot).filter((f) => !f.boss);
  const near = fish.filter((f) => f.depthMax >= line.depth - 90 && f.depthMin <= line.depth + 70);
  line.actors = line.actors.filter((a) => a.role !== 'ambient' || Math.abs(a.depth - line.depth) < 120);
  while (line.actors.filter((a) => a.role === 'ambient').length < 5 && near.length) {
    const species = near[Math.floor(rng() * near.length)];
    const dir = rng() < 0.5 ? -1 : 1;
    line.actors.push({
      species, role: 'ambient', dir,
      x: dir > 0 ? range(rng, -120, 200) : range(rng, 760, 1100),
      depth: clamp(range(rng, species.depthMin, species.depthMax), line.depth - 80, line.depth + 60),
      speed: range(rng, 25, 60), len: species.avgLen * range(rng, 0.75, 1.15), phase: rng() * 6,
    });
  }
}

function moveAmbient(line, dt) {
  for (const a of line.actors) {
    if (a.role !== 'ambient') continue;
    a.x += a.dir * a.speed * dt;
    a.phase += dt * 4;
    if (a.x < -200 || a.x > 1250) a.depth = -999;
  }
  line.actors = line.actors.filter((a) => a.depth > -900);
}

/** Cast: the chosen bait goes on the hook and drops in by the boat. */
export function cast(line, bait, events) {
  if (line.phase !== 'ready' || !bait) return;
  line.bait = bait;
  line.phase = 'sinking';
  line.depth = 3;
  line.t = 0;
  events.push('splash');
}

function rollBite(line, profile, day, rng, events) {
  const period = periodAt(day.clock);
  const candidates = spotFish(day.spot)
    .map((f) => ({ f, w: biteWeight(f, line.bait, line.depth, period) }))
    .filter((c) => c.w > 0);
  const total = candidates.reduce((s, c) => s + c.w, 0);
  if (total <= 0) return;
  const p = Math.min(0.24, 0.055 * total);
  if (rng() > p) return;
  let r = rng() * total;
  let chosen = candidates[0].f;
  for (const c of candidates) {
    r -= c.w;
    if (r <= 0) { chosen = c.f; break; }
  }
  const ratio = chosen.boss ? range(rng, 0.92, 1.18) : clamp(1 + (rng() + rng() + rng() - 1.5) * 0.36, 0.55, 1.6);
  const dir = rng() < 0.5 ? -1 : 1;
  line.biter = {
    species: chosen, role: 'biter', dir: -dir, len: Math.round(chosen.avgLen * ratio * 10) / 10,
    x: line.hookX + dir * 330, depth: line.depth + range(rng, -20, 20), speed: 120, phase: 0,
  };
  line.actors.push(line.biter);
  line.phase = 'approach';
  line.t = 0;
  events.push(chosen.boss ? 'boss-near' : 'nibble');
}

function startFight(line, profile, day, rng, events) {
  const b = line.biter;
  const s = b.species;
  const size = Math.sqrt(b.len / s.avgLen);
  spendBait(profile, line.bait);
  line.fight = {
    actor: b, species: s, len: b.len, startDepth: line.depth,
    tension: 0.35, stamina: 1, staminaMax: s.stamina * size, pull: s.pull * size,
    mode: 'run', modeTimer: 1.4, upcoming: null, runDir: b.dir, offset: 0,
    danger: 0, slack: 0, time: 0, reeling: false, angle: 0,
  };
  line.phase = 'fight';
  line.t = 0;
  profile.deepestHook = Math.max(profile.deepestHook, Math.round(line.depth));
  events.push('hook');
}

function nextMode(f, rng) {
  const tiredChance = 0.18 + (1 - f.stamina) * 0.45;
  const r = rng();
  if (r < tiredChance) return { mode: 'tired', time: range(rng, 1.1, 1.9), dir: f.runDir };
  if (r < tiredChance + 0.22) return { mode: 'shake', time: range(rng, 0.8, 1.4), dir: f.runDir };
  return { mode: 'run', time: range(rng, 1.2, 2.3), dir: rng() < 0.55 ? -f.runDir : f.runDir };
}

/** Tension the line would settle at for this fish, mode, rod lean and reel. */
export function tensionTarget(f, rod, reeling, angle, t) {
  let pull = f.pull;
  if (f.mode === 'run') pull *= 1.0;
  else if (f.mode === 'shake') pull *= 0.78 + 0.4 * Math.max(0, Math.sin(t * 22));
  else pull *= 0.34;
  if (f.mode === 'run') {
    const against = -angle * f.runDir;
    pull *= against > 0 ? 1 - 0.42 * against : 1 + 0.38 * -against;
  }
  pull *= reeling ? 1 : 0.28;
  // Deeper links pull harder for their rod: link 1 forgives a careless reel, link 7 does not.
  return (pull * (1.25 + 0.08 * f.species.tier)) / rod.strength;
}

function updateFight(line, profile, day, input, dt, rng, events) {
  const f = line.fight;
  const rod = currentRod(profile);
  f.time += dt;
  f.reeling = input.reel;
  f.angle = lerp(f.angle, input.steer, Math.min(1, dt * 8));
  f.modeTimer -= dt;
  if (f.modeTimer < 0.55 && !f.upcoming) f.upcoming = nextMode(f, rng);
  if (f.modeTimer <= 0) {
    const n = f.upcoming ?? nextMode(f, rng);
    f.mode = n.mode;
    f.modeTimer = n.time;
    f.runDir = n.dir;
    f.upcoming = null;
    if (f.mode === 'run') events.push('run');
  }
  const target = tensionTarget(f, rod, input.reel, f.angle, f.time);
  f.tension += (target - f.tension) * Math.min(1, dt * 3.4);
  if (input.reel) {
    const sweet = f.tension > 0.3 && f.tension < 0.9 ? 1.5 : 0.7;
    const tired = f.mode === 'tired' ? 1.9 : 1;
    f.stamina -= (dt * rod.reel * 0.13 * sweet * tired * (0.5 + f.tension)) / f.staminaMax;
  } else {
    f.stamina = Math.min(1, f.stamina + dt * 0.035);
  }
  if (f.mode === 'run') f.offset = clamp(f.offset + f.runDir * 85 * dt, -300, 300);
  else f.offset *= 1 - Math.min(1, dt * 0.8);
  const actor = f.actor;
  actor.dir = f.mode === 'tired' ? actor.dir : f.runDir;
  line.hookX = HOOK_X + f.offset;
  line.depth = Math.max(4, f.startDepth * (0.3 + 0.7 * f.stamina));
  actor.x = line.hookX;
  actor.depth = line.depth;
  actor.phase += dt * (f.mode === 'tired' ? 3 : 14);
  line.shake = f.tension > 0.85 ? (f.tension - 0.85) * 10 : 0;

  if (f.tension > 1) {
    f.danger += dt;
    if (f.danger > SNAP_AFTER) {
      events.push('snap');
      day.snaps += 1;
      toast(day, 'SNAP! The line broke', `${f.species.name} (${Math.round(f.len)} cm) took your ${line.bait.name}`, '#ff7a5c');
      endLine(line, 'snapped');
      return;
    }
  } else f.danger = Math.max(0, f.danger - dt * 1.2);
  if (f.tension < 0.1) {
    f.slack += dt;
    if (f.slack > SLACK_AFTER) {
      events.push('escape');
      day.escapes += 1;
      toast(day, 'Slack line: it spat the hook', `Keep some tension on ${f.species.name}`, '#ff9f6b');
      endLine(line, 'escaped');
      return;
    }
  } else f.slack = 0;
  if (f.stamina <= 0) {
    line.phase = 'landing';
    line.t = 0;
    events.push('reel-up');
  }
}

function endLine(line, why) {
  line.actors = line.actors.filter((a) => a.role === 'ambient');
  line.fight = null;
  line.biter = null;
  line.phase = 'recall';
  line.reason = why;
  line.t = 0;
}

/** Log a landed fish: worth, codex, records, the day's chain, the bucket, quests. */
export function registerCatch(line, profile, day, events) {
  const f = line.fight;
  const s = f.species;
  const ratio = f.len / s.avgLen;
  const grade = s.boss ? 4 : gradeOf(ratio);
  const value = Math.round((s.value * Math.pow(ratio, 1.5) * (s.boss ? 1 : 1)) / 5) * 5;
  const isNew = !s.boss && profile.codex[s.id] === undefined;
  const entry = {
    time: day.clock, speciesId: s.id, name: s.name, len: Math.round(f.len), grade, depth: Math.round(f.startDepth),
    value, link: s.tier, boss: !!s.boss, bait: line.bait.name, isNew,
  };
  day.log.push(entry);
  day.worth += value;
  profile.coins += value;
  profile.lifetimeWorth += value;
  if (!s.boss) profile.codex[s.id] = Math.max(profile.codex[s.id] ?? -1, grade);
  profile.landedByTier[s.tier] = (profile.landedByTier[s.tier] ?? 0) + 1;
  profile.landedBySpot[s.spot] = (profile.landedBySpot[s.spot] ?? 0) + 1;
  if (s.boss && !profile.bosses.includes(s.id - 1000)) profile.bosses.push(s.id - 1000);
  profile.bestGrade = Math.max(profile.bestGrade, grade);
  const prev = day.chainByTier[s.tier];
  if (!prev || prev.value < value) day.chainByTier[s.tier] = entry;
  day.chainBest = Math.max(day.chainBest, s.tier);
  if (s.tier < 7) addToBucket(profile, liveBaitFrom(s, entry.len));
  line.landed = { entry, species: s, gradeName: GRADES[grade].name };
  events.push(s.boss ? 'boss-catch' : 'catch');
  for (const q of settleQuests(profile, day)) {
    toast(day, `QUEST DONE: ${q.text}`, `+${q.reward.toLocaleString('en-US')} coins`, '#9df27c', 4);
    events.push('quest');
  }
}

/** Advance the line by dt seconds. `input` holds reel (held), up (held), steer (-1..1), and the frame's presses. */
export function updateLine(line, profile, day, input, dt, rng, events) {
  line.t += dt;
  const fighting = line.phase === 'fight';
  day.clock = Math.min(DAY_END + 60, day.clock + dt * (fighting ? CLOCK_RATE_FIGHT : CLOCK_RATE));
  for (const t of day.toasts) t.t += dt;
  day.toasts = day.toasts.filter((t) => t.t < t.life);
  moveAmbient(line, dt);
  const maxDepth = maxHookDepth(profile, day);

  switch (line.phase) {
    case 'ready':
      line.depth = 0;
      line.hookX = HOOK_X;
      break;
    case 'sinking':
    case 'waiting': {
      const before = line.depth;
      if (input.reel) line.depth = Math.min(maxDepth, line.depth + SINK_SPEED * (line.bait.sink ?? 1) * dt * (1 + line.depth / 400));
      if (input.up) line.depth = Math.max(0, line.depth - RISE_SPEED * dt * (1 + line.depth / 300));
      line.phase = Math.abs(line.depth - before) > 0.01 ? 'sinking' : 'waiting';
      if (line.depth <= 0) { line.phase = 'ready'; break; }
      if (input.recall) { endLine(line, 'recall'); break; }
      line.rollTimer += dt;
      if (line.rollTimer > (line.phase === 'sinking' ? 0.9 : 0.5)) {
        line.rollTimer = 0;
        refreshActors(line, day, rng);
        rollBite(line, profile, day, rng, events);
      }
      break;
    }
    case 'approach': {
      const b = line.biter;
      b.x = lerp(b.x, line.hookX - b.dir * 18, Math.min(1, dt * 2.6));
      b.depth = lerp(b.depth, line.depth, Math.min(1, dt * 3));
      b.phase += dt * 10;
      if (input.pressed.has('strike')) {
        events.push('spook');
        toast(day, 'Too soon: you spooked it', 'Wait for the BITE!, then strike', '#ffb36b');
        b.role = 'ambient';
        b.dir = -b.dir;
        b.speed = 140;
        line.biter = null;
        line.phase = 'waiting';
      } else if (line.t > 1.0) {
        line.phase = 'bite';
        line.t = 0;
        events.push('bite');
      }
      break;
    }
    case 'bite': {
      line.biter.phase += dt * 18;
      if (input.pressed.has('strike')) startFight(line, profile, day, rng, events);
      else if (line.t > BITE_WINDOW) {
        const b = line.biter;
        const stolen = rng() < 0.5;
        toast(day, stolen ? 'Missed: it stole the bait' : 'Missed the strike', stolen ? `${line.bait.name} is gone` : 'Bait still on: wait for the next', '#ffb36b');
        if (stolen) spendBait(profile, line.bait);
        b.role = 'ambient';
        b.dir = -b.dir;
        b.speed = 150;
        line.biter = null;
        if (stolen) endLine(line, 'stolen');
        else line.phase = 'waiting';
      }
      break;
    }
    case 'fight':
      updateFight(line, profile, day, input, dt, rng, events);
      break;
    case 'landing': {
      const a = line.fight.actor;
      line.depth = Math.max(0, line.depth - dt * Math.max(80, line.depth * 2.2));
      a.depth = line.depth;
      a.x = line.hookX = lerp(line.hookX, HOOK_X, Math.min(1, dt * 3));
      a.phase += dt * 6;
      if (line.depth <= 0.5) {
        registerCatch(line, profile, day, events);
        line.phase = 'landed';
        line.t = 0;
      }
      break;
    }
    case 'landed':
      if (line.t > 0.6 && (input.pressed.has('strike') || input.pressed.has('confirm'))) {
        line.actors = line.actors.filter((a) => a.role === 'ambient');
        line.fight = null;
        line.biter = null;
        line.landed = null;
        line.bait = null;
        line.phase = 'ready';
      }
      break;
    case 'recall':
      line.depth = Math.max(0, line.depth - dt * Math.max(120, line.depth * 2.5));
      line.hookX = lerp(line.hookX, HOOK_X, Math.min(1, dt * 3));
      if (line.depth <= 0) {
        line.phase = 'ready';
        if (line.reason !== 'recall') line.bait = null;
      }
      break;
    default:
      break;
  }
}
